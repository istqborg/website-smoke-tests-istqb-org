#!/usr/bin/env node
/**
 * Update the materials baseline from the last scan (.scan/scan.json).
 *
 * Use it after a deliberate change on the site (a new document version,
 * a new or removed material) made the baseline tests fail:
 *
 *   npx playwright test tests/certifications/pages/<page>.spec.ts   # fresh scan
 *   npm run baseline:update -- --page <slug>                         # accept it
 *
 * Without --page every page in the scan is updated. TARGET_ENV (prod|dev)
 * selects the baseline file, as for the tests. Review the git diff before
 * committing: the baseline is what the tests treat as correct.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = (process.env.TARGET_ENV ?? 'prod').trim().toLowerCase() || 'prod';
const targetFile = join(root, 'config', 'targets', `${target}.json`);
if (!existsSync(targetFile)) {
  console.error(`Unknown TARGET_ENV "${target}" (no ${targetFile})`);
  process.exit(1);
}
const baselineFile = join(root, JSON.parse(readFileSync(targetFile, 'utf8')).baseline);
const scanFile = join(root, '.scan', 'scan.json');
if (!existsSync(scanFile)) {
  console.error('No .scan/scan.json: run the page tests first, they make the scan.');
  process.exit(1);
}

const args = process.argv.slice(2);
const pages = new Set();
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--page' && args[i + 1]) pages.add(args[++i]);
  else if (args[i].startsWith('--page=')) pages.add(args[i].slice('--page='.length));
  else {
    console.error(`Unknown argument: ${args[i]}`);
    process.exit(1);
  }
}

const scan = JSON.parse(readFileSync(scanFile, 'utf8'));
const baseline = JSON.parse(readFileSync(baselineFile, 'utf8'));
const unknown = [...pages].filter((slug) => !scan.pages[slug]);
if (unknown.length) {
  console.error(`Not in the scan: ${unknown.join(', ')}`);
  process.exit(1);
}

const changes = [];
const next = { ...baseline };
for (const [slug, page] of Object.entries(scan.pages)) {
  if (pages.size && !pages.has(slug)) continue;
  if (!page.pageOk) {
    console.warn(`skip ${slug}: page did not load in the scan (${page.pageError ?? 'unknown'})`);
    continue;
  }
  const prefix = `${slug} :: `;
  const onPage = new Set();
  for (const row of page.rows) {
    const key = prefix + row.label;
    onPage.add(key);
    const t = row.title;
    if (!t || !t.fetched || t.problems.length || !t.sha256) {
      console.warn(`keep ${key}: title link was not fetched cleanly (${t?.problems?.join('; ') || 'not fetched'})`);
      continue;
    }
    const entry = {
      filename: t.filename,
      sha256: t.sha256,
      bytes: t.bytes,
      titleDownloadId: row.titleDownloadId,
      iconDownloadId: row.iconDownloadId,
    };
    const old = baseline[key];
    if (!old) changes.push(`+ ${key} (${entry.filename})`);
    else if (JSON.stringify(old) !== JSON.stringify(entry)) changes.push(`~ ${key} (${old.filename} -> ${entry.filename})`);
    next[key] = entry;
  }
  for (const key of Object.keys(baseline)) {
    if (key.startsWith(prefix) && !onPage.has(key)) {
      changes.push(`- ${key}`);
      delete next[key];
    }
  }
}

if (changes.length === 0) {
  console.log(`${baselineFile}: no changes.`);
} else {
  writeFileSync(baselineFile, JSON.stringify(next, null, 1) + '\n', 'utf8');
  console.log(`${baselineFile}: ${changes.length} change(s)\n${changes.join('\n')}`);
}
