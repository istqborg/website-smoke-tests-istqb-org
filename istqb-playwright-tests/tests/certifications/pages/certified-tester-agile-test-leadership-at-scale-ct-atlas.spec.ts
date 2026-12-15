import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-agile-test-leadership-at-scale-ct-atlas'), () => {
  for (const t of pageTests('certified-tester-agile-test-leadership-at-scale-ct-atlas')) test(t.title, t.fn);
});
