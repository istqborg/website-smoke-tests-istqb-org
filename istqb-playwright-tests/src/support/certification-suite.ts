import { REVIEWED_RELEASE_LABELS, REVIEWED_SAMPLE_PAIRS, REVIEWED_SYLLABUS_COVERS, syllabusReleaseVersions } from '../data/document-policies';
import { judgeDocumentContent, judgeSamplePair, MISSING_DECLARATION, releaseVersionMismatch } from './document-content';
import { test, expect } from '@playwright/test';
import { CERTIFICATIONS, certificationPath, type Certification } from '../data/certifications';
import { presentOn } from '../env/targets';
import { materialsFor, rowKey, type MaterialSpec } from './materials';
import { isSharedDocument, needsIdentityCheck, isSyllabus, judgeSyllabusText, labelVersion, labelYear } from './documents';
import { loadScan, type ScanPage, type ScanRow, type ScanFetch } from '../scan/scan-file';
import { markKnownIssue } from '../data/known-issues';
import {
  titleLinkTestTitle,
  iconLinkTestTitle,
  STRUCTURE_TEST_TITLE,
  UNEXPECTED_TEST_TITLE,
  VANISHED_TEST_TITLE,
  DUPLICATE_TARGET_TEST_TITLE,
  ACCREDITATION_TEST_TITLE,
  sharedContentTestTitle,
  sharedDocuments,
} from '../scan/selection';

async function attachRow(row: ScanRow | ScanPage | null, page?: ScanPage | null): Promise<void> {

  if (row) {
    await test.info().attach('scan-evidence', { body: JSON.stringify(row, null, 2), contentType: 'application/json' });
  }
}

function pageFor(slug: string): ScanPage | null {
  return loadScan()?.pages[slug] ?? null;
}

function syllabusVersions(cert: Certification): string[] {
  const pinned = materialsFor(cert.slug).find((r) => isSyllabus(r.label) && !/overview|release[-\s_]notes|new vs old|LO.*new/i.test(r.label));
  return pinned ? syllabusReleaseVersions(cert.slug, labelVersion(pinned.label), labelYear(pinned.label)) : [];
}

function pairedRow(page: ScanPage | null | undefined, row: ScanRow): ScanRow | undefined {
  if (!/sample[-\s_]exam/i.test(row.label)) return undefined;
  const family = (label: string): string => rowKey(label).replace(/questions?|answers?/gi, '').replace(/[\s_-]+/g, ' ').trim().toLowerCase();
  return page?.rows.find((r) => r !== row && /sample[-\s_]exam/i.test(r.label) &&
    /answers/i.test(r.label) !== /answers/i.test(row.label) && family(r.label) === family(row.label));
}

function contentProblems(fetch: ScanFetch, row: ScanRow, cert: Certification, page: ScanPage | null): string[] {
  const needsIdentity = !isSharedDocument(row.label) && !/overview/i.test(row.label) &&
    (needsIdentityCheck(row.label) || cert.identity.test(row.label));
  const identity = needsIdentity ? new RegExp(`(?:${cert.textIdentity.source})|(?:${cert.identity.source})`, 'i') : undefined;
  const releases = syllabusVersions(cert);
  const problems = new Set(judgeDocumentContent(fetch.document, row.label, identity, releases));
  if (fetch.sha256 && fetch.sha256 === REVIEWED_SYLLABUS_COVERS[cert.slug]) {
    problems.delete(MISSING_DECLARATION.syllabusRole);
  }
  for (const label of REVIEWED_RELEASE_LABELS) {
    if (label.page === cert.slug && fetch.sha256 === label.sha256) problems.delete(releaseVersionMismatch(label.rowVersion, label.coverVersion));
  }
  if (isSharedDocument(row.label)) {

    for (const problem of judgeDocumentContent(fetch.document, row.key)) problems.delete(problem);
  }
  if (/sample[-\s_]exam/i.test(row.label)) {
    const opposite = pairedRow(page, row);
    if (opposite) {
      for (const problem of judgeSamplePair(fetch.document, opposite.title?.document)) problems.add(problem);
    } else {
      problems.add('content verification needs review: paired sample document is missing');
    }
    const isAnswer = /answers/i.test(row.label);
    const reviewed = REVIEWED_SAMPLE_PAIRS.find(({ pages, answers, questions }) => pages.includes(cert.slug) &&
      fetch.sha256 === (isAnswer ? answers : questions) &&
      opposite?.title?.sha256 === (isAnswer ? questions : answers));
    if (reviewed) {
      problems.delete(MISSING_DECLARATION.sampleSet);
      problems.delete(MISSING_DECLARATION.pairedSampleSet);
      if (reviewed.syllabusVersion && releases.includes(reviewed.syllabusVersion)) {
        problems.delete(MISSING_DECLARATION.compatibleSyllabus);
      }
    }
  }
  return [...problems];
}

function findRow(page: ScanPage, m: MaterialSpec): ScanRow | null {
  return page.rows.find((r) => r.key === m.key || r.label === m.label) ?? null;
}

function requireRow(page: ScanPage | null, m: MaterialSpec, where: string): ScanRow {
  expect(page, `page ${where} was not scanned this run, check the scan output at the start of the run`).not.toBeNull();
  if (!page!.pageOk) {
    expect(
      [],
      `page ${where} could not be loaded (${page!.pageError ?? 'unknown'}), link not verified`,
    ).toContain('page loaded');
  }
  const row = findRow(page!, m);
  if (!row) {
    expect(
      [],
      `"${m.key}" is missing from the page, see the vanished-materials guard for the page-level story`,
    ).toContain('row present');
  }
  return row!;
}

export interface PageTest {
  title: string;
  fn: () => void | Promise<void>;
}

export function pageName(slug: string): string {
  const cert = CERTIFICATIONS.find((c) => c.slug === slug);
  if (!cert) throw new Error(`pageName: unknown slug "${slug}": src/data/certifications.ts is the canon`);
  return cert.name;
}

export function pageTests(slug: string): PageTest[] {
  const cert = CERTIFICATIONS.find((c) => c.slug === slug);
  if (!cert) throw new Error(`pageTests: unknown slug "${slug}": src/data/certifications.ts is the canon`);

  if (!presentOn(slug)) return [];
  const where = certificationPath(cert);
  const materials = materialsFor(slug);
  const tests: PageTest[] = [];

  tests.push({
    title: STRUCTURE_TEST_TITLE,
    fn: async () => {
      const page = pageFor(slug);
      await attachRow(page);
      expect(page, 'page was not scanned this run').not.toBeNull();
      const problems: string[] = [];
      if (!page!.pageOk) problems.push(`page could not be loaded (${page!.pageError ?? 'unknown'})`);
      else {
        if (!page!.headingFound) problems.push('"Download Materials" heading not found');
        if (page!.rows.length === 0) problems.push('no material rows found on the page');
      }
      expect(problems, `page structure on ${where}`).toEqual([]);
    },
  });

  for (const m of materials) {
    tests.push({
      title: titleLinkTestTitle(m.key),
      fn: async () => {
        const page = pageFor(slug);
        const row = requireRow(page, m, where);
        await attachRow(row, page);
        expect(row.title, `title link of "${m.label}" was not fetched this run, check the scan output at the start of the run`).not.toBeNull();
        const t = row.title!;
        const problems: string[] = [...t.problems];
        if (t.fetched && t.problems.length === 0) {

          if (needsIdentityCheck(row.label) && !isSharedDocument(row.label) && t.filename && !cert.identity.test(t.filename)) {
            problems.push(`served file ${t.filename} does not carry the ${cert.name} identity (${cert.identity})`);
          }
          if (t.filename && t.filename !== m.baseline.filename) {

            const sibling = materials.find((o) => o.key !== m.key && o.baseline.filename === t.filename);
            problems.push(
              sibling
                ? `serves the «${sibling.key}» row's document (${t.filename}) instead of ${m.baseline.filename}, cross-linked rows, not a release`
                : `baseline drift: filename changed from ${m.baseline.filename} to ${t.filename}`,
            );
          } else if (t.sha256 && t.sha256 !== m.baseline.sha256) {
            problems.push(
              `baseline drift: content of ${t.filename} changed (size ${m.baseline.bytes} -> ${t.bytes} bytes) without a filename change`,
            );
          }
          if (t.filename && /\.(pdf|docx)$/i.test(t.filename)) problems.push(...contentProblems(t, row, cert, page));
          if (isSyllabus(row.label) && row.pdfText) {
            if (row.pdfText.startsWith('PARSE_ERROR:')) {
              problems.push(`syllabus PDF could not be parsed (${row.pdfText.slice('PARSE_ERROR:'.length).trim()})`);
            } else {
              problems.push(...judgeSyllabusText(row.pdfText, cert.textIdentity, labelVersion(row.label), labelYear(row.label), row.label));
            }
          }
        }
        expect(problems, `"${m.key}" title link on ${where}`).toEqual([]);
      },
    });

    tests.push({
      title: iconLinkTestTitle(m.key),
      fn: async () => {
        const page = pageFor(slug);
        const row = requireRow(page, m, where);
        await attachRow(row, page);
        const problems: string[] = [];
        if (row.iconHref === null) {
          if (m.baseline.iconDownloadId !== null) problems.push('icon link is missing from the row (baseline has one)');
        } else {

          expect(
            row.icon !== null || row.iconHref === row.textHref,
            `icon link of "${m.label}" was not fetched this run, check the scan output at the start of the run`,
          ).toBe(true);
          if (row.titleDownloadId && row.iconDownloadId && row.iconDownloadId !== row.titleDownloadId) {
            problems.push(
              `icon download_id=${row.iconDownloadId} does not match the title download_id=${row.titleDownloadId}`,
            );
          }
          if (row.icon) {
            problems.push(...row.icon.problems);
            if (row.icon.filename && /\.(pdf|docx)$/i.test(row.icon.filename) && row.icon.problems.length === 0) {
              problems.push(...contentProblems(row.icon, row, cert, page));
            }
            if (row.icon.fetched && row.icon.problems.length === 0) {

              if (row.title?.sha256 && row.icon.sha256 && row.icon.sha256 !== row.title.sha256) {
                problems.push(`icon downloads ${row.icon.filename} but title downloads ${row.title.filename}`);
              }
            }
          }

        }
        expect(problems, `"${m.key}" icon link on ${where}`).toEqual([]);
      },
    });
  }

  tests.push({
    title: UNEXPECTED_TEST_TITLE,
    fn: async () => {
      const page = pageFor(slug);
      await attachRow(page);
      expect(page, 'page was not scanned this run').not.toBeNull();
      if (!page!.pageOk) expect([], `page could not be loaded (${page!.pageError ?? 'unknown'})`).toContain('page loaded');
      const known = new Set(materials.flatMap((m) => [m.key, m.label]));
      const unexpected = page!.rows.filter((r) => !known.has(r.key) && !known.has(r.label)).map((r) => r.label);
      expect(
        unexpected.map((l) => `"${l}": new material not in baseline (deliberate update needed)`),
        `unexpected materials on ${where}`,
      ).toEqual([]);
    },
  });

  tests.push({
    title: VANISHED_TEST_TITLE,
    fn: async () => {
      const page = pageFor(slug);
      await attachRow(page);
      expect(page, 'page was not scanned this run').not.toBeNull();
      if (!page!.pageOk) expect([], `page could not be loaded (${page!.pageError ?? 'unknown'})`).toContain('page loaded');
      const vanished = materials.filter((m) => !findRow(page!, m)).map((m) => m.label);
      expect(
        vanished.map((l) => `"${l}": material removed from page (still in baseline)`),
        `vanished materials on ${where}`,
      ).toEqual([]);
    },
  });

  tests.push({
    title: DUPLICATE_TARGET_TEST_TITLE,
    fn: async () => {

      const page = pageFor(slug);
      await attachRow(page);
      expect(page, 'page was not scanned this run').not.toBeNull();
      if (!page!.pageOk) expect([], `page could not be loaded (${page!.pageError ?? 'unknown'})`).toContain('page loaded');
      const byTarget = new Map<string, string[]>();
      for (const r of page!.rows) {
        const target = r.titleDownloadId ? `download_id=${r.titleDownloadId}` : r.textHref;
        if (!byTarget.has(target)) byTarget.set(target, []);
        byTarget.get(target)!.push(r.label);
      }
      const problems = [...byTarget.entries()]
        .filter(([, labels]) => labels.length > 1)
        .map(
          ([target, labels]) =>
            `${labels.map((l) => `"${l}"`).join(' and ')} share the same ${target}, cross-linked rows cannot both serve their promised documents`,
        );
      expect(problems, `duplicate download targets on ${where}`).toEqual([]);
    },
  });

  if (!cert.legacy) {
    tests.push({
      title: ACCREDITATION_TEST_TITLE,
      fn: async () => {

        const page = pageFor(slug);
        await attachRow(page);
        expect(page, 'page was not scanned this run').not.toBeNull();
        if (!page!.pageOk) expect([], `page could not be loaded (${page!.pageError ?? 'unknown'})`).toContain('page loaded');
        const offered = page!.rows.some((r) => /accredit/i.test(r.label));
        expect(offered ? [] : ['no Accreditation Guidelines row in «Download Materials»'], `Accreditation Guidelines on ${where}`).toEqual([]);
      },
    });
  }

  return withKnownIssues(slug, tests);
}

function withKnownIssues(page: string, tests: PageTest[]): PageTest[] {
  return tests.map(({ title, fn }) => ({
    title,
    fn: async () => {
      markKnownIssue(page, title);
      await fn();
    },
  }));
}

export function sharedDocumentTests(): PageTest[] {
  return withKnownIssues('shared-documents', [...sharedDocuments()].map(([key, linkers]) => ({
    title: sharedContentTestTitle(key),
    fn: async () => {
      const scan = loadScan();
      expect(scan, 'no scan this run').not.toBeNull();

      const files = new Map<string, { fetch: ScanFetch; links: string[] }>();
      for (const cert of linkers) {
        const row = scan!.pages[cert.slug]?.rows.find((r) => r.key === key);

        if (!row) continue;
        for (const [link, f] of [['title', row.title], ['icon', row.icon]] as const) {
          if (!f?.fetched || f.problems.length || !f.sha256 || !/\.(pdf|docx)$/i.test(f.filename ?? '')) continue;
          if (!files.has(f.sha256)) files.set(f.sha256, { fetch: f, links: [] });
          files.get(f.sha256)!.links.push(link === 'title' ? cert.name : `${cert.name} (icon)`);
        }
      }
      const evidence = [...files.values()].map(({ fetch, links }) => ({ filename: fetch.filename, sha256: fetch.sha256, linkedFrom: links }));
      await test.info().attach('shared-document', { body: JSON.stringify(evidence, null, 2), contentType: 'application/json' });
      expect(files.size, `no page served a readable copy of «${key}» this run; the pages' own link tests say why`).toBeGreaterThan(0);
      const problems = [...files.values()]
        .sort((a, b) => (a.fetch.filename ?? '').localeCompare(b.fetch.filename ?? ''))
        .flatMap(({ fetch }) => judgeDocumentContent(fetch.document, key).map((p) => `${fetch.filename}: ${p}`));
      expect(problems, `content of the shared «${key}» document`).toEqual([]);
    },
  })));
}
