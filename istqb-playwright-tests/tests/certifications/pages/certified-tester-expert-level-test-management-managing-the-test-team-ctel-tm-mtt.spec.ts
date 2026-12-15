import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-expert-level-test-management-managing-the-test-team-ctel-tm-mtt'), () => {
  for (const t of pageTests('certified-tester-expert-level-test-management-managing-the-test-team-ctel-tm-mtt')) test(t.title, t.fn);
});
