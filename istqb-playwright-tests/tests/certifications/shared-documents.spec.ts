import { test } from '../../src/fixtures/test-fixtures';
import { sharedDocumentTests } from '../../src/support/certification-suite';
import { SHARED_DOCUMENTS_DESCRIBE } from '../../src/scan/selection';

test.describe(SHARED_DOCUMENTS_DESCRIBE, () => {
  for (const t of sharedDocumentTests()) test(t.title, t.fn);
});
