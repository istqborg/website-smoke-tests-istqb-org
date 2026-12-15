# Performance History Archive

This directory contains archived performance measurements that fell out of the rolling 14-day window kept in `.performance-history/`.

Data is automatically rotated here by the `cleanup-performance-history.js` script which runs as part of the CI workflow. Old measurements are preserved for historical reference but not used in current performance comparisons.

**Files:**
- `performance-[environment]-YYYY-MM.json` — Measurements taken in the given month (new data is appended)
- `performance-[environment]-archived-before-YYYY-MM-DD.json` — Older one-off archives (legacy format)

**Structure:** Each archive file contains an array of measurement objects with timestamps, page names, and metrics.

To restore archived data, simply move files back to `.performance-history/` directory.
