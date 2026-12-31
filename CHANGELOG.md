# Changelog

### [Sheet 6.24] - 2026-12-30

`Code.gs` only. KPI Dashboard lists Wallies, CPUs, then Overall (their sum) in the team, staff and totals tables, replacing "Trailers". Live View's leaderboard and Shift Flow use the same labels and order instead of "Total".

### [Sheet 6.23] - 2026-12-30

`Code.gs` only, no app change. **KPI Dashboard rebuilt** (`buildKpi`, `writeKpi`): team numbers against the 30 days before; staff ranked by a score of half speed, half output, with each trailer weighed by its usual time; speed by week instead of all-time weekday averages; month and all-time totals. The shift in progress is left out of scores. **Fix:** a `NEW_SHIFT` row made `updateDashboards()` skip every earlier row, which emptied the month and all-time tables until the first finish.

### [8.5] - 2026-12-30

**Usual times and trends.** `js/usual.js` (new) fetches `{usual:true}` through the existing passcode-checked lookup, at most every 12 hours (hourly after a failure), and caches it in `ps9_usual`. It drives the onboarding hint and the arrows in `updateAverages()`: tonight against the 30-day average, 10% or more apart, three or more trailers. Without a passcode or with an older script nothing shows.

**Sheet, `Code.gs` v6.22.** `usualTimes()`: median and trend per type and per CPU account with five or more trailers, plus 30-day averages. Read-only.

### [8.4] - 2026-12-30

**Helpers.** `js/helpers.js` (new). `helpers: [{name,start,end}]` lives on a door and its log, separate from `assistants` (swapped-out unloaders, no credit). Each help on a counted trailer is worth `HELPER_CREDIT` (0.5), used for the order and the "+½ help" line in Unloader Statistics. Completions, averages and totals are unchanged.

**Start time fix.** `confirmArrival()` moved any future start time back a day, so 20:00 entered at 19:32 made the trailer 24 hours long. It now goes back only when more than 12 hours ahead, and a finish before the start is clamped.

**Sheet, `Code.gs` v6.21.** Helpers columns V-W and a Helped column; `SHIFT_END` sends volume, hours and PPH; empty shifts are not logged; averages skip impossible times; one Shift Log row per shift; pre-7.29 names count as the current ones; timeline order, trend text and missing headers fixed. `fixOldRows()` is a one-time cleanup that copies the tab first and changes times only on completed rows.

### [8.3] - 2026-12-30

**Dashboard.** `updateAverages()` fills the new `.avg-row` (counted, timed unloads by type, plus average idle), replacing the Avg idle pill. `renderNowBar()` counts open doors, Wallies and CPUs at the doors; staged count, unavailable do not. Open cards lose the ring, tag and subtitle.

**Move menu.** For a CPU, `Off the Wall` replaces `Incomplete`: status `moved`, no completion hour, so no total, average or sheet stat counts it. Wallies keep Incomplete. Moved and incomplete rows sent to the sheet now include labor start, dwell and idle minutes.

### [8.2] - 2026-12-30

Open doors (states `open` and `idle`) get `is-open`: dashed outline, unfilled header in the door color, large OPEN. A filled header now always means the door is taken or unavailable.

### [8.1] - 2026-12-28

Door-number colors restored. `door-N` classes set `--d`, used by the card header, type chip and window tile. The `st-*` classes keep the state color for ring, tag, tint and border. An unavailable door is gray throughout.

### [8.0] - 2026-12-28

**New design.** Palette, radii and shadows are in `:root`; gradients and glass are gone. `js/door-grid.js` (new) replaces the two bay grids and `js/night-view.js`. `doorView()` gives each door a state, and the `st-*` classes color both the dashboard card and the door tile in windows. Color follows state, not door number. `config.view` is removed; a stored value is ignored.

**Auto start / end.** `SHIFT_END_TIME` is 05:00, and `isWorkday()` limits auto start to Monday-Friday by the day a shift starts.
- A late close passes `{at,key}` to `confirmEndShift()`: open doors, hours, `SHIFT_END` time, date and totals use the scheduled end, not the moment the app was reopened.
- Logs are no longer pruned at load while a shift is live. After a weekend, Friday's totals were being sent as 0.
- The boot-time check moved after `htLoadState()`, so it sees the saved hours. `dayTick()` runs the schedule, auto shift and observation checks at boot, on return and every 30 s.

**Observations.** `obsPickNext()` skips everyone who has had a day this round (`obsTurnsThisCycle()`), observed or not, and a new round never opens with the last person. `obsDailyPick()` handles the day changing while the app is open and skips weekends.

**Spreadsheet search.** `js/sheet-search.js` (new) and `handleLookup()` in `apps-script/Code.gs` v6.20, which must be deployed separately.
- Read-only. Requires Script Property `LOOKUP_PASSCODE` (6+ characters); ten wrong tries lock it for 10 minutes.
- The body is `LOOKUP{json}`, invalid JSON on purpose: an older script rejects it instead of appending a blank trailer row.
- The passcode is stored in `ps9_sheet_passcode` and left out of backups.

**Tests:** new `test_door_grid`, `test_sheet_search`; `test_night_view` removed; `test_auto_shift` and `test_observation` extended.

### [7.42] - 2026-12-28

**Dashboard View setting.** `config.view` (`default` | `night`), saved in `ps9_preferences`, so it is in backups and survives a reset. `setDashboardView()` / `applyDashboardView()` toggle `body.view-night`.

**Night Shift view (preview).** `js/night-view.js` (new, in `APP_FILES`) draws one grid of all doors into `#night-doors`. The nameplate, Start button, hours meter and totals are the same elements restyled in CSS, so tap, press-and-hold and CPU Only Mode are unchanged. Dark colors apply only while the dashboard tab is showing. No PPH gauge yet, by request.

- The 45 / 60 minute cutoffs moved into `dwellState()`, shared by both views.
- The grid is rewritten only when its HTML changes, so the 15 second refresh does not drop focus.

**Tests:** new `test_night_view`.

### [7.41] - 2026-12-28

**One window design.** All modals (both the `.modal-*` and the DOP tab's `.h-modal-*` sets) were rebuilt from the same parts: `.sheet-head`, `.sheet-card` with `.detail-row` / `.opt-row` / `.switch-row`, `.modal-field-group`, `.sheet-actions`. Inline styles in window markup are gone.

- `--card-bg` / `--card-line` replace the near-identical gradients and the plain white cards, on tabs as well as windows.
- Buttons: `.btn-primary` plus `.btn-secondary`, `.btn-stage`, `.btn-danger`. Removed `.btn-cancel`, `.btn-history`, `.modal-icon-btn`, `.h-modal-*` fields. Complete Unload is no longer red.
- Native checkboxes are `input.switch`; DOP role and option emojis are Phosphor icons.
- The Grace Period window has no close button on purpose: it needs an answer.

**Door screen.** `js/door-options.js` (new, in `APP_FILES`): `openDoorOptions()`, `openDoorHistory()`, `setSheetDoor()`. Onboarding notes moved to `#onboard-notes-modal`; they are still saved by `confirmArrival()`. Closing a note opened from an active door returns to that door.

**Log filter.**
- `setLogFilter()` re-rendered the list but never the filter grid, so the highlight stayed on the old door. The window now edits `logFilterDraft` and re-renders on every tap; `#log-door-chips` filters directly from the tab.
- Matching moved to `logMatches()`. `viewDoorLogs()` and `viewStatLogs()` start from a clean filter. The hour filters from the dashboard tiles are named in the filter bar. Unloaders found only in the logs are listed.

**Fixes.** `setCpuReplacement()` could not be switched off. Opening a window no longer moves focus off a field that already has it. New Note, closed and reopened, no longer adds a second number field.

**Tests:** new `test_door_options`, `test_log_filter`, `test_uniform_windows`.

### [7.40] - 2026-12-27

**Start button opens Shift Options.** `#btn-shift-action` now calls `openShiftMenu()`, the sheet the live meter already used.

- `renderShiftMenu()` shows Start Shift when idle, or Volume / Breakdown / End Shift when live, with a CPU Only Mode switch in both. `updateNameplate()` re-renders it, so an automatic start or end cannot leave the wrong buttons up.
- `shiftMenuStart()` skips the browser `confirm()` because the sheet carries the same warning; it does nothing if a shift is already live. Trailers still onboard are still asked about. Start New Shift in Settings keeps its `confirm()`.

**Tests:** `test_cpu_hold` covers the sheet, both switches, and starting with and without trailers onboard.

### [7.39] - 2026-12-27

**Hold to switch CPU Only Mode.** Holding `#btn-shift-action`, or the `#nameplate-hours` meter that replaces it while live, for 600 ms calls `toggleSwitch('cpu-only')`, so the Settings switch and saved preference stay in step.

- `initCpuHold()` listens on `#nameplate-actions`. Moving over 12px or a `pointercancel` (scroll) cancels; the click that follows a hold is swallowed in the capture phase, so Start Shift and Shift Options do not open.
- `.cpu-only-tag` shows on both controls while the mode is on, and `#cpu-mode-toast` confirms each switch.

**Tests:** new `test_cpu_hold`.

### [7.38] - 2026-12-27

**Editable times on a log.** The Edit Log modal has Arrived, Labor Start and Finished with a live preview.

- `readLogTimes()`: an untouched field keeps its stored timestamp; a typed one resolves to the day nearest the old time. Rejects missing times, wrong order, a future finish, and overlap with the door's previous or next trailer.
- `applyLogTimes()` recomputes duration, unload, dwell, idle and `dateKey`, then the next trailer on the door: a finished one gets new idle and is re-sent to the sheet; a door in use or empty gets a new `lastCompletionTime`. `Code.gs` already updates rows by Log ID, so it is unchanged.
- A changed finish also moves the Completion Hour select. Hours use `logShiftStart()`, the log's own shift rather than the current one.
- Manual entries count toward average unload once their times are typed in (`timesSet`).

**Exports.**
- CSV: fields are quoted (the comma in `toLocaleString()` dates shifted every later column). Added at the end: LaborStart, Unload, Dwell, IdleBefore, ShiftDate, Assistants.
- PDF: built from the Logs tab's own stat functions, which now take a shift key. Covers tonight, or the last shift on the phone if tonight is empty. It used to mix shifts and count incomplete bays.
- Narrow no-break spaces in times are replaced; the PDF font cannot draw them.

**Tests:** new `test_log_times` and `test_log_export`.

### [7.37] - 2026-12-27

**Logs tab statistics rebuilt.** They now live in `js/logstats.js` (new, added to `APP_FILES`), moved out of `js/doors.js`.

- `#log-tiles`: Unloaded, This Hour, Avg Idle, Avg Dwell; each opens its section.
- `renderLogStats()` renders the tiles and any open section. It runs from `renderLogs()`, from `renderDashboard()` when the Logs tab is showing, and from the 15-second refresh, which used to skip this tab. The Unloader and Hourly tables never refreshed while open: the `statsVisible` / `hourlyVisible` flags guarding them were never set (removed). `setStatHtml()` skips the DOM write when nothing changed.
- Rows expand (`statOpenRow`, one per section) to the individual gaps, waits or trailers.
- Unloaders: average unload time and current door. Hourly: every hour so far including zeros, clock time, Wally / CPU, average unload, best hour, per-hour average over finished hours.
- Idle and Dwell: a Now column for running time. Averages, longest and total stay over finished gaps/waits only.
- Average unload leaves out manual entries (fixed 15 min) and unloads under a minute (unloader picked while finishing).

**Accuracy.**
- Logs carry `idleMs`, `idleFrom`, `idleExcludeMs` and `dwellMs` (`doorTimings()`), also on moved and incomplete logs. These are local: `sendToWebhook()` picks its fields, so the sheet payload is unchanged. Older logs fall back to whole minutes.
- A gap counts from the next trailer's arrival and a wait from labor start, instead of at that trailer's completion. The Dashboard's "Avg idle" uses the same numbers.
- `confirmLogEdit()` no longer rewrites `end` to five minutes before the hour. A changed hour is stored as `statOffset`, like the grace window; an unchanged one leaves the times alone. The sheet therefore receives the real end time on an edit.
- `revertLog()` restores `laborStart` and the door's previous completion.
- `saveActiveEdit()` to another bay uses that bay's `lastCompletionTime` and unavailable time, and the old bay keeps its own.
- `logCounts()`: bays closed incomplete at End Shift no longer count in the Dashboard totals or the Logs tables. `init()` no longer backfills a completion hour on moved trailers saved with "don't count".

**Tests:** new `test_log_stats`; `test_idle_stats_tab`, `test_dwell` and `test_shift_boundary` follow the new columns.

### [7.36] - 2026-12-26

**Demo mode removed.**

- `index.html`: removed the `#sec-demo` Settings section (8 controls plus the Auto-Onboard button) and `#demo-banner`.
- `js/core.js`: removed `demoActive`, and the `config` keys `replenish`, `randomHistory`, `doorCount`, `mixedTypes`, `demoType`, `simulateWindow`, `autoComplete` and `noWebhook`.
- `js/settings.js`: removed `updateDemoBanner`, `stepDoor`, `setDemoType`, `startDemo` and `randomArrival`, and the demo branches of `toggleSwitch`.
- `js/shift.js`: removed `startDemoShift()`, the `'demo'` shift state (the "End Demo" nameplate and the `.demo` meter style), and the demo reset in `confirmEndShift()`. `loadShiftState()` now accepts only `'live'`, so a stored `'demo'` loads as `idle`.
- `SHIFT_END` no longer sends `isDemo`. `Code.gs` is unchanged: its "Is Demo" column reads a missing value as "No".
- Behaviour that only demo used to change is now unconditional:
  - completion shares are never suppressed;
  - Revert follows its 2-minute limit (`revertLog` and the log row button);
  - the grace-window check is `attributionConfig` only;
  - webhook and note sends are never suppressed (`config.noWebhook` is gone);
  - auto shift no longer checks for demo;
  - the Hours tab only looks for `'live'`.
- `css/app.css`: removed `.demo-banner`, `@keyframes demo-flash`, `.shift-meter.demo` with `meter-glow-demo`, and `.stepper*` / `.segment-*`, which only the demo section used.

**Tests no longer write to the real sheet.** The four tests added in 7.32-7.35 (`test_cpu_only_mode`, `test_cpu_suggest`, `test_no_active_tab`, `test_no_demo`), and older ones such as the NEW_SHIFT path of `test_reset_backup`, posted to the live Apps Script URL. Those runs on 2026-12-26 left 81 test rows in wally_tracker_FINAL. Two fixes:
- `js/core.js`: under `navigator.webdriver` only, `window.fetch` rejects any URL on `script.google.com` / `script.googleusercontent.com` as a transport failure, so the record stays queued. Real phones never set `navigator.webdriver`. Tests that stub `window.fetch` themselves (`test_webhook_queue`) replace the wrapper and are unaffected.
- The four new tests also `route()`-abort the sheet, the same as the older onboarding tests.
- New `test_no_sheet_writes` checks that no request reaches the sheet even without `route()`.

### [7.35] - 2026-12-26

**Active tab removed.** The owner reads active doors from the dashboard. Every action the tab had (Edit/Assign, Finish, Note) is also in the dashboard's door detail modal (`openActiveDetails`), which adds Move and View History, so no feature goes away.

- `index.html`: removed `#tab-active` and `#tab-btn-active` along with its `#badge-active` count.
- `js/doors.js`: removed `renderActiveTab()`. `switchTab()` drops `'active'` from its index list, so that list matches the five remaining buttons when it is called without a button.
- `js/settings.js`: removed `updateTabBadges()`; it only drove `#badge-active`. Removed its 15 call sites and the 2-second `setInterval` in `init()`.
- `js/shift.js`: the 15-second refresh only re-renders the dashboard now. `js/notes.js`: saving or deleting a note no longer re-renders the tab.
- `css/app.css`: removed `.active-tab-list`, `.active-card*`, `.door-pill` and `.tab-badge*` (17 rules), which only the tab used.
- Older changelog entries that mention the tab are kept as history.

**Tests:** new `test_no_active_tab` runs a staged and an active door through the dashboard alone: assign, note, edit, finish, plus a 15-second refresh tick with no errors. `test_corrupt_storage` and `test_offline` now expect 5 tabs instead of 6. 42/42.

### [7.34] - 2026-12-26

**Predictive suggestion bar for CPU trailer prefixes and account numbers.** It replaces the 7.32 chip rows, which were three rows of 14 buttons shown all the time.

- New `js/cpu-data.js` (added to `APP_FILES` and loaded before `doors.js`): `CPU_PREFIX_COUNTS` (19 four-letter prefixes seen 3+ times as `XXXX` + 5-6 digits) and `CPU_ACCOUNT_COUNTS` (197 accounts seen 2+ times, covering 1,251 of 1,449 CPU rows), with counts from the tracker sheet's CPU rows, Mar-Dec 2026.
- `attachCpuSuggest()` adds a `.cpu-suggest` bar after `#input-trailer-id`, `#input-account-id`, `#manual-trailer-id` and `#manual-account-id`, and turns off autocomplete, autocorrect and spellcheck on them. At most 3 options, ranked by score.
- Trailer: an empty field or digits only shows the top 3 prefixes, which are prepended. Leading letters filter by `startsWith`. A known prefix, or letters followed by digits, hides the bar. A pick keeps the digits and sets `inputmode="numeric"` (blur and refocus, so iOS swaps the keyboard).
- Account: hidden when empty. `startsWith` matches come first, then `includes` from 2 characters. Hidden on an exact match that nothing extends.
- Learning: new `ps9_cpu_seen` `{prefixes, accounts}` is bumped by `rememberCpuEntry()` on a CPU onboard and on a CPU Manual Add. Score = sheet count + 3 × local count. The key is in `BACKUP_KEYS` and is not in `RESET_CLEARS`.
- Option buttons `preventDefault` on `mousedown`, so a tap doesn't blur the field.
- Removed the unused `saved-accounts-datalist` (it was never filled) and the 7.32 chip code. `test_cpu_prefix` is replaced by `test_cpu_suggest`.

### [7.33] - 2026-12-26

**CPU Only Mode.** New Settings toggle (`#switch-cpu-only`) above Auto Start & End Shift.

- Stored as `cpuOnly` in `ps9_preferences` (already in `BACKUP_KEYS`, so backup/restore carries it); `config.cpuOnly`, default `false`. `loadPreferences()` / `savePreferences()` read and write it; `toggleSwitch('cpu-only')` sets it.
- `openArrivalModal()` only: with it on, the Wally/CPU selector (`#onboard-type-selector`, id added) is hidden, `setType('CPU')` is used instead of `setType('Wally')`, and focus goes to `#input-trailer-id`.
- Nothing else reads the flag. Completion, stats, the Wally/CPU split, demo mode and the webhook payload are unchanged; Wallies already on doors keep working.

### [7.32] - 2026-12-26

**CPU trailer prefix chips on the Onboard modal.** A row of buttons above Trailer Number: `MTRZ PIFZ MRLZ MEQZ PTLZ PRTZ MUPZ MLNZ CATZ PCAZ POTZ PTRZ MECZ EMHU`, in order of frequency. The list comes from the CPU rows in the tracker sheet: of 1,449 CPU rows, about half carry a prefix, and these 14 are every prefix seen at least 7 times (the rest are one-offs or typos).

- `CPU_PREFIXES`, `renderCpuPrefixChips()`, `applyCpuPrefix()`, `syncCpuPrefixChips()` in `js/doors.js`. Chips render each time `openArrivalModal()` clears the field.
- A tap replaces any leading letters already in the field (`PIFZ123` -> `MTRZ123`), keeps the digits, focuses the field with the caret at the end, and sets `inputmode="numeric"` so the number pad comes up. Clearing the letters removes `inputmode` again, so a full ID can still be typed.
- The chip matching the field's current letters is highlighted, whether it was tapped or typed.
- No change to what is stored or sent: the ID is still the field's text.

### Tests - 2026-11-27

**No app change.** `test_dop_port` failed most runs (1 pass in 6, the same on 7.30 and 7.31) with `#ht-dop9` blocked by `#ht-toast`. Each plan check ended with N+4 people on the board, which is OVER. If the Hours tick ran before the next click, it raised the Over-DOP toast, which by design stays over the plan buttons until it is dismissed. The check now clears the board before it returns. 5/5 runs pass.

**Tests:** 39/39.

### [7.31] - 2026-11-27

**`index.html` split into separate files.** It was one 5,100-line file: markup, 580 lines of CSS, 1,200 lines of embedded changelog and 2,700 lines of script. It is now about 600 lines of markup plus `css/app.css` and 15 files in `js/` (`core`, `offline`, `changelog`, `webhook`, `calculator`, `notes`, `shift`, `settings`, `roster`, `observations`, `checklist`, `schedule`, `doors`, `boot`, `hours`). The code was moved, not edited.

- **No build step, still plain GitHub Pages.** They are classic `<script src>` tags, not ES modules, so every file shares one global scope exactly as before. Every inline `onclick` and every test that calls app functions directly keeps working. They load in the original order, ahead of the deferred CDN scripts, the same as the inline block did. Only the encoding guard in `<head>` stays inline.
- `APP_VERSION` is now in `js/core.js` and the in-app `CHANGELOG` in `js/changelog.js`.
- Checked by script: every non-blank line of the old script and style blocks appears in the new files.

**Service worker (`sw.js`):**
- New `APP_FILES` list, precached at install with `cache:'reload'`, so a worker installed right after a deploy stores fresh copies instead of ones served from Pages' 10-minute HTTP cache.
- The files only work as a matched set. On launch, the background refresh fetches `index.html` *and* every app file with `cache:'no-cache'`, and stores them only if all of them arrived. An old page is never paired with a new script, or the reverse.
- `skipWaiting()` on install. The 7.30 worker knows nothing about `js/` or `css/`: if it stayed in charge, it could serve a newly cached split `index.html` offline with none of its files. Verified on the real upgrade path: 7.30 running, 7.31 deployed, one online launch, then two offline launches, both on 7.31 with no errors.

**Release checklist:** `CLAUDE.md` updated with the new file locations, and a new rule: any new `js/` or `css/` file must also go in `APP_FILES` in `sw.js`. `test_offline` fails if it doesn't.

**Tests:** 38/39. `test_offline` adds check 2a: every `js/` and `css/` file that `index.html` references is listed in `sw.js` and stored in the cache after one load. `test_dop_port` fails on unchanged 7.30 as well (3 of 3 runs there): the over-DOP toast covers `#ht-dop9` and the click times out. That fault predates this release and is not fixed by it.

### Tests - 2026-11-26

**No app change.** New `test_dop_start_time.py` pins down when a DOP clock starts, at the owner's request. A person's clock is always the shift's scheduled start, never the moment Start is tapped:
- tapped before the shift is running → reserved with no clock; `htSyncFromWallyShift()` sets it to the scheduled start;
- Start Shift tapped early → clocks at the scheduled start, "Starts" shown and 0.00 earned until then;
- tapped mid-shift → still the scheduled start;
- Auto Start, Friday's 19:30, after midnight and a reload (`htParseHHMM()` wrap) → the evening's start;
- a per-person custom start wins.

### [7.30] - 2026-11-26

**DOP port, part 3 (docs/dop-port/PLAN.md sections 3-5): tap-to-toggle, options sheet, other lines, lock, later starts.**

- **Tap a name** (`.ht-emp-info` → `htTapEmployee()`): inactive → `htActivateEmployee()`, active → new `htDeactivateEmployee()` (clears start, custom start, frozen hours, cut time, paused time, pins and line; `confirm()` first if hours ≥ 0.005). Cut, moved and locked people don't toggle: the row runs `@keyframes ht-shake` and Wally's toast says "X is cut — use ⋯ options". The whole-row tap that opened the role picker is gone, so a tap means one thing.
- **⋯ button on every row** → `htOpenOptions(id)` (`#ht-opts-modal`, Wally sheet markup and tokens). It offers Role (the existing role picker), Start time / Use shift start, Edit times (cut), Cut, Put back on the clock, Move to another line (a PS1–PS12 grid without PS9), Return to PS9, Lock/Unlock, Remove from shift, and Delete (only if `!isPermanentMember`, via `deleteTeamMember()` with its hours warning).
- **Rows carry one main action plus ⋯**: Start / Cut / undo / PS9. The Time button, the active start-time button and the cut start–end button moved into the sheet, because with ⋯ a three-button row ran about 30px past a 375px screen. The times still show under the name (a cut row shows its start–cut span).
- **New status `moved`** (`htMoveEmployee`, `htReturnEmployee`, `HT_OTHER_LINES`): hours freeze like a cut, there is no role, and the person is not in `htAssignRoles()` or the DOP count. The row is muted with an orange "→ PS5" tag. Return banks the gap in `pausedMs` (same as uncut). `htCalcHours()` returns the frozen hours, `htBuildBreakdown()` includes them, and `htEndShift()` leaves them frozen.
- **`emp.locked`** with a 🔒 tag; it blocks only the name tap.
- **Later starts**: an active person whose `startTime` is in the future shows "Starts 9:30" and counts in `htCalcDOP()`. `htCalcHours()` already gave 0 until the start. Ranked last on equal hours.
- Not done: section 6 (grouping inactive rows). It is optional and the owner did not ask for it.

**Tests:** 35/38 passed in a sandbox with no CDN access; `test_offline`, `test_team_edit` and `test_webhook_queue` failed there only on blocked CDN requests. New `test_dop_board.py` (tap toggle with confirm, cut shake and toast, move and return with the gap not credited, lock, later start, options per state, End Shift with a moved person, 375px fit). `test_cut_edit.py` now reaches Role and Edit times through the sheet.

### [7.29] - 2026-11-26

**DOP port, part 2 (docs/dop-port/PLAN.md section 2): the owner's final roster.**

- `DEFAULT_TEAM` / `PS9_CORE` / `PS9_PERMANENT`: PS9 Twilight is Robert, Matt, Lorena, Russell, Tre, David, Eddie, Luis, Elliot; new `PS9_DOUBLES` is Solis, Damian, Johnny, Jeremiah (permanent, not core, so not observed). Core goes 10 -> 9, **so a full observation cycle is now 9 shift days**. Permanent goes 14 -> 13.
- New `ps9_roster_v729` step with a new `rename` field: Robert W→Robert, Matt R→Matt, Lorena R→Lorena, Russell H→Russell, Trevon C→Tre, David F→David, Eddie F→Eddie. It also removes Arce J and Evan, adds Jeremiah, and clears any Double hand-flagged `core` (`doublesNotCore`). Renames run first, only where the old name is on the team and the new one is not. Steps without `rename` are unaffected. The key is in `BACKUP_KEYS` and `importBackup()`'s non-JSON list.
- `editTeamMember()` is split into a non-interactive `renameTeamMember(old,new,{keepRoles})` (team list, role flags, observations, DOP hours) and `renameInRecords(old,new,{resendLogs})` (active and staged trailers, this shift's logs). The migration uses `keepRoles:false`, because the code lists already hold the new names and copying the old name's fallback roles would have marked everyone temporary. It also uses `resendLogs:false`, so updating phones don't re-post the night. The interactive rename behaves as before.
- **Caught while building it:** the migration runs in `init()` before `htLoadState()`, so renaming only the in-memory DOP roster would have let `htReconcileRoster()` drop each renamed person's hours. New `htRenameInSavedState()` renames them in the saved `ps9_v4` too. The new test fails without it.
- The v7 step's `remove` list is frozen as a literal, so adding Arce J and Evan to `PS9_RETIRED` (a record only) cannot change it.
- Rows already in the Google Sheet keep the old names.

**Tests:** 34/37 passed in a sandbox with no CDN access; `test_offline`, `test_team_edit` and `test_webhook_queue` failed there only on blocked CDN requests. `test_dop_port.py` check 6 seeds an old device with hours, flags, an observation, a log and an active trailer under the old names, and checks everything follows the rename. `test_roster`, `test_observation`, `test_roster_editing`, `test_name_edit`, `test_obs_edit` and `test_reset_backup` are updated for the new names and counts.

### [7.28] - 2026-11-26

**DOP port, part 1 (docs/dop-port/PLAN.md section 1): plan picker 5/2 to 9/2.**

- `HT_DOP_PLANS=[5,6,7,8,9]`; five `.ht-dop-btn` buttons `#ht-dop5`..`#ht-dop9` in ascending order. Padding is down to `6px 12px` so all five fit at 375px.
- The plan's `*peak` note on 9/2 is dropped at the owner's request (it would not fit properly), so the buttons are a single line and need no `<small>`.
- `htSyncDOPButtons()` loops over the plans; `htSetDOP()` ignores anything else; `htLoadState()` resets an unknown saved `dopConfig` to 6. The DOP bar, toast and observation gate already worked for any N (`1 + 2 + N`).

**Tests:** 34/37 passed in a sandbox with no CDN access; `test_offline`, `test_team_edit` and `test_webhook_queue` failed there only on blocked CDN requests. New `test_dop_port.py` (buttons, active state, LOW/MET/OVER at `1+2+N` for every plan, bad saved value, fits 375px).

### [7.27] - 2026-11-26

**Every shift ends at 03:00. The per-day end times are removed** (owner's request).

- `SHIFT_END_TIME='03:00'` replaces `ps9_shift_end_schedule`, `getShiftEndSchedule()` and `updateShiftEndDay()`. `shiftWindowForKey()` uses it for every day; start times still come from the weekly schedule.
- The schedule is back to one start time per day, with full day names and the TONIGHT tag. The 7.26 `.sched-time` styles are removed, and the key is gone from `BACKUP_KEYS`. A stored `ps9_shift_end_schedule` is simply ignored.

**Tests:** 33/36 passed in a sandbox with no CDN access; `test_offline`, `test_team_edit` and `test_webhook_queue` failed there only on blocked CDN requests. `test_auto_shift.py` check 7 now asserts start times only and the fixed 03:00 end.

### [7.26] - 2026-11-26

**New: Auto Start & End Shift.**

- Each day in the weekly schedule now has an end time (`ps9_shift_end_schedule`, default 03:00 every day) beside its start time. An end at or before the start means the next morning. Rows use short day names, and the green "tonight" marker is now a dot so both times fit on a 375px screen.
- `autoShiftTick()` runs on load, on `visibilitychange` to visible, and every 30s. While idle, inside tonight's start-end window, and if tonight's shift has not already run, it calls `confirmStartShift(true)` (keeps onboarded bays). While live, once the running shift's end time passes, it calls `confirmEndShift(false)` (open bays logged incomplete, SHIFT_END sent). End is checked before start, so a phone reopened a day later ends the old shift and then starts the new one.
- `ps9_shift_meta {key, startedAt}` is written by every Start Shift. It stops a shift ended early by hand from restarting the same night, and leaves alone a shift started by hand after its own end time.
- Settings switch "Auto Start & End Shift" (`ps9_auto_shift`, on by default). It is off in demo mode, and off under browser automation (`navigator.webdriver`) unless `window.__wallyAutoShiftUnderTest` is set, so the rest of the suite does not depend on the wall clock.
- The three new keys are in `BACKUP_KEYS`.
- Limitation: a Home Screen app is paused in the background, so it acts while open or on the next open, not at the exact minute while asleep.

**Tests:** 33/36 passed in a sandbox with no CDN access; `test_offline`, `test_team_edit` and `test_webhook_queue` failed there only on blocked CDN requests. New `test_auto_shift.py` covers start (bays kept), end (bays incomplete), no restart after a manual end, a manual late start left running, catch-up across a closed app, the switch, and the schedule layout.

### [7.25] - 2026-11-26

**Idle timers on the Dashboard are readable and flag long gaps.**

- The empty-door idle timer (completion -> re-onboard, unavailable time excluded) is now an 11px pill (`.bay-timer.idle`) instead of the 8px grey label, on every door 9-16. Each door gets an `aria-label` with its idle minutes.
- While a shift is running, a door idle for more than `IDLE_ALERT_MINUTES` (10) turns its timer red (`.alert`) and gets a pulsing red ring (`.bay-circle.idle-alert`, reusing `ring-crit`). Nothing is red after End Shift.
- New "Avg idle Xm" beside the Open Bays heading (`updateAvgIdleLabel()`, called from `renderDashboard()`): the average of this shift's completed gaps, red when over 10. It sits inside the existing heading, so the Dashboard height is unchanged and `test_layout_fit` still passes on a 13 mini.
- `fmtIdleMins()` now gives plain minutes ("75m" rather than "1h 15m") for idle and dwell on the Logs tab.

**Tests:** 32/35 passed in a sandbox with no CDN access; `test_offline`, `test_team_edit` and `test_webhook_queue` failed there only on blocked CDN requests. New `test_idle_alert.py` (timer, 10-minute threshold, all eight doors, average label, End Shift, unavailable door); `test_idle_stats_tab.py` updated for minutes.

### [7.24] - 2026-11-25

**Dwell time (arrival -> labor start) is measured correctly and summarised on the Logs tab.**

- **Fix: assigning an unloader to a staged bay through Edit recorded 0 dwell.** `openEditActiveModal()` pre-fills Labor Start with the arrival time when the door has no labor start, and `saveActiveEdit()` saved that placeholder as the labor start. The field now carries `data-autofill`; if it is still the placeholder and the door had no labor start, labor starts at the moment of assignment. A time typed by hand is still respected.
- **Fix: saving Edit on a door that stays staged set a labor start** (the arrival time), so a later assignment through `saveRequiredUnloader()` kept it and also gave 0 dwell. Staged doors now keep `laborStart: null`.
- **Fix: a real 0 dwell reached the sheet as blank** (`dwellMinutes||null` in the webhook mapping), so trailers that never waited were indistinguishable from missing data in column S.
- **Fix: `saveActiveEdit()` dropped `idleExcludeMs`**, so editing a bay lost the unavailable time 7.22 excludes from idle.
- **New: Dwell Time section on the Logs tab**, under Idle Time. Shows how many completed trailers waited (of all completed), the average and longest wait with its door, and one row per door, worst first. Averages are over trailers that waited, so the zeros from direct onboards don't hide real waits.

**Tests:** 31/34 passed in a sandbox with no CDN access; `test_offline`, `test_team_edit` and `test_webhook_queue` failed there only on blocked CDN requests. New `test_dwell.py`; on 7.23 it gets 0 dwell for both staged-edit paths and a blank for a 0.

### [7.23] - 2026-11-25

**New: Idle Time section on the Logs tab**, a collapsible section under Hourly Breakdown, so idle can be checked on the phone without the spreadsheet.

- Top row: tonight's total idle, average gap, and longest gap with its door.
- Table: one row per door that had a gap, worst total first, with gaps, average, longest and total.
- Built from `idleBeforeMinutes` on `thisShiftLogs()`, so it is this shift only, excludes unavailable time and resets at Start Shift (7.22 rules). Only completed gaps count; doors empty right now are already visible on the Dashboard.
- It refreshes on `renderDashboard()` while open. `toggleStats()` now uses a lookup table for its three sections.
- Not on the Dashboard: the 13 mini has 24px of spare height and a card row needs about 80, so it would break the no-scroll rule `test_layout_fit` enforces.

**Tests:** 30/33 passed in a sandbox with no CDN access; `test_offline`, `test_team_edit` and `test_webhook_queue` failed there only on blocked CDN requests. New `test_idle_stats_tab.py`.

### [Apps Script 6.19] - 2026-11-25

**New "Idle Summary" sheet.** `updateIdleSummary()` in `apps-script/Code.gs` rebuilds it on every dashboard refresh from the existing Idle Time column (Wally Tracker col T). The app is unchanged (still 7.22).

- **By Shift**, newest first (up to 60): gaps, total idle, average, longest gap and its door, then total idle for each door 9-16. Rows are grouped by shift date via `getLogicalShiftDate()`, so a completion after midnight counts toward the evening it began.
- **By Door**, over the last 14 shifts: gaps, total, average, longest gap, average idle per shift.
- Only completed and incomplete rows with a numeric idle of 0-480 min are counted (the Live View's cap). It runs in its own try/catch, so a problem in it cannot stop the existing dashboards.
- **Needs a redeploy**: paste `Code.gs` into the Apps Script editor, then Deploy > Manage deployments > edit > New version, so the web app URL keeps working.

**Tests:** 29/32 passed in a sandbox with no CDN access; `test_offline`, `test_team_edit` and `test_webhook_queue` failed there only on blocked CDN requests. New `test_idle_summary.py` runs `Code.gs` in Node against a mocked spreadsheet.

### [7.22] - 2026-11-25

**Idle time leaves out unavailable time and never crosses a Start Shift.**

- **Unavailable time is excluded.** `handleAvailabilityToggle()` now stamps `unavailableSince` when a door is marked unavailable and adds the span to `unavailableMs` when it is marked available again (`doorIdleExcludedMs()` also counts a span still open). Onboarding carries that total to the trailer as `idleExcludeMs`, and `finalizeCompletion()` subtracts it from `idleBeforeMinutes` (floored at 0). A door done at 22:00, unavailable 22:10-22:30 and onboarded 22:40 logs 20 minutes, not 40. The empty-door idle timer on the dashboard subtracts it too.
- **Idle restarts at Start Shift.** `confirmStartShift()` clears every door's `lastCompletionTime` and unavailable totals, including bays kept open, so a completion before Start Shift is never counted after it, even within the same shift day. The 7.21 same-shift-day check stays as a second guard.

**Tests:** 28/31 passed in a sandbox with no CDN access; `test_offline`, `test_team_edit` and `test_webhook_queue` failed there only on blocked CDN requests. `test_idle_time.py` adds three checks (unavailable time excluded, dashboard timer, Start Shift restart); all three fail on 7.21.

### [7.21] - 2026-11-25

**Fix: idle time between trailers on a door was never recorded.** `finalizeCompletion()` computes `idleBeforeMinutes` (sheet column T, "Idle Time", already read by the Live View) from the door's `lastCompletionTime`, but `confirmArrival()` and `continueWithDuplicate()` rebuilt the door with `lastCompletionTime:null`, so the value was blank for every real trailer. Only demo arrivals carried it over. Both now keep the door's previous completion time. A door that finishes at 22:00 and is onboarded at 22:30 logs 30 minutes on that trailer's completion.

- Idle is only counted within one shift (`shiftKeyFromTs` of the previous completion must match the arrival), so the first trailer on a door each night has none, even when bays are kept across Start Shift.
- No Apps Script change: the column and payload field already existed.

**Tests:** 28/31 passed in a sandbox with no CDN access; `test_offline`, `test_team_edit` and `test_webhook_queue` failed there only on blocked CDN requests. New `test_idle_time.py` drives the real arrival form; on 7.20 it records no idle time.

### [7.20] - 2026-11-25

**Employee names can be edited reliably after they are entered.**

- **Renaming someone from the default crew undid itself at End Shift.** Default-crew members have no `ps9_roster_flags` entry; they are core/permanent because their name is in `PS9_CORE` / `PS9_PERMANENT`. `renameRosterFlags()` had nothing to carry over, so "Robert W" renamed to "Robert Williams" lost the PS9 badge, dropped out of the observation rotation, and was deleted by `purgeTemporaryEmployees()` as a temporary hire at the next End Shift. `editTeamMember()` now reads both roles before the rename and stores them for the new name when the fallback would not supply them.
- **Capitalization-only edits did nothing.** Every entry point lowercased each word and capitalized its first letter, so "McDonald" became "Mcdonald" again, matched the old name, and the edit was silently dropped. New shared `formatPersonName()`: all-lowercase or all-caps input is title-cased as before; anything with its own capitals is kept as typed (only first letters are raised); runs of spaces collapse. Used by Team Management add and rename, the Add Unloader modal and the DOP tab add.
- **Duplicate check is case-insensitive** (`teamHasName()`), since mixed-case names are now kept.
- **Observation history follows a rename.** `obsState.assignments` stored the old name, so a renamed core member counted as not yet observed this cycle.
- **Editing a past log blanked an off-team unloader.** `openEditLogModal()` only listed team names, so a custom or since-removed unloader selected nothing and was saved as empty. That name is now offered as "(not on team)" and kept unless changed.

**Tests:** 27/30 passed in a sandbox with no CDN access; `test_offline`, `test_team_edit` and `test_webhook_queue` failed there only on blocked CDN requests. New `test_name_edit.py`; on 7.19 it fails at its first check (renamed crew member purged at End Shift).

### [7.19] - 2026-11-25

**Three shift-day fixes.**

- **Start Shift used yesterday's start time if the app was not reloaded.** `syncShiftStartToSchedule()` only ran in `init()` and on schedule edits, so a Home Screen app left open from Thursday started Friday's shift at 20:00 instead of 19:30 (and Monday's at 19:30), shifting every hour bucket, completion hour and grace window by 30 minutes. `confirmStartShift()` now syncs first, and the dashboard also re-syncs while idle when the app comes back to the foreground (`visibilitychange`).
- **Shift Log dated late shifts a day late.** `SHIFT_END` sent `shiftDate: dateKeyFromTs(now)`, the calendar date at End, so a shift ended after midnight was filed under the next day. It now sends `currentShiftKey()`, matching `shiftKey` in the app and `getLogicalShiftDate` on the sheet.
- **Shared wally total was one too high.** The End Shift share sent `completedW+1`; it now sends `completedW`, the same number the summary shows and the sheet records.

**Tests:** 26/29 passed in a sandbox with no CDN access; `test_offline`, `test_team_edit` and `test_webhook_queue` failed there only on blocked CDN requests, the same as on 7.18. New `test_shift_day_fixes.py` fails all three checks on 7.18 and passes on 7.19.

### [7.18] - 2026-11-24

**Shift start times: Monday–Thursday 20:00, Friday 19:30.** Wednesday and Thursday were 20:15.

- `SHIFT_SCHEDULE_DEFAULT` updated.
- Editing any one day saves the whole week to `ps9_shift_schedule`, so most devices hold the old 20:15 as a stored value and would never pick up a new default. New one-time `migrateShiftSchedule()` (flag `ps9_schedule_v718`, in `BACKUP_KEYS` and `importBackup()`'s non-JSON key list) moves Wed/Thu only if they are still exactly `20:15`. Any other time was set by hand and is left alone, and setting 20:15 again later sticks. It runs before `syncShiftStartToSchedule()`, so an idle dashboard picks up the new time on that same load. A shift already running keeps the start time it began with.

**Tests:** 28/28. New `test_shift_schedule.py` covers the fresh-install defaults, a stored 20:15 being moved while a hand-set time is kept, and a 20:15 re-entered by hand surviving a reload.

### [7.17] - 2026-11-24

**Pablo, Gilbert and Fonseca J removed from the roster.**

- Taken out of `DEFAULT_TEAM` and `PS9_CORE`. `PS9_CORE` is now 10 and the permanent roster 14. **A full observation cycle is now 10 shift days, not 13.**
- New `ps9_roster_v717` migration step (`remove:['Pablo','Gilbert','Fonseca J']`) so devices with a saved roster drop them too. It is *added*, per the 7.14 rule; the frozen `ps9_roster_v7` step still lists Fonseca J in its `add`, which is history and stays. Added to `BACKUP_KEYS` and `importBackup()`'s non-JSON key list. Because it is a one-time step, re-adding any of them by hand later sticks.
- `migrateTeamRoster()` now clears `ps9_roster_flags` entries for names a step removes, the same as deleting someone in Team Management.

**Tests:** 27/27. `test_roster` covers the 10-name core and proves the v717 step removes all three, and their flags, from a device that already ran every earlier step. `test_roster_editing` counts updated and its hardcoded-core demotion check uses Luis instead of Gilbert. `test_observation` updated for the 10-name pool.

### [7.16] - 2026-10-21

**Roster membership is editable in the app instead of only in the source.** Previously, making someone PS9 Twilight or permanent meant editing `PS9_CORE` in `index.html` — a version bump, a migration step, a test update, a deploy and a service worker cache bump *per hire*. That happened three times in recent releases (Luis & Gilbert, Pablo, Elliot) for what is fundamentally data, not code.

- New `ps9_roster_flags`: `{name: {core, permanent}}`, with `isPS9Core()` and the new `isPermanentMember()` reading it. **It is an overlay, not a replacement** — only names the user has actually changed get an entry, and everyone else falls through to `PS9_CORE` / `PS9_PERMANENT`. That is why this needs no migration: the fallback *is* the default, and the existing crew keeps exactly the roles it had. Verified: with nothing stored, core is still 13, permanent 17, rotation 13.
- `OBS_POOL` (a frozen `const` alias for `PS9_CORE`) is gone; `obsEligible()` now filters the roster by `isPS9Core()`, so a promotion reaches the rotation immediately. Roster order already matched `PS9_CORE` order, so nobody was reshuffled.
- `purgeTemporaryEmployees()` filters on `isPermanentMember()` rather than the hardcoded list.
- UI: a sliders button on each Team Management row opens `#team-role-modal` with the two switches and a line explaining what the current combination means. Rename carries the flags across; delete clears them, so no orphan entries accumulate.
- `ps9_roster_flags` added to `BACKUP_KEYS`. An unreadable blob falls back to the defaults rather than throwing — consistent with the v7.11 loader work.

**Caught by its own test: the two flags could silently undo each other.** `setRosterFlags()` applied both implications unconditionally, so a call setting `permanent:false` had "core implies permanent" put it straight back — the Permanent toggle appeared to do nothing for a core member. The implication is now applied only to the field the caller actually set, in the order given.

**Tests:** 27/27. New `test_roster_editing.py` pins the overlay property (defaults intact with nothing stored), promotion and demotion in both directions including demoting a hardcoded core member, the coherence rule in both directions, that the shift-end purge follows the flags rather than the hardcoded list, that flags survive a rename and are cleared on delete, that the sheet drives it and persists across a reload, and that a corrupt blob falls back instead of throwing.

*The `sw.js` version guard fired again during this release — `APP_VERSION` was bumped and `sw.js` was not, and `test_offline` failed on the mismatched cache name before it could ship. Third time it has done its job.*

### [7.15] - 2026-10-21

**Elliot added as PS9 Twilight.** Same tier as the last three additions (Luis, Gilbert, Pablo), which is the assumption this was built on.

- `PS9_CORE` is now 13, so Elliot is permanent (`PS9_PERMANENT` derives from it), PS9-badged, and — since `OBS_POOL === PS9_CORE` — in the observation rotation. **A full cycle is now 13 shift days, not 12.** Master roster goes to 17.
- Stored without a last initial, matching the other surname-only entries.
- New `ps9_roster_v715` migration step — *added*, not an edit to an existing one, per the rule established in 7.14. Added to `BACKUP_KEYS` and `importBackup()`'s non-JSON key list.

**Tests:** 26/26. `test_roster` covers the 13-name core and 17-name permanent roster, and its per-step migration check now proves a device already carrying `v7`, `v708` and `v714` still receives Elliot. `test_observation` updated for the 13-name pool.

**Deploy verified against the live site, not just pushed** — see 7.14's note on the two being different facts.

### [7.14] - 2026-10-11

**Pablo added as PS9 Twilight; the blue-vest designation removed.**

- `PS9_CORE` is now 12. Pablo is therefore permanent (`PS9_PERMANENT` derives from it), PS9-badged, and — since `OBS_POOL === PS9_CORE` — in the observation rotation. **A full cycle is now 12 shift days, not 11.** Master roster goes to 16.
- Blue vests gone: `PS9_BLUE_VEST`, `isBlueVest()`, the `.blue-vest-tag` rule and both render sites are deleted. Luis and Gilbert keep their PS9 chip. This also retires the one place two blues sat side by side on a Bulk Sweep row, noted as a caveat in 7.08.
- New `ps9_roster_v714` migration step so devices with a saved roster receive Pablo, added to `BACKUP_KEYS` and to `importBackup()`'s non-JSON key list.

**Fixed while here: `ROSTER_MIGRATIONS` entries pointed at live config.** The steps carried `add: PS9_PERMANENT` and `add: PS9_BLUE_VEST` — references, not literals — so what a historical migration "did" silently changed every time the roster was edited, and deleting `PS9_BLUE_VEST` for this release would have broken the migration outright. Each step is now a frozen literal recording what that release actually did. **Add a step; never edit one.**

**Tests:** 26/26. `test_roster` covers the 12-name core and 16-name permanent roster, and its blue-vest checks are inverted into a removal guard — asserting `PS9_BLUE_VEST`, `isBlueVest` and every `.blue-vest-tag` are *absent*, rather than quietly dropping the assertions. The per-step migration check now proves a device already carrying `ps9_roster_v7` and `ps9_roster_v708` still receives Pablo. `test_observation` updated for the 12-name pool.

### [7.13] - 2026-09-14

**Fix: shift statistics counted the previous night, and the hour before a shift resolved to yesterday.** Bugs #3 and #4 from the v7.08 review — two symptoms, one root cause: nothing recorded which shift a log belonged to.

`historyLog` is never cleared at End Shift and is pruned only at 24 hours, and `updateStats()` had **no date filter at all** — `tw`/`tc` were simply "everything in `historyLog`". Measured against the unfixed build with one completion from last night and one from tonight:

```
dashboard "Total Wally"  : 2      (tonight = 1)
per-unloader table       : Ann=2
SHIFT_END totalWallies   : 2
hourly breakdown         : '-20th hour = 1', '2nd hour = 1'
pre-shift (start +1h)    : start resolves 23h back, a completion now = hour 24
```

- **New `shiftKeyFromTs()` / `currentShiftKey()` / `thisShiftLogs()`.** `dateKey` cannot carry this — it is the calendar date, which splits an overnight shift in half at midnight. The shift key uses the same before-noon rollback as `obsTodayKey()` and `getShiftDayIndex()`, and is **stamped on each record at creation** rather than recomputed, since `historyLog` outlives the shift. `updateStats()`, `calculateAndRenderStats()`, `calculateAndRenderHourlyStats()`, the End Shift summary, the SHIFT_END payload and the live PPH figure all read `thisShiftLogs()`.
- **`calculateAndRenderHourlyStats()` now uses the hour stored on the record** instead of recomputing it against the current shift start. The stored value is the hour the completion was actually attributed to, grace-window adjustment included, and cannot drift into negative buckets.
- **`getShiftTimeWindows()` rolled the start back a day whenever `now < start`.** Correct after midnight; wrong in the hour *before* a shift begins, where it put the start 23 hours in the past. Now rolls back only when it is also before noon — the case that genuinely means "a shift already running". Assumes evening shifts, as every other shift-day calculation in this file does; noted in the code.
- **Logs are not deleted.** The Logs tab still shows everything within the 24-hour prune; only the statistics changed.
- Legacy records with no `shiftKey` fall back to deriving it from `end`, and `init()` backfills them.

**Tests:** 26/26. New `test_shift_boundary.py` asserts the dashboard tile, per-unloader table, hourly rows and SHIFT_END payload all describe tonight only; that no negative hour bucket can render; that a shift start an hour ahead yields hour 1 rather than 24 (with the correct branch for a before-noon run, where the rollback *is* right); and that a pre-v7.13 record with no `shiftKey` is still counted. Its seed computes the key itself rather than calling the new helper, so the same file runs against older builds — verified to fail against v7.12 on all four counts.

### [7.12] - 2026-09-14

**Fix: one rejected record blocked the entire sync queue, permanently.** Bug #2 from the v7.08 review, and the most costly of the five — it silently lost a whole night's data to the system of record. `processWebhookQueue()` always sent `queue[0]` and only removed it on success, with no attempt cap and nowhere else for a payload to go. `queuePayload()` sorts `end` payloads to the front, so a bad completion was the likeliest thing to get stuck there. Measured against the unfixed build:

```
attempts made:          ['POISON']
after ~11s:             6 still pending, 3 attempts -- all on POISON
good records delivered: False
user saw:               'Tap to retry (6)'      <- could never succeed
```

**The fix turns on distinguishing who failed**, which the old code never did:

| Outcome | Meaning | Handling |
| --- | --- | --- |
| `fetch` threw / offline | Transport. Nothing to do with this record. | Attempt count untouched; whole queue waits, with exponential backoff 5s → 60s |
| Server answered `ok:false` | It read the record and refused it. Retrying unchanged cannot help. | Counted; parked after `MAX_REJECTS` (3) so the rest proceed |
| Reply was not JSON | Ambiguous — an Apps Script error page looks like this and usually affects *every* record. | Counted far more slowly (`MAX_UNREADABLE`, 8) so an outage does not park the night's work |

- **Nothing is deleted.** Parked records move to `ps9_webhook_failed`, added to `BACKUP_KEYS`, and `retryFailedWebhooks()` puts them back in the queue with their counters cleared once whatever was wrong is fixed.
- The badge now states the real situation — `3 didn't sync — tap` — instead of an impossible retry, and tapping offers to resend. A transport stall reads `Waiting to retry (n)` and can be tapped to retry now.
- Previously the failure path also stacked a fresh 5-second `setTimeout` per failure, hammering a dead connection. Now a single backing-off timer.

**Tests:** 25/25. New `test_webhook_queue.py` covers the original scenario (one refused record, five good ones behind it — all five now delivered, bad one parked after exactly 3 attempts) plus the cases the fix must not break: a dead connection keeps the queue intact and parks nothing, backs off, and drains on its own when the connection returns; six consecutive non-JSON replies park nothing; a parked record resends successfully after the cause is fixed; and the badge reports parked records rather than an impossible retry. Verified to fail against v7.11, where all six records stay stuck with only `POISON` ever attempted.

*Test note: `parkPayload()` logs a `console.error` deliberately — that diagnostic is the point of parking — so the test filters it rather than treating it as a failure.*

### [7.11] - 2026-09-14

**Fix: corrupt localStorage bricked the app with no route to recovery.** Bug #1 from the v7.08 review. `init()` parsed `ps9_history` and `ps9_team` with no guard (and `initAttributionSettings()` likewise), while every other loader wrapped its parse. A throw stopped boot dead — 0 bay tiles, no rendered Settings, therefore no reachable **Restore From Backup** or **Reset**. The only escape was clearing site data, which also destroys the roster and the observation rotation. Measured against the unfixed build, 6 of 9 corruption shapes failed to boot:

```
ps9_team    "[[["         -> teamNames.filter is not a function
ps9_team    "[1,2,3]"     -> a.localeCompare is not a function
ps9_history "{{{not json" -> Expected property name or '}' in JSON...
ps9_history '{"a":1}'     -> historyLog.forEach is not a function
```

- New `loadJSON(key, validate, fallback)` — **parsing is not enough on its own.** A value can parse and still be the wrong shape: `ps9_team` holding `"Robert W"` yields `teamNames.length === 8` (the string's length), so downstream truthiness guards pass and the app misbehaves in ways that look nothing like a storage fault. Each key now declares a shape (`isNameList`, `isArray`, `isObject`) and a fallback.
- **Damaged values are never discarded.** They move to `ps9_corrupt_<key>` so the data still exists if it turns out to be recoverable by hand, and `reportLoadIssues()` names what was set aside rather than letting a dropped roster be silent.
- `showRecoveryScreen()` wraps the whole boot block. If anything throws for any reason — not just the cases anticipated here — the user gets Try Again / Restore From Backup / Clear the damaged data, instead of a white page. "Clear" removes only what could not be parsed.
- More urgent since v7.09: with a service worker the app is served from a local cache, so a bad state persists rather than being one reload away from a fresh copy.

**The release-checklist guard earned itself.** `APP_VERSION` was bumped to 7.11 and `sw.js` was not; `test_offline` failed on the mismatched cache name and caught it before the push — exactly the failure it was added for in v7.09.

**Tests:** 24/24. New `test_corrupt_storage.py` drives 9 corruption shapes across 4 keys, asserting for each that the app boots (8 bays, 6 tabs, a usable roster) and that the damaged value was set aside rather than deleted. It then confirms Team Management actually *renders* after a corrupt-roster boot — the static Settings markup is in the HTML either way, so its presence proves nothing; rendered rows prove boot finished. The recovery screen is exercised by a real throw raised from inside `init()` via a poisoned `Storage.prototype.getItem`, not by calling the screen directly. Verified to fail against v7.10.

*Note: `test_hours_tile` failed once under full-suite load and passes in isolation and on re-run — a flake, not a regression.*

### [7.10] - 2026-09-14

**Fix: v7.09 cached the shell on the first load but nothing else.** Caught by verifying the shipped worker against the live Pages site rather than trusting the localhost run — the cache held 2 entries, not the icons and PDF library v7.09 claimed.

- **Cause:** during its own first load the worker is not yet controlling the page — it only takes over at `activate`, after `load` — so the deferred `<script>` tags went straight to the network and the `fetch` handler never saw them. Nothing but the shell was stored until a *second* online load. The reason icons still appeared offline in testing was the browser's own HTTP cache, which is precisely the unreliable mechanism this change exists to stop depending on.
- `CDN_ASSETS` are now precached at install. The shell and the CDN assets are stored independently and neither is fatal, so one unreachable CDN cannot take the shell down with it — that would trade the white screen for a worse version of the same problem.
- **Still not a complete offline picture, stated plainly:** the Phosphor script fetches its own stylesheets and `woff2` at runtime, and the Google Fonts CSS resolves to gstatic files. Those are discovered rather than listed, so they arrive via the fetch handler on the next online load. A first-ever launch in a dead zone may show the app without its icon font. **Whether the app opens at all was never affected** — that is the shell, and it is covered from the first load.
- `test_offline` gains a check that the icon script and jsPDF are cached after exactly **one** load (5 entries: 2 shell + 3 CDN). It fails against v7.09, which is the point.

**Tests:** 23/23.

### [7.09] - 2026-09-14

**Fix: white screen on launch in low-coverage areas.** Reported from the field; reproduced and traced to a missing offline story rather than anything in the app's own code.

- **Root cause.** GitHub Pages serves `index.html` with `Cache-Control: max-age=600` and that header cannot be configured on Pages. Ten minutes after a load the browser is required to revalidate over the network before rendering anything. On weak signal that request does not fail, it *hangs* — and a Home Screen web app has no browser UI to render a spinner or an error into, so the screen stays white for the length of the transfer. The intermittency people saw is that 10-minute timer.
- Ruled out first: blocking all three CDNs (Phosphor, jsPDF, Google Fonts) while serving the page normally still renders 8 bay tiles and all 6 tabs with no errors. The external dependencies were not the cause. Also corrected an earlier estimate — Pages gzips the page, so the transfer is 94KB, not the 363KB on disk.
- **New `sw.js`.** Cache-first for the app shell, so a launch never depends on the network, with a background revalidate so the next launch gets the newer build. The three CDN hosts are runtime-cached (opaque responses replay fine). Non-GET is never intercepted, which keeps the Apps Script webhook off the cache path entirely. If nothing is cached and there is no network, it returns a short "not saved for offline use yet" page rather than white.
- Registered under `window.isSecureContext`, so it covers both Pages and localhost.

**The opt-out is a stored flag, not an unregister — caught by its own test.** The first version of `disableOfflineMode()` unregistered the worker and reloaded, and the reload immediately re-registered it, so the kill switch did nothing. `ps9_offline_off` is now checked before registering. Deliberately **not** in `BACKUP_KEYS`: it describes one device, and restoring another phone's backup should not silently disable offline mode here.

- Settings → Shift Management gains an **Offline Mode** status row (`Ready — v7.09` / `Installing…` / `Not saved yet` / `Off`) and a toggle that reads *Turn Off* or *Turn On* to match. A service worker is the one thing that can keep serving a broken build to a device, so there is a way off it that does not involve browser settings.

**Update behaviour is deliberately deferred.** No `skipWaiting()`. A new version downloads and installs alongside the running one and takes over on the next cold start — the app will not swap itself out mid-shift with bays running. Verified end to end:

```
start:                      ['wally-7.09']
after update, app open:     ['wally-7.09', 'wally-7.11']   <- old one still serving
after closing and reopening: ['wally-7.11']                <- activated, old cache reclaimed
```

**`VERSION` in `sw.js` must be bumped with `APP_VERSION` in `index.html`.** A mismatch would leave every phone on the old cached build. `test_offline` asserts the live cache name equals `APP_VERSION`, so a forgotten bump fails the suite rather than shipping silently. **Add both to the release checklist.**

**Tests:** 23/23. New `test_offline.py` — registration and control, the shell genuinely stored, a full-network-loss relaunch that asserts the app both renders (8 bays, 6 tabs, roster intact) *and* still works (DOP tab renders), that a POST offline fails rather than being served from cache, and that the opt-out survives its own reload and can be turned back on. The other 22 were unaffected: Playwright contexts are ephemeral, so workers do not leak between tests and `_boot.py` needed no change.

### [7.08] - 2026-09-13

**New: Luis and Gilbert added to the roster as PS9 Twilight blue vests.**

- Added to `PS9_CORE`, which makes them permanent (`PS9_PERMANENT` is derived from it, so `purgeTemporaryEmployees()` keeps them), badged `PS9`, and — because `OBS_POOL === PS9_CORE` — part of the observation rotation. **A full observation cycle is now 11 shift days, not 9.** Nothing hardcodes the pool size; `obsPickNext()` advances the cycle when the pool is exhausted, so the longer cycle needs no other change.
- Stored without a last initial (`'Luis'`, `'Gilbert'`), matching the existing surname-only entries Solis, Damian, Johnny and Evan.
- New `PS9_BLUE_VEST` / `isBlueVest()` and a `.blue-vest-tag` chip — `BV`, `title="Blue Vest — probationary"` — rendered *in addition to* the PS9 chip in Team Management and on DOP rows. The rule mirrors `.ps9-core-tag` slot for slot on `--accent-blue`/`--accent-blue-bg` rather than introducing a fourth blue.
- **Note:** on DOP rows the blue `BV` chip sits in the same meta strip as the Bulk Sweep role tag, which uses the same blue tokens. They are distinguishable by size and text but not by colour.

**Fix: a roster change could only ever reach a device once.** `migrateTeamRoster()` was gated on one flag, `ps9_roster_v7`, set the first time it ran. Every subsequent roster change would have been applied to fresh installs via `DEFAULT_TEAM` and silently skipped on every device already carrying a saved `ps9_team` — which is exactly the case Luis and Gilbert are. This was latent since v7.00 and would have shipped two invisible employees.

- Replaced with a `ROSTER_MIGRATIONS` list, each step carrying its own flag and running at most once. v7's five retirements stay one-time, so re-adding a retired name by hand still sticks; `ps9_roster_v708` adds the two blue vests to devices that already ran v7.
- `ps9_roster_v708` added to `BACKUP_KEYS` and to `importBackup()`'s non-JSON key list, so restoring a pre-7.08 backup does not re-run the step.

**Three further fixes from the same review, each previously silent.**

- **A roster name containing an apostrophe had a dead row in Team Management.** `renderTeamManagement()` baked the name into `onclick="editTeamMember('${name}')"`, so `O'Brien` produced `editTeamMember('O'Brien')` — a SyntaxError thrown by the click handler, leaving both the edit and delete icons inert with nothing on screen to explain it. The handlers are now bound as closures over the name instead of built as strings. A new `escHTML()` helper is applied at the eight other places a roster name reaches `innerHTML` (Team Management, the DOP row name and its undo-cut tooltip, the dashboard observation line, the observation history rows and skip list, and both observation `<option>` lists — the `value="..."` attributes there would have broken on a double quote).
- **Renaming someone onto a name already on the roster duplicated them.** `editTeamMember()` had no duplicate guard, though `confirmAddTeamInline()` refuses exactly this for an add. `teamNames` ended up holding the name twice: two rows in Team Management, two entries in every unloader dropdown, and — verified against the unfixed build — two separate DOP rows for one person with the night's hours split between them. Now refused with the same wording as the add path; a genuine rename is unaffected.
- **`importBackup()` accepted a backup with no `format` field.** The gate was `b.format > BACKUP_FORMAT`, and `undefined > 1` is false, so a file carrying the right app id but no version stamp was treated as current and restored over the device. Now requires a finite number. Confirmed against the unfixed build that such a file really did overwrite the roster — the earlier `test_reset_backup` case only appeared to pass because Playwright auto-dismissed the restore `confirm`.

**Tests:** 22/22 passing.

- New `test_team_edit.py` covers all three. Each check was verified to fail against the unfixed code — the apostrophe row reports `missing ) after argument list` on click, the rename leaves `Beta Two` on the roster twice, and both malformed backups wipe the device. It stubs `prompt`/`confirm`/`alert` in the page rather than using Playwright's dialog events, because an unhandled dialog is auto-dismissed, which makes "the guard refused it" and "nothing got that far" indistinguishable — the trap that hid the backup-format hole from `test_reset_backup`.

- `test_roster.py` updated for the 11-name core and 15-name permanent roster, and extended to cover the new chip and the per-step migration — it now asserts that a device stuck on `ps9_roster_v7` alone still receives Luis and Gilbert, which is the regression the fix above exists to prevent, and that the `BV` chip appears *alongside* the `PS9` chip in Team Management and on DOP rows.
- `test_observation.py` walked a hardcoded 11 days against a hardcoded 9-name pool, so its "cycle restarts" line was only ever printing days 10 and 11 of the first cycle and asserting nothing about the restart. Now derived from the pool length and asserting that the day after a full cycle returns to the top.
- **Fixed a pre-existing failure in `test_reset_backup.py`** (failing on `main` before this change, not caused by it). `SEED` placed its two observation days at *calendar* today minus 1 and 2, but `obsTodayKey()` rolls back a day before noon — so on any morning run the "yesterday" seed landed on today's own shift day, `obsEnsureToday()` found it already present and added nothing, and the `obsDays + 1` assertion failed on the clock rather than on behaviour. Both the seed and the read-back now use the same shift-day anchor. This is the second variant of the clock trap `tests/README.md` warns about.

### [7.07] - 2026-08-29

**Fix: `resetData()` destroyed far more than its prompt admitted.** It ran `localStorage.clear()` and rescued only notes and the schedule, so it also wiped the team roster (including night hires), the entire observation history *and its cycle counter*, the checklist and the PPH log — while telling the user "This will clear all active trailers and logs. Notes are preserved." Losing the cycle counter silently restarts the observation rotation, so people already observed come round again.

- Replaced with an explicit `RESET_CLEARS` **removal** list. The old shape meant every newly added key was destroyed the moment it was introduced and nobody noticed — which is exactly how the roster, rotation and checklist came to be swept. Keys now survive by default and have to be named to be cleared.
- Prompt rewritten to state both halves: what goes (trailers, logs, volume counts, checklist) and what stays (team, notes, rotation, schedule, settings).

**New: whole-device backup and restore** (Settings → Shift Management). Previously only logs could leave the device, and `init()` prunes `historyLog` to 24 hours on every load, so even that export could never hold more than a day. Roster, observation history, notes, hours and checklist had no export at all and existed solely in one browser's localStorage.

- `exportBackup()` writes `wally-backup-<shift-date>.json` carrying all 19 storage keys, stamped with app id, format version and export time. Verified the key list is exhaustive against every `ps9_*` key in the file.
- `importBackup()` validates before touching anything: app id, a format version not newer than this build, and that every value still parses. A damaged or foreign file is refused with the device untouched. It names the backup's date and version in the confirm prompt, then clears and rewrites atomically.
- Verified by round trip: seed a device, back up, `localStorage.clear()`, restore — roster, observation history and cycle, notes, checklist, volume log, doors and schedule all return.

**Fix:** a `#restore-file-input` had been sitting in `<body>` since some earlier version wired to `restoreData(this)`, a function that was never written. Its duplicate id also shadowed the working input added here. Removed; the id is now unique.

**Tests moved into the repo** at `tests/` — 21 files, previously living only in an ephemeral scratch directory that was wiped twice during development. Paths and the server port are no longer hardcoded (`WALLY_TEST_PORT`), `tests/run.sh` serves the repo and runs all or a filtered subset, and `tests/README.md` documents setup, coverage and the two clock-related traps that have caused false failures.

### [7.06] - 2026-08-29

- **Change:** `checklistReportText()` now emits a single line — `DECR/OBS - <last name>` — as requested. The date and the per-task sentences are gone.
- New `checklistObserveeLastName()` takes the last whitespace-delimited token of the observee's roster name. Roster names are stored `First LastInitial` ("Robert W") with some surname-only entries ("Solis"), so this yields the surname where one exists and the initial otherwise.
- **Known limitation:** because the roster stores last *initials*, 6 of the 9 people in the observation pool produce a report line that does not uniquely identify them — `R` is Matt R or Lorena R, `F` is David F or Eddie F, `J` is Arce J or Fonseca J. The line is what was asked for; switching to the full stored name is a one-line change if the ambiguity matters in practice.
- Test hardening: `test_cut_hours` asserted that hours hold steady across a 2-second window, which failed whenever a real minute rollover landed inside it (hours advance on whole minutes by design). It now waits clear of the minute boundary first. Confirmed stable over repeated runs.

### [7.05] - 2026-08-29

Palette consolidation. **135 hardcoded colour literals repointed at design tokens**; no layout or behaviour changes.

- **The core problem:** two palettes for the same meanings coexisted — an iOS system set (`#007aff`, `#34c759`, `#ff3b30`, `#ff9500`, plus a third green `#4cd964` and a stray purple `#bf5af2`) alongside the tokenised set (`--accent-blue/green/red/orange`). Which one you got depended on which screen you were on. All now resolve to the tokens.
- **Belt Tender was the only untokenised role.** Bulk used `--accent-blue`/`--accent-blue-bg` and Unloader used `--text-sub`/`--border-light` throughout, but Belt was raw hex across five ambers (`#f59e0b`, `#d97706`, `#fffbeb`, `#fef3c7`, `#fde68a`, `#92400e`). Added `--accent-amber`/`--accent-amber-bg`; `.ht-kpi-belt`, `.ht-emp-row.ht-role-belt`, `.ht-role-belt .ht-rank/.ht-role-icon/.ht-hrs`, `.ht-tag-belt` and `.ht-role-option.sel-belt` now mirror Bulk's structure slot for slot.
- Near-duplicate greys collapsed onto the text/border tokens: `#8e8e93`/`#9ca3af`/`#999`/`#c0c0c8` → `--text-muted`; `#757575`/`#555`/`#333`/`#374151` → `--text-sub`; `#000`/`#1a1a1a` → `--text-main`; `#e5e5ea`/`#ebebeb`/`#d1d5db`/`#ccc` → `--border`; `#f9f9f9`/`#f8f9fa` → `--border-light`; `#f2f2f7` → `--bg`.
- `ROLE_COLORS` (both copies) now carries token references rather than hex, and Unloader was corrected from `--text-muted` to `--text-sub` to agree with the KPI and tag rules it sits beside.
- **Bay circle fills are deliberately untouched** (lines 146–150). Those gradients encode volume type, so the sweep excludes them by line number, as does the `:root` block itself.
- **Deliberately left as literals:** `#fff`/`#ffffff` (white on coloured fills); the `:active` pressed-state darkenings `#1f2937`, `#111827`, `#b91c1c`, `#991b1b` (a consistent family, not duplicates); and the app background gradient `#d8e6ff`/`#e8d6ff`/`#d6eede`.
- Verified: every `var()` in the stylesheet resolves, no console errors, all six tabs screenshotted, 20/20 tests pass.

### [7.04] - 2026-08-29

- **New:** **Nightly Checklist** tool (`#checklist-modal`, `CHECKLIST_TASKS`) with seven tasks: Pre-sort DECR, Post-sort DECR, Observation, Validate staffing, Check slide, Walk belt, Gratings clear. Progress (`n/7`) shows on the Tools tile and in the sheet header. State persists under `ps9_checklist`.
- The **Observation** row is deliberately *not* stored in checklist state — `checklistIsDone()` reads it from `obsToday().status` and toggling it calls `obsMarkDone()`/`obsReopen()`. Two-way sync as requested, implemented as a single source of truth so no sync bug is possible: the tracker's own button, the checklist row, and the past-entry editor all move the same fact. The row also names tonight's observee.
- **Share on completion:** the tap that ticks the last box calls `checklistShare()` — that tap is a genuine user gesture, which is what iOS requires before it will open a share sheet. A Share button stays enabled afterwards to send again, and is disabled with an `n/7` label until then. Falls back to the clipboard where `navigator.share` is unavailable; a dismissed sheet (`AbortError`) is not treated as a failure.
- Report body is the DECR lines and the observation with the observee's name, per the requested wording — the other four tasks gate completion but stay out of the message.
- Cleared at shift end via `clearChecklist()` in `confirmEndShift()`, next to the temporary-employee purge. **Note:** this means a night where End Shift is never pressed carries its ticks into the following night.
- Ticking Observation with nobody assigned is guarded rather than a silent no-op.
- New `test_checklist.py`. Six test files (`test_cut_ranking`, `test_dop_dynamic`, `test_live_pph`, `test_pph`, `test_shift_meter`, `test_start_prompt`) were lost to a scratchpad clean and have been rebuilt from scratch; suite is now 20 tests, all passing.

### [7.03] - 2026-08-28

- **New:** Entries in the Observation Tracker's Recent list are now tappable (`.obs-history-row`, caret affordance, press state) and open an `#obs-edit-modal` sheet scoped to that date. From it you can change the status between Pending and Observed, reassign the employee, or delete the record. Changes write through `saveObsState()` and re-render immediately, so the list behind and the dashboard line stay in sync.
- Status is more than a label — `obsCompletedThisCycle()` counts only `status==='done'`, so editing a past day moves that person in or out of the rotation pool. The sheet states which way the entry is currently counted rather than leaving that side effect invisible.
- Reassigning clears the `auto` flag, since the pick is no longer the DOP cross-check's doing.
- An observee who has since left the roster is kept at the head of the employee list rather than dropping out of it — otherwise opening an old entry and touching anything would silently rewrite the name to whoever the select defaulted to.
- Deleting today's entry calls `obsEnsureToday()` rather than leaving the day unassigned, which the tracker and the dashboard line both assume.
- New `test_obs_edit.py` covers all of the above plus persistence across reload; suite is now 19 tests, all passing.

### [7.02] - 2026-08-28

- **Change:** Team Management's PS9 badge now matches the DOP row chip exactly — short `PS9` text with `title="PS9 Twilight"`, 9px/900 on the purple token, 2px 6px padding, 5px radius. Both views now render the *same* `.ps9-core-tag` class rather than two near-duplicate rules (`.ht-ps9-tag` is removed), so the two can no longer drift apart the way the geometry already had. The settings-only left margin lives in a `.settings-label .ps9-core-tag` override.
- Verified: 9 of 13 rows badged (exactly `PS9_CORE`), chip 31×15px, no `.settings-label` clipped.

### [7.01] - 2026-08-28

- **New:** The **PS9 Twilight** badge now renders on DOP employee rows as a compact `PS9` chip (`.ht-ps9-tag`), leading the row's meta line ahead of the role tag and any Cut/Pinned badges. Same `isPS9Core()` predicate and same purple token as the Team Management badge, so the two views can't disagree. Verified at 393px and 375px: exactly nine rows badged, matching `PS9_CORE`.
- **Fix:** Names truncated on **active** DOP rows ("Robert W" rendering clipped). The row overflowed its container by 5px, squeezing `.ht-emp-info` down to its 64px `min-width` floor. Cause was the active row's start-time button rendering the long `htFmtTime` form (`08:00 PM`) while cut rows had already moved to `htFmtTimeShort`; switching active rows to the short form reclaims the width. Rows now overflow 0px and no name truncates at either width. This was pre-existing and not introduced by the badge — measured identically (5px over, 2 names clipped) with the badge suppressed. The unabbreviated start time is still shown in full on the row beneath the button, so nothing is lost.
- Removed dead code left over from v6.79's removal of the hardcoded belt default: `const isBeltDefault=false;` and its unreachable `else if(isBeltDefault)` meta branch.

### [7.00] - 2026-08-28

- **New:** `PS9_CORE` — the nine core employees (Robert W, Matt R, Lorena R, Russell H, Trevon C, David F, Arce J, Fonseca J, Eddie F) now carry a **PS9 Twilight** badge in Team Management. `OBS_POOL` is redefined as `PS9_CORE`, so the observation rotation and the badged crew are the same list by construction and can't drift apart.
- **Change:** Roster membership revised. Johnny and Evan added; Juan F, Jeff, Anthony, Josh and Jarrett removed. `DEFAULT_TEAM` is now the thirteen permanent members (the nine core plus Solis, Damian, Johnny, Evan).
- **New:** `PS9_PERMANENT` survives resets and shift ends. `purgeTemporaryEmployees()` runs from `confirmEndShift()` and clears anyone not on that list, so names added for a single night don't accumulate on the roster; the DOP roster follows automatically via `htReconcileRoster()`.
- Removing the five is a **one-time migration** (`migrateTeamRoster()`, flagged by `ps9_roster_v7`) rather than a filter applied on every load — otherwise deliberately re-adding one of them would have been silently undone on the next reload. Verified against a device seeded with the old sixteen-name roster: the five are removed, Johnny and Evan appear, and a re-added retired name persists across a reload (though as a non-permanent name it is cleared at the next shift end).
- Verified the badge renders on exactly the nine core rows, the purge clears temporary adds while keeping all thirteen permanent members, and the DOP roster stays identical to the master list afterwards.

### [6.99] - 2026-08-28

- **Fix:** `obsValidateAgainstDOP()` gated only on `active.length` — any single clock-in was enough to judge the day's observee absent and hand the observation to whoever happened to be on first, long before the crew had arrived. It now requires DOP to be met, gating on `htCalcDOP().delta >= 0` so every position is filled (and still firing when the crew is over DOP). Verified it holds at 1, 3, 5 and 8 staffed (one short of the 9 needed at `dopConfig` 6) and fires at 9 (met) and 10 (over), and that an observee who *is* on the clock at full staffing is left alone.

### [6.98] - 2026-08-28

- **New:** Cut employees get a single Edit Times sheet covering both ends of the shift (`htOpenEditTimes()` / `htApplyEditTimes()`), replacing the two separate compact buttons that rendered as bare unlabelled times (`8:13`, `9:45`) with no indication of which was the start and which the cut. The row button now shows the span with a pencil — `8:13 – 9:45 ✎` — and the sheet previews the resulting hours live as either field changes.
- An end time earlier than the start is treated as an overnight span and rolled to the next day (verified 20:00 → 02:30 = 6.50 with an "ends next day" note), and any `pausedMs` banked while off the clock is still excluded from the total, so the reinstate behaviour from 6.93 is preserved through a manual edit.
- **UI:** Custom note tags now render identically to predefined ones. Removed the `.note-tag-chip.custom` amber treatment and the four inline `background:#f59e0b` overrides applied to `.note-tag-inline` on note cards, the onboarding banner and the history list. Verified by computed style that a selected custom chip and a selected predefined chip match on background, colour, border, radius, font-size and weight. Custom chips keep their remove "×" — a functional difference, not a visual one.

### [6.97] - 2026-08-27

- **Change:** Eddie F added to the observation rotation — nine employees, so a full cycle is nine shift days. Verified the cycle assigns all nine with no repeats before restarting.
- **Fix:** The rotation list was persisted into `ps9_observations.pool` and read back on load, which made sense while it was user-editable but became a liability once the editor was removed in 6.96 — any change to the list in code would have been ignored on devices that already had the old list stored, including this Eddie F addition. `obsEligible()` now reads the `OBS_POOL` constant directly (still intersected with the live team list) and the pool is no longer written to storage. Verified against a device seeded with the previous eight-name pool: it correctly picks up all nine after the upgrade.

### [6.96] - 2026-08-27

- **UI:** Removed the "Eligible pool" chip editor from the Observation Tracker along with its render block and `obsTogglePool()`. The rotation logic is unchanged — `OBS_DEFAULT_POOL` still holds the eight identified employees and `obsEligible()` still intersects it with the live team list — the pool simply isn't surfaced or editable in the UI. Verified the sheet now shows only today's employee, Mark Observed / Skip, the manual override and recent history, while `obsEligible()` still returns the same eight names.

### [6.95] - 2026-08-27

- **New:** Observation Tracker, reached via Tools → Methods (which is now a real section rather than a placeholder). Assigns one employee per shift day from a fixed eligible pool — Robert W, Matt R, Lorena R, Russell H, Trevon C, David F, Arce J, Fonseca J — drawn in order until every pool member has been observed, at which point the cycle restarts. The pool is editable from the tracker and is intersected with the live team list, so removing someone from Team Management also removes them from rotation.
- **New:** DOP cross-check. `obsValidateAgainstDOP()` runs whenever the DOP KPIs re-render, so as soon as anyone is clocked in it verifies the day's observee is among them; if not, the observation moves to the next eligible employee who *is* on the clock and a modal names both the original pick and the replacement. It deliberately holds off while nobody is clocked in, so it can't fire before the shift has really started, and won't re-fire once the pick is valid.
- **New:** Skipping defers rather than completes — the skipped employee is recorded against the day but is *not* marked done, so they resurface later in the same cycle. Verified an 8-day run assigns all eight pool members with no repeats before restarting, and that a skipped employee remains owed.
- **New:** The day's employee appears on the dashboard beneath the subtitle in small centred type, turning green with a tick once marked observed, and opens the tracker when tapped. Assignments are keyed to the *shift* day (before noon counts as the previous day), so an overnight shift keeps the same observee all night, and persist in `ps9_observations`.
- Dashboard still fits without scrolling on every tested device after adding the line (trimmed nameplate spacing to hold the budget; 23px clear at 375×812).

### [6.94] - 2026-08-26

- **Removed:** The 16-hour unloader labour threshold and its alert. Deleted `HT_LABOR_THRESHOLD`, `htLaborAlertFired`, `htCheckLaborThreshold()`, `htDismissLaborAlert()`, the call from `htRenderKPI()`, the `#ht-labor-alert` banner markup, and the eight associated CSS rules (`.ht-threshold-badge`, `.ht-kpi-card.ht-threshold-exceeded`, `.ht-labor-alert*`). The UNLOAD tile now simply reports hours — no red border, no "16h+" badge, no banner.
- `unloadHrs` is retained in `htRenderKPI()` since it still populates the tile. Verified with 25.00 unload hours on the board (well past the old 16.0 trip point) that no badge, banner or red styling appears and no console errors are raised.

### [6.93] - 2026-08-25

- **Fix:** `htUncutEmployee()` cleared `frozenHours` and let the clock run from the original `startTime`, so a reinstated employee was credited for the entire stretch they were cut — someone who worked 3.00 hrs, sat cut for 2, then returned read **5.00**. They now resume from the hours actually accumulated (3.00) and accrue from that moment.
- Implemented by banking the cut interval in a new `pausedMs` field on the employee and subtracting it in `htCalcHours()`, rather than shifting `startTime` forward. Moving the clock-in would have made the roster misreport when the person actually started; this keeps the displayed clock-in truthful while excluding the gap. `htActivateEmployee()` resets `pausedMs` so a fresh activation starts clean, and both `htApplyCustomTime()` branches subtract it so an edited start or cut time still honours the exclusion.
- Verified end to end: 3.00 hrs worked → cut → 2 hrs elapsed → reinstate returns 3.00 (not 5.00) with 2.00 h banked and the original clock-in preserved; hours keep accruing afterwards; a second cut freezes at the corrected total; and editing the cut time afterwards keeps the pause excluded.

### [6.92] - 2026-08-25

- **Fix:** `.ht-emp-row.ht-cut` carried `opacity:0.6`, which faded the row's *controls* as well as its content — so the undo (reinstate) button and both time-edit buttons looked disabled even though all three were fully functional. Row opacity is now `1`; "off the clock" is signalled instead by a neutral `--border-light` surface, a neutral left edge, muted name/hours text and the retained dashed border, leaving the controls at full contrast.
- **New:** Cut rows carry an explicit red **CUT** badge in the meta line. With the dimming gone, the state needed stating outright rather than being implied by a faded appearance.
- Verified on a cut row that all three controls still work: start-time edit opens, cut-time edit opens, and undo reinstates the employee.

### [6.91] - 2026-08-25

- **Fix:** DOP labor hours read high against the TMS because the two ends of each span were measured differently. `htParseHHMM()` zeroes seconds, so start times land on the exact minute, but `htCalcHours()` measured against `Date.now()` including seconds — so a 20:00 start read 2.0164 hrs (displayed **2.02**) at 22:00:59 where a whole-minute system reads 2.00. The error was always in the same direction (over, never under) and compounded per employee: ~30s of uncounted seconds each is ~0.08 hrs across a 10-person crew, and it also inflated the PPH denominator.
- Added `htFloorMin()` / `htSpanHours()` and routed `htCalcHours()`, `htShiftElapsed()` and both `htApplyCustomTime()` branches through them, so every span floors **both** endpoints to the whole minute. Verified a 20:00→22:00 span now returns exactly 2.0000 at 0/1/15/30/45/59 seconds past, while still advancing correctly on each minute tick.
- **Fix:** The live and edited paths disagreed for the same nominal window — a cut *edited* to 22:00 computed 2.0000 (both ends minute-exact) while a cut *taken live* at 22:00:45 carried the seconds. Both now return 2.0000.
- Consequence: displayed hours advance once per minute instead of continuously. Verified an active employee holds steady within the minute and gains exactly 1/60 h on the tick.
- Checked and found already correct, so left unchanged: 24-hour parsing (`00:00`, `08:30`, `13:45`, `20:00`, `23:59` all parse correctly — the reported military-time difference was not a parsing issue) and overnight spans (20:00 → 02:30 next day = 6.50 hrs). Trailer dwell/unload durations are a separate metric and were not altered.

### [6.90] - 2026-08-24

- **UI:** Dashboard pill restructured into two labelled rows — `Hours – 6.00` (17px value) above `PPH – 1000` (13px value, smaller as requested). Labels are fixed-width and values right-aligned with `font-variant-numeric: tabular-nums`, so digits occupy fixed columns and the figures don't shuffle as they tick. Verified against the widest realistic case (124.50 hrs / 4-digit PPH). Pill measures 152×60.
- **New:** PPH is colour-coded against `PPH_TARGET` — green at 500 **or above**, red below — and the pill's ring and glow match, so the shift reads at a glance from a distance. Verified at 1000/500/499/420: 500 exactly is green, per spec. Demo mode still takes precedence and keeps its orange ring; with no count recorded the value is a muted em-dash and the ring stays green, since the shift is still live.
- **Change:** A count older than ~75 minutes now dims the PPH row (`opacity`) rather than recolouring it amber. The previous amber treatment would have overridden the new red/green reading, hiding whether you were on target.

### [6.89] - 2026-08-24

- **New:** Live PPH tracker built on the DOP unload hours. The dashboard pill now leads with the PPH figure and carries live unload hours beneath it (`PPH · 6.00 hrs`); it reads `—` until a volume count exists. Only unload-role hours count, so the denominator matches the DOP tab's UNLOAD tile exactly (Belt Tender and Bulk Sweep hours excluded).
- **New:** Volume is entered as a **running total** via the pill → Shift Options → **Update Volume**. The sheet previews the resulting PPH live as you type, prefills the previous count, and keeps a timestamped history of every entry — each row showing that count's PPH plus the rate achieved *in that interval* (derived from the deltas between consecutive entries), which is the more useful number for spotting a slow hour.
- **Design note:** PPH is measured against `getUnloadHours()` **at the moment of entry**, stored on the log row, rather than recomputed against current hours. Recomputing would make the figure decay steadily between hourly counts and jump on each entry — reading as lost performance when it is only a stale count. Verified: with a count of 6,000 over 6.00 hrs (1,000 PPH), the figure held at 1,000 as hours advanced to 9.00, while the hours line tracked live; the next count of 15,000 correctly re-measured to 1,666.
- A count older than ~75 minutes turns the figure amber, so a stale reading is visible rather than silently trusted. `pphLog` persists in `ps9_pph_log` and is cleared by `confirmStartShift()` so counts never carry across shifts.

### [6.88] - 2026-08-24

- **Fix:** `uploadPPH()` captured `origText` from the button's *current* text before overwriting it with "Pushed!", so a second tap inside the 2s window captured "Pushed!" as the text to restore and the button was stranded on it permanently. It now restores from a fixed `PPH_PUSH_LABEL` constant and holds a single `pphPushTimer` that is cleared on each press. Verified three rapid taps now restore correctly.
- **UI:** PPH Calculator brought in line with the other reworked sheets — added the `.modal-header-row` / `.modal-close-btn` close control it was missing.
- **UI:** Replaced leftover hardcoded colours with tokens: the result panel (`#f9f9f9` → `--border-light`, `16px` → `--radius-md`), the PPH figure (`#000` → `--text-main`), and the push button's inline `background:#000` (removed, so `.btn-primary` supplies it). The differential pill's inline style writes (`#e5e5ea`/`#e8f5e9`/`#2e7d32`/`#ffebee`/`#c62828`) become a class-driven `.pph-diff` / `.under` / `.over` using `--accent-green`/`--accent-red`, and the push confirmation uses `.pph-pushed` with `--accent-green` rather than `#34c759`.
- Calculations re-verified against the 500 target after the refactor, including that clearing the inputs resets the panel and the pill state.

### [6.87] - 2026-08-24

- **Change:** PPH Calculator target lowered from 600 to 500. The literal appeared in three places — `calculatePPH()`'s `targetHours`, `uploadPPH()`'s `diffHours`, and the on-screen label — so it is now a single `PPH_TARGET` constant that the label reads from, preventing the displayed target from drifting away from the maths.
- Verified all downstream calculations follow: 10000 pkgs / 20 hrs now reads exactly 0.00 differential (500 PPH is on target, previously -3.33 vs 600); 10000 / 25 gives +5.00; 12617 / 20.63 gives -4.60. The green/red colouring still flips on the sign, and the `PPH_UPLOAD` payload pushed to Sheets carries the recalculated `diffHours` (+5.00 for 10000/25).
- Note: `apps-script/Code.gs` needs no change — it writes the app-supplied `diffHours` straight into the "PPH Submissions" sheet's `+/-` column and holds no target of its own.

### [6.86] - 2026-08-24

- **New:** Added a **Methods** placeholder tool to the Tools tab, using the existing `.tool-card` pattern (`ph-list-checks` icon) so it matches Notes Manager, PPH Calculator and Manual Add — it also completes the 2x2 grid. `openMethods()` shows a "coming soon" sheet; no functionality is wired behind it yet.

### [6.85] - 2026-08-24

- **New:** Onboarding a trailer while `shiftState === 'idle'` now prompts to start the shift, since door timers, stats and DOP hours only accrue once it's live. `maybePromptStartShift()` fires from both onboarding paths (`confirmArrival()` and `continueWithDuplicate()`).
- "Start Shift Now" calls `confirmStartShift(true)` directly, keeping the already-onboarded trailers — it deliberately bypasses the "Trailers Still Onboard / what should happen to them?" modal, because a prompt triggered *by* onboarding has already answered that question. Verified three pre-shift trailers all survive the start and no second modal appears.
- The prompt is shown once per idle period rather than per trailer, so staging several bays before the shift doesn't nag; the flag resets in `confirmStartShift()` so it can appear again after a later shift ends. Verified: prompts on the first idle onboard, stays silent on the next, never appears while live, and DOP picks the shift up on start.

### [6.84] - 2026-08-24

- **UI:** `.shift-meter` changed from a 104px circle to the same pill form as `.btn-shift` — identical `--radius-md` corners and, after pulling the 3px ring out of the vertical padding, an identical 44px height (verified 44px vs 44px, 0px delta). Hours and label now sit side by side inside the pill rather than stacked. The result reads as one control changing state instead of swapping into a different shape. Green ring and `meter-glow` pulse unchanged.

### [6.83] - 2026-08-24

- **UI:** Removed the corner shift-status label (`.shift-state-pill` / `.shift-state-dot` / `#shift-state-label`) from the dashboard nameplate. With 6.82's transforming control, the state is already unambiguous: no counter means idle, a green ring means live, an orange ring means demo. Markup, CSS rules and the `updateNameplate()` writes to those nodes were all removed together — verified no null-reference errors while cycling idle → live → demo → idle. The `@keyframes dot-pulse` rule is retained because the DOP tab's `.ht-live-dot` still uses it.
- **UI:** The live ring now pulses gently (`meter-glow`, and `meter-glow-demo` in demo) instead of carrying a static halo, so it reads as running at a glance.

### [6.82] - 2026-08-24

- **UI:** Replaced the split hours-tile/button row (6.81) with a single centred control. `.nameplate-actions` centres one element: the Start Shift button while idle, which becomes a 104px circular unload-hours meter ringed in `--accent-green` once the shift is live (`--accent-orange` in demo). The circular form echoes the bay circles rather than introducing a new shape. Verified both states render dead-centre (0.0px offset) and that the swap round-trips idle → live → demo → idle.
- **New:** Tapping the running meter opens a Shift Options sheet showing the current unload hours, with **View Breakdown** (closes the sheet and switches to the DOP tab) and **End Shift** (routes into the existing `openEndShiftModal()` confirmation, so the keep-bays-open flow is unchanged). Both verified end to end.
- The meter keeps the `nameplate-hours` / `nameplate-hours-val` ids, so `updateNameplateHours()` and the DOP mirroring from 6.77 continue to drive it untouched.

### [6.81] - 2026-08-24

- **UI:** Dashboard nameplate reworked. `.shift-state-pill` carried `flex:1`, so it consumed roughly a third of the action row to display a single word that the button already conveyed — idle showed "Ready" beside "Start Shift", live showed "Shift Live" beside "End Shift". It is now a quiet uppercase status label pinned to the card's top-right corner (dot + text, no pill background), colour-coded by state: muted when idle, green when live, orange in demo. It keeps its element id and state classes, so `updateNameplate()` drives it unchanged.
- **UI:** With the pill out of the row, the Unload hours tile and the shift button split it as two equal blocks — verified identical geometry (160×55 at 393px, same top edge). Both use `--radius-md`, matching the stat cards directly below, so the shift button no longer reads as a small mismatched chip; its type and icon were scaled up to suit the larger footprint. The hours value is centred within its block.
- Dashboard still fits without scrolling on every tested device (bays clear the tab bar by 24–156px at 375–440px wide), and all three shift states render correctly.

### [6.80] - 2026-08-24

- **Change:** Cut employees are ranked again alongside active ones, using their frozen hours, so being cut no longer locks in the position held at that moment. `htAssignRoles()` reverts to ranking `active || cut` (the v6.78 exclusion). That exclusion existed to stop a cut employee's hours jumping between KPI buckets, but the actual cause was the hardcoded `HT_BELT_DEFAULT` override removed in v6.79 — with assignment now purely time-ranked, including cut employees is stable: their clock has stopped, so they drift down the ranking as active employees accumulate past them.
- Behaviour: a Belt Tender cut at 5.00 hrs keeps Belt while 5.00 still leads, and automatically drops to Bulk once an active employee passes them. Verified end to end, including that the employee's 5.00 hrs are preserved through the transition and that the Belt/Bulk/Unload buckets still sum to every engaged employee's hours (17.00 = 17.00), so no hours are lost by the re-rank.
- Invariants hold throughout: exactly one Belt and at most two Bulk across active + cut, manual pins still claim their slot ahead of the ranking, and a cut employee's timer stays stopped while active employees keep accumulating.
- Test suites updated to the corrected model: `test_cut_hours` now asserts *no hours are lost* (buckets total everyone's hours) rather than the obsolete bucket-stability assertion, and `test_dop_dynamic` checks role shape across active + cut rather than active only.

### [6.79] - 2026-08-24

- **Fix:** DOP role assignment was not fully dynamic. `htAssignRoles()` did rank employees by hours, but a hardcoded `HT_BELT_DEFAULT = 'Robert W'` claimed Belt Tender whenever he was active and unpinned — regardless of hours. Worse, that flag was applied in the same pass that fills slots without re-checking `beltFilled`, so when he was *not* top-ranked the roster ended up with **two Belt Tenders** simultaneously (verified: with hours 5/4/3/2/1 ascending, both the 5.00-hr employee and the 1.00-hr Robert W were assigned `belt`). The hardcoded default and its `_autoBelt` flag are removed; assignment is now purely hours-ranked — most hours takes Belt, the next two take Bulk, the remainder Unload.
- **Fix:** A manual role pin could also produce two Belt Tenders. Pins were honoured inside the single hours-ranked pass, so an unpinned higher-hours employee reached the Belt slot first and the pinned employee was then assigned Belt as well. Pins now claim their slot in a dedicated pass before auto-assignment fills what remains, guaranteeing exactly one Belt and at most two Bulk.
- **UI:** Removed the "★ Default Belt" badge, which no longer describes anything — there is no preferred employee for the role.
- Verified across ascending, descending and shuffled hour orders; a live overtake (lowest-hours employee jumping to 9.00 hrs correctly takes Belt); a manual pin on the lowest-hours employee (pin respected, still exactly one Belt); and cutting the Belt Tender (cut employee keeps `belt` so their hours stay attributed, while exactly one *active* employee picks the role up).
- Note: Bulk is capped at 2 for both the 6/2 and 5/2 settings; `dopConfig` (6 or 5) is the unloader target, not the bulk count.

### [6.78] - 2026-08-23

- **Fix:** Cutting an employee moved their accumulated hours between KPI buckets instead of simply stopping the clock. `htAssignRoles()` ranked `active` **and** `cut` employees together, wiping `e.role` and recomputing it; since `htCutEmployee()` clears `manualRole`, a cut employee fell through to auto-assignment and could be re-roled — e.g. an unloader cut at 1.00 hrs reverted to the default Belt Tender, dropping the Unload total by an hour and adding it to Belt. `htAssignRoles()` now ranks only `active` employees, so a cut employee's `role` freezes alongside their `frozenHours` and their contribution stays attributed to the role they actually worked.
- The vacated role slot still frees up, because only active employees are counted when filling Belt/Bulk: cutting the Belt Tender now hands Belt to an active employee while the cut employee keeps Belt for accounting. Verified the cut person retains their role, the active roster re-covers the slot, and `htUncutEmployee()` still returns everyone to their prior roles.
- Verified end to end: with 3 unloaders (1.00 + 0.50 + 0.50) and 1 Belt Tender (1.00), cutting the 1.00-hr unloader leaves Unload at 2.00 and Belt at 1.00 — both unchanged — while that employee's timer stops (1.0001 → 1.0001) and active employees keep accumulating. The dashboard tile continues to mirror the DOP figure.

### [6.77] - 2026-08-23

- **New:** The dashboard nameplate shows live Unload hours in the slot between the shift-state pill and the Start/End Shift button. `getUnloadHours()` applies the same filter as the DOP tab's UNLOAD KPI (unload-role employees, `active` or `cut`), so the two figures always agree — verified equal on the dashboard and the DOP tab across clock-in and cut. Belt Tender and Bulk Sweep hours are excluded, matching the UNLOAD tile. The value renders green once above zero and reads `0.00` before a shift starts.
- Kept in sync from `renderDashboard()` (covering the 15s refresh loop and every re-render) and from both exit paths of `htRenderKPI()`, so a change on the DOP tab is reflected as soon as the dashboard is shown.
- **Change:** Manual Add moved out of the dashboard nameplate — where it occupied the slot the hours tile now uses — into the Tools tab as a third card beside Notes Manager and PPH Calculator, reusing the existing `.tool-card` pattern.
- **Note (pre-existing behavior, unchanged):** cutting an employee clears their `manualRole`, after which `htAssignRoles()` may auto-reassign them (e.g. the default Belt Tender reverts to `belt`), moving their hours between KPI buckets. The dashboard mirrors whatever the DOP tab shows, so the two never disagree.

### [6.76] - 2026-08-23

- **New:** Cutting an employee on the DOP tab is now reversible. Cut rows carry a green undo button (`htUncutEmployee()`) that restores `status='active'`, clears `cutTime`, and resets `frozenHours` so hours resume from the original `startTime` rather than restarting at zero — the person never actually left, so the elapsed time counts. Verified an employee cut at 1.00 hrs returns to ~1.00 hrs rather than 0.
- **New:** `htCutEmployee()` now stashes `preCutManualRole` before clearing `manualRole`, so an undo restores the manually-assigned role rather than dropping the employee back to auto-assignment.
- **New:** Cutting the last active employee sets `shiftEnded=true`; undoing that cut now clears the flag, so the shift goes live again instead of staying stuck on "Shift Complete — Final Hours Locked". `htUncutEmployee()` is a no-op on an employee who isn't cut, and guards against an employee with no `startTime`.
- **UI:** A third control did not fit on cut rows — the name collapsed to 0px and rows overflowed by 44px. Cut rows now use a compact time format (`htFmtTimeShort()`, `h:mm` without AM/PM — unambiguous on a night shift, and the full time is still shown in the edit modal), tighter button padding, and hide the redundant "hrs" label. Cut rows also lightened from 0.45 to 0.6 opacity so the undo control is legible. No row overflows at 393px or 375px, and names render in full except a 2px clip on one name at 375px.

### [6.75] - 2026-08-23

- **UI:** Unified the header treatment across all five tabs. Tools and Settings each wrapped `.header-bar` in an inline white strip (`background:var(--surface-raised)` + `border-bottom`, with negative margins on Tools), and DOP used a separate `.ht-header` panel with its own glass gradient, bottom border and a smaller 17px/900 centered title. Tools and Settings now use a plain `.header-bar` like Logs/Active, and `.ht-header` is transparent with `.ht-header-title` matching `.header-bar h1` (22px/800). Verified: all five titles render at an identical y-position (95px), font-size and weight.
- **UI:** DOP brought onto the app's card language — `.ht-kpi-card` was flat white while every comparable tile (`.stat-card`) is a glass card; it now uses the same gradient, `--glass-border`, `--radius-md` and 2px top accent bar. `.ht-emp-row` moved from `--shadow-md` to `--shadow-sm` with a 5px accent edge to match `.active-card`, `.ht-section` matches `.section-label`, and roster spacing matches `.active-tab-list` (12px).
- **Fix:** DOP employee names were truncating to "RO…" / "LOR…" — the name box measured 35px against 63px of text, because the action buttons, hours column, rank badge and role icon consumed the row. The name is now the row's primary element (15px/800 `--text-main`, normal case instead of 11px uppercase — which is no wider, since uppercase plus 0.6px tracking inflates width). Reclaimed space by trimming row padding/gaps, the rank badge (26→22px), the hours column (52→44px) and shortening the row's "Set Time" button to "Time" (the modal's own confirm keeps the full label). Tap targets unchanged. All 16 default names now render in full at both 393px and 375px, versus all 16 truncating before.
- **UI:** `.tool-card` was the only remaining flat-white card in the app; it now uses the same glass gradient and `--glass-border` as every other card.

### [6.74] - 2026-08-23

- **Change:** DOP no longer maintains a second employee list. `teamNames` (the Settings team list) is now the single source of truth, and `hoursState.employees` is *derived* from it via `htReconcileRoster()` — same people, same order, with each person's per-shift state (status, `startTime`, `frozenHours`, role) carried over by name. v6.73 kept the two lists in sync by patching each mutation site, which still allowed drift through any path that didn't call a sync helper; deriving the roster makes divergence structurally impossible.
- `htReconcileRoster()` runs on load and at the top of `htRenderAll()`, so the DOP tab always reflects the master list, and any orphaned roster entry (from an older build or a direct write) is pruned on the next render.
- **Change:** `htAddEmployee()` now writes only to the master list — it pushes to `teamNames`, saves, refreshes the unloader dropdowns and Team Management list, and lets the roster derive. It no longer touches `hoursState.employees` directly, which removes the duplicate-row path entirely.
- The load path's additive merge (which could add members but never remove them, so anyone deleted in Settings stayed on the DOP roster forever) is replaced by the same reconcile.
- `htRenameEmployee()` is retained and still runs *before* reconcile on rename, so a renamed employee keeps their accumulated hours instead of being dropped and recreated at zero.
- Verified: roster equals the master list exactly after add-from-DOP, add-from-Settings, rename, delete, an injected orphan, and a reload; hours and status survive both reconcile and rename.

### [6.73] - 2026-08-23

- **Change:** Hours tab renamed to **DOP**; the panel header now reads "DOP Tracker". Internal ids (`tab-hours`, `ht-*`, `switchTab('hours')`) are unchanged, so no behavior or stored data is affected.
- **Fix:** The DOP roster and the master Team Management list are now genuinely one list, reconciled in both directions. Previously only one direction worked, and only partially — `htAddEmployee()` pushed to `teamNames`, but `htLoadState()` merged the other way *on load only*, and it merged additively. So: a member added in Settings didn't reach the DOP tab until a reload; deleting a member in Settings left them on the DOP roster permanently (the load-merge only ever adds); and renaming a member left the old name on the roster *and* added the new one, giving two rows for one person. Added `htSyncEmployeesFromTeam()`, `htRemoveEmployeeByName()` and `htRenameEmployee()`, wired into `confirmAddTeamInline()`, `confirmAddUnloader()`, `deleteTeamMember()` and `editTeamMember()`.
- **Fix:** `htAddEmployee()` pushed to `hoursState.employees` unconditionally, so adding a name already on the roster created a duplicate row. It now checks both lists, adds only where missing, and reports when the name already exists. It also calls `renderTeamManagement()` so the Settings list reflects the addition immediately.
- **UI:** `deleteTeamMember()` now states that removal also clears the person from the DOP roster, and warns separately when that person has recorded DOP hours (active, started, or accumulated) that removal would discard.

### [6.72] - 2026-08-23

- **UI:** Grace Period prompt reworded to state the action directly: "Door 9 completed at 08:23 PM. Assign completion to previous hour or current hour." Now shows the clock time rather than just the minute, and no longer describes the grace window in the prompt itself (the Settings description still does). Because the text no longer asserts the completion fell *inside* the window, the separate wording for a simulated prompt was removed — one message is accurate for both, so a simulated prompt now previews exactly what a real one looks like.

### [6.71] - 2026-08-23

- **UI:** The Grace Period prompt now leads with the bay number so it's unambiguous which trailer is being attributed when two bays finish close together — "Door 9 completed at :19, inside the :19-:29 grace window." The simulated variant reads "Simulated — door 14 completed at :49. Tonight's window is :19-:29." Everything else (title, both button labels, Settings copy) is unchanged.

### [6.70] - 2026-08-23

- **Fix:** Grace Period (attribution window) fired inconsistently. `completeDoor()` tested `mins>=0 && mins<10` against the wall-clock minute — a window hardcoded to `:00–:10` since v6.56, despite the comment directly above it stating the window was "anchored to shift start minute". Hour buckets (`getCompletionHour()`) *were* already anchored to the shift start minute, so detection and bucketing disagreed on any start time that wasn't `:00`. The window now derives from the shift start minute via `minutesIntoShiftHour()`/`isInGraceWindow()`:

  | Shift start | Correct window | Old behavior |
  |---|---|---|
  | 20:00 (Mon/Tue) | `:00–:10` | worked, by coincidence |
  | 20:15 (Wed/Thu) | `:15–:25` | never fired; fired at `:00–:09` instead |
  | 19:30 (Fri) | `:30–:40` | never fired; fired at `:00–:09` instead |

  Verified across 18 boundary cases (first minute, last minute, one past, and out-of-window) for all three start times.
- **Fix:** `resolveAttribution()` computed the "Previous Hour" offset as `(wallClockMinutes + 1)`, rewinding past `:00` rather than past the shift-anchored boundary. Now uses `minutesIntoShiftHour() + 1`. Confirmed the previous choice lands exactly one hour bucket back for all three start times.
- **Fix:** `initAttributionSettings()` ran *before* `syncShiftStartToSchedule()` in `init()`, so the grace-window description rendered from the previous session's start time and could disagree with the actual window. Attribution UI is now initialized after the shift start is settled.
- **UI:** The Grace Period prompt now names the real window and completion minute (e.g. "Completed at :17, inside the :15–:25 grace window") instead of the fixed "first 10 minutes of the hour" text, and correctly distinguishes a forced/simulated prompt from a genuine one. The Settings description likewise shows tonight's actual window.

### [6.69] - 2026-08-23

- **Fix:** Dashboard no longer scrolls in its default view — all stats and every bay door fit on screen, verified down to 375×812 (iPhone 13 mini). Two causes: `.tab-content` reserved `--tab-height + --safe-bottom + 80px` (≈160px) of bottom padding when the floating tab bar only occupies `--safe-bottom + 88px`, and the stats grid used three rows. Padding is now `calc(var(--safe-bottom) + 100px)` — which also removes ~60px of dead space at the bottom of every other scrolling tab.
- **Fix:** The bottom row of bay circles was rendering *behind* the tab bar on 6.1" and smaller devices. Bay content ended at y≈735 while the bar's top edge sits at ≈730 once the home-indicator inset is applied. Bays now clear the bar by 43–175px depending on device.
- **UI:** Sort Statistics regrouped from three rows into two — Wallies / CPUs, then This Hour / Last Hour / Overall Total in a 3-up row. All five cards remain, at full size; bay circles and their volume-type colors are unchanged.
- **New:** Weekly shift-start schedule. Start time is now derived from the weekday and applied automatically on app open: Mon/Tue 20:00, Wed/Thu 20:15, Fri 19:30 (Sat/Sun default to 20:00, unused). Stored in `ps9_shift_schedule` and preserved across a data reset.
- **New:** Because shifts run overnight, the schedule resolves against the day the shift *started*, not the wall-clock day — `getShiftDayIndex()` rolls back to the previous day before noon, so 2 AM Tuesday correctly uses Monday's 20:00 rather than Tuesday's. Verified across all weekday and past-midnight boundaries.
- **New:** Settings → Shift Management lists all seven days with editable start times and marks tonight's. A live shift is never re-synced (`syncShiftStartToSchedule()` no-ops unless idle), so editing the schedule can't move a running shift's stats or Hours math. The existing "Shift Start Time" row still works as a one-off override for the current shift.
- **UI:** Widened `.settings-input-inline` (100px → 140px) — time values were clipping their "PM" suffix.

### [6.68] - 2026-08-23

- **New:** Onboarding sheet has a close (X) button at the top right, vertically centered against the title, so the sheet can be dismissed without scrolling down to the Cancel button. Added as reusable `.modal-header-row` / `.modal-close-btn` classes so the same treatment can be rolled out to other modals.
- **UI:** Note tag chips had `border:2px solid transparent` over a `--border-light` fill, leaving them with no visible edge against the near-white modal sheet. Chips now use a white fill with a `1.5px solid var(--border)` border, matching `.form-input` in the same sheet. Selected chips stay solid `--text-main`; custom tags keep their amber fill/border, now at the same 1.5px weight.
- **UI:** `.note-text-input` (free-text notes box) had no border and a gray fill, and `.note-custom-tag-input` had a gray fill — both now white with a matching `1.5px` border, a `--radius-md` corner, and the same blue focus ring as other form fields, so every input in the sheet reads consistently. Applies to both the onboarding sheet and the shared Notes editor.

### [6.67] - 2026-08-23

- **Fix (iOS):** Modal sheets no longer crowd the Dynamic Island. `.modal-sheet` and `.h-modal-sheet` capped height at `92vh`/`90vh`, so top clearance was a *percentage* of screen height and shrank on smaller devices — measured at 16px on iPhone 16 Pro Max but only 11px on 16 Pro and 9px on 15/14 Pro, against a 59px island inset. Height is now `calc(100dvh - var(--safe-top) - 24px)`, giving a constant 24px clearance on every device regardless of screen size. Most visible on the onboarding sheet, which grew tall enough in 6.66 (inline Notes tag picker) to actually hit the cap.
- **Fix (iOS):** Bottom tab bar drifting/lagging during momentum scroll. Removed the deprecated `-webkit-overflow-scrolling:touch` from the two vertical scroll containers (`.tab-content`, `.ht-body`) — a no-op since iOS 13 that is a known cause of `position:fixed` repaint drift — and promoted `.tab-bar` to its own compositor layer with `translateZ(0)` so its `backdrop-filter` blur stops sampling stale pixels behind the scroll. Visual appearance unchanged.

### [6.66] - 2026-08-23

- **New:** Onboarding Notes. The onboard-a-Wally form now has an inline Notes section — pick predefined tags (the existing 12-tag list) and/or type freeform custom tags, plus optional text, right at onboarding. Saving appends a new timestamped entry to that Wally's note history rather than overwriting it.
- **New:** Duplicate-note detection at onboarding. Typing a Wally number that already has notes on file shows a banner with its most recent tags/text and an entry count ("N prior notes on file"), with a "Use These" shortcut to copy them into the current form. Non-blocking — onboarding proceeds normally either way.
- **New:** Notes Manager now shows an "N entries" badge on Wally IDs with more than one note, and opening a note now shows its full chronological history (timestamped) below the editable current tags.
- **New:** Notes Manager's editor supports custom tags (not just the 12 predefined ones) — add/remove freeform tag chips alongside predefined ones, distinguished with an amber style throughout the app.
- **New:** Active Door detail view has a note-edit shortcut (next to the existing edit/move icons) so tags can be corrected on an already-onboarded, still-active Wally — e.g. if the volume mix turns out different than what was tagged at onboarding. Editing here (and from Notes Manager) updates the *current* note entry in place; it does not rewrite prior history.
- **Data model:** `wallyNotes[id]` changed from a single overwritten `{tags,text,updated}` record to an append-only array of `{tags,text,timestamp}` entries, where each tag is `{value,type:'predefined'|'custom'}`. Legacy single-record and raw-string notes migrate automatically on read.
- **Backend:** `apps-script/Code.gs`'s NOTE webhook handler updated to serialize the new tag object shape (predefined tags unchanged; custom tags suffixed " (custom)") when appending rows to the Notes sheet.

### [6.65] - 2026-06-10

- **Fix:** `SHIFT_END` and `NOTE` webhook payloads now send immediately. `confirmEndShift()` and `sendNoteWebhook()` queued the payload but never called `processWebhookQueue()`, so ending a shift with no open bays (the common case) left the SHIFT_END summary stuck in localStorage with the badge showing "Syncing (1)..." until some unrelated send or a page reload.
- **Fix (Hours):** The first start-time edit after every shift reset was silently swallowed. `htSilentReset()`/`htConfirmReset()` rebuilt `hoursState` without the `pendingCutTimeId` field, and `htApplyCustomTime()`'s `!== null` check treated `undefined` as an active cut-time edit, matching no employee and discarding the input. The field is now included in reset state and the check uses `!= null`.
- **Fix (Hours):** Cancelling a cut-time edit no longer contaminates the next start-time edit (which could apply the new value as a *cut time to the previous employee*). Opening either time modal now clears the other modal's pending id.
- **Fix:** Tapping Revert on a manually-added log entry threw a TypeError (`doors[0]` doesn't exist) — manual entries have no bay to revert to. The Revert button is no longer rendered for manual entries and `revertLog()` guards against missing doors.
- **Fix:** Grace Period no longer silently re-enables on every shift start. `confirmStartShift()` (and the legacy `newShift()`) hard-reset `attributionConfig={enabled:true}`, overriding the user's saved Settings toggle; the saved value is now respected.
- **Fix:** Sync error badge — queuing a new payload during the 5-second error window removed the badge's tap-to-retry `onclick`. The handler now stays installed and the "Tap to retry (N)" count refreshes live.
- **Fix:** Onboarding a duplicate Wally now uses the arrival time typed in the form (previously it always recorded "now") and sets `laborStart` consistently with the normal onboard path.
- **Cleanup:** Corrected a stale comment in `htAssignRoles()` (Robert W auto-receives Belt Tender, not Bulk Sweep).

### [6.64] - 2026-06-10

- **Fix:** Hours Tracker no longer zeroes employee hours after midnight on overnight shifts. Root cause: `htParseHHMM()` always built HH:MM times on *today's* date, so after midnight a start time like "23:50" (or a `htSyncFromWallyShift()` re-sync of the "20:00" shift start) produced a timestamp ~20+ hours in the future, and `htCalcHours()` clamped the result to 0.00 for the rest of the night. `htParseHHMM()` now rolls any time more than 6 hours in the future back one day, mirroring the main tracker's overnight handling in `getShiftTimeWindows()`. Near-future times (under 6h, e.g. a pre-shift custom start time) are intentionally left on today. Fix applies to all Hours Tracker time paths: shift-start sync, employee activation with a custom start, and start/cut time edits.

### [6.63] - 2026-05-15

- **UI:** Active door modal data section wrapped in a glassmorphism card (`linear-gradient` + `glass-border`) matching the visual language of stat-cards and log-cards. Detail value font-size raised to 15px, rows now have horizontal padding (12px 14px) and `align-items:center`. Last row has no bottom border.
- **UI:** Onboard modal "Bay Unavailable" message and "Mark Unavailable" button colors replaced — `#000`/`#8e8e93`/`#e5e5ea` → `var(--text-main)`/`var(--text-sub)`/`var(--border)`.
- **Fix:** Hours tab "Add Employee" — name is now Title-Cased before saving (matching all other add-name flows). `populateUnloaderSelect()` is called after `saveTeam()` so the new employee immediately appears in the unloader dropdowns on the onboard and edit-active modals.

### [6.62] - 2026-05-15

- **UI:** Onboard modal Wally/CPU type selector now has `border:1.5px solid var(--border)` and white background — matches the visible-border style of all form inputs, no longer washes out.
- **UI:** Active door modal CPU replacement section — removed the filled `#f2f2f7` background box and `16px` horizontal padding. Content now aligns flush with the modal's content edge (same as detail rows and buttons). A `border-top` separator replaces the box.
- **UI:** "Skip share sheet" row gets a matching `border-top` separator for consistent vertical rhythm.
- **UI:** Hardcoded `#000` and `#8e8e93` colors in the CPU next section replaced with `var(--text-main)` and `var(--text-sub)`.

### [6.61] - 2026-05-15

- **Fix:** Completion records no longer silently dropped when a `start` payload was in-flight at the time of completion. Root cause: `queuePayload` dedup correctly removed the in-flight `start` from localStorage and added the `end`, but `processWebhookQueue`'s `.then()` handler blindly called `cq.shift()` — which removed the newly-added `end` instead. Each payload now receives a unique `_queueId` on enqueue. The success handler removes the specific sent item by `_queueId`; if not found (item was deduped out), nothing is removed and the replacement `end` payload remains in the queue for the next processing cycle.

### [6.60] - 2026-05-15

- **Fix:** Form input fields (`form-input` class — Wally Number, Unloader select, Start Time, and all other modal inputs) now have a visible `1.5px solid var(--border)` border and white background, making them clearly defined against the modal sheet. Focus state highlights the border blue (`#007aff`) with a soft glow ring.

### [6.59] - 2026-05-15

- **Design:** UI/UX modernization pass across CSS.
  - Bay circles enlarged from 58px to 72px; font-size increased from 16px to 20px, font-weight to 900.
  - Active card left border thickened from 4px to 5px; `position:relative;overflow:hidden` added; `.active-card-progress` CSS rule added (3px tall static bar, ready for JS fill).
  - Modal sheets (`.modal-sheet`) updated to `border-radius: 32px 32px 0 0` and `::before` drag handle pseudo-element added (36×4px, `var(--border)` background).
  - Toggle switches widened from 48px to 52px; checked thumb position updated to `left:26px`.
  - Log card duration numbers increased from 26px to 30px font-size.
  - `.btn-primary` vertical padding increased to 19px (from 15px) for ~56px total height.
  - `.stat-value` font-size increased from 38px to 42px.
  - All `scale(0.96)` active-state transforms changed to `scale(0.97)`.
  - `.wally-id` monospace CSS class added for future use.
  - `transition: background 0.15s` added to `.settings-row`.

### [6.58] - 2026-05-15

- **Fix:** Webhook queue size cap removed. Queue no longer drops payloads under load. Console warning fires if queue exceeds 200 items (informational only).
- **New:** Sync error badge is now tappable. Shows "Tap to retry (N)" in error state. Tapping clears the error class and immediately retries `processWebhookQueue()`. Auto-retry after 5 seconds unchanged.

### [6.57] - 2026-05-15

- **Fix:** Hours Tracker and main shift state now stay in sync across page reloads. `htLoadState()` reconciles `hoursState` against `ps9_shift_state` on every load — if Wally shift is live but `hoursState.shiftStarted` is false, `htSyncFromWallyShift()` is called automatically; if Wally shift is idle but Hours Tracker still thinks it's live, the shift is marked ended.
- **Fix:** `confirmEndShift()` now wraps `htEndShift()` in a `try/finally` block so `htSilentReset()` is guaranteed to run even if `htEndShift()` throws (e.g. no active employees).
- **Fix:** `resetData()` now explicitly calls `localStorage.removeItem('ps9_v4')` so Hours Tracker state is cleared along with everything else on a full data reset.

### [6.56] - 2026-05-15

- **Fix:** Renamed "Attribution Window" to "Grace Period" throughout all UI text. JS variable names (`attributionConfig`, `statOffset`, `initAttributionSettings`, etc.) and the `ps9_attribution_config_v2` localStorage key are unchanged.
- **Fix:** Grace period window simplified to a fixed :00-:10 window each hour. The offset slider has been removed from Settings. The `minutes` field is no longer stored or read from `attributionConfig`.
- **UI:** Settings toggle renamed to "Enable Grace Period" (positive framing — on = enabled). "Simulate Attribution" removed from Settings and added to Demo section as "Simulate Grace Period".
- **UI:** Grace period modal heading changed from "Attribute Completion" to "Grace Period" with subheading "Completed in the first 10 minutes of the hour."

### [6.55] - 2026-05-15

- **Fix:** Wally/Trailer ID field in the Edit Log modal is now editable. The corrected ID is saved to `historyLog`, triggers a webhook resync to Google Sheets via `sendToWebhook(historyLog[i], 'end')`, and any note attached to the old ID is automatically migrated to the new ID (old key deleted).
- **Fix:** ID field in the Edit Active Bay modal is also editable. Both fields enforce uppercase on save via `.toUpperCase()`.

### [6.54] - 2026-05-15

- **Fix:** CPU door completion no longer blocks when no replacement type is selected. The `alert()` and early `return` in `confirmCompleteDoor()` have been removed. Replacement selection (CPU or Wally) is now optional — if neither checkbox is checked, `cpuNext` is `false` and no share sheet fires. Selecting a checkbox still fires the correct share text as before.
- **UI:** CPU replacement section heading changed from "What is replacing this CPU?" to "What's replacing this CPU? (optional)" to communicate the optional nature clearly.

### [6.53] - 2026-05-02

- **Feature:** Dynamic system start times. Default shift start now auto-sets by day of week: Mon/Tue/Fri = 8:00 PM, Wed/Thu = 8:15 PM. The Settings "Shift Start Time" field overrides the default when manually set. Dashboard nameplate now shows the effective start time (e.g. "Start 8:00 PM") in the sub-line below the version.
- **Feature (Hours tab):** Cut Time editing. Employees in the "cut" state now show an editable Cut Time button alongside the existing Start Time button. Tapping it opens the same time-picker modal; changing the cut time immediately recalculates frozen hours as (new cut time − start time).
- **Feature:** "Now" button in Edit Active Bay modal. A "Now" button next to the Labor Start Time field instantly populates it with the current clock time, eliminating manual time entry.
- **Design:** UI/UX modernization — glassmorphism applied across nameplate, stat cards, active cards, log cards, employee rows, hours header, modals, and settings groups. Body background updated to a subtle purple-blue gradient. Shadow tones warmed with a slight indigo hue. Button active states deepened for tactile haptic feedback. All existing functionality unaffected.

### [6.52] - 2026-04-28

- **Fix:** Enhanced Light Mode not visually rendering after v6.51. Two root causes corrected:
  1. Inter font added as CSS `@import` inside `<style>` in addition to the `<link>` tag — PWA WebViews sometimes skip `<link>` preloads but honor `@import`.
  2. Shadow values from v6.51 spec (0.03 opacity) were too close to invisible on white surfaces, making cards look *flatter* than before. Boosted to `sm:0.07/0.04`, `md:0.09/0.05`, `lg:0.12/0.06` — large blur radii preserved for the soft/diffused floating-card effect.

### [6.51] - 2026-04-28

- **Design:** Enhanced Light Mode — premium Soft UI aesthetic applied globally. No layout, DOM, or functional changes.
  - **Typography:** Inter font (Google Fonts, 400–900 weights) replaces SF Pro Display as the primary typeface.
  - **Shadows:** All three shadow variables softened to highly diffused, low-opacity values for a floating card feel.
  - **Tab bar:** Glassmorphism refined — background opacity reduced to 0.85, backdrop-filter increased to blur(24px), border tightened to rgba(255,255,255,0.6).
  - **Micro-interactions:** Stat cards, bay circles, tool cards, and active cards upgraded to `cubic-bezier(0.16,1,0.3,1)` spring transitions (0.2s). `:active` press scales tightened (bay circles 0.9→0.94, stat cards 0.97→0.96) with compressed shadow for tactile feedback.

### [6.50] - 2026-04-28

- **Fix:** Share sheet now fires reliably on every Wally completion. Removed the `config.shareOnComplete` gate — the Settings "Preferences" section that controlled it was removed in v6.47, leaving no way to re-enable it if it had been toggled off. The "Skip share sheet" checkbox on the completion modal is the sole per-completion override.
- Share text: Wally done → `Door X done`. Wally done + CPU checkbox → `Door X done\nDoor X CPU`. Skip checked → no share.

### [6.49] - 2026-04-28

- **Fix:** Google Sheets sync CORS preflight failure — changed fetch `Content-Type` from `application/json` to `text/plain;charset=utf-8`. This converts the POST to a CORS "simple request", bypassing the OPTIONS preflight that Google Apps Script does not handle. Apps Script still receives and parses the JSON body via `e.postData.contents`; `{ok:true}` response check is unaffected.

### [6.48] - 2026-04-28

- **Fix:** Share sheet (iOS) — removed `setTimeout` wrapper from `navigator.share()` inside `finalizeCompletion`. iOS requires Web Share API to be called synchronously within a user gesture; the 100 ms delay was silently blocking it with `NotAllowedError`.
- **New:** Start Shift — if trailers are onboard when "Start Shift" is pressed, a modal asks whether to carry them into the new shift or clear them. "Add to New Shift" preserves active/staged bays and clears history only. "Remove All & Start Fresh" matches prior behavior.
- **Fix:** Google Sheets sync reliability — fetch upgraded from `mode:'no-cors'` (opaque response, always dequeued) to CORS-aware request that reads the Apps Script JSON. Items dequeued only on `{ok:true}`. Apps Script failures now retry from queue. **Requires Apps Script re-deploy** (doPost must return CORS-enabled JSON).

### [6.47] - 2026-04-27
- **Settings UI:** Consolidated "Shift Management" and "Shift Configuration" into a single unified collapsible section. Removed the "Preferences" section entirely.
- **Completion Pop-up:** Added "Skip share sheet" checkbox to the Active Detail modal. When checked, the share sheet is bypassed for that completion only. Checkbox auto-resets on modal open.
- **Shift End — Share Total:** Added "Share total wallies to team" checkbox to the End Shift modal. When checked, fires iOS Share Sheet with `"PS9 - [N] number of wallies"` (N = completed Wallies + 1) after confirmation.
- **Shift End — Staffing Reset:** Hours/Staffing tab is now fully reset on every shift end, clearing all employee clock-in state so the next shift begins clean.
- **Door Timer:** Timer and warn/crit ring animations only activate when a real unloader is assigned. Staged bays and Unassigned bays show no escalation. `laborStart` is withheld until a named unloader is recorded.
- **Labor Alert:** When total Unloader hours cross 16.0h, the Unload KPI card highlights red and a dismissible alert banner fires. Resets automatically if hours drop below threshold.

### [6.46] - 2026-04-26
- **Dashboard:** Removed redundant "Add Unloader" button. Manual button relocated as a compact icon button in the nameplate actions row.
- **End-of-Shift Report:** `htBuildBreakdown()` now uses pure hours-ranked role assignment. Highest-hours = Belt Tender; next 2 = Bulk Sweep; remainder = Unloaders. Minimizes total Unloader group hours. Robert Rule satisfied naturally.
- **Cut Employee:** Cut rows now display an editable time button. `cutTime` stored on cut/frozen employees. Editing start time after cut recalculates `frozenHours` accurately.

### [6.45] - 2026-04-26
- **WCAG 2.1 accessibility pass:** Removed `user-scalable=no`; added `:focus-visible` ring styles; full tab-bar ARIA (`role=tablist/tab/tabpanel`, `aria-selected`, `aria-controls`); all modals get `role=dialog + aria-modal + aria-labelledby` with auto-focus on open; icon-only buttons get `aria-label`; stat/tool cards get `role=button + tabindex`; toggle switches get `role=switch + aria-checked`; settings collapse buttons get `aria-expanded`; badge `aria-label` synced dynamically.
- **Color contrast:** `--text-sub` darkened to `#4b5563` (6.6:1 on white, was 4.2:1); `--text-muted` to `#6b7280` (was `#9ca3af` at 2.5:1).
- **Touch targets:** Stepper `+`/`-` buttons enlarged to 44×44px.
- **Layout:** Dashboard nameplate moved above action buttons so shift state is visible before interacting. Settings/Tools tab headers use CSS variables instead of hardcoded colors.
- **Overflow fix:** `.settings-label` now truncates gracefully on narrow screens.

### [6.44] - 2026-04-26
- Hours tab: employee rows upgraded to match Dashboard card design language — shadow deepened to `--shadow-md`, min-height 78px, padding 16px.
- Hours tab: employee name labels restyled to match stat-label treatment (11px uppercase, muted, letter-spaced) matching "WALLIES" style.
- Hours tab: Start/Set Time buttons converted to horizontal row. Start retains black fill (`btn-shift` style); Set Time is now a ghost/outline button. Both consistent at 36px height, 10px radius.

### [6.43] - 2026-04-26
- Hours tab: employee name font reduced (16px→14px), DOP status label reduced (15px→13px), and shift time input reduced (16px→15px) for visual consistency with the rest of the app.
- Dashboard: stat cards enlarged (min-height 62→76px, padding 10→13px, value font 34→38px), bay circles enlarged (52→58px), and nameplate padding increased (10→14px) for a more spacious feel.

### [6.42] - prior
- Dashboard: full single-screen layout for iPhone 16 Pro Max. All content fits without scrolling on a 6.9-inch display.
- App container top padding reduced so Dynamic Island breathing room is handled by the OS safe area inset.
- Nameplate: reduced padding and title size (26→21px).
- Stat cards: height 100→62px, value font 52→34px, gap 12→8px.
