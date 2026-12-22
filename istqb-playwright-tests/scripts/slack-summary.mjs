#!/usr/bin/env node
/**
 * Build the Slack message for a CI run from results.json (Playwright JSON reporter).
 * Prints the payload (JSON) to stdout; the workflow sends it with slackapi/slack-github-action.
 *
 * Every failed, skipped, flaky and known-issue test is listed by name, and the run is compared
 * test by test with the previous one, so a test that starts being skipped, or disappears, is visible.
 *
 * Files: writes status.json (the status of every test; uploaded as an artifact) and compares it with
 *        previous/status.json (downloaded from the previous run) when that file exists.
 *
 * Env: ENVIRONMENT (production|staging), JOB_STATUS (success|failure|cancelled),
 *      RUN_URL, EVENT (schedule|push|workflow_dispatch), REF (branch name), TEST_SCOPE (full|no-documents|site-health),
 *      SITE_PROBLEM (message of scripts/check-site-reachable.sh, empty when the site was reachable),
 *      RUN_ATTEMPT (github.run_attempt; on the first attempt an unreachable site is re-run automatically).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const env = process.env.ENVIRONMENT ?? 'unknown';
const jobStatus = process.env.JOB_STATUS ?? 'unknown';
const runUrl = process.env.RUN_URL ?? '';
const scope = process.env.TEST_SCOPE || 'full';
const suiteName = { full: 'full scan', 'no-documents': 'pages, no document downloads', 'site-health': 'site health' }[scope] ?? scope;
const trigger = { schedule: scope === 'full' ? 'weekly schedule' : 'daily schedule', workflow_dispatch: 'manual run', push: 'push' }[process.env.EVENT] ?? process.env.EVENT ?? '';
const site = env === 'production' ? 'https://istqb.org' : 'https://staging.istqbdev.cloud';

const STATUS_FILE = 'status.json';
const PREVIOUS_FILE = 'previous/status.json';

// Slack rejects a message with more than 50 blocks or a section text over 3000 characters.
const MAX_BLOCKS = 48;
const MAX_TEXT = 2900;
const MAX_REASON = 200;

const LABEL = {
  passed: 'passed',
  failed: 'failed',
  known: 'known issue',
  fixed: 'known issue that now passes',
  skipped: 'skipped',
  flaky: 'flaky',
};

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const firstLine = (s) => {
  const line = (s ?? '').replace(/\u001b\[[0-9;]*m/g, '').split('\n')[0].replace(/^Error: /, '').trim();
  return line.length > MAX_REASON ? `${line.slice(0, MAX_REASON)}…` : line;
};
const count = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`;

function statusOf(t) {
  if (t.status === 'skipped') return 'skipped';
  if (t.status === 'flaky') return 'flaky';
  if (t.status === 'unexpected') return t.expectedStatus === 'failed' ? 'fixed' : 'failed';
  return t.expectedStatus === 'failed' ? 'known' : 'passed';
}

/** { "file › describe › title": { status, group, title, reason?, issue? } } */
function collect(results) {
  const tests = {};
  const walk = (suite, path) => {
    const here = suite.title && !suite.title.endsWith('.ts') ? [...path, suite.title] : path;
    for (const spec of suite.specs ?? []) {
      for (const t of spec.tests ?? []) {
        const status = statusOf(t);
        const entry = { status, group: here.join(' › '), title: spec.title };
        const note = (type) => t.annotations?.find((a) => a.type === type)?.description;
        if (status === 'skipped') entry.reason = firstLine(note('skip')) || 'no reason given';
        if (status === 'failed' || status === 'flaky') {
          entry.reason = firstLine(t.results?.find((r) => r.error)?.error.message) || 'no error message';
        }
        if (note('issue')) entry.issue = note('issue');
        tests[[spec.file ?? suite.file, ...here, spec.title].join(' › ')] = entry;
      }
    }
    for (const child of suite.suites ?? []) walk(child, here);
  };
  for (const suite of results.suites ?? []) walk(suite, []);
  return tests;
}

const nameOf = (e) => escape([e.group, e.title].filter(Boolean).join(' › '));
const withReason = (e) => `• ${nameOf(e)}${e.reason ? `\n      _${escape(e.reason)}_` : ''}`;
const issueLink = (url) => (url ? `<${url}|#${url.split('/').pop()}>` : 'no issue');

/** Known issues, one line per GitHub issue and test title, with the pages concerned. */
function knownLines(entries) {
  const groups = new Map();
  for (const e of entries) {
    const key = `${e.issue ?? ''}\n${e.title}`;
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  return [...groups.values()].map(
    (g) => `• ${issueLink(g[0].issue)} ${escape(g[0].title)} (${g.length}): ${g.map((e) => escape(e.group)).join(', ')}`,
  );
}

function compare(before, now) {
  const added = [];
  const removed = [];
  const changed = [];
  for (const [key, e] of Object.entries(now)) {
    const old = before[key];
    if (!old) added.push(`• ${nameOf(e)} (${LABEL[e.status]})`);
    else if (old.status !== e.status) {
      changed.push(`• ${nameOf(e)}: ${LABEL[old.status]} → *${LABEL[e.status]}*${e.reason ? `\n      _${escape(e.reason)}_` : ''}`);
    } else if (e.status === 'skipped' && old.reason !== e.reason) {
      changed.push(`• ${nameOf(e)}: still skipped, for another reason\n      _${escape(old.reason ?? '')}_ → _${escape(e.reason)}_`);
    }
  }
  for (const [key, e] of Object.entries(before)) {
    if (!now[key]) removed.push(`• ${nameOf(e)} (was: ${LABEL[e.status]})`);
  }
  return { added, removed, changed };
}

/** A titled list as one or more section texts, each within Slack's length limit. */
function sections(title, lines) {
  if (!lines.length) return [];
  const out = [];
  let current = `*${title}*`;
  for (const full of lines) {
    const line = full.length > MAX_TEXT - 200 ? `${full.slice(0, MAX_TEXT - 200)}…` : full;
    if (current.length + line.length + 1 > MAX_TEXT) {
      out.push(current);
      current = line;
    } else current += `\n${line}`;
  }
  return [...out, current];
}

let icon;
let headline;
const details = [];

if (!existsSync('results.json')) {
  icon = ':x:';
  headline = process.env.SITE_PROBLEM
    ? escape(process.env.SITE_PROBLEM) +
      (process.env.RUN_ATTEMPT === '1'
        ? ' The job is re-run once automatically unless another job failed for a different reason.'
        : '')
    : `the run ${jobStatus === 'cancelled' ? 'was cancelled' : 'failed'} before the tests produced results (install, typecheck or site outage)`;
} else {
  const tests = collect(JSON.parse(readFileSync('results.json', 'utf8')));
  writeFileSync(STATUS_FILE, JSON.stringify({ environment: env, runUrl, tests }, null, 1) + '\n');

  const all = Object.values(tests);
  const by = (status) => all.filter((e) => e.status === status);
  const [passed, failed, known, fixed, skipped, flaky] = ['passed', 'failed', 'known', 'fixed', 'skipped', 'flaky'].map(by);

  let previous = null;
  try {
    previous = JSON.parse(readFileSync(PREVIOUS_FILE, 'utf8'));
  } catch {
    // First run with this script, or the previous artifact has expired: nothing to compare with.
  }
  const diff = previous?.tests ? compare(previous.tests, tests) : null;
  const changes = diff ? diff.added.length + diff.removed.length + diff.changed.length : 0;

  const problems = failed.length + fixed.length;
  if (problems || jobStatus !== 'success') icon = ':x:';
  else icon = skipped.length || flaky.length || diff?.removed.length ? ':warning:' : ':white_check_mark:';

  const parts = [];
  if (failed.length) parts.push(count(failed.length, 'new failure'));
  if (fixed.length) parts.push(`${count(fixed.length, 'known issue')} now passing`);
  if (!problems) parts.push(jobStatus === 'success' ? 'no new failures' : `no failed tests, but the job ended as ${jobStatus}`);
  if (skipped.length) parts.push(`${count(skipped.length, 'test')} NOT checked (skipped)`);
  if (changes) parts.push(`${count(changes, 'change')} since the previous run`);
  headline = parts.join(', ');

  details.push(
    [
      `${all.length} tests`,
      `${passed.length} passed`,
      `${failed.length} failed`,
      `${skipped.length} skipped`,
      `${known.length} known issues`,
      ...(fixed.length ? [`${fixed.length} known issues now passing`] : []),
      ...(flaky.length ? [`${flaky.length} flaky`] : []),
    ].join(' · '),
  );
  details.push(...sections(`:x: New failures (${failed.length})`, failed.map(withReason)));
  details.push(...sections(`:fast_forward: Skipped, not checked (${skipped.length})`, skipped.map(withReason)));

  if (!diff) details.push('_No previous run to compare with._');
  else {
    const link = previous.runUrl ? `<${previous.runUrl}|the previous run>` : 'the previous run';
    if (!changes) details.push(`No changes compared with ${link}.`);
    else {
      details.push(`*Compared with ${link}:* ${diff.changed.length} changed status, ${diff.removed.length} disappeared, ${diff.added.length} new`);
      details.push(...sections(`:arrows_counterclockwise: Changed status (${diff.changed.length})`, diff.changed));
      details.push(...sections(`:heavy_minus_sign: Disappeared from the run (${diff.removed.length})`, diff.removed));
      details.push(...sections(`:heavy_plus_sign: New in the run (${diff.added.length})`, diff.added));
    }
  }

  details.push(
    ...sections(`Known issues that now pass (${fixed.length}): remove them from \`src/data/known-issues.ts\` and close the issue`,
      fixed.map((e) => `• ${issueLink(e.issue)} ${nameOf(e)}`)),
  );
  details.push(...sections(`Flaky, passed on retry (${flaky.length})`, flaky.map(withReason)));
  details.push(...sections(`Known issues, still failing (${known.length})`, knownLines(known)));
}

if (details.length > MAX_BLOCKS - 2) {
  const hidden = details.length - (MAX_BLOCKS - 3);
  details.splice(MAX_BLOCKS - 3, hidden, `:warning: *The message is too long for Slack: ${hidden} more section(s) are left out, see the run details.*`);
}

const text = `${icon} Playwright ${suiteName} · *${env}* (${site}) · ${headline}`;
const payload = {
  text,
  unfurl_links: false,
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
