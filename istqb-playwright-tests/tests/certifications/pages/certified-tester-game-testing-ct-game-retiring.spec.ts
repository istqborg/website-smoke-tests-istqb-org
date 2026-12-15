import { test } from '../../../src/fixtures/test-fixtures';
import { pageName, pageTests } from '../../../src/support/certification-suite';

test.describe(pageName('certified-tester-game-testing-ct-game-retiring'), () => {
  for (const t of pageTests('certified-tester-game-testing-ct-game-retiring')) test(t.title, t.fn);
});
