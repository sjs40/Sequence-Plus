---
name: Runner config columns added but existing data has NULLs
description: on_1b/on_2b/on_3b columns were added via ALTER TABLE; historical data has NULLs until next pipeline reload.
---

## Rule
Columns `on_1b`, `on_2b`, `on_3b` (BIGINT) were added to the pitches table via `init_db()` migration in `db.py`. They are also in `KEEP_COLS` in `data_pipeline.py`.

Existing loaded data has `NULL` for all three columns. The runner_config CASE expression maps all NULLs → `'empty'`, so the runner-config-matrix endpoint returns data only for `runner_config='empty'` until a fresh data load is triggered.

## Why
The ALTER TABLE migration is idempotent (checks existing columns). Data pipeline must be re-run to populate real values from Statcast rows (which do have on_1b/on_2b/on_3b).

## How to apply
Runner Config card on LiveGame shows "No data for this configuration" for any non-empty runner state — this is correct graceful degradation. After `Refresh Data` / pipeline reload, real values populate.
