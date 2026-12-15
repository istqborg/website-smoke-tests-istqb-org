import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-performance-testing-ct-pt'), () => {
  for (const t of pageTests('certified-tester-performance-testing-ct-pt')) test(t.title, t.fn);
});
