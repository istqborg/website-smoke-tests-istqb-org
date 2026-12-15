import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-foundation-level-agile-tester-ctfl-at'), () => {
  for (const t of pageTests('certified-tester-foundation-level-agile-tester-ctfl-at')) test(t.title, t.fn);
});
