# ISTQB.org Smoke Tests with Performance Comparison

Cypress-based end-to-end smoke tests for ISTQB.org with performance comparison between staging and production environments, plus a separate Playwright suite that checks every certification page and the documents it offers ([`istqb-playwright-tests/`](istqb-playwright-tests/)).

> [!WARNING]
> **This repository is intentionally public. Do not change its visibility to private.**
>
> - Public repositories get GitHub-hosted Actions runners for free. In a private repository every run would be billed against the `istqborg` organization's shared Actions minutes. The Cypress runs alone take about 13 billable minutes each and run every day and on every pull request, with the Playwright runs on top. Using up that pool could stop Actions in all private `istqborg` repositories.
> - Because the repository is public, never commit credentials, tokens or other confidential data. Keep them in GitHub Actions secrets, such as `CYPRESS_RECORD_KEY` and `SLACK_WEBHOOK_URL`.

## Features

- ✅ Automated smoke tests for critical user journeys
- 📊 Performance measurement and comparison
- 🔄 Dual environment testing (Staging & Production)
- 📈 Automated performance reports
- 🤖 GitHub Actions CI/CD integration
- 📝 PDF validation for downloadable content

## Environments

- **Staging**: `https://istqbdev.cloud`
- **Production**: `https://istqb.org`

## Test Coverage

The staging and production specs run the same scenarios:

1. **Certification journey with performance measurement**
   - Landing page loads and the "Work With Us And Get Involved" section is reached after scrolling down
   - Navigation to the Certifications page (CTFL v4.0 listed)
   - CTFL (Certified Tester Foundation Level) v4.0 details page
   - PDF syllabus download and validation (HTTP 200, `application/pdf`, `%PDF` header, >10 KB)
   - Page load performance metrics for the landing, Certifications and CTFL pages
2. **Member Boards**: `/member-boards/` lists "Polish Quality Board" (scrolled into view)
3. **Training Providers**: searching for "AmberTeam Testing Sp.z.o.o." shows the provider with e-mail `akademia@amberteam.pl`
4. **Exam Providers**: searching for "Polish Quality Board" and opening "More Information" shows "Web Site: https://pqb.org.pl"
5. **Personas**: the "ISTQB® Personas" section on the landing page opens Anya (Test Manager) at `/persona-anya/`, which shows her image, her description and the "Empowering Team Members" label button below it
6. **Find a Partner**: `/partner-program/find-a-partner/` loads more than 200 partner tiles
7. **Academia Papers**: `/academia-papers-and-publications/` offers the "Boundary Value Analysis According to the ISTQB® Foundation Level Syllabus" white paper, whose PDF is downloadable and valid (HTTP 200, `application/pdf`, `%PDF` header, >10 KB)
8. **Recognition Program**: `/recognition-program/` lists more than 1 institution (`#board-institutions`) and more than 5 individuals (`#board-individuals`)
9. **Help Center**: searching for "How do I get a copy of my certificate (because I have lost it)?" on `/help/` suggests the "ISTQB® Certificates" page (`/help/certifications-2/`), where the question expands to the answer "ISTQB® does NOT issue certificates. Please contact the Member Board or Exam Provider..."

Only scenario 1 records performance metrics; scenarios 2-9 are functional checks.

### Known Issues

- **Recognition Program fails on staging**: `https://istqbdev.cloud/recognition-program/` still uses the old layout without the `#board-institutions` / `#board-individuals` sections, so scenario 8 fails there. Production already has the new layout and passes. The test is intentionally strict and will pass on staging once the page is synced with production.

## Certification Pages Tests (Playwright)

[`istqb-playwright-tests/`](istqb-playwright-tests/) is a separate Playwright + TypeScript project (own `package.json`, Node.js 22.19+). It opens every certification page under `/certifications/`, downloads each document in "Download Materials" once and checks ~660 test cases: links serve the promised file (compared with a recorded baseline), document content (version, sample set, questions/answers, unresolved fields), the certification list against the site index and sitemap, and site health checks. The full specification is in [`istqb-playwright-tests/tests.md`](istqb-playwright-tests/tests.md).

```bash
cd istqb-playwright-tests
npm ci
npx playwright install chromium
npm test            # production, https://istqb.org
npm run test:dev    # staging, https://staging.istqbdev.cloud
npm run test:no-documents  # all pages, no document downloads
npm run test:site-health   # site health checks only
```

- Runs in its own workflow, [`playwright.yml`](.github/workflows/playwright.yml), see [Schedule](#schedule). `TEST_SCOPE` selects how much is checked:
  - `full` (default): everything, including a download of every document (~230 per environment).
  - `no-documents`: every page is opened and its list of materials, the certification list and site health are checked, but nothing is downloaded (190 of the 657 production tests).
  - `site-health`: only the 9 site health checks.
- Every run except pull request runs sends a Slack summary per environment through `SLACK_WEBHOOK_URL`. It lists by name every new failure, skipped test (with the reason), known issue and flaky test, and compares the run with the previous one of the same scope on `main`: tests that changed status, disappeared or are new. A run with skipped tests is marked with a warning, because those checks did not happen.
- Problems already reported on the site are listed in `src/data/known-issues.ts` with their GitHub issue; those tests are expected to fail, so the run is red only for new problems.
- After a deliberate document update on the site, accept it with `npm run baseline:update -- --page <slug>` (see `tests.md`, "Maintenance in this repository").

## Installation

```bash
npm install
```

## Running Tests Locally

### Run All Tests (Staging + Production + Comparison)
```bash
npm test
```

### Run Individual Test Suites
```bash
# Staging environment only
npm run test:staging

# Production environment only
npm run test:production

# Performance comparison only (requires previous test results)
npm run test:compare

# Original smoke test (staging only, no performance tracking)
npm run test:original
```

### Interactive Mode
```bash
# Open Cypress Test Runner
npm run cy:open

# Open with staging environment
npm run cy:open:staging

# Open with production environment
npm run cy:open:production
```

## Performance Metrics

The tests measure the following metrics for each page:
- **LCP (Largest Contentful Paint)**: How long the main content takes to load (target: <2500ms)
- **FCP (First Contentful Paint)**: When the first text/image appears (target: <1800ms)
- **TTFB (Time to First Byte)**: Server response speed (target: <800ms)
- **Total Load Time**: Complete page load duration
- **DOM Content Loaded**: Time until DOM is fully parsed
- **Load Complete**: Time until all resources are loaded
- **DNS Lookup Time**: DNS resolution duration
- **TCP Connection Time**: TCP handshake duration
- **Request/Response Time**: Server response times

## Performance Reports

After running tests, performance reports are generated in `cypress/results/`:
- `performance-staging.json` - Raw staging metrics
- `performance-production.json` - Raw production metrics
- `performance-comparison.json` - Comparison data
- `PERFORMANCE_REPORT.md` - Human-readable markdown report
- `SLACK_BLOCKS.json` - Slack Block Kit payload for notifications

Historical data is stored in `.performance-history/` and committed back to the repo after each run (rolling 21-day window, older data is deleted).

### Sample Report Format

```
Metric              Stg(now)  Stg(hist)  Prod(now)  Prod(hist)  Diff
────────────────────────────────────────────────────────────────────
LCP (<2500ms)       1840      1920       1650       1700        ✅
FCP (<1800ms)       950       1020       820        880         ✅
TTFB (<800ms)       320       290        210        240         ✅
Total Load Time     2132      1980       1776       1820        -356ms
DOM Content Loaded  2132      1950       1244       1300
Load Complete       2132      1980       1776       1820

Sample Size         3 x       18 x       3 x        18 x
```

## GitHub Actions Workflow

There are two test workflows: `cypress.yml` (smoke and performance tests, described below) and `playwright.yml` (certification pages, see [Certification Pages Tests](#certification-pages-tests-playwright)). A third, `rerun-unreachable.yml`, re-runs a run of either once when the site was not reachable from a runner (see [Site Not Reachable From a Runner](#site-not-reachable-from-a-runner)).

### Schedule

| When | Cypress | Playwright |
| --- | --- | --- |
| Every morning, 05:17 UTC | staging and production | |
| Every evening, 18:17 UTC | | both environments, `no-documents` |
| Saturday, 09:17 UTC | | both environments, `full` |
| Every pull request | staging and production | both environments, `full` |
| Push to `main` | staging and production | both environments, `no-documents` |
| Manually (Actions tab) | `both`, `production` or `staging` | `production`, `staging` or `both`, and `full`, `no-documents` or `site-health` |

GitHub can start scheduled runs late. The performance history commits that the workflow pushes to `main` do not start new runs.

The Cypress pipeline runs automatically on:
- Push to `main` branch
- Pull requests
- Every morning (05:17 UTC)
- Manual workflow dispatch, for one environment or both (the performance comparison and its Slack message need both)

### Workflow Jobs

1. **staging-tests**: Runs tests against staging environment
2. **production-tests**: Runs tests against production environment
3. **performance-comparison**: Generates comparison report, posts to PR, and sends Slack notification

### Slack Notifications

The workflow sends performance test results to Slack with:
- Test status (success/failure)
- Repository and branch information
- Link to workflow run and artifacts
- Performance report availability

**Setup:**
1. Create a Slack Incoming Webhook:
   - Go to https://api.slack.com/apps
   - Create new app → "From scratch"
   - Enable "Incoming Webhooks"
   - Add webhook to your workspace
   - Copy the webhook URL
2. Add webhook URL to repository secrets:
   - Go to repository Settings → Secrets and variables → Actions
   - Create new secret: `SLACK_WEBHOOK_URL`
   - Paste your webhook URL
3. The workflow will automatically send notifications on every run

## Project Structure

```
.
├── cypress/
│   ├── e2e/
│   │   ├── istqb-org-smoke-tests.cy.js      # Original smoke test
│   │   ├── staging-smoke-tests.cy.js         # Staging with performance
│   │   ├── production-smoke-tests.cy.js      # Production with performance
│   │   └── performance-comparison.cy.js      # Comparison report generator
│   ├── support/
│   │   ├── commands.js                       # Custom Cypress commands
│   │   ├── e2e.js                           # Global config & PerformanceObserver setup
│   │   ├── pdfUtils.js                      # PDF validation utilities
│   │   └── performanceUtils.js              # Performance measurement utilities
│   └── results/                             # Generated performance reports (gitignored)
├── .performance-history/                    # Historical performance data (committed)
├── scripts/
│   ├── check-site-reachable.sh              # Fails fast when a runner cannot connect to the site
│   └── cleanup-performance-history.js       # Keeps last 21 days, deletes older data
├── .github/
│   └── workflows/
│       ├── cypress.yml                      # CI/CD pipeline (Cypress)
│       └── playwright.yml                   # Certification pages tests (Playwright)
├── istqb-playwright-tests/                  # Playwright project (own package.json, see tests.md)
├── cypress.config.js                        # Cypress configuration
└── package.json                             # Project dependencies and scripts
```

## Configuration

### Cypress Config ([`cypress.config.js`](cypress.config.js))

```javascript
module.exports = {
  projectId: "ed878t",
  e2e: {
    baseUrl: 'https://istqb.org',
    chromeWebSecurity: false,  // Allow cross-origin navigation
    pageLoadTimeout: 40000,
    allowCypressEnv: false,    // Use cy.env() instead of Cypress.env()
    env: {
      stagingUrl: 'https://istqbdev.cloud',
      productionUrl: 'https://istqb.org'
    }
  }
}
```

### Environment Variables

Set `testEnv` to switch between environments:
```bash
cypress run --env testEnv=staging
cypress run --env testEnv=production
```

## Error Handling

The tests automatically suppress known third-party errors:
- Cross-origin script errors
- ResponsiveVoice TTS API issues
- Google Analytics postMessage errors
- Network errors from external widgets

Any other uncaught JavaScript error on a page fails the test.

Pages that render their content client-side (Training Providers, Exam Providers) are tested by waiting for their API responses (`/wp-json/istqb/v1/training-providers`, `/wp-json/istqb/v1/exam-providers`) with a 30 s timeout, as the providers list is large.

## Requirements

- Node.js 24+
- Cypress 15.13.0+

## Troubleshooting

### Cross-Origin Errors
If you encounter cross-origin errors, ensure `chromeWebSecurity: false` is set in [`cypress.config.js`](cypress.config.js).

### Performance Data Not Found
Run staging and production tests before running the comparison:
```bash
npm run test:staging
npm run test:production
npm run test:compare
```

### Local Runs Modify Performance History
Running the staging or production specs locally appends metrics to `.performance-history/`. Discard them before committing, so local timings don't skew the CI averages:
```bash
git restore .performance-history/
```

### Site Not Reachable From a Runner
Before the tests both workflows check that the site answers ([`scripts/check-site-reachable.sh`](scripts/check-site-reachable.sh), three attempts, about a minute at most). "Site not reachable" means that this runner could not connect at all and no test ran; it says nothing about the pages. When other runs of the same workflow reached the site, the server or its firewall probably drops connections from some GitHub addresses: give the IP address and time from the error message to the site's administrators. Every check logs the runner's IP address, also when it succeeds, so the addresses that connect can be compared with those that do not.

A re-run gets a new runner, usually with another address, so this happens automatically: when a run of either workflow fails, [`rerun-unreachable.yml`](.github/workflows/rerun-unreachable.yml) checks its jobs ([`scripts/rerun-unreachable.mjs`](scripts/rerun-unreachable.mjs)). If every failed job failed at "Check that the site is reachable", it re-runs the failed jobs once (only the first attempt is re-run, never a re-run). If any job failed for another reason, such as a failing test, nothing is re-run. Re-running failed jobs also re-runs the jobs that depend on them, so for Cypress the Performance Comparison runs again and Slack gets a second message for the same run; the Playwright message of the first attempt says that a re-run follows. If the re-run fails again, use "Re-run failed jobs" by hand. To check the decision for a past run: Actions → "Re-run When the Site Is Not Reachable" → Run workflow, with the run ID from its URL (`dry run` only reports it). Locally: `GITHUB_REPOSITORY=istqborg/website-smoke-tests-istqb-org DRY_RUN=1 node scripts/rerun-unreachable.mjs <run id>` (`ATTEMPT=1` judges the first attempt of a run that was re-run since).

### GitHub Actions Failures
Check that the `CYPRESS_RECORD_KEY` secret is properly configured in your repository settings.

## Contributing

1. Create a feature branch
2. Make your changes
3. Run tests locally: `npm test`
4. Submit a pull request

The CI pipeline will automatically run tests and post performance comparison results to your PR.

## License

Private project - All rights reserved.