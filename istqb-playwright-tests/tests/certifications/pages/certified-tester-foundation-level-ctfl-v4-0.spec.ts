import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-foundation-level-ctfl-v4-0'), () => {
  for (const t of pageTests('certified-tester-foundation-level-ctfl-v4-0')) test(t.title, t.fn);
});
