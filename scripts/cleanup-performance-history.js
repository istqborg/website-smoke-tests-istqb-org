#!/usr/bin/env node

/**
 * Performance History Cleanup Script
 *
 * Keeps a rolling window of recent measurements in .performance-history/
 * (used as the "hist" baseline in the comparison report) and drops anything
 * older. No archive is kept.
 *
 * The workflow runs once a day with 3 iterations per run, so 21 days ≈ 21 runs
 * ≈ 63 samples per page and environment (plus pushes and manual runs): enough for a
 * stable average, short enough to reflect recent changes in two or three weeks.
 *
 * Override with PERF_HISTORY_RETENTION_DAYS if needed.
 */

const fs = require('fs');
const path = require('path');

const HISTORY_DIR = '.performance-history';
const DEFAULT_RETENTION_DAYS = 21;
const RETENTION_DAYS = Number(process.env.PERF_HISTORY_RETENTION_DAYS) || DEFAULT_RETENTION_DAYS;

function cleanupEnvironment(environment) {
  const historyFile = path.join(HISTORY_DIR, `performance-${environment}.json`);

  if (!fs.existsSync(historyFile)) {
    console.log(`⏭️  No history file found for ${environment}`);
    return;
  }

  try {
    const data = JSON.parse(fs.readFileSync(historyFile, 'utf8'));
    if (!Array.isArray(data)) {
      console.log(`⚠️  Invalid data format for ${environment}`);
      return;
    }

    const cutoffDate = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);

    // Entries without a valid timestamp are kept rather than silently dropped
    const recent = data.filter(m => {
      const measDate = new Date(m.timestamp);
      return isNaN(measDate) || measDate >= cutoffDate;
    });

    fs.writeFileSync(historyFile, JSON.stringify(recent, null, 2));
    console.log(`✅ ${environment}: Kept ${recent.length}, removed ${data.length - recent.length} measurements older than ${RETENTION_DAYS} days`);
  } catch (error) {
    console.error(`❌ Error processing ${environment}:`, error.message);
  }
}

function main() {
  console.log('🧹 Starting performance history cleanup...\n');
  console.log(`📅 Retention period: last ${RETENTION_DAYS} days\n`);

  cleanupEnvironment('staging');
  cleanupEnvironment('production');

  console.log('\n✨ Cleanup complete!');
}

main();
