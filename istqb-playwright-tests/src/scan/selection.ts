import { certificationsOnTarget, type Certification } from '../data/certifications';
import { materialsFor } from '../support/materials';
import { isSharedDocument } from '../support/documents';

export type TestKind = 'title-link' | 'icon-link' | 'structure' | 'unexpected' | 'vanished' | 'duplicate-target' | 'accreditation' | 'shared-content';

export interface PlannedTest {
  cert: Certification;
  kind: TestKind;

  rowKey: string | null;

  testTitle: string;
  file: string;

  describe?: string;

  reads?: Array<{ cert: Certification; rowKey: string }>;
}

export function specFileFor(slug: string): string {
  return `certifications/pages/${slug}.spec.ts`;
}

export function titleLinkTestTitle(key: string): string {
  return `«${key}» title link serves the promised document`;
}
export function iconLinkTestTitle(key: string): string {
  return `«${key}» icon link serves the same document`;
}
export const STRUCTURE_TEST_TITLE = 'Download Materials section is present and well-formed';
export const UNEXPECTED_TEST_TITLE = 'no unexpected materials on the page';
export const VANISHED_TEST_TITLE = 'no materials vanished from the page';
export const DUPLICATE_TARGET_TEST_TITLE = 'no two material rows share a download target';
export const ACCREDITATION_TEST_TITLE = 'page offers Accreditation Guidelines';
export const SHARED_DOCUMENTS_SPEC = 'certifications/shared-documents.spec.ts';
export const SHARED_DOCUMENTS_DESCRIBE = 'shared documents';
export function sharedContentTestTitle(key: string): string {
  return `«${key}» content is correct`;
}

export function sharedDocuments(): Map<string, Certification[]> {
  const out = new Map<string, Certification[]>();
  for (const cert of certificationsOnTarget()) {
    for (const m of materialsFor(cert.slug)) {
      if (!isSharedDocument(m.label)) continue;
      if (!out.has(m.key)) out.set(m.key, []);
      out.get(m.key)!.push(cert);
    }
  }
  return new Map([...out.entries()].sort(([a], [b]) => a.localeCompare(b)));
}

export function plannedTests(): PlannedTest[] {
  const out: PlannedTest[] = [];
  for (const cert of certificationsOnTarget()) {
    const file = specFileFor(cert.slug);
    const push = (kind: TestKind, key: string | null, testTitle: string): void => {
      out.push({ cert, kind, rowKey: key, testTitle, file });
    };
    push('structure', null, STRUCTURE_TEST_TITLE);
    for (const m of materialsFor(cert.slug)) {
      push('title-link', m.key, titleLinkTestTitle(m.key));
      push('icon-link', m.key, iconLinkTestTitle(m.key));
    }
    push('unexpected', null, UNEXPECTED_TEST_TITLE);
    push('vanished', null, VANISHED_TEST_TITLE);

    push('duplicate-target', null, DUPLICATE_TARGET_TEST_TITLE);

    if (!cert.legacy) push('accreditation', null, ACCREDITATION_TEST_TITLE);
  }
  for (const [key, linkers] of sharedDocuments()) {
    out.push({
      cert: linkers[0]!, kind: 'shared-content', rowKey: key, testTitle: sharedContentTestTitle(key),
      file: SHARED_DOCUMENTS_SPEC, describe: SHARED_DOCUMENTS_DESCRIBE,
      reads: linkers.map((cert) => ({ cert, rowKey: key })),
    });
  }
  return out;
}

export function scanPlan(selected: PlannedTest[]): Map<string, { cert: Certification; rowKeys: Set<string> | 'all' }> {
  const plan = new Map<string, { cert: Certification; rowKeys: Set<string> | 'all' }>();
  const entryFor = (cert: Certification) => {
    let entry = plan.get(cert.slug);
    if (!entry) {
      entry = { cert, rowKeys: new Set<string>() };
      plan.set(cert.slug, entry);
    }
    return entry;
  };
  for (const t of selected) {
    if (t.reads) {

      for (const r of t.reads) {
        const entry = entryFor(r.cert);
        if (entry.rowKeys !== 'all') entry.rowKeys.add(r.rowKey);
      }
      continue;
    }
    const entry = entryFor(t.cert);

    if (t.kind === 'unexpected' || t.kind === 'vanished' || t.kind === 'structure') {
      entry.rowKeys = 'all';
    } else if (entry.rowKeys !== 'all' && t.rowKey) {
      entry.rowKeys.add(t.rowKey);
    }
  }
  return plan;
}
