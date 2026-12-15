import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-quality-in-devops-ct-qdo'), () => {
  for (const t of pageTests('certified-tester-quality-in-devops-ct-qdo')) test(t.title, t.fn);
});
