import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-security-test-analyst'), () => {
  for (const t of pageTests('certified-tester-security-test-analyst')) test(t.title, t.fn);
});
