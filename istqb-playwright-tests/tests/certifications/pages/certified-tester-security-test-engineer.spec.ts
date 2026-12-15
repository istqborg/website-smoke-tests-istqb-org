import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-security-test-engineer'), () => {
  for (const t of pageTests('certified-tester-security-test-engineer')) test(t.title, t.fn);
});
