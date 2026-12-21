import { extractDocumentText, extractDocxText } from '../support/document-content';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, request as pwRequest } from '@playwright/test';
import { CertificationPage } from '../pages/CertificationPage';
import { fetchDownload, isPdf, type DownloadCheck } from '../support/downloads';
import { isSyllabus } from '../support/documents';
import { rowKey } from '../support/materials';
import { testScope } from '../env/scope';
import { resolveBaseUrl } from '../env/targets';
import { plannedTests, scanPlan } from './selection';
import { loadScan, saveScan, currentRunKey, SCAN_DIR, type ScanFile, type ScanRow, type ScanFetch } from './scan-file';
import {
  allSelectedPagesDead,
  collectCachedFetches,
  isPageScanComplete,
  mergeScanPageResult,
  pendingScanEntries,
  runPageScan,
} from './scan-cache';

const downloadId = (href: string | null): string | null => (href ? (/[?&#]download_id=(\d+)/.exec(href.replace(/&#0?38;|&amp;/g, '&'))?.[1] ?? null) : null);

async function fetchWithRetry(ctx: Awaited<ReturnType<typeof pwRequest.newContext>>, url: string): Promise<DownloadCheck> {
  const first = await fetchDownload(ctx, url);
  const retryable = first.problems.some((p) => /request failed|HTTP 5\d\d/.test(p));
  if (!retryable) return first;
  await new Promise((r) => setTimeout(r, 2_000));
  return fetchDownload(ctx, url);
}

function toScanFetch(check: DownloadCheck): ScanFetch {
  const networkFailed = check.problems.some((p) => /request failed/.test(p));
  const status = /HTTP (\d\d\d)/.exec(check.problems.join(' '))?.[1];
  return {
    fetched: !networkFailed,
    status: status ? Number(status) : check.ok || check.delivery ? 200 : null,
    filename: check.filename || null,
    sha256: check.sha256 || null,
    bytes: check.bytes || null,
    delivery: check.delivery ?? null,
    problems: check.problems,
  };
}

export default async function globalSetup(): Promise<void> {
  const plan = scanPlan(plannedTests());
  if (plan.size === 0) {
    console.log('scan: no page tests selected, nothing to fetch.');
    return;
  }

  const downloadDocuments = testScope() !== 'no-documents';
  const runKey = currentRunKey();
  const cached = loadScan();
  const scan: ScanFile =
    cached && cached.runKey === runKey ? cached : { version: 2, runKey, pages: {} };

  const todo = pendingScanEntries(plan.values(), scan);
  console.log(
    `scan: ${plan.size} page(s) selected, ${todo.length} to fetch${downloadDocuments ? '' : ', documents are not downloaded'}.`,
  );

  const selectedSlugs = [...plan.values()].map(({ cert }) => cert.slug);
  const allSelectedDead = (): boolean => allSelectedPagesDead(selectedSlugs, scan);
  if (todo.length === 0) {
    if (allSelectedDead()) {
      throw new Error(
        'scan: every selected page failed in the earlier scan of this run, aborting ' +
          '(a site outage must not be reported as per-document failures).',
      );
    }
    saveScan(scan);
    return;
  }

  mkdirSync(join(SCAN_DIR, 'html'), { recursive: true });
  const browser = await chromium.launch();

  const baseURL = resolveBaseUrl();
  const requestCtx = await pwRequest.newContext({ baseURL });

  const fetched = new Map<string, Promise<ScanFetch>>();
  for (const [url, result] of collectCachedFetches(scan)) {
    fetched.set(url, Promise.resolve(result));
  }
  const document = (url: string, label: string): Promise<ScanFetch> => {
    const key = url.split('#')[0]!;
    if (!fetched.has(key)) fetched.set(key, (async () => {
      const check = await fetchWithRetry(requestCtx, key);
      const result = toScanFetch(check);
      if (isPdf(check.filename) && check.ok) result.document = await extractDocumentText(check.body, /exam[-_ ]structure.*tables/i.test(check.filename + label));
      else if (/\.docx$/i.test(check.filename) && check.ok) result.document = extractDocxText(check.body);
      return result;
    })());
    return fetched.get(key)!;
  };
  try {
    for (const { cert, rowKeys } of todo) {
      const fetchedAt = new Date().toISOString();
      const page = await browser.newPage({ baseURL });
      const certPage = new CertificationPage(page);
      const scanPage = await runPageScan(cert.slug, fetchedAt, {
        openAndPrepare: async () => {
          let opened = false;
          for (let attempt = 0; attempt < 2 && !opened; attempt++) {
            try {
              await certPage.open(cert);
              opened = true;
            } catch (err) {
              if (attempt === 1) throw err;
              await new Promise((r) => setTimeout(r, 2_000));
            }
          }
          await certPage.dismissConsentIfPresent();
        },
        captureAndProcess: async (target) => {
          target.finalUrl = page.url();
          target.headingFound = await certPage
            .downloadMaterialsHeading()
            .isVisible()
            .catch(() => false);
          writeFileSync(join(SCAN_DIR, 'html', `${cert.slug}.html`), await page.content(), 'utf8');

          const rows = await certPage.materialRows();
          const sampleFamily = (label: string): string => rowKey(label).replace(/questions?|answers?/gi, '').replace(/[\s_-]+/g, ' ').trim().toLowerCase();
          const direct = (label: string): boolean => rowKeys === 'all' || rowKeys.has(rowKey(label)) || rowKeys.has(label);
          const selectedSampleFamilies = new Set(rows.filter((r) => direct(r.label) && /sample[-\s_]exam/i.test(r.label)).map((r) => sampleFamily(r.label)));
          for (const row of rows.sort((a, b) => a.label.localeCompare(b.label))) {
            const key = rowKey(row.label);
            const scanRow: ScanRow = {
              label: row.label,
              key,
              textHref: row.textHref,
              iconHref: row.iconHref,
              titleDownloadId: downloadId(row.textHref),
              iconDownloadId: downloadId(row.iconHref),
              title: null,
              icon: null,
            };
            target.rows.push(scanRow);
            const wanted = downloadDocuments &&
              (direct(row.label) || /sample[-\s_]exam/i.test(row.label) && selectedSampleFamilies.has(sampleFamily(row.label)));
            if (wanted) {
              scanRow.title = await document(row.textHref, row.label);
              if (isSyllabus(row.label) && scanRow.title.document) {
                scanRow.pdfText = scanRow.title.document.error
                  ? `PARSE_ERROR: ${scanRow.title.document.error}`
                  : scanRow.title.document.pages.map((p) => p.text).join(' ').replace(/\s+/g, ' ').slice(0, 20_000);
              }
              if (row.iconHref && row.iconHref !== row.textHref) scanRow.icon = await document(row.iconHref, row.label);
            }
          }
        },
        cleanup: async () => {
          await page.close();
        },
      });
      scan.pages[cert.slug] = mergeScanPageResult(scan.pages[cert.slug], scanPage);
      console.log(
        `scan: ${cert.slug}: ${isPageScanComplete(scanPage) ? 'ok' : `FAILED (${scanPage.pageError})`}, ${scanPage.rows.length} row(s), ` +
          `${scanPage.rows.filter((r) => r.title).length} title fetch(es), ${scanPage.rows.filter((r) => r.icon).length} icon fetch(es).`,
      );
    }
  } finally {
    await requestCtx.dispose();
    await browser.close();
  }

  if (allSelectedDead()) {
    saveScan(scan);
    throw new Error(
      `scan: every selected page failed to load, aborting before any test runs; ` +
        'a site outage must not be reported as per-document failures.',
    );
  }
  saveScan(scan);
}
