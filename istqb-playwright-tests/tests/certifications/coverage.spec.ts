import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '../../src/fixtures/test-fixtures';
import { CERTIFICATIONS, certificationsOnTarget } from '../../src/data/certifications';
import { pagePathSegment } from '../../src/env/targets';
import { KNOWN_ISSUES } from '../../src/data/known-issues';
import { plannedTests, SHARED_DOCUMENTS_SPEC } from '../../src/scan/selection';

function siteOrigin(baseURL: string | undefined): string {
  return new URL(baseURL ?? 'https://istqb.org').origin;
}

test.describe('certifications coverage', () => {
  const current = certificationsOnTarget().filter((c) => !c.legacy);

  test('live index matches the committed certification list', async ({ request, baseURL }) => {
    const origin = siteOrigin(baseURL).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const response = await request.get('/certifications/');
    expect(response.status(), 'certifications index loads').toBe(200);
    const html = await response.text();
    const liveSlugs = new Set(
      [...html.matchAll(new RegExp(`href="${origin}/certifications/([a-z0-9-]+)/`, 'g'))].flatMap(
        (m) => (m[1] ? [m[1]] : []),
      ),
    );
    const committed = new Set(current.map((c) => pagePathSegment(c.slug)));
    const appearedOnSite = [...liveSlugs].filter((s) => !committed.has(s)).sort();
    const goneFromSite = [...committed].filter((s) => !liveSlugs.has(s)).sort();
    expect(
      { appearedOnSite, goneFromSite },
      'certifications index diverged from src/data/certifications.ts',
    ).toEqual({ appearedOnSite: [], goneFromSite: [] });
  });

  test('every current certification appears in the sitemap', async ({ request, baseURL }) => {
    const origin = siteOrigin(baseURL);
    const response = await request.get('/page-sitemap.xml');
    expect(response.status(), 'page sitemap loads').toBe(200);
    const xml = await response.text();

    const missing: string[] = [];
    for (const c of current) {
      const segment = pagePathSegment(c.slug);
      if (xml.includes(`${origin}/certifications/${segment}/`)) continue;
      const page = await request.get(`/certifications/${segment}/`);
      if (!page.ok() || !xml.includes(page.url())) missing.push(segment);
    }
    missing.sort();
    expect(missing, 'certification pages absent from page-sitemap.xml').toEqual([]);
  });
});

test('every certification has a page spec stub and no orphan stubs exist', () => {

  const here = dirname(fileURLToPath(import.meta.url));
  const pagesDir = join(here, 'pages');
  const stubs = new Set(readdirSync(pagesDir).filter((f) => f.endsWith('.spec.ts')));
  const missing = CERTIFICATIONS.filter((c) => !stubs.has(`${c.slug}.spec.ts`)).map((c) => c.slug);
  const orphans = [...stubs].filter((f) => !CERTIFICATIONS.some((c) => `${c.slug}.spec.ts` === f));
  expect({ missing, orphans }).toEqual({ missing: [], orphans: [] });
});

test('every known issue points at an existing test', () => {
  const planned = new Set(
    plannedTests().map((t) => `${t.file === SHARED_DOCUMENTS_SPEC ? 'shared-documents' : t.cert.slug} :: ${t.testTitle}`),
  );
  const stale = KNOWN_ISSUES.filter((k) => !planned.has(`${k.page} :: ${k.test}`))
    // pages absent from the current target are not planned there
    .filter((k) => k.page === 'shared-documents' || certificationsOnTarget().some((c) => c.slug === k.page))
    .map((k) => `${k.page} :: ${k.test}`);
  expect(stale, 'entries in src/data/known-issues.ts that match no test').toEqual([]);
});
