import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-advanced-level-agile-tester-ctal-at'), () => {
  for (const t of pageTests('certified-tester-advanced-level-agile-tester-ctal-at')) test(t.title, t.fn);
});
