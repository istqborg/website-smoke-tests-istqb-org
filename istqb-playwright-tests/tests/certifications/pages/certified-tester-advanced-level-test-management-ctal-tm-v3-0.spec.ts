import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-advanced-level-test-management-ctal-tm-v3-0'), () => {
  for (const t of pageTests('certified-tester-advanced-level-test-management-ctal-tm-v3-0')) test(t.title, t.fn);
});
