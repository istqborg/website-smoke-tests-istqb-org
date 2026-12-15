import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-advanced-level-agile-technical-tester-ctal-att'), () => {
  for (const t of pageTests('certified-tester-advanced-level-agile-technical-tester-ctal-att')) test(t.title, t.fn);
});
