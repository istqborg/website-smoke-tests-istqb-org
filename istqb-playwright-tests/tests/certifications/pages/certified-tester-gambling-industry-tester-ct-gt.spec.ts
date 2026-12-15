import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-gambling-industry-tester-ct-gt'), () => {
  for (const t of pageTests('certified-tester-gambling-industry-tester-ct-gt')) test(t.title, t.fn);
});
