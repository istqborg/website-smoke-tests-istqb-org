import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-usability-testing-ct-ut-v1-retiring'), () => {
  for (const t of pageTests('certified-tester-usability-testing-ct-ut-v1-retiring')) test(t.title, t.fn);
});
