import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-expert-level-assessing-test-processes-ctel-itp-atp'), () => {
  for (const t of pageTests('certified-tester-expert-level-assessing-test-processes-ctel-itp-atp')) test(t.title, t.fn);
});
