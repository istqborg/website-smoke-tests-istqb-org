import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-test-automation-strategy-ct-tas'), () => {
  for (const t of pageTests('certified-tester-test-automation-strategy-ct-tas')) test(t.title, t.fn);
});
