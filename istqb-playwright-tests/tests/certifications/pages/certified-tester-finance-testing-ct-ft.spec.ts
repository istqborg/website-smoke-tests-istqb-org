import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-finance-testing-ct-ft'), () => {
  for (const t of pageTests('certified-tester-finance-testing-ct-ft')) test(t.title, t.fn);
});
