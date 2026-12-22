#!/usr/bin/env node
/**
 * Re-run the failed jobs of a workflow run once when every failure is "Site not reachable".
 *
 * Some GitHub runners cannot connect to the site under test (see scripts/check-site-reachable.sh).
 * A re-run gets a new runner, usually with another address, so such a run is re-run automatically.
 * A run is re-run only when all of these hold:
 *   - it completed with the conclusion "failure",
 *   - it is the first attempt (at most one automatic re-run),
 *   - every failed job failed at the step "Check that the site is reachable".
 * A job that failed anywhere else (a real test failure, install, typecheck) means no re-run.
 *
 * Usage: node scripts/rerun-unreachable.mjs <run id>
 * Env:   GITHUB_REPOSITORY (owner/repo), GITHUB_TOKEN (actions: write; optional with DRY_RUN for a
 *        public repository), DRY_RUN=1 to decide without re-running, ATTEMPT=<n> to judge an earlier
 *        attempt of the run (implies DRY_RUN; for checking this script on past runs).
 * Exit:  0 when the run was re-run or needs no re-run, 1 on an API error.
 */
const REACHABILITY_STEP = 'Check that the site is reachable';

const runId = process.argv[2];
const repo = process.env.GITHUB_REPOSITORY;
const token = process.env.GITHUB_TOKEN;
const attempt = process.env.ATTEMPT ? Number(process.env.ATTEMPT) : undefined;
const dryRun = process.env.DRY_RUN === '1' || attempt !== undefined;
if (!runId || !repo) {
  console.error('usage: GITHUB_REPOSITORY=owner/repo node scripts/rerun-unreachable.mjs <run id>');
  process.exit(1);
}

async function api(path, method = 'GET', retries = 2) {
  const res = await fetch(`https://api.github.com/repos/${repo}${path}`, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  // The jobs endpoint sometimes answers 502 for a moment
  if (res.status >= 500 && retries > 0) {
    await new Promise((r) => setTimeout(r, 5000));
    return api(path, method, retries - 1);
  }
  if (!res.ok) throw new Error(`${method} ${path}: HTTP ${res.status} ${await res.text()}`);
  return res.status === 204 || res.status === 201 ? null : res.json();
}

/** Why the run is not re-run, or null when it should be. */
function reasonNotToRerun(run, jobs) {
  if (run.status !== 'completed') return `the run is ${run.status}`;
  if (run.conclusion !== 'failure') return `the run's conclusion is ${run.conclusion}`;
  if (run.run_attempt !== 1) return `this is attempt ${run.run_attempt}; only the first attempt is re-run automatically`;
  const failed = jobs.filter((j) => j.conclusion === 'failure');
  if (failed.length === 0) return 'no job failed';
  const other = failed.filter((j) => !j.steps.some((s) => s.name === REACHABILITY_STEP && s.conclusion === 'failure'));
  if (other.length > 0) {
    const where = other.map((j) => {
      const step = j.steps.find((s) => s.conclusion === 'failure');
      return `"${j.name}" at ${step ? `"${step.name}"` : 'no step (setup or timeout)'}`;
    });
    return `a job failed for another reason: ${where.join(', ')}`;
  }
  return null;
}

try {
  const run = await api(attempt ? `/actions/runs/${runId}/attempts/${attempt}` : `/actions/runs/${runId}`);
  const { jobs } = await api(`/actions/runs/${runId}/attempts/${run.run_attempt}/jobs?per_page=100`);
  console.log(`Run ${runId}: "${run.name}", ${run.event} on ${run.head_branch}, attempt ${run.run_attempt}, ${run.conclusion}`);
  for (const j of jobs.filter((j) => j.conclusion === 'failure')) {
    console.log(`  failed: ${j.name} (${j.steps.find((s) => s.conclusion === 'failure')?.name ?? 'no step'})`);
  }
  const reason = reasonNotToRerun(run, jobs);
  if (reason) {
    console.log(`No re-run: ${reason}.`);
  } else if (dryRun) {
    console.log('Would re-run the failed jobs: the site was not reachable from their runners (DRY_RUN).');
  } else {
    await api(`/actions/runs/${runId}/rerun-failed-jobs`, 'POST');
    console.log('Re-running the failed jobs: the site was not reachable from their runners.');
    console.log(`::notice title=Re-run started::${run.html_url}`);
  }
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
