#!/usr/bin/env node

/**
 * Performance History Cleanup Script
 *
 * Keeps a rolling window of recent measurements in .performance-history/
 * (used as the "hist" baseline in the comparison report) and moves older
 * measurements to monthly files in .performance-history-archive/.
 *
 * The workflow runs every 6 hours (4x/day) with 3 iterations per run, so
 * 14 days ≈ 56 runs ≈ ~170 samples per page and environment: enough for a
 * stable average, short enough to reflect recent changes in a week or two.
 *
 * Override with PERF_HISTORY_RETENTION_DAYS if needed.
 */

const fs = require('fs');
const path = require('path');

const HISTORY_DIR = '.performance-history';
const ARCHIVE_DIR = '.performance-history-archive';
const DEFAULT_RETENTION_DAYS = 14;
const RETENTION_DAYS = Number(process.env.PERF_HISTORY_RETENTION_DAYS) || DEFAULT_RETENTION_DAYS;

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`📁 Created directory: ${dir}`);
  }
}

function readJsonArray(file) {
  if (!fs.existsSync(file)) return [];
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  return Array.isArray(data) ? data : [];
}

/**
 * Append measurements to monthly archive files (performance-<env>-YYYY-MM.json),
 * merging with what is already there instead of overwriting it.
 */
function archiveMeasurements(environment, measurements) {
  const byMonth = {};
  measurements.forEach(m => {
    const month = String(m.timestamp || 'unknown').slice(0, 7);
    (byMonth[month] = byMonth[month] || []).push(m);
  });

  Object.entries(byMonth).forEach(([month, items]) => {
    const archiveFile = path.join(ARCHIVE_DIR, `performance-${environment}-${month}.json`);
    const merged = [...readJsonArray(archiveFile), ...items]
      .sort((a, b) => String(a.timestamp).localeCompare(String(b.timestamp)));
    fs.writeFileSync(archiveFile, JSON.stringify(merged, null, 2));
    console.log(`📦 ${environment}: Archived ${items.length} measurements to ${path.basename(archiveFile)}`);
  });
}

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

    const recent = [];
    const archived = [];

    data.forEach(measurement => {
      const measDate = new Date(measurement.timestamp);
      // Keep entries without a valid timestamp rather than silently archiving them
      if (isNaN(measDate) || measDate >= cutoffDate) {
        recent.push(measurement);
      } else {
        archived.push(measurement);
      }
    });

    // Archive first, so data is never lost if writing the history fails
    if (archived.length > 0) {
      archiveMeasurements(environment, archived);
    }

    fs.writeFileSync(historyFile, JSON.stringify(recent, null, 2));
    console.log(`✅ ${environment}: Kept ${recent.length} measurements from the last ${RETENTION_DAYS} days`);
  } catch (error) {
    console.error(`❌ Error processing ${environment}:`, error.message);
  }
}

function main() {
  console.log('🧹 Starting performance history cleanup...\n');

  ensureDir(HISTORY_DIR);
  ensureDir(ARCHIVE_DIR);

  console.log(`📅 Retention period: last ${RETENTION_DAYS} days\n`);

  cleanupEnvironment('staging');
  cleanupEnvironment('production');

  console.log('\n✨ Cleanup complete!');
}

main();
