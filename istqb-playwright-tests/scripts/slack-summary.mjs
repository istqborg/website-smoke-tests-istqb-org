#!/usr/bin/env node
/**
 * Build the Slack message for a CI run from results.json (Playwright JSON reporter).
 * Prints the payload (JSON) to stdout; the workflow sends it with slackapi/slack-github-action.
 *
 * Env: ENVIRONMENT (production|staging), JOB_STATUS (success|failure|cancelled),
 *      RUN_URL, EVENT (schedule|workflow_dispatch), REF (branch name).
 */
import { readFileSync, existsSync } from 'node:fs';

const env = process.env.ENVIRONMENT ?? 'unknown';
const jobStatus = process.env.JOB_STATUS ?? 'unknown';
const runUrl = process.env.RUN_URL ?? '';
const trigger = { schedule: 'weekly schedule', workflow_dispatch: 'manual run' }[process.env.EVENT] ?? process.env.EVENT ?? '';
const site = env === 'production' ? 'https://istqb.org' : 'https://staging.istqbdev.cloud';

const MAX_LISTED = 5;

function collect(results) {
  const out = { passed: 0, known: 0, failed: [], knownFixed: [], skipped: 0, flaky: 0 };
  const walk = (suite, path) => {
    const here = suite.title && !suite.title.endsWith('.ts') ? [...path, suite.title] : path;
    for (const spec of suite.specs ?? []) {
      for (const t of spec.tests ?? []) {
        const title = [...here, spec.title].join(' › ');
        if (t.status === 'skipped') out.skipped++;
        else if (t.status === 'flaky') out.flaky++;
        else if (t.status === 'unexpected') (t.expectedStatus === 'failed' ? out.knownFixed : out.failed).push(title);
        else if (t.expectedStatus === 'failed') out.known++;
        else out.passed++;
      }
    }
    for (const child of suite.suites ?? []) walk(child, here);
  };
  for (const suite of results.suites ?? []) walk(suite, []);
  return out;
}

const list = (titles) =>
  titles.slice(0, MAX_LISTED).map((t) => `• ${t}`).join('\n') +
  (titles.length > MAX_LISTED ? `\n• … and ${titles.length - MAX_LISTED} more (see the report)` : '');

let icon;
let headline;
const details = [];

if (!existsSync('results.json')) {
  icon = ':x:';
  headline = `the run ${jobStatus === 'cancelled' ? 'was cancelled' : 'failed'} before the tests produced results (install, typecheck or site outage)`;
} else {
  const r = collect(JSON.parse(readFileSync('results.json', 'utf8')));
  const problems = r.failed.length + r.knownFixed.length;
  icon = problems === 0 && jobStatus === 'success' ? ':white_check_mark:' : ':x:';
  headline = problems === 0
    ? `all clear: ${r.passed} passed`
    : `${r.failed.length} new failure(s)${r.knownFixed.length ? `, ${r.knownFixed.length} known issue(s) now pass` : ''}`;
  const counts = [`${r.passed} passed`, `${r.known} known issues (expected failures)`];
  if (r.flaky) counts.push(`${r.flaky} flaky`);
  if (r.skipped) counts.push(`${r.skipped} skipped`);
  details.push(counts.join(' · '));
  if (r.failed.length) details.push(`*New failures:*\n${list(r.failed)}`);
  if (r.knownFixed.length) {
    details.push(`*Known issues that now pass* (remove them from \`src/data/known-issues.ts\` and close the issue):\n${list(r.knownFixed)}`);
  }
}

const text = `${icon} Playwright certification pages · *${env}* (${site}) · ${headline}`;
const payload = {
  text,
  blocks: [
    { type: 'section', text: { type: 'mrkdwn', text } },
    ...details.map((d) => ({ type: 'section', text: { type: 'mrkdwn', text: d } })),
    {
      type: 'context',
      elements: [{ type: 'mrkdwn', text: `${trigger}${process.env.REF ? ` · ${process.env.REF}` : ''} · <${runUrl}|Run details and HTML report>` }],
    },
  ],
};
process.stdout.write(JSON.stringify(payload, null, 2) + '\n');
