import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-digital-accessibility-testing'), () => {
  for (const t of pageTests('certified-tester-digital-accessibility-testing')) test(t.title, t.fn);
});
