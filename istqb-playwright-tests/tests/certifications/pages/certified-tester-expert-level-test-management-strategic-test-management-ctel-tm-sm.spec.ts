import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-expert-level-test-management-strategic-test-management-ctel-tm-sm'), () => {
  for (const t of pageTests('certified-tester-expert-level-test-management-strategic-test-management-ctel-tm-sm')) test(t.title, t.fn);
});
