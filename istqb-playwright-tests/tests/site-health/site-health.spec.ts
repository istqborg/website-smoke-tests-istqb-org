import { test, expect } from '../../src/fixtures/test-fixtures';

const NOT_PUBLIC = [401, 403, 404, 410];

const TEST_PAGES = ['/test/', '/plugin-test/', '/test-cert/', '/checkout-5/', '/partner-program/find-a-partner-demo/'];

const TEST_PARTNERS = [/^superpartnertest$/i, /^abcd test$/i];

const DIRECTORY_PAGES = ['/member-boards/', '/exam-providers/', '/training-providers/'];

test.describe('site health', () => {
  // These checks make live requests (unlike the page tests, which read the scan), so a retry can help.
  test.describe.configure({ retries: process.env.CI ? 2 : 0 });

  test('debug log is not publicly downloadable', async ({ request }) => {
    const response = await request.head('/wp-content/debug.log', { maxRedirects: 0 });
    expect(NOT_PUBLIC, `/wp-content/debug.log answered HTTP ${response.status()}`).toContain(response.status());
  });

  test('a page that does not exist answers 404', async ({ request }) => {
    const paths = [`/qa-site-health-missing-${Date.now()}/`, '/?p=999999999'];
    const statuses = [];
    for (const path of paths) statuses.push(`${path} ${(await request.get(path, { maxRedirects: 0 })).status()}`);
    expect(statuses, 'missing pages must answer 404, not a server error').toEqual(paths.map((p) => `${p} 404`));
  });

  test('diagnostic endpoints require authentication', async ({ request }) => {
    const routes = ['diagnostics', 'cache-status', 'cache-status-pim', 'test'];
    const open = [];
    for (const route of routes) {
      const status = (await request.get(`/wp-json/istqb/v1/${route}`)).status();
      if (!NOT_PUBLIC.includes(status)) open.push(`istqb/v1/${route} ${status}`);
    }
    expect(open, 'diagnostic REST routes open without login').toEqual([]);
  });

  test('every partner page in the sitemap resolves', async ({ request }) => {
    test.setTimeout(180_000);
    const index = await (await request.get('/sitemap_index.xml')).text();
    const sitemaps = [...index.matchAll(/<loc>([^<]*at_biz_dir-sitemap[^<]*)<\/loc>/g)].map((m) => m[1]!);
    const urls: string[] = [];
    for (const sitemap of sitemaps) {
      const xml = await (await request.get(sitemap)).text();
      urls.push(...[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!));
    }
    test.skip(urls.length === 0, 'no partner sitemap on this site');
    const dead: string[] = [];
    for (let i = 0; i < urls.length; i += 4) {
      await Promise.all(
        urls.slice(i, i + 4).map(async (url) => {
          const status = (await request.head(url)).status();
          if (status >= 400) dead.push(`${new URL(url).pathname} ${status}`);
        }),
      );
    }
    dead.sort();
    expect(dead, `partner URLs in the sitemap that do not resolve (of ${urls.length})`).toEqual([]);
  });

  test('partner data is production data', async ({ request }) => {
    const response = await request.get('/wp-json/istqb/v1/partners');
    test.skip(response.status() === 404, 'no partners API on this site');
    test.skip(NOT_PUBLIC.includes(response.status()), `partners API is not public (HTTP ${response.status()}), data cannot be checked`);
    expect(response.status(), 'partners API answers').toBe(200);
    const body = (await response.json()) as { source?: string; partners?: { company_name?: string }[] };
    const testEntries = (body.partners ?? [])
      .map((p) => p.company_name ?? '')
      .filter((name) => TEST_PARTNERS.some((re) => re.test(name.trim())));
    expect({ source: body.source ?? null, testEntries }, 'partner data source and test entries').toEqual({
      source: expect.not.stringMatching(/staging/i),
      testEntries: [],
    });
  });

  test('directory pages carry no hidden backend payload', async ({ request }) => {
    const heavy = [];
    for (const path of DIRECTORY_PAGES) {
      const html = await (await request.get(path)).text();
      const kb = Math.round(html.length / 1024);
      if (kb > 1024 || html.includes('GetTrainingProviderListResponse')) heavy.push(`${path} ${kb} KB`);
    }
    expect(heavy, 'directory pages with an embedded backend response').toEqual([]);
  });

  test('key pages load without JavaScript errors', async ({ page, consoleErrors }) => {
    await page.route(/sdm_process_download=/, (route) => route.abort());

    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(`${error.name}: ${error.message}`));
    const failing = [];
    for (const path of ['/', '/exam-providers/', '/certifications/certified-tester-foundation-level-ctfl-v4-0/']) {
      consoleErrors.length = 0;
      pageErrors.length = 0;
      await page.goto(path, { waitUntil: 'load' });
      const own = [...pageErrors, ...consoleErrors].filter((e) => !/googletagmanager|google-analytics|cloudflareinsights|recaptcha/i.test(e));
      if (own.length) failing.push(`${path}: ${own[0]!.slice(0, 160)}`);
    }
    expect(failing, 'pages with JavaScript console errors').toEqual([]);
  });

  test('test pages are not published', async ({ request }) => {
    const sitemap = await (await request.get('/page-sitemap.xml')).text();
    const published = [];
    for (const path of TEST_PAGES) {
      const response = await request.get(path, { maxRedirects: 0 });
      const html = response.status() === 200 ? await response.text() : '';
      const noindex = /<meta name="robots" content="[^"]*noindex/i.test(html);
      if ((response.status() === 200 && !noindex) || sitemap.includes(path)) published.push(`${path} ${response.status()}`);
    }
    expect(published, 'internal/test pages that are public and indexable or in the sitemap').toEqual([]);
  });

  test('static files can be cached by browsers', async ({ request }) => {
    const html = await (await request.get('/')).text();
    const assets = [
      /href=['"]([^'"]+\/wp-content\/themes\/[^'"]+\.css[^'"]*)['"]/.exec(html)?.[1],
      /src=['"]([^'"]+\/wp-(?:content\/themes|includes)\/[^'"]+\.js[^'"]*)['"]/.exec(html)?.[1],
    ].filter((u): u is string => !!u);
    expect(assets.length, 'theme CSS and JS found on the home page').toBe(2);
    const uncacheable = [];
    for (const url of assets) {

      const cc = (await request.get(url.replace(/&#038;/g, '&'))).headers()['cache-control'] ?? '';
      if (/no-store/i.test(cc) || !/max-age=\d+/.test(cc)) uncacheable.push(`${new URL(url).pathname} cache-control: ${cc || '(none)'}`);
    }
    expect(uncacheable, 'static files browsers may not cache').toEqual([]);
  });
});
