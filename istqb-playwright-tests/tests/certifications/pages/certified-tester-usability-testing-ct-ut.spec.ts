import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-usability-testing-ct-ut'), () => {
  for (const t of pageTests('certified-tester-usability-testing-ct-ut')) test(t.title, t.fn);
});
