import type { ScanFetch, ScanFile, ScanPage } from './scan-file.ts';

export interface PageScanSteps {
  openAndPrepare: () => Promise<void>;
  captureAndProcess: (scanPage: ScanPage) => Promise<void>;
  cleanup?: () => Promise<void>;
}

export function isPageScanComplete(page: ScanPage | undefined | null): boolean {
  return Boolean(page && page.pageOk && !page.pageError && page.complete !== false);
}

export function pendingScanEntries<T extends { cert: { slug: string } }>(
  plan: Iterable<T>,
  scan: ScanFile,
): T[] {
  const todo: T[] = [];
  for (const entry of plan) {
    if (!isPageScanComplete(scan.pages[entry.cert.slug])) todo.push(entry);
  }
  return todo;
}

export function allSelectedPagesDead(slugs: Iterable<string>, scan: ScanFile): boolean {
  let count = 0;
  for (const slug of slugs) {
    count++;
    const page = scan.pages[slug];
    if (!page || isPageScanComplete(page)) return false;
  }
  return count > 0;
}

export function isReusableIncompleteFetch(result: ScanFetch | null | undefined): result is ScanFetch {
  return Boolean(result && result.fetched && result.status !== null && result.status > 0 && result.status < 500 && result.status !== 429);
}

export function collectCachedFetches(scan: ScanFile): Map<string, ScanFetch> {
  const out = new Map<string, ScanFetch>();
  const put = (href: string, result: ScanFetch | null, pageComplete: boolean): void => {
    if (!result) return;
    if (!pageComplete && !isReusableIncompleteFetch(result)) return;
    const key = href.split('#')[0]!;
    const existing = out.get(key);
    if (!existing || (!isReusableIncompleteFetch(existing) && isReusableIncompleteFetch(result))) out.set(key, result);
  };
  for (const page of Object.values(scan.pages)) {
    const pageComplete = isPageScanComplete(page);
    for (const row of page.rows) {
      put(row.textHref, row.title, pageComplete);
      if (row.iconHref) put(row.iconHref, row.icon, pageComplete);
    }
  }
  return out;
}

export function mergeScanPageResult(previous: ScanPage | undefined, next: ScanPage): ScanPage {
  if (isPageScanComplete(next) || !previous || previous.rows.length === 0) return next;
  if (next.rows.length === 0) {
    return { ...next, rows: previous.rows };
  }
  const byHref = new Map(next.rows.map((r) => [r.textHref, r]));
  const mergedRows = next.rows.map((row) => {
    const prev = previous.rows.find((p) => p.textHref === row.textHref);
    if (!prev) return row;
    return {
      ...row,
      title: row.title ?? (isReusableIncompleteFetch(prev.title) ? prev.title : null),
      icon: row.icon ?? (isReusableIncompleteFetch(prev.icon) ? prev.icon : null),
    };
  });
  for (const prev of previous.rows) {
    if (!byHref.has(prev.textHref) && (isReusableIncompleteFetch(prev.title) || isReusableIncompleteFetch(prev.icon))) {
      mergedRows.push(prev);
    }
  }
  return { ...next, rows: mergedRows };
}

export async function runPageScan(
  slug: string,
  fetchedAt: string,
  steps: PageScanSteps,
): Promise<ScanPage> {
  const scanPage: ScanPage = {
    slug,
    fetchedAt,
    pageOk: false,
    pageReached: false,
    complete: false,
    headingFound: false,
    rows: [],
  };
  try {
    await steps.openAndPrepare();
    scanPage.pageReached = true;
    await steps.captureAndProcess(scanPage);
    scanPage.complete = true;
    scanPage.pageOk = true;
  } catch (err) {
    scanPage.complete = false;
    scanPage.pageOk = false;
    scanPage.pageError = err instanceof Error ? err.message.split('\n')[0] : String(err);
  } finally {
    if (steps.cleanup) await steps.cleanup();
  }
  return scanPage;
}
