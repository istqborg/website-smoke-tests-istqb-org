import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-ai-testing-ct-ai-retiring'), () => {
  for (const t of pageTests('certified-tester-ai-testing-ct-ai-retiring')) test(t.title, t.fn);
});
