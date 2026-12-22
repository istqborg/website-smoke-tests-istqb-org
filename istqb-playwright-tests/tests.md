# ISTQB certification pages: test specification

## Running the package

This package is a standalone Playwright project that checks the ISTQB website: the certification pages under /certifications/ and the documents they offer, plus a set of site health checks. It runs in GitHub Actions (`.github/workflows/playwright.yml`), see "Maintenance in this repository" below.

Requirements: Node.js 22.19 or newer, network access to the site under test.

1. Install dependencies: `npm install`
2. Install the browser: `npx playwright install chromium`
3. Run against production (https://istqb.org): `npm test`
4. Run against the staging site (https://staging.istqbdev.cloud, which must be reachable): `npm run test:dev`. The script sets `TARGET_ENV=dev`, which works in a Unix shell; on Windows set the variable with `cross-env` or in your shell before running `npx playwright test`.
5. To point either run at another address, set `BASE_URL`, for example `BASE_URL=https://example.org npm test`. The address changes where requests go; the set of expected documents still comes from the production or development target that is selected.

Outputs:

- `playwright-report/`: the HTML report (open it with `npx playwright show-report`).
- `.scan/scan.json`: the stored result of the page and download scan that the per-page tests read (page snapshots are kept in `.scan/html/`).

`npm run typecheck` type-checks the project.

## Maintenance in this repository

- **CI.** `.github/workflows/playwright.yml` runs on both sites: every evening at 18:17 UTC and after every push to `main` without downloading documents (`TEST_SCOPE=no-documents`), every Saturday at 09:17 UTC in full, in full on every pull request, and on demand: Actions › "Playwright Certification Pages Tests" › Run workflow, then choose `production`, `staging` or `both`, and `full`, `no-documents` or `site-health`. The HTML report, `results.json` and `.scan/scan.json` are kept as run artifacts for 14 days. Every run except pull request runs posts a summary to Slack (one message per environment, success or failure). It lists every new failure, skipped test (with the reason), flaky test and known issue by name, plus the differences from the previous run of the same scope on `main` (tests that changed status, disappeared or are new) (`scripts/slack-summary.mjs`). For that comparison each run keeps its `status.json` as a separate artifact for 90 days.
- **Site not reachable.** The workflow first runs `scripts/check-site-reachable.sh`. When the runner cannot connect to the site, the run fails within about a minute without running a test, and the Slack message gives the runner's IP address. Such a run is re-run once automatically by `.github/workflows/rerun-unreachable.yml` when no job failed for another reason (see the README).
- **Scopes.** `TEST_SCOPE` (`src/env/scope.ts`) selects what runs: `full` (default) is every test. `no-documents` opens every page but downloads no document, so it leaves out the tests that need the files (TC-02, TC-03 and TC-08): 190 tests on PROD, 191 on DEV. `site-health` runs only TC-12 to TC-20 and scans no page. Locally: `npm run test:no-documents`, `npm run test:site-health`.
- **Known site issues.** Problems on the site that are tracked in a GitHub issue are listed in `src/data/known-issues.ts`. Their tests are marked as expected to fail, so the run stays green while the issue is open and only new problems turn it red. When the site is fixed the test reports "Expected to fail, but passed": remove the entry and close the issue. A new problem: open an issue, then add an entry with the page slug, the exact test title and the issue URL.
- **Accepting a deliberate change (baseline update).** When ISTQB publishes a new release of a document, TC-02, TC-04 or TC-05 report baseline drift. Run the page's spec for a fresh scan, then `npm run baseline:update -- --page <slug>` (add `TARGET_ENV=dev` for staging), check the git diff of `src/data/materials-baseline*.json` and commit it. Without `--page` all scanned pages are updated.
- **A new certification page.** Add it to `src/data/certifications.ts`, add its spec file (copy any file in `tests/certifications/pages/` and change the slug), list it under `absent` in the target where it does not exist yet, and record its baseline with `npm run baseline:update`.
- **Retries.** Page tests read the scan, so they are not retried. The site health tests make live requests and get 2 retries in CI.

## Scope

This document describes every automated test of the package: what it does, what it checks and what a failure means for a visitor or an editor of the site.

- Site under test: https://istqb.org (PROD, the default). The same tests can run against https://staging.istqbdev.cloud (DEV, staging) with `TARGET_ENV=dev`.
- Covered: (1) every certification page under /certifications/ and the documents offered in its "Download Materials" section: page structure, each document's title link and icon link, file identity and file content; (2) documents that many pages share; (3) the list of certifications against the live /certifications/ index and the sitemap; (4) site health checks (exposed files, error pages, diagnostic routes, partner sitemap, partner data API, JavaScript errors, test pages, caching).
- Not covered: whether a PDF opens in the browser tab or is forced to download, the language of document content, and anything outside the pages and URLs named here.

The inventory in the appendix comes from `npx playwright test --list`.

## Counts

Templates: 21 (TC-01 to TC-21). Concrete test cases on PROD: 657 in 39 spec files. On DEV: 662 in 39 spec files (see "Environment differences").

| Template | Test cases (PROD) |
| --- | ---: |
| TC-01 | 36 |
| TC-02 | 231 |
| TC-03 | 231 |
| TC-04 | 36 |
| TC-05 | 36 |
| TC-06 | 36 |
| TC-07 | 33 |
| TC-08 | 5 |
| TC-09 | 1 |
| TC-10 | 1 |
| TC-11 | 1 |
| TC-12 | 1 |
| TC-13 | 1 |
| TC-14 | 1 |
| TC-15 | 1 |
| TC-16 | 1 |
| TC-17 | 1 |
| TC-18 | 1 |
| TC-19 | 1 |
| TC-20 | 1 |
| TC-21 | 1 |

Per spec file:

| Spec file | Test cases |
| --- | ---: |
| tests/certifications/coverage.spec.ts | 4 |
| tests/certifications/pages/certified-tester-acceptance-testing-ct-act.spec.ts | 15 |
| tests/certifications/pages/certified-tester-acceptance-testing.spec.ts | 14 |
| tests/certifications/pages/certified-tester-advanced-level-agile-technical-tester-ctal-att.spec.ts | 19 |
| tests/certifications/pages/certified-tester-advanced-level-agile-tester-ctal-at.spec.ts | 17 |
| tests/certifications/pages/certified-tester-advanced-level-technical-test-analyst-ctal-tta.spec.ts | 21 |
| tests/certifications/pages/certified-tester-advanced-level-test-analyst.spec.ts | 21 |
| tests/certifications/pages/certified-tester-advanced-level-test-automation-engineering-ctal-tae-v2-0.spec.ts | 17 |
| tests/certifications/pages/certified-tester-advanced-level-test-management-ctal-tm-v3-0.spec.ts | 21 |
| tests/certifications/pages/certified-tester-agile-test-leadership-at-scale-ct-atlas.spec.ts | 23 |
| tests/certifications/pages/certified-tester-ai-testing-ct-ai-retiring.spec.ts | 21 |
| tests/certifications/pages/certified-tester-ai-testing-ct-ai.spec.ts | 17 |
| tests/certifications/pages/certified-tester-automotive-software-tester-ct-aut.spec.ts | 15 |
| tests/certifications/pages/certified-tester-digital-accessibility-testing.spec.ts | 19 |
| tests/certifications/pages/certified-tester-expert-level-assessing-test-processes-ctel-itp-atp.spec.ts | 17 |
| tests/certifications/pages/certified-tester-expert-level-implementing-test-process-improvement-ctel-itp-itpi.spec.ts | 17 |
| tests/certifications/pages/certified-tester-expert-level-test-management-managing-the-test-team-ctel-tm-mtt.spec.ts | 17 |
| tests/certifications/pages/certified-tester-expert-level-test-management-operational-test-management-ctel-tm-otm.spec.ts | 17 |
| tests/certifications/pages/certified-tester-expert-level-test-management-strategic-test-management-ctel-tm-sm.spec.ts | 17 |
| tests/certifications/pages/certified-tester-expert-level-test-management.spec.ts | 15 |
| tests/certifications/pages/certified-tester-finance-testing-ct-ft.spec.ts | 17 |
| tests/certifications/pages/certified-tester-foundation-level-agile-tester-ctfl-at.spec.ts | 17 |
| tests/certifications/pages/certified-tester-foundation-level-ctfl-v4-0.spec.ts | 31 |
| tests/certifications/pages/certified-tester-gambling-industry-tester-ct-gt.spec.ts | 19 |
| tests/certifications/pages/certified-tester-game-testing-ct-game-retiring.spec.ts | 18 |
| tests/certifications/pages/certified-tester-game-testing-ct-game.spec.ts | 17 |
| tests/certifications/pages/certified-tester-mobile-application-testing-ct-mat.spec.ts | 15 |
| tests/certifications/pages/certified-tester-model-based-tester-ct-mbt.spec.ts | 15 |
| tests/certifications/pages/certified-tester-performance-testing-ct-pt.spec.ts | 15 |
| tests/certifications/pages/certified-tester-quality-in-devops-ct-qdo.spec.ts | 17 |
| tests/certifications/pages/certified-tester-security-test-analyst.spec.ts | 19 |
| tests/certifications/pages/certified-tester-security-test-engineer.spec.ts | 15 |
| tests/certifications/pages/certified-tester-security-tester-ct-sec.spec.ts | 15 |
| tests/certifications/pages/certified-tester-test-automation-strategy-ct-tas.spec.ts | 17 |
| tests/certifications/pages/certified-tester-usability-testing-ct-ut-v1-retiring.spec.ts | 14 |
| tests/certifications/pages/certified-tester-usability-testing-ct-ut.spec.ts | 19 |
| tests/certifications/pages/gen-ai.spec.ts | 19 |
| tests/certifications/shared-documents.spec.ts | 5 |
| tests/site-health/site-health.spec.ts | 9 |

## How the suite works (read first)

Scan once, assert many. Before any test runs, a setup step (`src/scan/global-setup.ts`) opens each certification page once in Chromium, closes a cookie banner if one is shown, reads the "Download Materials" rows, and downloads each document link once (a plain HTTP GET, never in a browser). It stores the result in `.scan/scan.json`. The per-page tests (TC-01 to TC-08) only read that stored result and make no network requests, so the answer does not change between tests. This also keeps the number of fetches of ISTQB's public download counters low. A page that fails to open is retried once after 2 seconds.

Rows. A row is one document in "Download Materials": a label, a title link (the text) and an icon link (the textless download icon). Both links go through the WordPress Simple Download Monitor (`?sdm_process_download=1&download_id=N`) and can carry different ids, so they can point at different files. The row key is the label with version and year tokens removed (for example "ISTQB CTAL-TM Accreditation Guidelines v2.4" becomes "ISTQB CTAL-TM Accreditation Guidelines"), so a normal version bump does not change a test's name. If two labels on one page reduce to the same key, the full label is used as the key.

Baseline. `src/data/materials-baseline.json` (PROD) and `src/data/materials-baseline.dev.json` (DEV) record, per page and row label, the expected file name, SHA-256 hash, size in bytes and the title and icon download ids. It is the expected state of the site: when ISTQB deliberately publishes a new release, the baseline file has to be updated (`npm run baseline:update`, see "Maintenance in this repository"), otherwise the tests report the change.

Fetch rules. A document request is healthy only with: HTTP 200, a body of at least 4096 bytes, a file extension of .pdf, .docx or .zip, and content that starts with the matching signature (a PDF begins with "%PDF" after optional whitespace; .docx and .zip begin with "PK"). One retry after 2 seconds is made only on a network error or HTTP 5xx; a 4xx or a content problem is a result and is not retried. Each request has a 45 second limit. Playwright limits: 60 seconds per test and 10 seconds per assertion; tests are not retried by default.

Total-failure guard. If every selected page fails to load, the run aborts before any test and no results are produced, so a site outage is not reported as hundreds of separate failures.

Page extraction. A page counts as having the section when a heading containing "download materials" (any case) is visible. Rows are the anchors whose address contains `sdm_process_download`; an anchor with no text is an icon link and is paired with the next titled anchor; identical repeated rows are collapsed.

Which pages. `src/data/certifications.ts` lists 37 pages: 34 current certifications (one of them, CTAL-TA retiring, exists only on DEV) and 3 legacy or retiring pages (CT-GaMe retiring, CT-UT v1 retiring, CT-AcT legacy URL). The target files `config/targets/prod.json` and `config/targets/dev.json` map page identifiers to site paths and list pages that do not exist on a site. On PROD, the CT-AcT current spec visits /certifications/certified-tester-acceptance-testing/ and the legacy spec visits /certifications/certified-tester-acceptance-testing-ct-act/.

## Document content rules (used by TC-02, TC-03 and TC-08)

When a served file is a PDF or DOCX, its first four pages (up to 80 pages for the "Exam Structures & Rules Tables" file) are read and judged. A DOCX is read from its main document XML as one block of text. Findings, each a failed check:

1. Content unreadable or not inspected: "document content was not inspected this run" or "could not be parsed".
2. Certification identity (not for shared documents or "overview" rows; applied to syllabus, sample exam and release notes rows and to any row whose label carries the certification's code): the cover must match the certification's identity pattern (for example CTAL-TM or "Test Management"). Otherwise: "document cover does not identify the promised certification".
3. Role of a syllabus row (labels with "syllabus", not overview, release notes, accreditation, "new vs old"): the cover must say "syllabus" and must not say "accreditation" or "sample exam". Otherwise "does not identify itself as the promised syllabus", or the review alarm "syllabus role is not declared on the inspected cover".
4. Role of an accreditation row (labels with "accreditation"): the cover (or a "Doc. Name:" line on any inspected page) must name "Accreditation Guidelines". A cover saying sample exam fails, and so does a cover saying syllabus without naming the guidelines. If nothing is declared, the result is a review alarm.
5. Role of a sample exam row: Questions rows must read as questions (or practice exam), Answers rows as answers (or answer sheet), judged on the cover and page 3. An explicit contradiction fails: "does not identify itself as the promised sample exam questions/answers".
6. Sample set: the label's set letter (A to D) must equal "Sample Exam Set X" on the cover ("document is sample set B, row promises set A"). A missing set declaration is a review alarm.
7. Compatible syllabus: a sample must declare "compatible with syllabus vX.Y"; its major.minor must equal the page's syllabus release (patch differences allowed; the page's release is taken from the page's own syllabus row, and a year-style release such as 2019 is accepted where the row's version has a known year). A missing declaration is a review alarm, as is a page whose syllabus release cannot be determined; a different release fails ("sample is compatible with syllabus ...; page offers syllabus ...").
8. Release version: the version on the cover (or year release) must equal the version in the row label, ignoring trailing zeros ("row promises version X; document cover declares version Y"); a label year must equal the declared year. A missing version is a review alarm. For syllabus rows the declared year must be an accepted release of the page's syllabus.
9. Other defects: unresolved reference field ("Error! Reference source not found" or "Bookmark not defined"), a press release marked Draft, a placeholder sample-set name, a sample declaring version "Final", conflicting document versions on a sample cover.
10. Exam Structures Tables: on every inspected page of the file, the certification header must agree with the section heading (for example "CT-AI v1.0" against "CT-AI - Certified Tester").
11. Sample pairs (Questions and Answers of one family on one page): the two documents must be one pair (one questions, one answers) and declare the same set letter, otherwise "paired sample documents do not establish a questions/answers pair" or "paired sample documents declare different sets"; if the paired row is missing from the page, or its content could not be read, or a set declaration is missing, the result is a review alarm.

A finding that starts with "content verification needs review" is an uncertain finding: the required declaration was not found in the bounded inspection. It is not proof of a wrong file. A short list of exceptions in `src/data/document-policies.ts` suppresses only named missing-declaration alarms for exact file hashes on exact pages. A document accepted into the baseline can still fail these checks.

## Test templates

### TC-01 Download Materials section is present and well-formed

Test name pattern: `{page} › Download Materials section is present and well-formed`. One per page (36 on PROD).

Purpose: the certification page loads and offers a "Download Materials" section with at least one document row, the precondition for every other check on that page.

Data source: the page scan (`.scan/scan.json`, written by `src/scan/global-setup.ts`).

Steps:
1. Read the stored scan of the page.
2. Check that the page was scanned this run and loaded.
3. Check that the "Download Materials" heading was found and rows were found.

Checks:
- The page was scanned this run (otherwise the test fails with "page was not scanned this run").
- The page loaded (no load error such as a timeout, after one retry).
- A heading matching "download materials" (any case) is visible.
- At least one material row (a link to a `sdm_process_download` address with visible text) exists.

Failure means: for a visitor, the page is down, renamed, or its materials section was removed or restructured, so no documents can be downloaded from it.

### TC-02 {row} title link serves the promised document

Test name pattern: `{page} › «{row key}» title link serves the promised document`. One per row recorded in the baseline (231 on PROD).

Purpose: the row's title link delivers the document its label promises, and it is still the document the baseline recorded. Protects visitors from downloading a wrong, broken or silently replaced file.

Data source: the baseline entry for the row (`src/data/materials-baseline.json`, or `materials-baseline.dev.json` on DEV), the row as scanned (`.scan/scan.json`), and the downloaded file.

Steps:
1. Find the row in the scan by key or exact label; if it is not on the page the test fails with "missing from the page" (TC-05 reports the page-level view of the same problem).
2. Read the result of the one download of the title link; the test fails if the link was not fetched.
3. Link health: apply the fetch rules above.
4. Identity of file name (only for syllabus, sample exam and release notes rows that are not shared documents): the served file name must carry the certification's identity token (for example CTAL-?TM, CT-?AI).
5. Baseline comparison: compare the served file name with the recorded one. If different and the new name equals the recorded file name of another row on the page, report "cross-linked rows, not a release"; otherwise "baseline drift: filename changed". If the file name is the same but the SHA-256 differs, report "baseline drift: content changed without a filename change" with old and new byte sizes.
6. Content: for .pdf or .docx files apply the "Document content rules".
7. Syllabus text (rows labelled syllabus): the text of the first pages must mention the certification by name (page-specific pattern, for example "Agile Tester"). If the label carries a version, the printed text must be consistent with it: the printed "Version X" matches the label, or the label's year appears in the text, or the text shows a year-style version that contradicts the label's year, or the text shows other version numbers and none matches the label. A syllabus that prints no version at all and no matching year is not flagged on version. A PDF that cannot be parsed fails.

Checks (all must produce no problem):
- HTTP 200, size at least 4096 bytes, supported type, valid file signature.
- File name carries the certification identity (rows in step 4).
- File name equals the recorded file name; SHA-256 equals the recorded hash.
- Content rules and syllabus text rules above.
- The title link was actually fetched this run (otherwise the test fails rather than passing on no evidence).

For shared documents (see TC-08) this test keeps only what the page's own label promises (version, year); what the file says inside is judged once in TC-08.

Failure means: a visitor who clicks the title may get an error, a file of another certification, a lower or different release than the row promises, a syllabus that contradicts its label, or a file that was replaced since the baseline was recorded. If ISTQB deliberately published a newer release of the same document, the baseline is out of date and has to be updated.

### TC-03 {row} icon link serves the same document

Test name pattern: `{page} › «{row key}» icon link serves the same document`. One per baseline row (231 on PROD).

Purpose: the textless download icon of the row serves the same document as the title link. A forgotten icon id after a release serves the old file or an error.

Data source: the baseline entry for the row, the row as scanned (`.scan/scan.json`), and the downloaded icon file.

Steps:
1. Find the row in the scan (as in TC-02).
2. If the row has no icon link: pass, unless the baseline records an icon download id, in which case "icon link is missing from the row (baseline has one)".
3. If the icon address equals the title address, the icon is the title response: no extra request and nothing more to check.
4. Otherwise the icon link must have been fetched this run (a missing fetch fails rather than passes).
5. Compare the title and icon `download_id` values.
6. Apply the fetch rules to the icon download; if it is healthy and a PDF or DOCX, apply the content rules (same as TC-02 step 6).
7. If both the title and the icon downloads produced a file hash, compare the two hashes.

Checks:
- No missing icon where the baseline has one.
- Icon `download_id` equals title `download_id` (when both exist).
- Icon download is healthy (HTTP 200 and so on) and its content passes the content rules.
- Icon file hash equals title file hash ("icon downloads X but title downloads Y" otherwise).

Shared-document rows are judged on links and label promises only here, as in TC-02.

Failure means: a visitor who clicks the icon instead of the title gets a different or dead file. This is a defect on the page, not a matter of the baseline.

### TC-04 no unexpected materials on the page

Test name pattern: `{page} › no unexpected materials on the page`. One per page (36 on PROD).

Purpose: the page offers no document that the baseline does not know.

Data source: the page scan and the baseline entries of the page.

Steps: read the page's scanned rows; build the set of baseline keys and labels; list rows whose key and label are both not in that set.

Checks: the page loaded; the list of unexpected rows is empty (each is reported as `"label": new material not in baseline (deliberate update needed)`).

Failure means: a new document was added to the page, usually a new release. The baseline needs a new entry for it.

### TC-05 no materials vanished from the page

Test name pattern: `{page} › no materials vanished from the page`. One per page (36).

Purpose: every document the baseline records is still offered.

Data source: the page scan and the baseline entries of the page.

Steps: for each recorded row, look for a scanned row with the same key or exact label.

Checks: the page loaded; no recorded row is missing (reported as `"label": material removed from page (still in baseline)`).

Failure means: a document was removed from the page, or its label changed in words (a version-only change does not count). Visitors can no longer find that document.

### TC-06 no two material rows share a download target

Test name pattern: `{page} › no two material rows share a download target`. One per page (36).

Purpose: two different rows must not point at one download. If they do, they are cross-linked and at most one can serve its promised document, so the other document is unreachable from the page. This check does not read the baseline.

Data source: the page scan only; no document is fetched.

Steps: group the page's rows by title download id (or by the title address when there is no id).

Checks: the page loaded; no download target is used by more than one row.

Failure means: the page links two rows to one document, so visitors get the same file from two different rows and one promised document cannot be reached.

### TC-07 page offers Accreditation Guidelines

Test name pattern: `{page} › page offers Accreditation Guidelines`. One per current certification page (33 on PROD); not generated for the three legacy or retiring pages.

Purpose: every current certification page offers its Accreditation Guidelines, so training providers find the rules their course is accredited against.

Data source: the page scan (row labels).

Steps: read the scanned row labels.

Checks: the page loaded; at least one row label contains "accredit" (any case). Only labels are read; whether the row serves the right document is the row's own TC-02 test. This includes the CTEL-TM module pages and certifications marked as retiring that are still current.

Failure means: training providers cannot find the Accreditation Guidelines on that certification page. The remedy is to publish the guidelines on the page.

### TC-08 shared documents: {doc} content is correct

Test name pattern: `shared documents › «{doc}» content is correct`. Five cases, one per shared document family.

Purpose: a shared document is one file linked from many pages. Its content is judged once per run, so a wrong line inside the file is one failure, however many pages link it. The five families: ISTQB Exam Structures and Rules; ISTQB Exam Structures & Rules Tables; ISTQB-CTEL Exam Structure and Rules Expert Level; ISTQB-CTEL Expert_Level Rules and Recommendations Expert Level; ISTQB-EL Certification Extension Policy. A document counts as shared when its label contains "exam structure", "rules and recommendations" or "extension policy".

Data source: the page scan (`.scan/scan.json`) of every page whose baseline lists that row, and the downloaded files.

Steps:
1. For every page on the target that records that row, read its scanned title and icon downloads.
2. Keep every readable copy (fetched, no link problem, with a hash, a .pdf or .docx file name) and group the copies by content hash; remember which pages and icons link each distinct file.
3. Attach the list (file name, hash, linking pages) to the test result as evidence.
4. Judge each distinct file with the "Document content rules", using the version-free document name as the label.

Checks:
- At least one page served a readable copy this run (otherwise the test fails; the per-page TC-02 and TC-03 tests say why).
- No content finding for any distinct file; findings are prefixed with the file name. Pages linking different files under one name show up as two files here and as baseline drift on the differing page.

Failure means: a visitor on any of the linking pages receives a shared rules document with a content problem (wrong certification header, unresolved reference, wrong release), or the document cannot be read from any page. A new release of a shared file changes many pages at once.

### TC-09 live index matches the certification list

Test name pattern: `certifications coverage › live index matches the committed certification list`. One case.

Purpose: the list of certifications in `src/data/certifications.ts` is exactly what the site's /certifications/ index offers.

Data source: the live /certifications/ page and `src/data/certifications.ts` with the page mapping of the selected target (`config/targets/prod.json` or `dev.json`).

Steps:
1. GET /certifications/ on the site under test.
2. Collect every link of the form `{site origin}/certifications/{slug}/`.
3. Compute the expected list: current (not legacy) certifications present on this target, using the target's page address mapping.
4. Compare both ways.

Checks: the index answers HTTP 200; no slug on the index is missing from the list ("appeared on site"); no listed slug is missing from the index ("gone from site"). Both lists must be empty.

Failure means: a certification was added, retired or renamed on the site, so the list and the per-page tests no longer match what visitors see, or the index changed shape. Legacy pages are kept in the data on purpose and are not compared here. On a run against another environment the check uses that site's own index.

### TC-10 every current certification appears in the sitemap

Test name pattern: `certifications coverage › every current certification appears in the sitemap`. One case.

Purpose: every current certification page can be found by search engines through `page-sitemap.xml`.

Data source: the live /page-sitemap.xml, the certification pages themselves, and `src/data/certifications.ts`.

Steps:
1. GET /page-sitemap.xml.
2. For each current certification, look for `{origin}/certifications/{segment}/` in the file.
3. If missing, GET the page itself and accept it when the page answers successfully and its final address (after redirects) is in the sitemap.

Checks: the sitemap answers HTTP 200; the list of certification pages absent from the sitemap is empty.

Failure means: a certification page is missing from the sitemap, so search engines may not discover it. The page itself may still work.

### TC-11 page spec files match the certification list

Test name: `every certification has a page spec stub and no orphan stubs exist`. One case, no network.

Purpose: every certification in `src/data/certifications.ts` has its page spec file and no extra spec files exist, so no certification silently goes untested.

Data source: the files in `tests/certifications/pages/` and `src/data/certifications.ts`.

Steps: list the `*.spec.ts` files in `tests/certifications/pages/`; compare with `{slug}.spec.ts` for every certification in the data file (all of them, independent of the target).

Checks: no certification lacks its spec file; no spec file lacks a certification.

Failure means: the certification list and the spec files were changed separately. This is a check of the package itself, not of the website: a certification without a spec file is not tested at all. To fix, add or remove the spec file; each one is a few lines that call the page test helper with the certification slug (see `tests/certifications/pages/gen-ai.spec.ts`).

### TC-21 every known issue points at an existing test

Test name: `every known issue points at an existing test`. One case, no network.

Purpose: an entry in `src/data/known-issues.ts` whose page or test title no longer exists would silently mark nothing; this keeps the list honest.

Checks: every entry for a page present on the target (or for the shared documents) matches a planned test title.

Failure means: a test was renamed (usually a row label changed) or a page was removed; update or remove the entry.

## Site health templates (TC-12 to TC-20)

Nine independent tests, defined in `tests/site-health/site-health.spec.ts`. Each failure is a problem on the website itself. None requests a `?sdm_process_download=` URL (to leave download counters alone), and the debug log is probed with HEAD only because the file can be very large. "Not public" means HTTP 401, 403, 404 or 410. Data source for all of them: live responses of the site under test.

### TC-12 debug log is not publicly downloadable
Steps: send a HEAD request to /wp-content/debug.log without following redirects. Check: status is one of 401, 403, 404, 410. Failure: the WordPress debug log is exposed to anyone, which can leak internal information.

### TC-13 a page that does not exist answers 404
Steps: GET `/qa-site-health-missing-{timestamp}/` and `/?p=999999999`, no redirects. Check: both answer exactly 404. Failure: missing pages answer another status, such as a 500 "critical error" or a redirect, so visitors and search engines get a wrong signal.

### TC-14 diagnostic endpoints require authentication
Steps: GET `/wp-json/istqb/v1/diagnostics`, `cache-status`, `cache-status-pim` and `test`. Check: each answers 401, 403, 404 or 410. Failure: a backend diagnostic route is open to anyone without login.

### TC-15 every partner page in the sitemap resolves
Steps: read /sitemap_index.xml; take sitemaps whose address matches `partners-sitemap{n}.xml` (the older name `at_biz_dir-sitemap` is still accepted); collect all page URLs from them; then send HEAD to each URL, four at a time (redirects followed, 180 second limit for this test). Checks: at least one partner sitemap is listed in /sitemap_index.xml and it lists at least one page; every URL answers below 400. Failure: the partner sitemap disappeared from /sitemap_index.xml (or is empty), or visitors and search engines reach dead partner pages; the paths and statuses are listed.

### TC-16 partner data API is not public
Steps: GET /wp-json/istqb/v1/partners without login. Check: the status is 401 or 403. Only administrators may read the full partner list, so that nobody can harvest all partner e-mail addresses (confirmed by the site administrator on 21.12.2026; the site answers 401 `rest_forbidden`). Failure: any other status, in particular 200, means partner data, including e-mail addresses, is publicly accessible.

### TC-17 directory pages carry no hidden backend payload
Steps: GET /member-boards/, /exam-providers/ and /training-providers/. Checks: each page HTML is at most 1024 KB and does not contain the text `GetTrainingProviderListResponse`. Failure: a raw backend response is embedded in the page, making it slow and heavy for visitors.

### TC-18 key pages load without JavaScript errors
Steps: open in a browser /, /exam-providers/ and /certifications/certified-tester-foundation-level-ctfl-v4-0/ (download links blocked), collecting uncaught page errors and console errors per page. Errors whose text mentions googletagmanager, google-analytics, a web analytics beacon or recaptcha are ignored. Check: no remaining error on any of the three pages (the first remaining error, up to 160 characters, is reported per page). Failure: the site's own code raises a JavaScript error, which can break page features for visitors.

### TC-19 test pages are not published
Steps: GET /page-sitemap.xml; then for each of /test/, /plugin-test/, /test-cert/, /checkout-5/ and /partner-program/find-a-partner-demo/ GET without redirects. Check: a page is reported if it answers 200 without a robots meta containing "noindex", or if its path appears in the sitemap. Failure: an internal or test page is public and indexable, or listed in the sitemap.

### TC-20 static files can be cached by browsers
Steps: GET the home page; find the first theme CSS file (under /wp-content/themes/) and the first theme or core JS file (under /wp-content/themes/ or /wp-includes/); GET each with a normal request (not HEAD, because a HEAD request can return different headers). Checks: both files are found on the home page; each `cache-control` header contains `max-age=<number>` and does not contain `no-store`. Failure: browsers may not cache the static files, so repeat visits are slower (the path and header value are reported).

## Environment differences (PROD and DEV)

The tests are the same for both sites; `TARGET_ENV` (prod by default, or dev) selects the site and the baseline file (`config/targets/prod.json`, `config/targets/dev.json`). A DEV run (`npm run test:dev`, https://staging.istqbdev.cloud) executes 662 tests in 39 files, 5 more than PROD. The page "CTAL-TA Test Analyst (retiring)" (19 cases) exists only on DEV and is listed under `absent` in `config/targets/prod.json`. The other difference is that the legacy page "CT-AcT Acceptance Testing (legacy URL)" (spec `tests/certifications/pages/certified-tester-acceptance-testing.spec.ts`, 14 cases: TC-01, TC-04, TC-05, TC-06 and 10 row link tests for 5 rows; no TC-07 because it is a legacy page) does not exist on DEV (it is listed under `absent` in `config/targets/dev.json`), so its tests are not generated at all (not skipped). On DEV the CT-AcT current spec visits /certifications/certified-tester-acceptance-testing/, as on PROD. Everything else has the same test names; the DEV baseline (`src/data/materials-baseline.dev.json`) may hold different file names, hashes and sizes, and the coverage and site health tests judge the DEV site's own index, sitemap and endpoints.

## Appendix: complete list of concrete test cases (PROD)

Format: template ID, then the exact Playwright title (describe block, then test title). Titles are reproduced verbatim; row labels contain the site's own characters (including some dash characters and the site's own spellings such as "Accredition") because the label is part of the test identity. Per-page spec files are named by the certification slug and live in `tests/certifications/pages/`; each file's tests run on the page of that certification. Paths below are relative to `tests/`. The list matches `npx playwright test --list`.

### certifications/coverage.spec.ts

Describe block: certifications coverage

- TC-09: certifications coverage › live index matches the committed certification list
- TC-10: certifications coverage › every current certification appears in the sitemap
- TC-11: every certification has a page spec stub and no orphan stubs exist
- TC-21: every known issue points at an existing test

### certifications/pages/certified-tester-acceptance-testing-ct-act.spec.ts

Describe block: CT-AcT Acceptance Testing

- TC-01: CT-AcT Acceptance Testing › Download Materials section is present and well-formed
- TC-02: CT-AcT Acceptance Testing › «ISTQB CT-AcT Sample Exam A- Answers» title link serves the promised document
- TC-03: CT-AcT Acceptance Testing › «ISTQB CT-AcT Sample Exam A- Answers» icon link serves the same document
- TC-02: CT-AcT Acceptance Testing › «ISTQB CT-AcT Sample Exam A- Questions» title link serves the promised document
- TC-03: CT-AcT Acceptance Testing › «ISTQB CT-AcT Sample Exam A- Questions» icon link serves the same document
- TC-02: CT-AcT Acceptance Testing › «ISTQB CT-AcT Syllabus» title link serves the promised document
- TC-03: CT-AcT Acceptance Testing › «ISTQB CT-AcT Syllabus» icon link serves the same document
- TC-02: CT-AcT Acceptance Testing › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-AcT Acceptance Testing › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-AcT Acceptance Testing › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-AcT Acceptance Testing › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-AcT Acceptance Testing › no unexpected materials on the page
- TC-05: CT-AcT Acceptance Testing › no materials vanished from the page
- TC-06: CT-AcT Acceptance Testing › no two material rows share a download target
- TC-07: CT-AcT Acceptance Testing › page offers Accreditation Guidelines

### certifications/pages/certified-tester-acceptance-testing.spec.ts

Describe block: CT-AcT Acceptance Testing (legacy URL)

- TC-01: CT-AcT Acceptance Testing (legacy URL) › Download Materials section is present and well-formed
- TC-02: CT-AcT Acceptance Testing (legacy URL) › «ISTQB CT-AcT Sample Exam A- Answers» title link serves the promised document
- TC-03: CT-AcT Acceptance Testing (legacy URL) › «ISTQB CT-AcT Sample Exam A- Answers» icon link serves the same document
- TC-02: CT-AcT Acceptance Testing (legacy URL) › «ISTQB CT-AcT Sample Exam A- Questions» title link serves the promised document
- TC-03: CT-AcT Acceptance Testing (legacy URL) › «ISTQB CT-AcT Sample Exam A- Questions» icon link serves the same document
- TC-02: CT-AcT Acceptance Testing (legacy URL) › «ISTQB CT-AcT Syllabus» title link serves the promised document
- TC-03: CT-AcT Acceptance Testing (legacy URL) › «ISTQB CT-AcT Syllabus» icon link serves the same document
- TC-02: CT-AcT Acceptance Testing (legacy URL) › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-AcT Acceptance Testing (legacy URL) › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-AcT Acceptance Testing (legacy URL) › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-AcT Acceptance Testing (legacy URL) › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-AcT Acceptance Testing (legacy URL) › no unexpected materials on the page
- TC-05: CT-AcT Acceptance Testing (legacy URL) › no materials vanished from the page
- TC-06: CT-AcT Acceptance Testing (legacy URL) › no two material rows share a download target

### certifications/pages/certified-tester-advanced-level-agile-technical-tester-ctal-att.spec.ts

Describe block: CTAL-ATT Agile Technical Tester

- TC-01: CTAL-ATT Agile Technical Tester › Download Materials section is present and well-formed
- TC-02: CTAL-ATT Agile Technical Tester › «CTAL-ATT Accreditation Guidelines» title link serves the promised document
- TC-03: CTAL-ATT Agile Technical Tester › «CTAL-ATT Accreditation Guidelines» icon link serves the same document
- TC-02: CTAL-ATT Agile Technical Tester › «CTAL-ATT Overview» title link serves the promised document
- TC-03: CTAL-ATT Agile Technical Tester › «CTAL-ATT Overview» icon link serves the same document
- TC-02: CTAL-ATT Agile Technical Tester › «CTAL-ATT Sample Exam Questions» title link serves the promised document
- TC-03: CTAL-ATT Agile Technical Tester › «CTAL-ATT Sample Exam Questions» icon link serves the same document
- TC-02: CTAL-ATT Agile Technical Tester › «CTAL-ATT Syllabus» title link serves the promised document
- TC-03: CTAL-ATT Agile Technical Tester › «CTAL-ATT Syllabus» icon link serves the same document
- TC-02: CTAL-ATT Agile Technical Tester › «CTAL-ATT_Sample-Exam-Answers» title link serves the promised document
- TC-03: CTAL-ATT Agile Technical Tester › «CTAL-ATT_Sample-Exam-Answers» icon link serves the same document
- TC-02: CTAL-ATT Agile Technical Tester › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CTAL-ATT Agile Technical Tester › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CTAL-ATT Agile Technical Tester › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CTAL-ATT Agile Technical Tester › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CTAL-ATT Agile Technical Tester › no unexpected materials on the page
- TC-05: CTAL-ATT Agile Technical Tester › no materials vanished from the page
- TC-06: CTAL-ATT Agile Technical Tester › no two material rows share a download target
- TC-07: CTAL-ATT Agile Technical Tester › page offers Accreditation Guidelines

### certifications/pages/certified-tester-advanced-level-agile-tester-ctal-at.spec.ts

Describe block: CTAL-AT Agile Tester

- TC-01: CTAL-AT Agile Tester › Download Materials section is present and well-formed
- TC-02: CTAL-AT Agile Tester › «ISTQB CTAL-AT Sample Exam Answers» title link serves the promised document
- TC-03: CTAL-AT Agile Tester › «ISTQB CTAL-AT Sample Exam Answers» icon link serves the same document
- TC-02: CTAL-AT Agile Tester › «ISTQB CTAL-AT Sample Exam Questions» title link serves the promised document
- TC-03: CTAL-AT Agile Tester › «ISTQB CTAL-AT Sample Exam Questions» icon link serves the same document
- TC-02: CTAL-AT Agile Tester › «ISTQB CTAL-AT Syllabus» title link serves the promised document
- TC-03: CTAL-AT Agile Tester › «ISTQB CTAL-AT Syllabus» icon link serves the same document
- TC-02: CTAL-AT Agile Tester › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CTAL-AT Agile Tester › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CTAL-AT Agile Tester › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CTAL-AT Agile Tester › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-02: CTAL-AT Agile Tester › «ISTQB-CTAL-AT-Accreditation Guidelines-EN» title link serves the promised document
- TC-03: CTAL-AT Agile Tester › «ISTQB-CTAL-AT-Accreditation Guidelines-EN» icon link serves the same document
- TC-04: CTAL-AT Agile Tester › no unexpected materials on the page
- TC-05: CTAL-AT Agile Tester › no materials vanished from the page
- TC-06: CTAL-AT Agile Tester › no two material rows share a download target
- TC-07: CTAL-AT Agile Tester › page offers Accreditation Guidelines

### certifications/pages/certified-tester-advanced-level-technical-test-analyst-ctal-tta.spec.ts

Describe block: CTAL-TTA Technical Test Analyst

- TC-01: CTAL-TTA Technical Test Analyst › Download Materials section is present and well-formed
- TC-02: CTAL-TTA Technical Test Analyst › «ISTQB CTAL-TTA Accreditation Guidelines» title link serves the promised document
- TC-03: CTAL-TTA Technical Test Analyst › «ISTQB CTAL-TTA Accreditation Guidelines» icon link serves the same document
- TC-02: CTAL-TTA Technical Test Analyst › «ISTQB CTAL-TTA Overview» title link serves the promised document
- TC-03: CTAL-TTA Technical Test Analyst › «ISTQB CTAL-TTA Overview» icon link serves the same document
- TC-02: CTAL-TTA Technical Test Analyst › «ISTQB CTAL-TTA Release-Notes» title link serves the promised document
- TC-03: CTAL-TTA Technical Test Analyst › «ISTQB CTAL-TTA Release-Notes» icon link serves the same document
- TC-02: CTAL-TTA Technical Test Analyst › «ISTQB CTAL-TTA Sample Exam Answers» title link serves the promised document
- TC-03: CTAL-TTA Technical Test Analyst › «ISTQB CTAL-TTA Sample Exam Answers» icon link serves the same document
- TC-02: CTAL-TTA Technical Test Analyst › «ISTQB CTAL-TTA Sample Exam Questions» title link serves the promised document
- TC-03: CTAL-TTA Technical Test Analyst › «ISTQB CTAL-TTA Sample Exam Questions» icon link serves the same document
- TC-02: CTAL-TTA Technical Test Analyst › «ISTQB CTAL-TTA Syllabus» title link serves the promised document
- TC-03: CTAL-TTA Technical Test Analyst › «ISTQB CTAL-TTA Syllabus» icon link serves the same document
- TC-02: CTAL-TTA Technical Test Analyst › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CTAL-TTA Technical Test Analyst › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CTAL-TTA Technical Test Analyst › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CTAL-TTA Technical Test Analyst › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CTAL-TTA Technical Test Analyst › no unexpected materials on the page
- TC-05: CTAL-TTA Technical Test Analyst › no materials vanished from the page
- TC-06: CTAL-TTA Technical Test Analyst › no two material rows share a download target
- TC-07: CTAL-TTA Technical Test Analyst › page offers Accreditation Guidelines

### certifications/pages/certified-tester-advanced-level-test-analyst.spec.ts

Describe block: CTAL-TA Test Analyst

- TC-01: CTAL-TA Test Analyst › Download Materials section is present and well-formed
- TC-02: CTAL-TA Test Analyst › «Accreditation Guidelines» title link serves the promised document
- TC-03: CTAL-TA Test Analyst › «Accreditation Guidelines» icon link serves the same document
- TC-02: CTAL-TA Test Analyst › «ISTQB CTAL-TA LO new vs old syllabus.pdf» title link serves the promised document
- TC-03: CTAL-TA Test Analyst › «ISTQB CTAL-TA LO new vs old syllabus.pdf» icon link serves the same document
- TC-02: CTAL-TA Test Analyst › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CTAL-TA Test Analyst › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CTAL-TA Test Analyst › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CTAL-TA Test Analyst › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-02: CTAL-TA Test Analyst › «ISTQB_CTAL-TA_Release-Notes» title link serves the promised document
- TC-03: CTAL-TA Test Analyst › «ISTQB_CTAL-TA_Release-Notes» icon link serves the same document
- TC-02: CTAL-TA Test Analyst › «ISTQB_CTAL-TA_Syllabus» title link serves the promised document
- TC-03: CTAL-TA Test Analyst › «ISTQB_CTAL-TA_Syllabus» icon link serves the same document
- TC-02: CTAL-TA Test Analyst › «ISTQB-CTAL-TA-Sample-Exam-Answers.pdf» title link serves the promised document
- TC-03: CTAL-TA Test Analyst › «ISTQB-CTAL-TA-Sample-Exam-Answers.pdf» icon link serves the same document
- TC-02: CTAL-TA Test Analyst › «ISTQB-CTAL-TA-Sample-Exam-Questions.pdf» title link serves the promised document
- TC-03: CTAL-TA Test Analyst › «ISTQB-CTAL-TA-Sample-Exam-Questions.pdf» icon link serves the same document
- TC-04: CTAL-TA Test Analyst › no unexpected materials on the page
- TC-05: CTAL-TA Test Analyst › no materials vanished from the page
- TC-06: CTAL-TA Test Analyst › no two material rows share a download target
- TC-07: CTAL-TA Test Analyst › page offers Accreditation Guidelines

### certifications/pages/certified-tester-advanced-level-test-automation-engineering-ctal-tae-v2-0.spec.ts

Describe block: CTAL-TAE v2.0 Test Automation Engineering

- TC-01: CTAL-TAE v2.0 Test Automation Engineering › Download Materials section is present and well-formed
- TC-02: CTAL-TAE v2.0 Test Automation Engineering › «ISTQB CTAL-TAE Accreditation Guidelines» title link serves the promised document
- TC-03: CTAL-TAE v2.0 Test Automation Engineering › «ISTQB CTAL-TAE Accreditation Guidelines» icon link serves the same document
- TC-02: CTAL-TAE v2.0 Test Automation Engineering › «ISTQB CTAL-TAE Sample Exam Answers» title link serves the promised document
- TC-03: CTAL-TAE v2.0 Test Automation Engineering › «ISTQB CTAL-TAE Sample Exam Answers» icon link serves the same document
- TC-02: CTAL-TAE v2.0 Test Automation Engineering › «ISTQB CTAL-TAE Sample Exam Questions» title link serves the promised document
- TC-03: CTAL-TAE v2.0 Test Automation Engineering › «ISTQB CTAL-TAE Sample Exam Questions» icon link serves the same document
- TC-02: CTAL-TAE v2.0 Test Automation Engineering › «ISTQB CTAL-TAE Syllabus» title link serves the promised document
- TC-03: CTAL-TAE v2.0 Test Automation Engineering › «ISTQB CTAL-TAE Syllabus» icon link serves the same document
- TC-02: CTAL-TAE v2.0 Test Automation Engineering › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CTAL-TAE v2.0 Test Automation Engineering › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CTAL-TAE v2.0 Test Automation Engineering › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CTAL-TAE v2.0 Test Automation Engineering › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CTAL-TAE v2.0 Test Automation Engineering › no unexpected materials on the page
- TC-05: CTAL-TAE v2.0 Test Automation Engineering › no materials vanished from the page
- TC-06: CTAL-TAE v2.0 Test Automation Engineering › no two material rows share a download target
- TC-07: CTAL-TAE v2.0 Test Automation Engineering › page offers Accreditation Guidelines

### certifications/pages/certified-tester-advanced-level-test-management-ctal-tm-v3-0.spec.ts

Describe block: CTAL-TM v3.0 Test Management

- TC-01: CTAL-TM v3.0 Test Management › Download Materials section is present and well-formed
- TC-02: CTAL-TM v3.0 Test Management › «ISTQB CTAL-TM Accreditation Guidelines» title link serves the promised document
- TC-03: CTAL-TM v3.0 Test Management › «ISTQB CTAL-TM Accreditation Guidelines» icon link serves the same document
- TC-02: CTAL-TM v3.0 Test Management › «ISTQB CTAL-TM Sample Exam A – Answers» title link serves the promised document
- TC-03: CTAL-TM v3.0 Test Management › «ISTQB CTAL-TM Sample Exam A – Answers» icon link serves the same document
- TC-02: CTAL-TM v3.0 Test Management › «ISTQB CTAL-TM Sample Exam A – Questions» title link serves the promised document
- TC-03: CTAL-TM v3.0 Test Management › «ISTQB CTAL-TM Sample Exam A – Questions» icon link serves the same document
- TC-02: CTAL-TM v3.0 Test Management › «ISTQB CTAL-TM Sample Exam B – Answers» title link serves the promised document
- TC-03: CTAL-TM v3.0 Test Management › «ISTQB CTAL-TM Sample Exam B – Answers» icon link serves the same document
- TC-02: CTAL-TM v3.0 Test Management › «ISTQB CTAL-TM Sample Exam B – Questions» title link serves the promised document
- TC-03: CTAL-TM v3.0 Test Management › «ISTQB CTAL-TM Sample Exam B – Questions» icon link serves the same document
- TC-02: CTAL-TM v3.0 Test Management › «ISTQB CTAL-TM Syllabus» title link serves the promised document
- TC-03: CTAL-TM v3.0 Test Management › «ISTQB CTAL-TM Syllabus» icon link serves the same document
- TC-02: CTAL-TM v3.0 Test Management › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CTAL-TM v3.0 Test Management › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CTAL-TM v3.0 Test Management › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CTAL-TM v3.0 Test Management › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CTAL-TM v3.0 Test Management › no unexpected materials on the page
- TC-05: CTAL-TM v3.0 Test Management › no materials vanished from the page
- TC-06: CTAL-TM v3.0 Test Management › no two material rows share a download target
- TC-07: CTAL-TM v3.0 Test Management › page offers Accreditation Guidelines

### certifications/pages/certified-tester-agile-test-leadership-at-scale-ct-atlas.spec.ts

Describe block: CT-ATLaS Agile Test Leadership at Scale

- TC-01: CT-ATLaS Agile Test Leadership at Scale › Download Materials section is present and well-formed
- TC-02: CT-ATLaS Agile Test Leadership at Scale › «ISTQB CT-ATLaS Accreditation Guidelines» title link serves the promised document
- TC-03: CT-ATLaS Agile Test Leadership at Scale › «ISTQB CT-ATLaS Accreditation Guidelines» icon link serves the same document
- TC-02: CT-ATLaS Agile Test Leadership at Scale › «ISTQB CT-ATLaS Body-of-Knowledge» title link serves the promised document
- TC-03: CT-ATLaS Agile Test Leadership at Scale › «ISTQB CT-ATLaS Body-of-Knowledge» icon link serves the same document
- TC-02: CT-ATLaS Agile Test Leadership at Scale › «ISTQB CT-ATLaS Hands-On-Exercise» title link serves the promised document
- TC-03: CT-ATLaS Agile Test Leadership at Scale › «ISTQB CT-ATLaS Hands-On-Exercise» icon link serves the same document
- TC-02: CT-ATLaS Agile Test Leadership at Scale › «ISTQB CT-ATLaS Release Note» title link serves the promised document
- TC-03: CT-ATLaS Agile Test Leadership at Scale › «ISTQB CT-ATLaS Release Note» icon link serves the same document
- TC-02: CT-ATLaS Agile Test Leadership at Scale › «ISTQB CT-ATLaS Sample Exam Answers» title link serves the promised document
- TC-03: CT-ATLaS Agile Test Leadership at Scale › «ISTQB CT-ATLaS Sample Exam Answers» icon link serves the same document
- TC-02: CT-ATLaS Agile Test Leadership at Scale › «ISTQB CT-ATLaS Sample Exam Questions» title link serves the promised document
- TC-03: CT-ATLaS Agile Test Leadership at Scale › «ISTQB CT-ATLaS Sample Exam Questions» icon link serves the same document
- TC-02: CT-ATLaS Agile Test Leadership at Scale › «ISTQB CT-ATLaS Syllabus» title link serves the promised document
- TC-03: CT-ATLaS Agile Test Leadership at Scale › «ISTQB CT-ATLaS Syllabus» icon link serves the same document
- TC-02: CT-ATLaS Agile Test Leadership at Scale › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-ATLaS Agile Test Leadership at Scale › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-ATLaS Agile Test Leadership at Scale › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-ATLaS Agile Test Leadership at Scale › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-ATLaS Agile Test Leadership at Scale › no unexpected materials on the page
- TC-05: CT-ATLaS Agile Test Leadership at Scale › no materials vanished from the page
- TC-06: CT-ATLaS Agile Test Leadership at Scale › no two material rows share a download target
- TC-07: CT-ATLaS Agile Test Leadership at Scale › page offers Accreditation Guidelines

### certifications/pages/certified-tester-ai-testing-ct-ai-retiring.spec.ts

Describe block: CT-AI AI Testing (retiring)

- TC-01: CT-AI AI Testing (retiring) › Download Materials section is present and well-formed
- TC-02: CT-AI AI Testing (retiring) › «ISTQB CT-AI Accreditation Guidelines» title link serves the promised document
- TC-03: CT-AI AI Testing (retiring) › «ISTQB CT-AI Accreditation Guidelines» icon link serves the same document
- TC-02: CT-AI AI Testing (retiring) › «ISTQB CT-AI Overview» title link serves the promised document
- TC-03: CT-AI AI Testing (retiring) › «ISTQB CT-AI Overview» icon link serves the same document
- TC-02: CT-AI AI Testing (retiring) › «ISTQB CT-AI Release-Notes» title link serves the promised document
- TC-03: CT-AI AI Testing (retiring) › «ISTQB CT-AI Release-Notes» icon link serves the same document
- TC-02: CT-AI AI Testing (retiring) › «ISTQB CT-AI Sample Exam Answers» title link serves the promised document
- TC-03: CT-AI AI Testing (retiring) › «ISTQB CT-AI Sample Exam Answers» icon link serves the same document
- TC-02: CT-AI AI Testing (retiring) › «ISTQB CT-AI Sample Exam Questions» title link serves the promised document
- TC-03: CT-AI AI Testing (retiring) › «ISTQB CT-AI Sample Exam Questions» icon link serves the same document
- TC-02: CT-AI AI Testing (retiring) › «ISTQB CT-AI Syllabus» title link serves the promised document
- TC-03: CT-AI AI Testing (retiring) › «ISTQB CT-AI Syllabus» icon link serves the same document
- TC-02: CT-AI AI Testing (retiring) › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-AI AI Testing (retiring) › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-AI AI Testing (retiring) › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-AI AI Testing (retiring) › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-AI AI Testing (retiring) › no unexpected materials on the page
- TC-05: CT-AI AI Testing (retiring) › no materials vanished from the page
- TC-06: CT-AI AI Testing (retiring) › no two material rows share a download target
- TC-07: CT-AI AI Testing (retiring) › page offers Accreditation Guidelines

### certifications/pages/certified-tester-ai-testing-ct-ai.spec.ts

Describe block: CT-AI AI Testing

- TC-01: CT-AI AI Testing › Download Materials section is present and well-formed
- TC-02: CT-AI AI Testing › «ISTQB CT-AI Accreditation Guidelines» title link serves the promised document
- TC-03: CT-AI AI Testing › «ISTQB CT-AI Accreditation Guidelines» icon link serves the same document
- TC-02: CT-AI AI Testing › «ISTQB CT-AI Sample Exam Answers» title link serves the promised document
- TC-03: CT-AI AI Testing › «ISTQB CT-AI Sample Exam Answers» icon link serves the same document
- TC-02: CT-AI AI Testing › «ISTQB CT-AI Sample Exam Questions» title link serves the promised document
- TC-03: CT-AI AI Testing › «ISTQB CT-AI Sample Exam Questions» icon link serves the same document
- TC-02: CT-AI AI Testing › «ISTQB CT-AI Syllabus» title link serves the promised document
- TC-03: CT-AI AI Testing › «ISTQB CT-AI Syllabus» icon link serves the same document
- TC-02: CT-AI AI Testing › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-AI AI Testing › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-AI AI Testing › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-AI AI Testing › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-AI AI Testing › no unexpected materials on the page
- TC-05: CT-AI AI Testing › no materials vanished from the page
- TC-06: CT-AI AI Testing › no two material rows share a download target
- TC-07: CT-AI AI Testing › page offers Accreditation Guidelines

### certifications/pages/certified-tester-automotive-software-tester-ct-aut.spec.ts

Describe block: CT-AuT Automotive Software Tester

- TC-01: CT-AuT Automotive Software Tester › Download Materials section is present and well-formed
- TC-02: CT-AuT Automotive Software Tester › «ISTQB CT-AuT Sample Exam A- Answers» title link serves the promised document
- TC-03: CT-AuT Automotive Software Tester › «ISTQB CT-AuT Sample Exam A- Answers» icon link serves the same document
- TC-02: CT-AuT Automotive Software Tester › «ISTQB CT-AuT Sample Exam A- Questions» title link serves the promised document
- TC-03: CT-AuT Automotive Software Tester › «ISTQB CT-AuT Sample Exam A- Questions» icon link serves the same document
- TC-02: CT-AuT Automotive Software Tester › «ISTQB CT-AuT Syllabus» title link serves the promised document
- TC-03: CT-AuT Automotive Software Tester › «ISTQB CT-AuT Syllabus» icon link serves the same document
- TC-02: CT-AuT Automotive Software Tester › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-AuT Automotive Software Tester › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-AuT Automotive Software Tester › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-AuT Automotive Software Tester › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-AuT Automotive Software Tester › no unexpected materials on the page
- TC-05: CT-AuT Automotive Software Tester › no materials vanished from the page
- TC-06: CT-AuT Automotive Software Tester › no two material rows share a download target
- TC-07: CT-AuT Automotive Software Tester › page offers Accreditation Guidelines

### certifications/pages/certified-tester-digital-accessibility-testing.spec.ts

Describe block: CT-DAT Digital Accessibility Testing

- TC-01: CT-DAT Digital Accessibility Testing › Download Materials section is present and well-formed
- TC-02: CT-DAT Digital Accessibility Testing › «CT-DAT Accreditation Guidelines» title link serves the promised document
- TC-03: CT-DAT Digital Accessibility Testing › «CT-DAT Accreditation Guidelines» icon link serves the same document
- TC-02: CT-DAT Digital Accessibility Testing › «CT-DAT Sample Exam Answers» title link serves the promised document
- TC-03: CT-DAT Digital Accessibility Testing › «CT-DAT Sample Exam Answers» icon link serves the same document
- TC-02: CT-DAT Digital Accessibility Testing › «CT-DAT Sample Exam Questions» title link serves the promised document
- TC-03: CT-DAT Digital Accessibility Testing › «CT-DAT Sample Exam Questions» icon link serves the same document
- TC-02: CT-DAT Digital Accessibility Testing › «CT-DAT Syllabus» title link serves the promised document
- TC-03: CT-DAT Digital Accessibility Testing › «CT-DAT Syllabus» icon link serves the same document
- TC-02: CT-DAT Digital Accessibility Testing › «ISTQB CT-DAT Press Release & FAQs» title link serves the promised document
- TC-03: CT-DAT Digital Accessibility Testing › «ISTQB CT-DAT Press Release & FAQs» icon link serves the same document
- TC-02: CT-DAT Digital Accessibility Testing › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-DAT Digital Accessibility Testing › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-DAT Digital Accessibility Testing › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-DAT Digital Accessibility Testing › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-DAT Digital Accessibility Testing › no unexpected materials on the page
- TC-05: CT-DAT Digital Accessibility Testing › no materials vanished from the page
- TC-06: CT-DAT Digital Accessibility Testing › no two material rows share a download target
- TC-07: CT-DAT Digital Accessibility Testing › page offers Accreditation Guidelines

### certifications/pages/certified-tester-expert-level-assessing-test-processes-ctel-itp-atp.spec.ts

Describe block: CTEL-ITP ATP Assessing Test Processes

- TC-01: CTEL-ITP ATP Assessing Test Processes › Download Materials section is present and well-formed
- TC-02: CTEL-ITP ATP Assessing Test Processes › «CTEL-ITP Syllabus» title link serves the promised document
- TC-03: CTEL-ITP ATP Assessing Test Processes › «CTEL-ITP Syllabus» icon link serves the same document
- TC-02: CTEL-ITP ATP Assessing Test Processes › «CTEL-ITP-Part 1 Sample Exam A- Answers» title link serves the promised document
- TC-03: CTEL-ITP ATP Assessing Test Processes › «CTEL-ITP-Part 1 Sample Exam A- Answers» icon link serves the same document
- TC-02: CTEL-ITP ATP Assessing Test Processes › «CTEL-ITP-Part 1 Sample Exam A- Questions» title link serves the promised document
- TC-03: CTEL-ITP ATP Assessing Test Processes › «CTEL-ITP-Part 1 Sample Exam A- Questions» icon link serves the same document
- TC-02: CTEL-ITP ATP Assessing Test Processes › «ISTQB-CTEL Exam Structure and Rules Expert Level» title link serves the promised document
- TC-03: CTEL-ITP ATP Assessing Test Processes › «ISTQB-CTEL Exam Structure and Rules Expert Level» icon link serves the same document
- TC-02: CTEL-ITP ATP Assessing Test Processes › «ISTQB-CTEL Expert_Level Rules and Recommendations Expert Level» title link serves the promised document
- TC-03: CTEL-ITP ATP Assessing Test Processes › «ISTQB-CTEL Expert_Level Rules and Recommendations Expert Level» icon link serves the same document
- TC-02: CTEL-ITP ATP Assessing Test Processes › «ISTQB-EL Certification Extension Policy» title link serves the promised document
- TC-03: CTEL-ITP ATP Assessing Test Processes › «ISTQB-EL Certification Extension Policy» icon link serves the same document
- TC-04: CTEL-ITP ATP Assessing Test Processes › no unexpected materials on the page
- TC-05: CTEL-ITP ATP Assessing Test Processes › no materials vanished from the page
- TC-06: CTEL-ITP ATP Assessing Test Processes › no two material rows share a download target
- TC-07: CTEL-ITP ATP Assessing Test Processes › page offers Accreditation Guidelines

### certifications/pages/certified-tester-expert-level-implementing-test-process-improvement-ctel-itp-itpi.spec.ts

Describe block: CTEL-ITP ITPI Implementing Test Process Improvement

- TC-01: CTEL-ITP ITPI Implementing Test Process Improvement › Download Materials section is present and well-formed
- TC-02: CTEL-ITP ITPI Implementing Test Process Improvement › «CTEL-ITP Syllabus» title link serves the promised document
- TC-03: CTEL-ITP ITPI Implementing Test Process Improvement › «CTEL-ITP Syllabus» icon link serves the same document
- TC-02: CTEL-ITP ITPI Implementing Test Process Improvement › «CTEL-ITP-Part 2 Sample Exam A- Answers» title link serves the promised document
- TC-03: CTEL-ITP ITPI Implementing Test Process Improvement › «CTEL-ITP-Part 2 Sample Exam A- Answers» icon link serves the same document
- TC-02: CTEL-ITP ITPI Implementing Test Process Improvement › «CTEL-ITP-Part 2 Sample Exam A- Questions» title link serves the promised document
- TC-03: CTEL-ITP ITPI Implementing Test Process Improvement › «CTEL-ITP-Part 2 Sample Exam A- Questions» icon link serves the same document
- TC-02: CTEL-ITP ITPI Implementing Test Process Improvement › «ISTQB-CTEL Exam Structure and Rules Expert Level» title link serves the promised document
- TC-03: CTEL-ITP ITPI Implementing Test Process Improvement › «ISTQB-CTEL Exam Structure and Rules Expert Level» icon link serves the same document
- TC-02: CTEL-ITP ITPI Implementing Test Process Improvement › «ISTQB-CTEL Expert_Level Rules and Recommendations Expert Level» title link serves the promised document
- TC-03: CTEL-ITP ITPI Implementing Test Process Improvement › «ISTQB-CTEL Expert_Level Rules and Recommendations Expert Level» icon link serves the same document
- TC-02: CTEL-ITP ITPI Implementing Test Process Improvement › «ISTQB-EL Certification Extension Policy» title link serves the promised document
- TC-03: CTEL-ITP ITPI Implementing Test Process Improvement › «ISTQB-EL Certification Extension Policy» icon link serves the same document
- TC-04: CTEL-ITP ITPI Implementing Test Process Improvement › no unexpected materials on the page
- TC-05: CTEL-ITP ITPI Implementing Test Process Improvement › no materials vanished from the page
- TC-06: CTEL-ITP ITPI Implementing Test Process Improvement › no two material rows share a download target
- TC-07: CTEL-ITP ITPI Implementing Test Process Improvement › page offers Accreditation Guidelines

### certifications/pages/certified-tester-expert-level-test-management-managing-the-test-team-ctel-tm-mtt.spec.ts

Describe block: CTEL-TM MTT Managing the Test Team

- TC-01: CTEL-TM MTT Managing the Test Team › Download Materials section is present and well-formed
- TC-02: CTEL-TM MTT Managing the Test Team › «CTEL-TM Sample Exam A- Answers» title link serves the promised document
- TC-03: CTEL-TM MTT Managing the Test Team › «CTEL-TM Sample Exam A- Answers» icon link serves the same document
- TC-02: CTEL-TM MTT Managing the Test Team › «CTEL-TM Sample Exam A- Questions» title link serves the promised document
- TC-03: CTEL-TM MTT Managing the Test Team › «CTEL-TM Sample Exam A- Questions» icon link serves the same document
- TC-02: CTEL-TM MTT Managing the Test Team › «CTEL-TM Syllabus» title link serves the promised document
- TC-03: CTEL-TM MTT Managing the Test Team › «CTEL-TM Syllabus» icon link serves the same document
- TC-02: CTEL-TM MTT Managing the Test Team › «ISTQB-CTEL Exam Structure and Rules Expert Level» title link serves the promised document
- TC-03: CTEL-TM MTT Managing the Test Team › «ISTQB-CTEL Exam Structure and Rules Expert Level» icon link serves the same document
- TC-02: CTEL-TM MTT Managing the Test Team › «ISTQB-CTEL Expert_Level Rules and Recommendations Expert Level» title link serves the promised document
- TC-03: CTEL-TM MTT Managing the Test Team › «ISTQB-CTEL Expert_Level Rules and Recommendations Expert Level» icon link serves the same document
- TC-02: CTEL-TM MTT Managing the Test Team › «ISTQB-EL Certification Extension Policy» title link serves the promised document
- TC-03: CTEL-TM MTT Managing the Test Team › «ISTQB-EL Certification Extension Policy» icon link serves the same document
- TC-04: CTEL-TM MTT Managing the Test Team › no unexpected materials on the page
- TC-05: CTEL-TM MTT Managing the Test Team › no materials vanished from the page
- TC-06: CTEL-TM MTT Managing the Test Team › no two material rows share a download target
- TC-07: CTEL-TM MTT Managing the Test Team › page offers Accreditation Guidelines

### certifications/pages/certified-tester-expert-level-test-management-operational-test-management-ctel-tm-otm.spec.ts

Describe block: CTEL-TM OTM Operational Test Management

- TC-01: CTEL-TM OTM Operational Test Management › Download Materials section is present and well-formed
- TC-02: CTEL-TM OTM Operational Test Management › «CTEL-TM Sample Exam A- Answers» title link serves the promised document
- TC-03: CTEL-TM OTM Operational Test Management › «CTEL-TM Sample Exam A- Answers» icon link serves the same document
- TC-02: CTEL-TM OTM Operational Test Management › «CTEL-TM Sample Exam A- Questions» title link serves the promised document
- TC-03: CTEL-TM OTM Operational Test Management › «CTEL-TM Sample Exam A- Questions» icon link serves the same document
- TC-02: CTEL-TM OTM Operational Test Management › «CTEL-TM Syllabus» title link serves the promised document
- TC-03: CTEL-TM OTM Operational Test Management › «CTEL-TM Syllabus» icon link serves the same document
- TC-02: CTEL-TM OTM Operational Test Management › «ISTQB-CTEL Exam Structure and Rules Expert Level» title link serves the promised document
- TC-03: CTEL-TM OTM Operational Test Management › «ISTQB-CTEL Exam Structure and Rules Expert Level» icon link serves the same document
- TC-02: CTEL-TM OTM Operational Test Management › «ISTQB-CTEL Expert_Level Rules and Recommendations Expert Level» title link serves the promised document
- TC-03: CTEL-TM OTM Operational Test Management › «ISTQB-CTEL Expert_Level Rules and Recommendations Expert Level» icon link serves the same document
- TC-02: CTEL-TM OTM Operational Test Management › «ISTQB-EL Certification Extension Policy» title link serves the promised document
- TC-03: CTEL-TM OTM Operational Test Management › «ISTQB-EL Certification Extension Policy» icon link serves the same document
- TC-04: CTEL-TM OTM Operational Test Management › no unexpected materials on the page
- TC-05: CTEL-TM OTM Operational Test Management › no materials vanished from the page
- TC-06: CTEL-TM OTM Operational Test Management › no two material rows share a download target
- TC-07: CTEL-TM OTM Operational Test Management › page offers Accreditation Guidelines

### certifications/pages/certified-tester-expert-level-test-management-strategic-test-management-ctel-tm-sm.spec.ts

Describe block: CTEL-TM SM Strategic Test Management

- TC-01: CTEL-TM SM Strategic Test Management › Download Materials section is present and well-formed
- TC-02: CTEL-TM SM Strategic Test Management › «CTEL-TM Sample Exam A- Answers» title link serves the promised document
- TC-03: CTEL-TM SM Strategic Test Management › «CTEL-TM Sample Exam A- Answers» icon link serves the same document
- TC-02: CTEL-TM SM Strategic Test Management › «CTEL-TM Sample Exam A- Questions» title link serves the promised document
- TC-03: CTEL-TM SM Strategic Test Management › «CTEL-TM Sample Exam A- Questions» icon link serves the same document
- TC-02: CTEL-TM SM Strategic Test Management › «CTEL-TM Syllabus» title link serves the promised document
- TC-03: CTEL-TM SM Strategic Test Management › «CTEL-TM Syllabus» icon link serves the same document
- TC-02: CTEL-TM SM Strategic Test Management › «ISTQB-CTEL Exam Structure and Rules Expert Level» title link serves the promised document
- TC-03: CTEL-TM SM Strategic Test Management › «ISTQB-CTEL Exam Structure and Rules Expert Level» icon link serves the same document
- TC-02: CTEL-TM SM Strategic Test Management › «ISTQB-CTEL Expert_Level Rules and Recommendations Expert Level» title link serves the promised document
- TC-03: CTEL-TM SM Strategic Test Management › «ISTQB-CTEL Expert_Level Rules and Recommendations Expert Level» icon link serves the same document
- TC-02: CTEL-TM SM Strategic Test Management › «ISTQB-EL Certification Extension Policy» title link serves the promised document
- TC-03: CTEL-TM SM Strategic Test Management › «ISTQB-EL Certification Extension Policy» icon link serves the same document
- TC-04: CTEL-TM SM Strategic Test Management › no unexpected materials on the page
- TC-05: CTEL-TM SM Strategic Test Management › no materials vanished from the page
- TC-06: CTEL-TM SM Strategic Test Management › no two material rows share a download target
- TC-07: CTEL-TM SM Strategic Test Management › page offers Accreditation Guidelines

### certifications/pages/certified-tester-expert-level-test-management.spec.ts

Describe block: CTEL-TM Expert Level Test Management

- TC-01: CTEL-TM Expert Level Test Management › Download Materials section is present and well-formed
- TC-02: CTEL-TM Expert Level Test Management › «ISTQB CTEL-TM Accreditation Guidelines» title link serves the promised document
- TC-03: CTEL-TM Expert Level Test Management › «ISTQB CTEL-TM Accreditation Guidelines» icon link serves the same document
- TC-02: CTEL-TM Expert Level Test Management › «ISTQB CTEL-TM Sample Exam Answers» title link serves the promised document
- TC-03: CTEL-TM Expert Level Test Management › «ISTQB CTEL-TM Sample Exam Answers» icon link serves the same document
- TC-02: CTEL-TM Expert Level Test Management › «ISTQB CTEL-TM Sample Exam Questions» title link serves the promised document
- TC-03: CTEL-TM Expert Level Test Management › «ISTQB CTEL-TM Sample Exam Questions» icon link serves the same document
- TC-02: CTEL-TM Expert Level Test Management › «ISTQB CTEL-TM Syllabus» title link serves the promised document
- TC-03: CTEL-TM Expert Level Test Management › «ISTQB CTEL-TM Syllabus» icon link serves the same document
- TC-02: CTEL-TM Expert Level Test Management › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CTEL-TM Expert Level Test Management › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-04: CTEL-TM Expert Level Test Management › no unexpected materials on the page
- TC-05: CTEL-TM Expert Level Test Management › no materials vanished from the page
- TC-06: CTEL-TM Expert Level Test Management › no two material rows share a download target
- TC-07: CTEL-TM Expert Level Test Management › page offers Accreditation Guidelines

### certifications/pages/certified-tester-finance-testing-ct-ft.spec.ts

Describe block: CT-FT Finance Testing

- TC-01: CT-FT Finance Testing › Download Materials section is present and well-formed
- TC-02: CT-FT Finance Testing › «CT-FT Accreditation Guidelines» title link serves the promised document
- TC-03: CT-FT Finance Testing › «CT-FT Accreditation Guidelines» icon link serves the same document
- TC-02: CT-FT Finance Testing › «CT-FT Sample Exam Answers» title link serves the promised document
- TC-03: CT-FT Finance Testing › «CT-FT Sample Exam Answers» icon link serves the same document
- TC-02: CT-FT Finance Testing › «CT-FT Sample Exam Questions» title link serves the promised document
- TC-03: CT-FT Finance Testing › «CT-FT Sample Exam Questions» icon link serves the same document
- TC-02: CT-FT Finance Testing › «CT-FT Syllabus» title link serves the promised document
- TC-03: CT-FT Finance Testing › «CT-FT Syllabus» icon link serves the same document
- TC-02: CT-FT Finance Testing › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-FT Finance Testing › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-FT Finance Testing › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-FT Finance Testing › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-FT Finance Testing › no unexpected materials on the page
- TC-05: CT-FT Finance Testing › no materials vanished from the page
- TC-06: CT-FT Finance Testing › no two material rows share a download target
- TC-07: CT-FT Finance Testing › page offers Accreditation Guidelines

### certifications/pages/certified-tester-foundation-level-agile-tester-ctfl-at.spec.ts

Describe block: CTFL-AT Foundation Level Agile Tester

- TC-01: CTFL-AT Foundation Level Agile Tester › Download Materials section is present and well-formed
- TC-02: CTFL-AT Foundation Level Agile Tester › «ISTQB CTFL-AT Sample Exam Answers» title link serves the promised document
- TC-03: CTFL-AT Foundation Level Agile Tester › «ISTQB CTFL-AT Sample Exam Answers» icon link serves the same document
- TC-02: CTFL-AT Foundation Level Agile Tester › «ISTQB CTFL-AT Sample Exam Questions» title link serves the promised document
- TC-03: CTFL-AT Foundation Level Agile Tester › «ISTQB CTFL-AT Sample Exam Questions» icon link serves the same document
- TC-02: CTFL-AT Foundation Level Agile Tester › «ISTQB CTFL-AT Syllabus» title link serves the promised document
- TC-03: CTFL-AT Foundation Level Agile Tester › «ISTQB CTFL-AT Syllabus» icon link serves the same document
- TC-02: CTFL-AT Foundation Level Agile Tester › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CTFL-AT Foundation Level Agile Tester › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CTFL-AT Foundation Level Agile Tester › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CTFL-AT Foundation Level Agile Tester › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-02: CTFL-AT Foundation Level Agile Tester › «ISTQB-CTFL-AT Overview» title link serves the promised document
- TC-03: CTFL-AT Foundation Level Agile Tester › «ISTQB-CTFL-AT Overview» icon link serves the same document
- TC-04: CTFL-AT Foundation Level Agile Tester › no unexpected materials on the page
- TC-05: CTFL-AT Foundation Level Agile Tester › no materials vanished from the page
- TC-06: CTFL-AT Foundation Level Agile Tester › no two material rows share a download target
- TC-07: CTFL-AT Foundation Level Agile Tester › page offers Accreditation Guidelines

### certifications/pages/certified-tester-foundation-level-ctfl-v4-0.spec.ts

Describe block: CTFL v4.0 Foundation Level

- TC-01: CTFL v4.0 Foundation Level › Download Materials section is present and well-formed
- TC-02: CTFL v4.0 Foundation Level › «ISTQB CTFL Accreditation Guidelines» title link serves the promised document
- TC-03: CTFL v4.0 Foundation Level › «ISTQB CTFL Accreditation Guidelines» icon link serves the same document
- TC-02: CTFL v4.0 Foundation Level › «ISTQB CTFL Sample Exam A- Answers» title link serves the promised document
- TC-03: CTFL v4.0 Foundation Level › «ISTQB CTFL Sample Exam A- Answers» icon link serves the same document
- TC-02: CTFL v4.0 Foundation Level › «ISTQB CTFL Sample Exam A- Questions» title link serves the promised document
- TC-03: CTFL v4.0 Foundation Level › «ISTQB CTFL Sample Exam A- Questions» icon link serves the same document
- TC-02: CTFL v4.0 Foundation Level › «ISTQB CTFL Sample Exam B- Answers» title link serves the promised document
- TC-03: CTFL v4.0 Foundation Level › «ISTQB CTFL Sample Exam B- Answers» icon link serves the same document
- TC-02: CTFL v4.0 Foundation Level › «ISTQB CTFL Sample Exam B- Questions» title link serves the promised document
- TC-03: CTFL v4.0 Foundation Level › «ISTQB CTFL Sample Exam B- Questions» icon link serves the same document
- TC-02: CTFL v4.0 Foundation Level › «ISTQB CTFL Sample Exam C- Answers» title link serves the promised document
- TC-03: CTFL v4.0 Foundation Level › «ISTQB CTFL Sample Exam C- Answers» icon link serves the same document
- TC-02: CTFL v4.0 Foundation Level › «ISTQB CTFL Sample Exam C- Questions» title link serves the promised document
- TC-03: CTFL v4.0 Foundation Level › «ISTQB CTFL Sample Exam C- Questions» icon link serves the same document
- TC-02: CTFL v4.0 Foundation Level › «ISTQB CTFL Sample Exam D- Answers» title link serves the promised document
- TC-03: CTFL v4.0 Foundation Level › «ISTQB CTFL Sample Exam D- Answers» icon link serves the same document
- TC-02: CTFL v4.0 Foundation Level › «ISTQB CTFL Sample Exam D- Questions» title link serves the promised document
- TC-03: CTFL v4.0 Foundation Level › «ISTQB CTFL Sample Exam D- Questions» icon link serves the same document
- TC-02: CTFL v4.0 Foundation Level › «ISTQB CTFL Syllabus» title link serves the promised document
- TC-03: CTFL v4.0 Foundation Level › «ISTQB CTFL Syllabus» icon link serves the same document
- TC-02: CTFL v4.0 Foundation Level › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CTFL v4.0 Foundation Level › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CTFL v4.0 Foundation Level › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CTFL v4.0 Foundation Level › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-02: CTFL v4.0 Foundation Level › «Release Notes Certified Tester Foundation Level Syllabus» title link serves the promised document
- TC-03: CTFL v4.0 Foundation Level › «Release Notes Certified Tester Foundation Level Syllabus» icon link serves the same document
- TC-04: CTFL v4.0 Foundation Level › no unexpected materials on the page
- TC-05: CTFL v4.0 Foundation Level › no materials vanished from the page
- TC-06: CTFL v4.0 Foundation Level › no two material rows share a download target
- TC-07: CTFL v4.0 Foundation Level › page offers Accreditation Guidelines

### certifications/pages/certified-tester-gambling-industry-tester-ct-gt.spec.ts

Describe block: CT-GT Gambling Industry Tester

- TC-01: CT-GT Gambling Industry Tester › Download Materials section is present and well-formed
- TC-02: CT-GT Gambling Industry Tester › «Gambling Industry Tester Specialist Accreditation Guidelines» title link serves the promised document
- TC-03: CT-GT Gambling Industry Tester › «Gambling Industry Tester Specialist Accreditation Guidelines» icon link serves the same document
- TC-02: CT-GT Gambling Industry Tester › «Gambling Industry Tester Specialist Overview» title link serves the promised document
- TC-03: CT-GT Gambling Industry Tester › «Gambling Industry Tester Specialist Overview» icon link serves the same document
- TC-02: CT-GT Gambling Industry Tester › «ISTQB CT-GT Sample Exam A Questions» title link serves the promised document
- TC-03: CT-GT Gambling Industry Tester › «ISTQB CT-GT Sample Exam A Questions» icon link serves the same document
- TC-02: CT-GT Gambling Industry Tester › «ISTQB CT-GT Sample Exam A- Answers» title link serves the promised document
- TC-03: CT-GT Gambling Industry Tester › «ISTQB CT-GT Sample Exam A- Answers» icon link serves the same document
- TC-02: CT-GT Gambling Industry Tester › «ISTQB CT-GT Syllabus» title link serves the promised document
- TC-03: CT-GT Gambling Industry Tester › «ISTQB CT-GT Syllabus» icon link serves the same document
- TC-02: CT-GT Gambling Industry Tester › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-GT Gambling Industry Tester › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-GT Gambling Industry Tester › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-GT Gambling Industry Tester › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-GT Gambling Industry Tester › no unexpected materials on the page
- TC-05: CT-GT Gambling Industry Tester › no materials vanished from the page
- TC-06: CT-GT Gambling Industry Tester › no two material rows share a download target
- TC-07: CT-GT Gambling Industry Tester › page offers Accreditation Guidelines

### certifications/pages/certified-tester-game-testing-ct-game-retiring.spec.ts

Describe block: CT-GaMe Game Testing (retiring)

- TC-01: CT-GaMe Game Testing (retiring) › Download Materials section is present and well-formed
- TC-02: CT-GaMe Game Testing (retiring) › «ISTQB CT-GaMe Accreditation Guidelines» title link serves the promised document
- TC-03: CT-GaMe Game Testing (retiring) › «ISTQB CT-GaMe Accreditation Guidelines» icon link serves the same document
- TC-02: CT-GaMe Game Testing (retiring) › «ISTQB CT-GaMe Release Notes» title link serves the promised document
- TC-03: CT-GaMe Game Testing (retiring) › «ISTQB CT-GaMe Release Notes» icon link serves the same document
- TC-02: CT-GaMe Game Testing (retiring) › «ISTQB CT-GaMe Sample Exam» title link serves the promised document
- TC-03: CT-GaMe Game Testing (retiring) › «ISTQB CT-GaMe Sample Exam» icon link serves the same document
- TC-02: CT-GaMe Game Testing (retiring) › «ISTQB CT-GaMe Sample Exam Answers» title link serves the promised document
- TC-03: CT-GaMe Game Testing (retiring) › «ISTQB CT-GaMe Sample Exam Answers» icon link serves the same document
- TC-02: CT-GaMe Game Testing (retiring) › «ISTQB CT-GaMe Syllabus» title link serves the promised document
- TC-03: CT-GaMe Game Testing (retiring) › «ISTQB CT-GaMe Syllabus» icon link serves the same document
- TC-02: CT-GaMe Game Testing (retiring) › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-GaMe Game Testing (retiring) › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-GaMe Game Testing (retiring) › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-GaMe Game Testing (retiring) › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-GaMe Game Testing (retiring) › no unexpected materials on the page
- TC-05: CT-GaMe Game Testing (retiring) › no materials vanished from the page
- TC-06: CT-GaMe Game Testing (retiring) › no two material rows share a download target

### certifications/pages/certified-tester-game-testing-ct-game.spec.ts

Describe block: CT-GaMe Game Testing

- TC-01: CT-GaMe Game Testing › Download Materials section is present and well-formed
- TC-02: CT-GaMe Game Testing › «ISTQB CT-GaMe Accreditation Guidelines» title link serves the promised document
- TC-03: CT-GaMe Game Testing › «ISTQB CT-GaMe Accreditation Guidelines» icon link serves the same document
- TC-02: CT-GaMe Game Testing › «ISTQB CT-GaMe Sample Exam Answers» title link serves the promised document
- TC-03: CT-GaMe Game Testing › «ISTQB CT-GaMe Sample Exam Answers» icon link serves the same document
- TC-02: CT-GaMe Game Testing › «ISTQB CT-GaMe Sample Exam Questions» title link serves the promised document
- TC-03: CT-GaMe Game Testing › «ISTQB CT-GaMe Sample Exam Questions» icon link serves the same document
- TC-02: CT-GaMe Game Testing › «ISTQB CT-GaMe Syllabus» title link serves the promised document
- TC-03: CT-GaMe Game Testing › «ISTQB CT-GaMe Syllabus» icon link serves the same document
- TC-02: CT-GaMe Game Testing › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-GaMe Game Testing › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-GaMe Game Testing › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-GaMe Game Testing › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-GaMe Game Testing › no unexpected materials on the page
- TC-05: CT-GaMe Game Testing › no materials vanished from the page
- TC-06: CT-GaMe Game Testing › no two material rows share a download target
- TC-07: CT-GaMe Game Testing › page offers Accreditation Guidelines

### certifications/pages/certified-tester-mobile-application-testing-ct-mat.spec.ts

Describe block: CT-MAT Mobile Application Testing

- TC-01: CT-MAT Mobile Application Testing › Download Materials section is present and well-formed
- TC-02: CT-MAT Mobile Application Testing › «ISTQB CT-MAT Sample Exam A- Answers» title link serves the promised document
- TC-03: CT-MAT Mobile Application Testing › «ISTQB CT-MAT Sample Exam A- Answers» icon link serves the same document
- TC-02: CT-MAT Mobile Application Testing › «ISTQB CT-MAT Sample Exam A- Questions» title link serves the promised document
- TC-03: CT-MAT Mobile Application Testing › «ISTQB CT-MAT Sample Exam A- Questions» icon link serves the same document
- TC-02: CT-MAT Mobile Application Testing › «ISTQB CT-MAT Syllabus» title link serves the promised document
- TC-03: CT-MAT Mobile Application Testing › «ISTQB CT-MAT Syllabus» icon link serves the same document
- TC-02: CT-MAT Mobile Application Testing › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-MAT Mobile Application Testing › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-MAT Mobile Application Testing › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-MAT Mobile Application Testing › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-MAT Mobile Application Testing › no unexpected materials on the page
- TC-05: CT-MAT Mobile Application Testing › no materials vanished from the page
- TC-06: CT-MAT Mobile Application Testing › no two material rows share a download target
- TC-07: CT-MAT Mobile Application Testing › page offers Accreditation Guidelines

### certifications/pages/certified-tester-model-based-tester-ct-mbt.spec.ts

Describe block: CT-MBT Model-Based Tester

- TC-01: CT-MBT Model-Based Tester › Download Materials section is present and well-formed
- TC-02: CT-MBT Model-Based Tester › «ISTQB CT-MBT Sample Exam A- Answers» title link serves the promised document
- TC-03: CT-MBT Model-Based Tester › «ISTQB CT-MBT Sample Exam A- Answers» icon link serves the same document
- TC-02: CT-MBT Model-Based Tester › «ISTQB CT-MBT Sample Exam A- Questions» title link serves the promised document
- TC-03: CT-MBT Model-Based Tester › «ISTQB CT-MBT Sample Exam A- Questions» icon link serves the same document
- TC-02: CT-MBT Model-Based Tester › «ISTQB CT-MBT Syllabus» title link serves the promised document
- TC-03: CT-MBT Model-Based Tester › «ISTQB CT-MBT Syllabus» icon link serves the same document
- TC-02: CT-MBT Model-Based Tester › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-MBT Model-Based Tester › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-MBT Model-Based Tester › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-MBT Model-Based Tester › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-MBT Model-Based Tester › no unexpected materials on the page
- TC-05: CT-MBT Model-Based Tester › no materials vanished from the page
- TC-06: CT-MBT Model-Based Tester › no two material rows share a download target
- TC-07: CT-MBT Model-Based Tester › page offers Accreditation Guidelines

### certifications/pages/certified-tester-performance-testing-ct-pt.spec.ts

Describe block: CT-PT Performance Testing

- TC-01: CT-PT Performance Testing › Download Materials section is present and well-formed
- TC-02: CT-PT Performance Testing › «ISTQB CT-PT Sample Exam A- Answers» title link serves the promised document
- TC-03: CT-PT Performance Testing › «ISTQB CT-PT Sample Exam A- Answers» icon link serves the same document
- TC-02: CT-PT Performance Testing › «ISTQB CT-PT Sample Exam A- Questions» title link serves the promised document
- TC-03: CT-PT Performance Testing › «ISTQB CT-PT Sample Exam A- Questions» icon link serves the same document
- TC-02: CT-PT Performance Testing › «ISTQB CT-PT Syllabus» title link serves the promised document
- TC-03: CT-PT Performance Testing › «ISTQB CT-PT Syllabus» icon link serves the same document
- TC-02: CT-PT Performance Testing › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-PT Performance Testing › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-PT Performance Testing › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-PT Performance Testing › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-PT Performance Testing › no unexpected materials on the page
- TC-05: CT-PT Performance Testing › no materials vanished from the page
- TC-06: CT-PT Performance Testing › no two material rows share a download target
- TC-07: CT-PT Performance Testing › page offers Accreditation Guidelines

### certifications/pages/certified-tester-quality-in-devops-ct-qdo.spec.ts

Describe block: CT-QDO Quality in DevOps

- TC-01: CT-QDO Quality in DevOps › Download Materials section is present and well-formed
- TC-02: CT-QDO Quality in DevOps › «CT-QDO Accreditation Guidelines» title link serves the promised document
- TC-03: CT-QDO Quality in DevOps › «CT-QDO Accreditation Guidelines» icon link serves the same document
- TC-02: CT-QDO Quality in DevOps › «CT-QDO Sample Exam Answers» title link serves the promised document
- TC-03: CT-QDO Quality in DevOps › «CT-QDO Sample Exam Answers» icon link serves the same document
- TC-02: CT-QDO Quality in DevOps › «CT-QDO Sample Exam Questions» title link serves the promised document
- TC-03: CT-QDO Quality in DevOps › «CT-QDO Sample Exam Questions» icon link serves the same document
- TC-02: CT-QDO Quality in DevOps › «CT-QDO Syllabus» title link serves the promised document
- TC-03: CT-QDO Quality in DevOps › «CT-QDO Syllabus» icon link serves the same document
- TC-02: CT-QDO Quality in DevOps › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-QDO Quality in DevOps › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-QDO Quality in DevOps › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-QDO Quality in DevOps › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-QDO Quality in DevOps › no unexpected materials on the page
- TC-05: CT-QDO Quality in DevOps › no materials vanished from the page
- TC-06: CT-QDO Quality in DevOps › no two material rows share a download target
- TC-07: CT-QDO Quality in DevOps › page offers Accreditation Guidelines

### certifications/pages/certified-tester-security-test-analyst.spec.ts

Describe block: CT-STA Security Test Analyst

- TC-01: CT-STA Security Test Analyst › Download Materials section is present and well-formed
- TC-02: CT-STA Security Test Analyst › «CT-STA Accreditation Guidelines» title link serves the promised document
- TC-03: CT-STA Security Test Analyst › «CT-STA Accreditation Guidelines» icon link serves the same document
- TC-02: CT-STA Security Test Analyst › «CT-STA Sample Exam Answers» title link serves the promised document
- TC-03: CT-STA Security Test Analyst › «CT-STA Sample Exam Answers» icon link serves the same document
- TC-02: CT-STA Security Test Analyst › «CT-STA Sample Exam Questions» title link serves the promised document
- TC-03: CT-STA Security Test Analyst › «CT-STA Sample Exam Questions» icon link serves the same document
- TC-02: CT-STA Security Test Analyst › «CT-STA Syllabus» title link serves the promised document
- TC-03: CT-STA Security Test Analyst › «CT-STA Syllabus» icon link serves the same document
- TC-02: CT-STA Security Test Analyst › «ISTQB CT-STA Press Release & FAQs» title link serves the promised document
- TC-03: CT-STA Security Test Analyst › «ISTQB CT-STA Press Release & FAQs» icon link serves the same document
- TC-02: CT-STA Security Test Analyst › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-STA Security Test Analyst › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-STA Security Test Analyst › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-STA Security Test Analyst › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-STA Security Test Analyst › no unexpected materials on the page
- TC-05: CT-STA Security Test Analyst › no materials vanished from the page
- TC-06: CT-STA Security Test Analyst › no two material rows share a download target
- TC-07: CT-STA Security Test Analyst › page offers Accreditation Guidelines

### certifications/pages/certified-tester-security-test-engineer.spec.ts

Describe block: CT-STE Security Test Engineer

- TC-01: CT-STE Security Test Engineer › Download Materials section is present and well-formed
- TC-02: CT-STE Security Test Engineer › «ISTQB CT-STE Sample Exam Answers» title link serves the promised document
- TC-03: CT-STE Security Test Engineer › «ISTQB CT-STE Sample Exam Answers» icon link serves the same document
- TC-02: CT-STE Security Test Engineer › «ISTQB CT-STE Sample Exam Questions» title link serves the promised document
- TC-03: CT-STE Security Test Engineer › «ISTQB CT-STE Sample Exam Questions» icon link serves the same document
- TC-02: CT-STE Security Test Engineer › «ISTQB CT-STE Syllabus» title link serves the promised document
- TC-03: CT-STE Security Test Engineer › «ISTQB CT-STE Syllabus» icon link serves the same document
- TC-02: CT-STE Security Test Engineer › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-STE Security Test Engineer › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-STE Security Test Engineer › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-STE Security Test Engineer › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-STE Security Test Engineer › no unexpected materials on the page
- TC-05: CT-STE Security Test Engineer › no materials vanished from the page
- TC-06: CT-STE Security Test Engineer › no two material rows share a download target
- TC-07: CT-STE Security Test Engineer › page offers Accreditation Guidelines

### certifications/pages/certified-tester-security-tester-ct-sec.spec.ts

Describe block: CT-SEC Security Tester

- TC-01: CT-SEC Security Tester › Download Materials section is present and well-formed
- TC-02: CT-SEC Security Tester › «ISTQB CT-SEC Sample Exam A- Answers» title link serves the promised document
- TC-03: CT-SEC Security Tester › «ISTQB CT-SEC Sample Exam A- Answers» icon link serves the same document
- TC-02: CT-SEC Security Tester › «ISTQB CT-SEC Sample Exam A- Questions» title link serves the promised document
- TC-03: CT-SEC Security Tester › «ISTQB CT-SEC Sample Exam A- Questions» icon link serves the same document
- TC-02: CT-SEC Security Tester › «ISTQB CT-SEC Syllabus» title link serves the promised document
- TC-03: CT-SEC Security Tester › «ISTQB CT-SEC Syllabus» icon link serves the same document
- TC-02: CT-SEC Security Tester › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-SEC Security Tester › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-SEC Security Tester › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-SEC Security Tester › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-SEC Security Tester › no unexpected materials on the page
- TC-05: CT-SEC Security Tester › no materials vanished from the page
- TC-06: CT-SEC Security Tester › no two material rows share a download target
- TC-07: CT-SEC Security Tester › page offers Accreditation Guidelines

### certifications/pages/certified-tester-test-automation-strategy-ct-tas.spec.ts

Describe block: CT-TAS Test Automation Strategy

- TC-01: CT-TAS Test Automation Strategy › Download Materials section is present and well-formed
- TC-02: CT-TAS Test Automation Strategy › «ISTQB CT-TAS Accreditation Guidelines» title link serves the promised document
- TC-03: CT-TAS Test Automation Strategy › «ISTQB CT-TAS Accreditation Guidelines» icon link serves the same document
- TC-02: CT-TAS Test Automation Strategy › «ISTQB CT-TAS Sample Exam Answers» title link serves the promised document
- TC-03: CT-TAS Test Automation Strategy › «ISTQB CT-TAS Sample Exam Answers» icon link serves the same document
- TC-02: CT-TAS Test Automation Strategy › «ISTQB CT-TAS Sample Exam Questions» title link serves the promised document
- TC-03: CT-TAS Test Automation Strategy › «ISTQB CT-TAS Sample Exam Questions» icon link serves the same document
- TC-02: CT-TAS Test Automation Strategy › «ISTQB CT-TAS Syllabus» title link serves the promised document
- TC-03: CT-TAS Test Automation Strategy › «ISTQB CT-TAS Syllabus» icon link serves the same document
- TC-02: CT-TAS Test Automation Strategy › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-TAS Test Automation Strategy › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-TAS Test Automation Strategy › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-TAS Test Automation Strategy › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-TAS Test Automation Strategy › no unexpected materials on the page
- TC-05: CT-TAS Test Automation Strategy › no materials vanished from the page
- TC-06: CT-TAS Test Automation Strategy › no two material rows share a download target
- TC-07: CT-TAS Test Automation Strategy › page offers Accreditation Guidelines

### certifications/pages/certified-tester-usability-testing-ct-ut-v1-retiring.spec.ts

Describe block: CT-UT Usability Testing (retiring)

- TC-01: CT-UT Usability Testing (retiring) › Download Materials section is present and well-formed
- TC-02: CT-UT Usability Testing (retiring) › «ISTQB CT-UT Sample Exam A- Answers» title link serves the promised document
- TC-03: CT-UT Usability Testing (retiring) › «ISTQB CT-UT Sample Exam A- Answers» icon link serves the same document
- TC-02: CT-UT Usability Testing (retiring) › «ISTQB CT-UT Syllabus» title link serves the promised document
- TC-03: CT-UT Usability Testing (retiring) › «ISTQB CT-UT Syllabus» icon link serves the same document
- TC-02: CT-UT Usability Testing (retiring) › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-UT Usability Testing (retiring) › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-UT Usability Testing (retiring) › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-UT Usability Testing (retiring) › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-02: CT-UT Usability Testing (retiring) › «ISTQB_CT-UT_Sample-Exam-A-Questions» title link serves the promised document
- TC-03: CT-UT Usability Testing (retiring) › «ISTQB_CT-UT_Sample-Exam-A-Questions» icon link serves the same document
- TC-04: CT-UT Usability Testing (retiring) › no unexpected materials on the page
- TC-05: CT-UT Usability Testing (retiring) › no materials vanished from the page
- TC-06: CT-UT Usability Testing (retiring) › no two material rows share a download target

### certifications/pages/certified-tester-usability-testing-ct-ut.spec.ts

Describe block: CT-UT Usability Testing

- TC-01: CT-UT Usability Testing › Download Materials section is present and well-formed
- TC-02: CT-UT Usability Testing › «ISTQB CT-UT Accreditation Guidelines» title link serves the promised document
- TC-03: CT-UT Usability Testing › «ISTQB CT-UT Accreditation Guidelines» icon link serves the same document
- TC-02: CT-UT Usability Testing › «ISTQB CT-UT Press Release & FAQs» title link serves the promised document
- TC-03: CT-UT Usability Testing › «ISTQB CT-UT Press Release & FAQs» icon link serves the same document
- TC-02: CT-UT Usability Testing › «ISTQB CT-UT Sample Exam Answers» title link serves the promised document
- TC-03: CT-UT Usability Testing › «ISTQB CT-UT Sample Exam Answers» icon link serves the same document
- TC-02: CT-UT Usability Testing › «ISTQB CT-UT Sample Exam Questions» title link serves the promised document
- TC-03: CT-UT Usability Testing › «ISTQB CT-UT Sample Exam Questions» icon link serves the same document
- TC-02: CT-UT Usability Testing › «ISTQB CT-UT Syllabus» title link serves the promised document
- TC-03: CT-UT Usability Testing › «ISTQB CT-UT Syllabus» icon link serves the same document
- TC-02: CT-UT Usability Testing › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-UT Usability Testing › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-UT Usability Testing › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-UT Usability Testing › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-UT Usability Testing › no unexpected materials on the page
- TC-05: CT-UT Usability Testing › no materials vanished from the page
- TC-06: CT-UT Usability Testing › no two material rows share a download target
- TC-07: CT-UT Usability Testing › page offers Accreditation Guidelines

### certifications/pages/gen-ai.spec.ts

Describe block: CT-GenAI Testing with Generative AI

- TC-01: CT-GenAI Testing with Generative AI › Download Materials section is present and well-formed
- TC-02: CT-GenAI Testing with Generative AI › «CT-GenAI – Accredition Guidelines» title link serves the promised document
- TC-03: CT-GenAI Testing with Generative AI › «CT-GenAI – Accredition Guidelines» icon link serves the same document
- TC-02: CT-GenAI Testing with Generative AI › «CT-GenAI – Syllabus» title link serves the promised document
- TC-03: CT-GenAI Testing with Generative AI › «CT-GenAI – Syllabus» icon link serves the same document
- TC-02: CT-GenAI Testing with Generative AI › «CT-GenAI Release Notes» title link serves the promised document
- TC-03: CT-GenAI Testing with Generative AI › «CT-GenAI Release Notes» icon link serves the same document
- TC-02: CT-GenAI Testing with Generative AI › «CT-GenAI Sample Exam A Answers» title link serves the promised document
- TC-03: CT-GenAI Testing with Generative AI › «CT-GenAI Sample Exam A Answers» icon link serves the same document
- TC-02: CT-GenAI Testing with Generative AI › «CT-GenAI Sample Exam A Questions» title link serves the promised document
- TC-03: CT-GenAI Testing with Generative AI › «CT-GenAI Sample Exam A Questions» icon link serves the same document
- TC-02: CT-GenAI Testing with Generative AI › «ISTQB Exam Structures & Rules Tables» title link serves the promised document
- TC-03: CT-GenAI Testing with Generative AI › «ISTQB Exam Structures & Rules Tables» icon link serves the same document
- TC-02: CT-GenAI Testing with Generative AI › «ISTQB Exam Structures and Rules» title link serves the promised document
- TC-03: CT-GenAI Testing with Generative AI › «ISTQB Exam Structures and Rules» icon link serves the same document
- TC-04: CT-GenAI Testing with Generative AI › no unexpected materials on the page
- TC-05: CT-GenAI Testing with Generative AI › no materials vanished from the page
- TC-06: CT-GenAI Testing with Generative AI › no two material rows share a download target
- TC-07: CT-GenAI Testing with Generative AI › page offers Accreditation Guidelines

### certifications/shared-documents.spec.ts

Describe block: shared documents

- TC-08: shared documents › «ISTQB Exam Structures & Rules Tables» content is correct
- TC-08: shared documents › «ISTQB Exam Structures and Rules» content is correct
- TC-08: shared documents › «ISTQB-CTEL Exam Structure and Rules Expert Level» content is correct
- TC-08: shared documents › «ISTQB-CTEL Expert_Level Rules and Recommendations Expert Level» content is correct
- TC-08: shared documents › «ISTQB-EL Certification Extension Policy» content is correct

### site-health/site-health.spec.ts

Describe block: site health

- TC-12: site health › debug log is not publicly downloadable
- TC-13: site health › a page that does not exist answers 404
- TC-14: site health › diagnostic endpoints require authentication
- TC-15: site health › every partner page in the sitemap resolves
- TC-16: site health › partner data API is not public
- TC-17: site health › directory pages carry no hidden backend payload
- TC-18: site health › key pages load without JavaScript errors
- TC-19: site health › test pages are not published
- TC-20: site health › static files can be cached by browsers
