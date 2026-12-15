import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-mobile-application-testing-ct-mat'), () => {
  for (const t of pageTests('certified-tester-mobile-application-testing-ct-mat')) test(t.title, t.fn);
});
