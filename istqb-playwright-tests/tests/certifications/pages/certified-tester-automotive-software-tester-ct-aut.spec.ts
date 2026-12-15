import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-automotive-software-tester-ct-aut'), () => {
  for (const t of pageTests('certified-tester-automotive-software-tester-ct-aut')) test(t.title, t.fn);
});
