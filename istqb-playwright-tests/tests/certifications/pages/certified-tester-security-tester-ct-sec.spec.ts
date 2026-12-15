import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-security-tester-ct-sec'), () => {
  for (const t of pageTests('certified-tester-security-tester-ct-sec')) test(t.title, t.fn);
});
