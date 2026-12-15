import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-advanced-level-test-analyst-retiring'), () => {
  for (const t of pageTests('certified-tester-advanced-level-test-analyst-retiring')) test(t.title, t.fn);
});
