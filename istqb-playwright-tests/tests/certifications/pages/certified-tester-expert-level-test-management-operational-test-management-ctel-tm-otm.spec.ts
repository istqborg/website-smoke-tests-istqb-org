import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-expert-level-test-management-operational-test-management-ctel-tm-otm'), () => {
  for (const t of pageTests('certified-tester-expert-level-test-management-operational-test-management-ctel-tm-otm')) test(t.title, t.fn);
});
