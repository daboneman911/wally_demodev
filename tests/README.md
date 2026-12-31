# Tests

End-to-end tests for the Wally Dashboard. Each one drives a real headless
Chromium against `index.html`, so they exercise the app as it actually runs
rather than testing functions in isolation.

They exist because the app is plain HTML, CSS and JS (`index.html`, `css/`, `js/`) with no build step and
no framework: the only way to know a change to the DOP tab did not quietly
break the grace window is to open the page and check.

## Running them

```sh
./tests/run.sh              # everything
./tests/run.sh roster obs   # only tests matching these words
```

`run.sh` serves the repo on port 8899 (override with `WALLY_TEST_PORT`) and
reuses a server already listening there. A server it started itself is
stopped when the run ends, including on Ctrl-C or a kill, along with any test and
browser still running. A test passes when it prints
`ALL PASS`; failures print their whole output.

The full suite launches a browser per test and takes several minutes. Running
one file directly is much faster while iterating:

```sh
cd tests && python3 test_dop_dynamic.py
```

## One-time setup

```sh
python3 -m pip install --user playwright
python3 -m playwright install chromium
```

On macOS the `playwright` binary installs to `~/Library/Python/3.9/bin`;
`run.sh` adds that to `PATH` itself.

## What is covered

| Test | Covers |
| --- | --- |
| `test_hour_math` | Whole-minute hour math, matching the TMS (seconds dropped) |
| `test_dop_dynamic` | Roles follow hours: most = Belt, next two = Bulk, rest Unload |
| `test_cut_ranking` | Cut employees stay ranked on frozen hours, not pinned to a role |
| `test_cut_hours` | Cutting stops the clock without discarding hours |
| `test_cut_edit` | Editing a cut employee's start and end times |
| `test_uncut` / `test_reinstate_hours` | Reinstating resumes from hours already banked |
| `test_no_sheet_writes` | Under automation nothing is ever POSTed to the real Apps Script sheet |
| `test_no_demo` | Demo mode removed; old 'demo' state boots idle; a real shift runs clean |
| `test_no_active_tab` | Active tab removed; dashboard door detail still assigns, notes, edits and finishes |
| `test_cpu_suggest` | CPU suggestion bar: trailer prefixes and account numbers predicted while typing, learned from use |
| `test_cpu_only_mode` | CPU Only Mode opens onboarding on CPU with the Wally option hidden, and persists |
| `test_cpu_hold` | Tapping the Start button or hours meter opens options with a CPU Only switch; holding switches it directly |
| `test_door_options` | The options button on open, active and CPU doors: notes, history, unavailable, edit, move |
| `test_log_filter` | Door buttons and the filter window: highlight follows the tap, counts, clean start from a door |
| `test_uniform_windows` | Every window has the same header, close button, cards and buttons, and fits 375px |
| `test_door_grid` | Dashboard cards: door colors, state on the ring and in words, averages by type, counts at the doors, CPU moved off the wall, centered header, taps, settings sections |
| `test_usual` | Onboarding hint and trend arrows, the 12-hour cache, no passcode or an old script; `usualTimes()` in Node |
| `test_helpers` | Helpers on a door or a finished log: half credit, totals unchanged, swaps earn none, rename, end of shift, start time set for later tonight |
| `test_sheet_rows` | Code.gs in Node on a mock sheet: helper columns, shift end with PPH, averages, timeline order, `fixOldRows()` with its backup, KPI scores and totals |
| `test_sheet_search` | Spreadsheet search in Logs, and the lookup in Code.gs run in Node: passcode, lockout, read-only, old script writes nothing |
| `test_grace` | Grace window anchored to the shift-start minute, not `:00` |
| `test_shift_meter` | Start pill transforms into the live hours/PPH meter |
| `test_start_prompt` | Onboarding while idle offers to start the shift, once |
| `test_pph` / `test_live_pph` | PPH against the 500 target; red under, green at or above |
| `test_hours_tile` / `test_derived` | Dashboard tiles mirror the DOP tab |
| `test_observation` | Rotation, skip, and cycle behaviour |
| `test_obs_dop_gate` | Reassignment waits until DOP is met, not the first clock-in |
| `test_obs_edit` | Editing a past observation, and what that does to the cycle |
| `test_checklist` | Nightly checklist, observation two-way sync, share on completion |
| `test_roster` | PS9 Twilight badging, blue vests, permanent members, shift-end purge |
| `test_team_edit` | Apostrophes in names, renaming onto an existing name, backup format gate |
| `test_name_edit` | Rename keeps PS9/permanent roles through End Shift; capitalization edits stick; case-insensitive duplicates; observation history and off-team log names follow |
| `test_idle_time` | Idle minutes between a door's completion and its next arrival; first trailer per shift and last night's completion get none; unavailable time excluded; restarts at Start Shift |
| `test_idle_summary` | Apps Script Idle Summary sheet, run in Node against a mocked spreadsheet: shift-date grouping, totals, filters, by-door table, error isolation |
| `test_idle_stats_tab` | Logs tab Idle Time section: empty state, totals, per-door rows worst first, other-shift logs ignored, fits 375px |
| `test_log_stats` | Logs tab statistics through a real shift: live tiles, unloader averages and current door, hourly rows, idle/dwell now, row details, live refresh, undo / log edit / bay move keep true times, incompletes not counted |
| `test_log_times` | Correcting a log's times: derived minutes, next trailer's idle, completion hour, sheet re-send, midnight, rejected times, untouched save |
| `test_log_export` | CSV columns line up and carry unload/dwell/idle; PDF tables match the Logs tab, tonight only, no incompletes |
| `test_dwell` | Dwell (arrival to labor) through staged onboarding and Edit Active; 0 dwell reaches the sheet; Logs tab Dwell Time section |
| `test_idle_alert` | Dashboard idle timers: red past 10 min while a shift runs, all doors 9-16, Avg idle label, cleared at End Shift, none on unavailable doors |
| `test_auto_shift` | Auto start Monday-Friday, end at 05:00, no restart after a manual end, late reopen (Saturday, Monday) closes as of 05:00 with the right date and totals, Settings switch |
| `test_dop_port` | DOP port (docs/dop-port/PLAN.md): 5/2-9/2 plan picker, MET at 1+2+N per plan, bad saved plan, fits 375px; final-roster migration carries hours, flags, observations, logs and trailers |
| `test_dop_board` | DOP tap-to-toggle, options sheet, move to another line and back, lock, later start times, End Shift with a moved person, rows fit 375px |
| `test_dop_start_time` | DOP clocks start at the scheduled shift start, never at the tap: reserved before the shift, early Start Shift, mid-shift Start, Auto Start, Friday 19:30, after midnight + reload, custom start |
| `test_reset_backup` | Reset keeps setup; backup round-trips; bad files refused |
| `test_layout_fit` | Dashboard fits without scrolling at iPhone sizes |
| `test_offline` | Service worker: offline launch, update lifecycle, opt-out |
| `test_corrupt_storage` | Damaged localStorage never blocks boot; recovery screen |
| `test_webhook_queue` | A refused record parks instead of blocking the sync queue |
| `test_shift_boundary` | Stats describe tonight only; pre-shift hour math |
| `test_roster_editing` | PS9 Twilight / Permanent editable in-app; flags overlay defaults |
| `test_shift_schedule` | Mon-Thu 20:00 / Fri 19:30 defaults; one-time move of stored Wed/Thu 20:15 |
| `test_shift_day_fixes` | Start Shift re-reads tonight's schedule without a reload; SHIFT_END dated by shift day; shared wally total is exact |

## Writing one

`_boot.py` has the shared setup: it launches the browser, loads the page,
collects console and page errors, and stubs out the observation DOP check so
it does not fire mid-test.

```python
from _boot import boot
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b, pg, errs = boot(p)
    ok = True
    # ... drive the page, set ok &= <assertion> ...
    print('\nALL PASS' if ok else '\nFAILURES')
    print('errors:', errs if errs else 'none')
    b.close()
```

Two things worth knowing, both of which have caused false failures before:

- **Hours advance on whole minutes.** A test that reads hours, waits, and
  reads again will see a jump if a real minute rolls over in between. Wait
  clear of the boundary first, as `test_cut_hours` does.
- **Do not hardcode clock times, and anchor to the shift day.** A test that clocks someone in at 19:00
  breaks when run in the morning. Use offsets from `Date.now()`. Anything
  keyed by observation day needs the same rollback `obsTodayKey()` does
  (before noon the shift day is *yesterday*) — seeding against the plain
  calendar date is what made `test_reset_backup` fail only before lunch.

- **An unhandled dialog is auto-dismissed.** A `confirm()` nobody answers
  returns false, so a guard that refuses and a path that never got that far
  look identical. Stub `prompt`/`confirm`/`alert` in the page when the thing
  under test is behind one, as `test_team_edit` does.

Screenshots written by tests go to `tests/screenshots/`, which is ignored.
