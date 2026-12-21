/**
 * Which part of the suite runs, selected with TEST_SCOPE:
 *
 * - full (default): every test; each document offered on the pages is downloaded.
 * - no-documents: every page is opened, but no document is downloaded. The tests that need
 *   the files (title link, icon link, shared document content) are left out.
 * - site-health: only tests/site-health/, no certification page is scanned.
 */
export const TEST_SCOPES = ['full', 'no-documents', 'site-health'] as const;
export type TestScope = (typeof TEST_SCOPES)[number];

export function testScope(): TestScope {
  const value = process.env.TEST_SCOPE?.trim() || 'full';
  const scope = TEST_SCOPES.find((s) => s === value);
  if (!scope) throw new Error(`Unknown TEST_SCOPE "${value}", use one of: ${TEST_SCOPES.join(', ')}`);
  return scope;
}

/** Titles of the tests that read downloaded files, as produced in src/scan/selection.ts. */
export const DOCUMENT_TESTS = /» (title link serves the promised document|icon link serves the same document|content is correct)$/;
