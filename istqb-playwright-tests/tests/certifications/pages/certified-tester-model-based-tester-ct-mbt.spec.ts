import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-model-based-tester-ct-mbt'), () => {
  for (const t of pageTests('certified-tester-model-based-tester-ct-mbt')) test(t.title, t.fn);
});
