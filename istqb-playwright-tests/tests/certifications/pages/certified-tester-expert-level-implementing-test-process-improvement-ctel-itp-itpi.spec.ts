import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-expert-level-implementing-test-process-improvement-ctel-itp-itpi'), () => {
  for (const t of pageTests('certified-tester-expert-level-implementing-test-process-improvement-ctel-itp-itpi')) test(t.title, t.fn);
});
