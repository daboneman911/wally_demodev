// ============================================================
// WALLY DASHBOARD — APPS SCRIPT v6.24
// ============================================================
// CHANGES IN THIS VERSION (v6.24):
//
// [CHANGE] KPI Dashboard and Live View list Wallies, CPUs, then Overall (both added together).
//
// INHERITED FROM v6.23:
//
// [NEW] KPI Dashboard rebuilt (buildKpi): team numbers against the 30 days before, staff
//   ranked by a score of speed and output, speed week by week, then month and all time.
// [FIX] Starting a shift no longer empties the KPI Dashboard until the first finish.
//
// INHERITED FROM v6.22:
//
// [NEW] usualTimes(): normal unload times and trends for the app's onboarding hint and
//   arrows. Asked for through the lookup, same passcode, changes nothing.
//
// INHERITED FROM v6.21:
//
// [NEW] Helpers. Wally Tracker cols V "Helpers" and W "Helper Mins"; a "Helped"
//   column on the leaderboards. Helpers never add to a trailer count.
// [NEW] SHIFT_END carries volume, hours and PPH: Shift Log cols J-M, and a row in
//   PPH Submissions. One row per shift, and none for a shift with nothing in it.
// [FIX] Old and new spellings of a name count as one person (NAME_ALIASES).
// [NEW] fixOldRows(): one-time cleanup, run by hand. Copies Wally Tracker first.
// [FIX] Averages leave out times that are blank, zero or over 8 hours.
// [FIX] Timeline is in time order; negative trends no longer show as -0.37;
//   missing Wally Tracker headers are filled in.
//
// INHERITED FROM v6.20:
//
// [NEW] Lookup for the app's Logs search, handleLookup(). Reads "Wally Tracker"
//   and changes nothing. Needs a Script Property named LOOKUP_PASSCODE (Project
//   Settings > Script Properties), at least 6 characters. Until it is set every
//   lookup is refused. Ten wrong passcodes lock lookups for 10 minutes.
//
// INHERITED FROM v6.19:
//
// [NEW] "Idle Summary" sheet, rebuilt on every dashboard refresh by
//   updateIdleSummary(): idle minutes per shift (gaps, total, average, longest
//   gap and door, total per door 9-16) and per door over the last 14 shifts.
//   Reads the existing Idle Time column (col T); no change to what the app
//   sends or to any existing sheet.
//
// INHERITED FROM v6.18:
//
// [FIX] doPost now returns {ok:true} on success and {ok:false,error:"..."} on
//   failure instead of {status:"success"}/{status:"error"}. This makes the
//   response format compatible with the v6.48 client-side CORS-aware fetch,
//   which reads the response body and only dequeues queue items when ok===true.
//   Three return statements changed — no processing logic touched.
//
// INHERITED FROM v6.17:
//
// [FIX] Stage Time section no longer shows completed doors as if they're currently staged.
//   Root cause: dwell time from completed rows was labeled "Xm staged" which looked
//   identical to a live stuck door. Relabeled to "Xm dwell (completed)" so it's clear
//   the entry is historical -- the door completed fine, it just waited 61m for labor.
//
// [FIX] Stale staged row guard added. If the sheet contains a staged row for a door
//   that already has a completed row (can happen when the logId upsert misses due to
//   timing), the staged row is now ignored. previousl the loop would process the staged
//   row last and overwrite the completed state, making the door appear stuck in Stage Time.
//   completedDoors{} set tracks which doors have completed this shift.
//
// INHERITED FROM v6.16:
//
// [FIX] Live View Currently Active now shows labor start time for doors that
//   transitioned from staged to active. Previously it always showed arrival time.
//   Logic: if rLaborStart (col 17) is set and differs from rStart (col 6),
//   the door was staged first and displayStart = laborStart.
//   Doors onboarded directly as active (laborStart == arrivalStart) are unchanged.
//
// INHERITED FROM v6.15:
//
// [FIX] Stage Time section in Live View now shows doors that were JUST staged (0m).
//   Previously the guard (liveStageMins2 > 0) excluded any door staged within the
//   last minute. Changed to >= 0 so all staged doors appear immediately.
//   0-minute entries show "Just staged (awaiting labor)" as the duration label.
//
// [FIX] Share sheet fix (app v6.26): Wally + CPU checkbox now sends a single
//   share with both lines ("Door X done\nDoor X CPU") instead of two sequential
//   shares. This is an app-side fix but documented here for version sync.
//
// INHERITED FROM v6.14:
//
// [FIX] Dual tottle system replaces single 30s throttle.
//   SHIFT_END / NEW_SHIFT / PPH_UPLOAD: always immediate (user-initiated actions).
//   TRAILER completion (stage=end): 15s throttle. Stats, leaderboard, timeline update.
//   TRAILER arrival/update (stage=start/update): 10s throttle. Currently Active only.
//   Two separate PropertiesService keys so arrival updates never block completion
//   refreshes. Door 14 staged will now appear in Live View within 10s max.
//
// [FIX] trailerStage variable reads payload.stage in the TRAILER branch so the
//   script can distinguish completions from arrivals for the first time.
//
// INHERITED FROM v6.13:
//
// [NEW] Idle and Stage time are now tracked and displayed separately in Live View.
//   IDLE  = time from previous completion to new trailer arrival (bay sitting empty)
//   STAGE = time from trailer arrival to labor start (trailer waiting for unloader)
//   Both now have dedicated sections in Live View (col 10-12, stacked vertically).
//   Both pull from stored sheet values (DwellMins col 18, Idle Time col 19) so
//   calculations are exact and match what the app measured at completion time.
//   Live idle (empty bays right now) and live stage (staged doors right now)
//   are also surfaced in real time with "(Live)" labels.
//
// [FIX] Share sheet text corrected: "CPU Door X" -> "Door X CPU" throughout.
//   This is an app-side fix (v6.24) but documented here for version sync.
//
// INHERITED FIXES FROM v6.12 (preserved):

// FIXES IN THIS VERSION:
//
// [CRITICAL] Fix: NEW_SHIFT anchor row caused logicalDate rollback.
//   When the anchor row is a NEW_SHIFT separator (fired before shift
//   officially starts), getLogicalShiftDate() was rolling its date back
//   one day. All completions then failed isCurrentShift and Live View
//   showed nothing. Fix: NEW_SHIFT anchor rows use dateKey directly.
//
// [CRITICAL] Fix: liveSheet.clearContents() left stale row backgrounds.
//   Replaced with liveSheet.clear() so both values and formatting are
//   wiped on every refresh. Phantom colored rows no longer persist.
//
// [SIGNIFICANT] Fix: SHIFT_END now always bypasses the 30s throttle.
//   End Shift fired within 30s of the last completion was silently
//   swallowed by the throttle. Final shift state now always writes.
//
// [SIGNIFICANT] Fix: NEW_SHIFT separator row End Time set to "".
//   Storing the server clock time in End Time fed a bad value into
//   getLogicalShiftDate() which caused the date rollback above.
//
// [MINOR] Fix: PPH sheet header guard used insertRowBefore on empty
//   sheet. Separated into two conditions matching the TRAILER fix.
//
// [MINOR] Fix: Door idle summary loop now starts at door 9, not 8.
//   Door 8 does not exist in the PS9 config (doors 9-16 only).
//
// INHERITED FIXES FROM v6.11 (already present, preserved):
//   - Robust header guard in TRAILER branch (no spurious insertRowBefore)
//   - logId scan starts at row 2, not row 1 (skips header)
//   - 30s throttle on updateDashboards to prevent concurrent calls
//   - NEW_SHIFT writes a visible separator row to Wally Tracker
//   - NOTE and SHIFT_END handlers
// ============================================================

function doPost(e) {
  // Lookups only read, so they are answered before the write lock is taken.
  var body = (e && e.postData && e.postData.contents) || "";
  if (body.indexOf("LOOKUP") === 0) return handleLookup(body.substring(6));

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
  } catch (err) {
    // CHANGED v6.18: return {ok:false} instead of {status:"error"} for client compat
    return ContentService.createTextOutput(JSON.stringify({"ok": false, "error": "Server busy. Try again."}))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var ss;
  var route = "TRAILER";

  try {
    ss = SpreadsheetApp.getActiveSpreadsheet();
    var payload = JSON.parse(e.postData.contents);
    if (payload.dataType) route = payload.dataType;

    // ==========================================
    // PPH UPLOADS
    // ==========================================
    if (route === "PPH_UPLOAD") {
      var pphSheet = ss.getSheetByName("PPH Submissions");
      if (!pphSheet) {
        pphSheet = ss.insertSheet("PPH Submissions");
        pphSheet.appendRow(["Date", "Volume", "Hours", "PPH", "+/-"]);
        pphSheet.getRange("A1:E1").setFontWeight("bold").setBackground("#e2d5f8");
      } else {
        // FIX: Separate empty vs corrupt-header cases
        if (pphSheet.getLastRow() === 0) {
          pphSheet.appendRow(["Date", "Volume", "Hours", "PPH", "+/-"]);
          pphSheet.getRange("A1:E1").setFontWeight("bold").setBackground("#e2d5f8");
        } else if (pphSheet.getRange("A1").getValue() !== "Date") {
          pphSheet.insertRowBefore(1);
          pphSheet.getRange("A1:E1").setValues([["Date", "Volume", "Hours", "PPH", "+/-"]])
            .setFontWeight("bold").setBackground("#e2d5f8");
        }
      }
      var timeOnly = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "HH:mm");
      var logicalDate = getLogicalShiftDate(payload.dateKey, timeOnly, payload.shiftStart);
      var diffStr = parseFloat(payload.diffHours) > 0 ? "+" + payload.diffHours : payload.diffHours;
      pphSheet.appendRow([logicalDate, payload.volume, payload.hours, payload.pph, diffStr]);
    }

    // ==========================================
    // NEW SHIFT — writes a visual separator row
    // ==========================================
    else if (route === "NEW_SHIFT") {
      var sheet = ss.getSheetByName("Wally Tracker");
      if (!sheet) sheet = ss.insertSheet("Wally Tracker");

      ensureTrackerHeaders(sheet);

      var ts = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "HH:mm");
      // FIX: End Time stored as "" so getLogicalShiftDate never mis-rolls the anchor date.
      // Start Time is stored for reference only; it is not used in anchor calculations.
      var rowData = [
        payload.dateKey || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd"),
        "—", "NEW SHIFT", "—", "—", "—",
        ts, "", "", "", "",
        "No", "No", "new_shift", "", payload.shiftStart || "20:00",
        "SYS-" + new Date().getTime(),
        "", "", "", ""
      ];

      sheet.appendRow(rowData);
      var lastRow = sheet.getLastRow();
      sheet.getRange(lastRow, 1, 1, 21)
        .setBackground("#434343")
        .setFontColor("#ffffff")
        .setFontWeight("bold")
        .setHorizontalAlignment("center");
    }

    // ==========================================
    // NOTE SAVES / DELETES
    // ==========================================
    else if (route === "NOTE") {
      var noteSheet = ss.getSheetByName("Notes");
      if (!noteSheet) {
        noteSheet = ss.insertSheet("Notes");
        noteSheet.appendRow(["Timestamp", "WallyID", "Action", "Tags", "Text", "Date"]);
        noteSheet.getRange("A1:F1").setFontWeight("bold").setBackground("#fce5cd");
      }
      var noteTime = Utilities.formatDate(
        new Date(payload.timestamp || Date.now()),
        Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm"
      );
      noteSheet.appendRow([
        noteTime,
        payload.wallyId,
        payload.action || "upsert",
        Array.isArray(payload.tags)
          ? payload.tags.map(function(t) {
              return (t && typeof t === "object")
                ? t.value + (t.type === "custom" ? " (custom)" : "")
                : t;
            }).join(", ")
          : "",
        payload.text || "",
        payload.dateKey || ""
      ]);
    }

    // ==========================================
    // SHIFT END SUMMARY
    // ==========================================
    else if (route === "SHIFT_END") {
      // Auto-end also runs on nights nobody worked. Those rows said nothing.
      if (payload.totalWallies || payload.totalCPUs || payload.totalIncomplete || payload.baysClosedNow || payload.volume) {
        writeShiftEnd(ss, payload);
      }
    }

    // ==========================================
    // NORMAL TRAILER UPLOADS
    // ==========================================
    else {
      // Read the stage field to distinguish arrivals/updates from completions
      // stage='start'|'update' = arrival or edit (affects Currently Active only)
      // stage='end'            = completion (affects all stats, leaderboards, timeline)
      var trailerStage = payload.stage || "end";
      var sheet = ss.getSheetByName("Wally Tracker");
      if (!sheet) sheet = ss.insertSheet("Wally Tracker");

      ensureTrackerHeaders(sheet);

      var logId = payload.logId;
      var rowData = new Array(TRACKER_HEADERS.length).fill("");
      rowData[0]  = payload.dateKey || "";
      rowData[1]  = payload.door || "";
      rowData[2]  = payload.type || "";
      rowData[3]  = payload.id || "";
      rowData[4]  = payload.account || "";
      rowData[5]  = payload.unloader || "";
      rowData[6]  = payload.start
                    ? Utilities.formatDate(new Date(payload.start), Session.getScriptTimeZone(), "HH:mm") : "";
      rowData[7]  = payload.end
                    ? Utilities.formatDate(new Date(payload.end),   Session.getScriptTimeZone(), "HH:mm") : "";
      rowData[8]  = (payload.durationMinutes !== null && payload.durationMinutes !== undefined)
                    ? payload.durationMinutes : "";
      rowData[9]  = payload.completionHour || "";
      rowData[10] = (payload.cpuOptions && payload.cpuOptions.length > 0)
                    ? payload.cpuOptions.join(", ") : "";
      rowData[11] = payload.duplicate ? "Yes" : "No";
      rowData[12] = payload.manual    ? "Yes" : "No";
      rowData[13] = payload.status || "";
      rowData[14] = payload.moveDest || "";
      rowData[15] = payload.shiftStart || "";
      rowData[16] = logId;
      rowData[17] = payload.laborStart
                    ? Utilities.formatDate(new Date(payload.laborStart), Session.getScriptTimeZone(), "HH:mm") : "";
      rowData[18] = (payload.dwellMinutes        !== undefined && payload.dwellMinutes        !== null)
                    ? payload.dwellMinutes : "";
      rowData[19] = (payload.idleBeforeMinutes   !== undefined && payload.idleBeforeMinutes   !== null)
                    ? payload.idleBeforeMinutes : "";
      rowData[20] = (payload.unloadDurationMinutes !== undefined && payload.unloadDurationMinutes !== null)
                    ? payload.unloadDurationMinutes
                    : ((payload.durationMinutes !== null && payload.durationMinutes !== undefined)
                       ? payload.durationMinutes : "");

      var helpers = Array.isArray(payload.helpers) ? payload.helpers : [];
      rowData[21] = helpers.map(function(h) { return h.name; }).join(", ");
      rowData[22] = helpers.map(function(h) { return h.minutes; }).join(", ");

      // Safe logId scan — skips header row
      var lastRow = sheet.getLastRow();
      var rowIndex = -1;
      if (lastRow >= 2) {
        var logIds = sheet.getRange(2, 17, lastRow - 1, 1).getValues();
        for (var i = logIds.length - 1; i >= 0; i--) {
          if (logIds[i][0] === logId) { rowIndex = i + 2; break; }
        }
      }

      if (rowIndex > -1) {
        sheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]);
        sheet.getRange(rowIndex, 1, 1, 21)
          .setBackground(null).setFontColor("#000000")
          .setFontWeight("normal").setHorizontalAlignment("left");
      } else {
        sheet.appendRow(rowData);
        var lr = sheet.getLastRow();
        sheet.getRange(lr, 1, 1, 21)
          .setBackground(null).setFontColor("#000000")
          .setFontWeight("normal").setHorizontalAlignment("left");
      }
    }

  } catch (error) {
    try { lock.releaseLock(); } catch(e) {}
    // CHANGED v6.18: return {ok:false} instead of {status:"error"} for client compat
    return ContentService.createTextOutput(
      JSON.stringify({"ok": false, "error": error.message})
    ).setMimeType(ContentService.MimeType.JSON);
  }

  lock.releaseLock();

  // ──────────────────────────────────────────────────────────
  // DASHBOARD REFRESH — Dual throttle system
  //
  // SHIFT_END:   always immediate — final shift state must be captured
  // NEW_SHIFT:   always immediate — resets Live View to new shift context
  // PPH_UPLOAD:  always immediate — PPH data is user-initiated, should show fast
  // TRAILER end: 15s throttle — completions update stats, leaderboard, timeline
  // TRAILER start/update: 10s throttle — only affects Currently Active section
  //
  // Two separate throttle keys so active-door updates don't block completion
  // refreshes and vice versa.
  // ──────────────────────────────────────────────────────────
  if (ss) {
    var props  = PropertiesService.getScriptProperties();
    var nowMs  = new Date().getTime();

    if (route === "SHIFT_END" || route === "NEW_SHIFT" || route === "PPH_UPLOAD") {
      // Always refresh immediately — these are intentional user actions
      props.setProperty("lastDashUpdate", String(nowMs));
      try { updateDashboards(ss); } catch(e) { Logger.log("Dashboard error (" + route + "): " + e.message); }

    } else if (route === "TRAILER") {
      var isCompletion = (trailerStage === "end");

      if (isCompletion) {
        // Completion: 15s throttle — stats/leaderboard change
        var lastCompletion = parseInt(props.getProperty("lastDashUpdate") || "0", 10);
        if (nowMs - lastCompletion > 15000) {
          props.setProperty("lastDashUpdate", String(nowMs));
          try { updateDashboards(ss); } catch(e) { Logger.log("Dashboard error (completion): " + e.message); }
        }
      } else {
        // Arrival/update: 10s throttle — only Currently Active changes
        var lastActive = parseInt(props.getProperty("lastActiveDashUpdate") || "0", 10);
        if (nowMs - lastActive > 10000) {
          props.setProperty("lastActiveDashUpdate", String(nowMs));
          try { updateDashboards(ss); } catch(e) { Logger.log("Dashboard error (active): " + e.message); }
        }
      }
    }
  }

  // CHANGED v6.18: return {ok:true} instead of {status:"success"} for client compat
  return ContentService.createTextOutput(
    JSON.stringify({"ok": true})
  ).setMimeType(ContentService.MimeType.JSON);
}

var TRACKER_HEADERS = ["Date","Door","Type","ID","Account","Unloader","Start Time","End Time",
  "Duration (Mins)","Completion Hour","CPU Options","Duplicate","Manual",
  "Status","Move Dest","Shift Start","Log ID","Labor Start","DwellMins",
  "Idle Time","Unload Duration","Helpers","Helper Mins"];

// Creates the header row, or fills in columns added since it was made.
function ensureTrackerHeaders(sheet) {
  var n = TRACKER_HEADERS.length;
  if (sheet.getLastRow() > 0) {
    var have = sheet.getRange(1, 1, 1, n).getValues()[0];
    if (have[0] === "Date" && have[n - 1] === TRACKER_HEADERS[n - 1] && have.indexOf("") === -1) return;
    if (have[0] !== "Date") sheet.insertRowBefore(1);
  }
  sheet.getRange(1, 1, 1, n).setValues([TRACKER_HEADERS]).setFontWeight("bold").setBackground("#d9ead3");
}

function writeShiftEnd(ss, payload) {
  var headers = ["Date", "Shift Start", "End Time", "Wallies", "CPUs", "Incomplete",
                 "Bays Closed Now", "Keep Bays Open", "Is Demo",
                 "Volume", "Volume Hours", "PPH", "Unload Hours"];
  var sheet = ss.getSheetByName("Shift Log");
  if (!sheet) sheet = ss.insertSheet("Shift Log");
  if (sheet.getLastRow() === 0 || sheet.getRange(1, headers.length).getValue() !== headers[headers.length - 1]) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold").setBackground("#d9ead3");
  }
  var endTimeStr = payload.endTime
    ? Utilities.formatDate(new Date(payload.endTime), Session.getScriptTimeZone(), "HH:mm") : "";
  var row = [
    payload.shiftDate || "", payload.shiftStart || "", endTimeStr,
    payload.totalWallies || 0, payload.totalCPUs || 0, payload.totalIncomplete || 0,
    payload.baysClosedNow || 0, payload.keepBays ? "Yes" : "No", payload.isDemo ? "Yes" : "No",
    payload.volume || "", payload.volumeHours || "", payload.pph || "", payload.unloadHours || ""
  ];
  // One row per shift: ending the same shift again updates its row.
  var lastRow = sheet.getLastRow(), first = Math.max(2, lastRow - 9), found = 0;
  if (payload.shiftDate && lastRow >= first) {
    sheet.getRange(first, 1, lastRow - first + 1, row.length).getValues().forEach(function(old, i) {
      if (toDateString(old[0]) !== payload.shiftDate || (old[8] === "Yes") !== !!payload.isDemo) return;
      found = first + i;
      for (var c = 3; c <= 5; c++) row[c] = Math.max(row[c], Number(old[c]) || 0);
      for (c = 9; c <= 12; c++) if (row[c] === "") row[c] = old[c];
    });
  }
  if (found) sheet.getRange(found, 1, 1, row.length).setValues([row]);
  else sheet.appendRow(row);

  if (!payload.volume || !payload.volumeHours) return;
  var pph = ss.getSheetByName("PPH Submissions");
  if (!pph) return;
  // Already pushed by hand tonight? Then that entry stands.
  var last = pph.getLastRow(), from = Math.max(2, last - 9);
  if (last >= from) {
    var dates = pph.getRange(from, 1, last - from + 1, 1).getValues();
    for (var i = 0; i < dates.length; i++) if (toDateString(dates[i][0]) === payload.shiftDate) return;
  }
  var diff = (payload.volumeHours - payload.volume / (payload.pphTarget || 500)).toFixed(2);
  pph.appendRow([payload.shiftDate, payload.volume, Math.round(payload.volumeHours * 100) / 100,
                 payload.pph || Math.round(payload.volume / payload.volumeHours), diff > 0 ? "+" + diff : diff]);
}

// ============================================================
// ONE-TIME CLEANUP — run from the editor. Safe to run again.
// ============================================================
// Before app v8.4, a start time set for later the same evening was saved as the night
// before, so Duration, DwellMins and Unload Duration came out 24 hours too long.
//   1440 or more:  24 hours is taken off, which gives the real minutes.
//   1200 to 1439:  finished before its own start time; the real length is unknown, so blank.
// Only completed trailers: an incomplete one really can sit at a door all weekend.
// Rows still "active" or "staged" after two days never got a finish: marked "unfinished".
function fixOldRows() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sheet = ss.getSheetByName("Wally Tracker");
  var tz = Session.getScriptTimeZone();
  var name = "Backup Tracker " + Utilities.formatDate(new Date(), tz, "yyyy-MM-dd HHmm");
  sheet.copyTo(ss).setName(name).hideSheet();
  ensureTrackerHeaders(sheet);

  var n = sheet.getLastRow() - 1, counts = {corrected: 0, blanked: 0, unfinished: 0};
  var data = sheet.getRange(2, 1, n, 21).getValues();
  var cutoff = Utilities.formatDate(new Date(new Date().getTime() - 2 * 86400000), tz, "yyyy-MM-dd");
  for (var r = 0; r < n; r++) {
    var row = data[r];
    if (row[2] !== "Wally" && row[2] !== "CPU") continue;
    if (row[13] === "completed") [8, 18, 20].forEach(function(c) {
      var v = parseFloat(row[c]);
      if (!(v >= 1200)) return;
      var fixed = v >= 1440 ? v % 1440 : "";
      sheet.getRange(r + 2, c + 1).setValue(fixed);
      if (fixed === "") counts.blanked++; else counts.corrected++;
    });
    if ((row[13] === "active" || row[13] === "staged") && toDateString(row[0]) < cutoff) {
      sheet.getRange(r + 2, 14).setValue("unfinished");
      counts.unfinished++;
    }
  }
  updateDashboards(ss);
  Logger.log("fixOldRows done. Backup: " + name + ". " + JSON.stringify(counts));
  return counts;
}

// ============================================================
// MANUAL TRIGGER — run from Apps Script editor to force refresh
// ============================================================
function refreshKPIDashboard() {
  var ss    = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Wally Tracker");
  if (!sheet || sheet.getLastRow() < 2) {
    ss.toast("No data found to build dashboards.", "Nothing to do", 3);
    return;
  }
  updateDashboards(ss);
  ss.toast("Dashboards updated successfully!", "Done", 3);
}

// ============================================================
// DASHBOARD ENGINE
// ============================================================
function updateDashboards(ss) {
  var sourceSheet = ss.getSheetByName("Wally Tracker");
  if (!sourceSheet) return;

  // Own try/catch: a problem in the idle summary must never stop the main dashboards.
  try { updateIdleSummary(ss, sourceSheet); } catch (e) { Logger.log("Idle summary error: " + e.message); }

  var kpiSheet  = ss.getSheetByName("KPI Dashboard");
  if (!kpiSheet)  { kpiSheet  = ss.insertSheet("KPI Dashboard"); }

  var isNewLiveSheet = false;
  var liveSheet = ss.getSheetByName("Live View");
  if (!liveSheet) { liveSheet = ss.insertSheet("Live View"); isNewLiveSheet = true; }

  var pphSheet = ss.getSheetByName("PPH Submissions");

  var data = sourceSheet.getDataRange().getValues();
  if (data.length < 2) return;

  // ── Find anchor row and new-shift cutoff ──────────────────
  var latestCompletedRow    = null;
  var latestCompletedRowIdx = -1;
  var latestNewShiftRow     = null;
  var latestNewShiftRowIdx  = -1;

  for (var lr = data.length - 1; lr >= 1; lr--) {
    var rowStatus = data[lr][13];
    if (latestCompletedRow === null && (rowStatus === "completed" || rowStatus === "incomplete")) {
      latestCompletedRow    = data[lr];
      latestCompletedRowIdx = lr;
    }
    if (latestNewShiftRow === null && rowStatus === "new_shift") {
      latestNewShiftRow    = data[lr];
      latestNewShiftRowIdx = lr;
    }
    if (latestCompletedRow && latestNewShiftRow) break;
  }

  var anchorRow         = latestCompletedRow;
  var newShiftCutoffIdx = -1;

  if (latestNewShiftRow) {
    if (latestCompletedRow === null || latestNewShiftRowIdx > latestCompletedRowIdx) {
      anchorRow         = latestNewShiftRow;
      newShiftCutoffIdx = latestNewShiftRowIdx;
    }
  }

  if (!anchorRow) return;

  // ── Derive latestLogicalShift from anchor ─────────────────
  // FIX: NEW_SHIFT rows store End Time as "" to avoid date rollback.
  // When the anchor IS a NEW_SHIFT row, use the dateKey directly.
  // When the anchor is a real completion, use getLogicalShiftDate normally.
  var rDateStr  = toDateString(anchorRow[0]);
  var rShiftStr = toTimeString(anchorRow[15]);
  var latestLogicalShift;

  if (anchorRow === latestNewShiftRow) {
    // Trust the dateKey as-is — shift hasn't started or just started
    latestLogicalShift = rDateStr;
  } else {
    var rEndStr = toTimeString(anchorRow[7]);
    latestLogicalShift = getLogicalShiftDate(rDateStr, rEndStr, rShiftStr);
  }

  if (!latestLogicalShift) return;

  var latestMonth         = latestLogicalShift.substring(0, 7);
  var latestShiftStartTime = rShiftStr;
  var nowStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "HH:mm");

  // ── Accumulators ──────────────────────────────────────────
  var shiftStats   = {};
  var monthStats   = {};
  var allTimeStats = {};
  var hourlyStats  = {};
  var shiftTimeline = [];
  var idleLog       = [];
  var activeDoorsMap = {};
  var doorHistory    = {};
  var kpiRows        = [];
  var daysOfWeek = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

  var totalIdleMins = 0;
  var idleCount     = 0;
  var doorIdleTracker = {};

  // Guard against stale staged rows processed after a completed row for same door.
  // If a door has a completed row, any subsequent staged row for it is orphaned and ignored.
  var completedDoors = {};

  // Separate stage (dwell) tracking — time from trailer arrival to labor start
  var stageLog = [];
  var totalStageMins = 0;
  var stageCount = 0;
  var doorStageTracker = {};

  // ── Main data loop ────────────────────────────────────────
  for (var i = 1; i < data.length; i++) {
    var row        = data[i];
    var rDate      = toDateString(row[0]);
    var rDoor      = row[1];
    var rType      = row[2];
    var rId        = row[3];
    var rUnloader  = statName(row[5]);
    var rStart     = toTimeString(row[6]);
    var rEnd       = toTimeString(row[7]);
    var rDurFall   = row[8];
    var rHour      = row[9];
    var rStatus    = row[13];
    var rShiftStart = toTimeString(row[15]);
    var rLaborStart = toTimeString(row[17]); // Labor Start col — when unloader began
    var rDwellMins  = row[18]; // DwellMins col — time arrival->labor (stage time)
    var rIdleMins   = row[19]; // Idle Time col — time prev completion->this arrival
    var rUnloadDur  = row[20];

    // Skip the separator row itself from stats calculations
    if (rStatus === "new_shift") continue;

    // Use rEnd if available, otherwise rStart, for logical date
    var rEndForLogical = (rEnd !== "") ? rEnd : rStart;
    var logicalDate  = getLogicalShiftDate(rDate, rEndForLogical, rShiftStart);
    var monthDate    = logicalDate ? logicalDate.substring(0, 7) : "";

    var dur = (rUnloadDur !== "" && rUnloadDur !== undefined)
              ? parseFloat(rUnloadDur) : parseFloat(rDurFall);
    dur = dur || 0;

    // Rows above a new shift's separator belong to the shifts before it.
    var isCurrentShift = i >= newShiftCutoffIdx && (logicalDate === latestLogicalShift && rShiftStart === latestShiftStartTime);

    if (rStatus === "completed" && (rType === "Wally" || rType === "CPU") && logicalDate) {
      kpiRows.push({date: logicalDate, name: rUnloader, type: rType, mins: isRealTime(dur) ? dur : 0,
        account: String(row[4]).trim().toUpperCase(), idle: parseFloat(rIdleMins),
        helpers: String(row[21] || "").split(",").map(statName).filter(String)});
    }

    // ── Stats accumulation ───────────────────────────────
    if (rStatus === "completed" && rUnloader && rUnloader !== "Unassigned") {
      var rHelpers = String(row[21] || "").split(",").map(statName).filter(String);
      addStat(allTimeStats, rUnloader, rType, dur, rStatus, rHelpers);
      if (monthDate === latestMonth) addStat(monthStats, rUnloader, rType, dur, rStatus, rHelpers);

      if (isCurrentShift) {
        addStat(shiftStats, rUnloader, rType, dur, rStatus, rHelpers);
        if (rStatus === "completed") {
          if (rHour !== "") {
            if (!hourlyStats[rHour]) hourlyStats[rHour] = {total:0, wally:0, cpu:0};
            hourlyStats[rHour].total++;
            if (rType === "Wally") hourlyStats[rHour].wally++;
            if (rType === "CPU")   hourlyStats[rHour].cpu++;
          }
          shiftTimeline.push([
            "🕒 " + rEnd,
            "Door " + rDoor + " • " + rType + " " + rId,
            rUnloader + " (" + dur + "m)"
          ]);
          // Capture stored dwell (stage time) from the sheet for completed rows
          // DwellMins = time between trailer arrival and labor start
          if (rDwellMins !== "" && rDwellMins !== undefined && rDwellMins !== null) {
            var dwellVal = parseFloat(rDwellMins);
            if (!isNaN(dwellVal) && dwellVal > 0) {
              stageLog.push(["Door " + rDoor, rType + " " + rId, dwellVal + "m dwell (completed)"]);
              totalStageMins += dwellVal;
              stageCount++;
              if (!doorStageTracker[rDoor]) doorStageTracker[rDoor] = {m:0, c:0};
              doorStageTracker[rDoor].m += dwellVal;
              doorStageTracker[rDoor].c++;
            }
          }
          // Capture stored idle (from prev completion to this arrival)
          if (rIdleMins !== "" && rIdleMins !== undefined && rIdleMins !== null) {
            var idleVal = parseFloat(rIdleMins);
            if (!isNaN(idleVal) && idleVal >= 0 && idleVal <= 480) {
              idleLog.push(["Door " + rDoor, "Idle: " + idleVal + "m", rStart]);
              totalIdleMins += idleVal;
              idleCount++;
              if (!doorIdleTracker[rDoor]) doorIdleTracker[rDoor] = {m:0, c:0};
              doorIdleTracker[rDoor].m += idleVal;
              doorIdleTracker[rDoor].c++;
            }
          }
        }
      }
    }

    // ── Active doors + live stage tracking ──────────────────
    if (isCurrentShift) {
      // doorHistory used only for live idle estimation on currently-active doors
      if (rStatus === "completed" && rEnd !== "") {
        doorHistory[rDoor] = rEnd;
        completedDoors[rDoor] = true; // guard against stale staged rows later in sheet
      }

      if (rStatus === "active") {
        // For doors that transitioned from staged: show labor start time, not arrival time.
        // If rLaborStart is set and differs from rStart, that's when work actually began.
        var displayStart = (rLaborStart && rLaborStart !== rStart) ? rLaborStart : rStart;
        activeDoorsMap[rDoor] = ["Door " + rDoor, rType + " " + rId, rUnloader, "Started " + displayStart];
      } else if (rStatus === "staged") {
        // Only add to activeDoorsMap if this door has NOT already completed this shift.
        // A stale staged row after a completed row means the upsert missed -- ignore it.
        if (!completedDoors[rDoor]) {
          var stageMins = calcMinutesDiff(rStart, nowStr);
          activeDoorsMap[rDoor] = ["Door " + rDoor, rType + " " + rId, "STAGED", "Staged: " + stageMins + "m"];
        }
      } else {
        delete activeDoorsMap[rDoor];
        completedDoors[rDoor] = true; // also mark on explicit completion status
      }

      if (rStatus === "completed" && rEnd !== "") {
        doorHistory[rDoor] = rEnd;
        completedDoors[rDoor] = true; // guard against stale staged rows later in sheet
      }
    }
  }

  // Live idle for currently-empty doors (estimated from last completion time)
  for (var d in doorHistory) {
    if (doorHistory[d] && !activeDoorsMap[d]) {
      var liveIdle = calcMinutesDiff(doorHistory[d], nowStr);
      if (liveIdle >= 0 && liveIdle <= 480) {
        idleLog.push(["Door " + d, "Empty since " + doorHistory[d], liveIdle + "m (Live)"]);
        if (!doorIdleTracker[d]) doorIdleTracker[d] = {m:0, c:0};
        doorIdleTracker[d].m += liveIdle;
        doorIdleTracker[d].c++;
      }
    }
  }

  // Live stage time for currently-staged doors
  for (var ak in activeDoorsMap) {
    var adRow = activeDoorsMap[ak];
    if (adRow[2] === "STAGED") {
      // adRow[3] contains "Staged: Xm" — extract the live staged minutes
      var liveStageMatch = adRow[3].match(/(\d+)m/);
      if (liveStageMatch) {
        var liveStageMins2 = parseInt(liveStageMatch[1], 10);
        if (liveStageMins2 >= 0) {
          stageLog.push(["Door " + ak, adRow[1], liveStageMins2 === 0 ? "Just staged (awaiting labor)" : liveStageMins2 + "m (Live - awaiting labor)"]);
          totalStageMins += liveStageMins2;
          stageCount++;
          if (!doorStageTracker[ak]) doorStageTracker[ak] = {m:0, c:0};
          doorStageTracker[ak].m += liveStageMins2;
          doorStageTracker[ak].c++;
        }
      }
    }
  }

  // Per-door summary strings — doors 9-16 only
  var doorIdleStrings  = [];
  var doorStageStrings = [];
  for (var dr = 9; dr <= 16; dr++) {
    if (doorIdleTracker[dr] && doorIdleTracker[dr].c > 0) {
      doorIdleStrings.push("D" + dr + ": " + (doorIdleTracker[dr].m / doorIdleTracker[dr].c).toFixed(0) + "m");
    }
    if (doorStageTracker[dr] && doorStageTracker[dr].c > 0) {
      doorStageStrings.push("D" + dr + ": " + (doorStageTracker[dr].m / doorStageTracker[dr].c).toFixed(0) + "m");
    }
  }

  var avgIdle      = idleCount  > 0 ? Math.round(totalIdleMins  / idleCount)  : 0;
  var avgStage     = stageCount > 0 ? Math.round(totalStageMins / stageCount) : 0;
  var idleBannerStr  = doorIdleStrings.length  > 0 ? "Idle  | " + doorIdleStrings.join("  ")  : "No idle data yet.";
  var stageBannerStr = doorStageStrings.length > 0 ? "Stage | " + doorStageStrings.join("  ") : "No stage data yet.";

  // ── Build Live View arrays ────────────────────────────────
  var arrActive = [["🚨 CURRENTLY ACTIVE", "", "", ""], ["Door", "Trailer", "Unloader", "Status"]];
  var activeBGs = [["#f4cccc","#f4cccc","#f4cccc","#f4cccc"], ["#ffffff","#ffffff","#ffffff","#ffffff"]];

  var activeKeys = Object.keys(activeDoorsMap).sort(function(a,b){return parseInt(a)-parseInt(b);});
  for (var a = 0; a < activeKeys.length; a++) {
    var rd    = activeDoorsMap[activeKeys[a]];
    var color = "#ffffff";
    if (rd[1] && rd[1].toString().substring(0,3) === "CPU") {
      var dName = rd[0];
      if      (dName === "Door 9")                                               color = "#d9ead3";
      else if (dName === "Door 10" || dName === "Door 12")                       color = "#d9d2e9";
      else if (dName === "Door 11" || dName === "Door 13" ||
               dName === "Door 14" || dName === "Door 15" || dName === "Door 16") color = "#fce5cd";
    }
    arrActive.push(rd);
    activeBGs.push([color, color, color, color]);
  }
  if (activeKeys.length === 0) {
    arrActive.push(["No doors active.", "", "", ""]);
    activeBGs.push(["#ffffff","#ffffff","#ffffff","#ffffff"]);
  }

  // Latest finish first. Minutes are counted from noon, so 00:20 comes after 23:50.
  shiftTimeline.sort(function(a, b) { return sinceNoon(b[0]) - sinceNoon(a[0]); });
  var arrTimeline = [["⚡ LIVE TIMELINE", "", ""], ["Time", "Trailer Info", "Unloader (Dur)"]];
  if (shiftTimeline.length === 0) arrTimeline.push(["No completions yet.", "", ""]);
  else arrTimeline = arrTimeline.concat(shiftTimeline);

  idleLog.reverse();
  stageLog.reverse();

  // ── IDLE section: time between completion and next trailer arrival ────
  var arrIdle = [
    ["⏱ IDLE TIME (Completion → Arrival)", "", "Avg: " + avgIdle + "m"],
    [idleBannerStr, "", ""],
    ["Door", "Idle Duration", "Arrival Time"]
  ];
  if (idleLog.length === 0) arrIdle.push(["No idle data yet.", "", ""]);
  else arrIdle = arrIdle.concat(idleLog);

  // ── STAGE section: time between arrival and labor start ──────────────
  var arrStage = [
    ["🔶 STAGE TIME (Arrival → Labor Start)", "", "Avg: " + avgStage + "m"],
    [stageBannerStr, "", ""],
    ["Door", "Trailer", "Stage Duration"]
  ];
  if (stageLog.length === 0) arrStage.push(["No stage data yet.", "", ""]);
  else arrStage = arrStage.concat(stageLog);

  var arrShift = buildLeaderboardArray("🟢 LIVE SHIFT (" + latestLogicalShift + ")", shiftStats);

  var arrHourly = [["⏰ SHIFT FLOW", "", "", "", ""], ["Hour", "Wallies", "CPUs", "Overall", "Trend"]];
  var trendFontColors = [["#000000"], ["#000000"]];
  var sortedHours = Object.keys(hourlyStats).sort(function(a,b){return parseInt(a)-parseInt(b);});
  var sumTotal = 0, sumWally = 0, sumCPU = 0, prevTotal = null;

  for (var k = 0; k < sortedHours.length; k++) {
    var hs    = hourlyStats[sortedHours[k]];
    var trend = "—";
    var tColor = "#000000";
    if (prevTotal !== null && prevTotal > 0) {
      var pct = Math.round(((hs.total - prevTotal) / prevTotal) * 100);
      trend  = "'" + (pct > 0 ? "+" : "") + pct + "%";   // the quote keeps Sheets from reading it as a number
      tColor = pct > 0 ? "#2e7d32" : (pct < 0 ? "#c62828" : "#000000");
    } else if (prevTotal !== null && prevTotal === 0 && hs.total > 0) {
      trend = "'+100%"; tColor = "#2e7d32";
    }
    arrHourly.push(["Hour " + sortedHours[k], hs.wally, hs.cpu, hs.total, trend]);
    trendFontColors.push([tColor]);
    sumTotal += hs.total; sumWally += hs.wally; sumCPU += hs.cpu;
    prevTotal = hs.total;
  }
  if (sortedHours.length === 0) {
    arrHourly.push(["No data", "", "", "", ""]);
    trendFontColors.push(["#000000"]);
  } else {
    arrHourly.push(["OVERALL", sumWally, sumCPU, sumTotal, "—"]);
    trendFontColors.push(["#000000"]);
  }

  // ── Write Live View ───────────────────────────────────────
  // FIX: liveSheet.clear() wipes both values AND formatting so stale
  // colored rows from a longer previous active list don't ghost through.
  liveSheet.clearConditionalFormatRules();
  liveSheet.clear();

  liveSheet.getRange(1, 1,  arrActive.length,   4).setValues(arrActive).setBackgrounds(activeBGs);
  liveSheet.getRange(1, 6,  arrTimeline.length,  3).setValues(arrTimeline);
  liveSheet.getRange(1, 10, arrIdle.length,  3).setValues(arrIdle);
  var stageRowStart = arrIdle.length + 2; // 1 blank row gap
  liveSheet.getRange(stageRowStart, 10, arrStage.length, 3).setValues(arrStage);
  liveSheet.getRange(1, 14, arrShift.length,     7).setValues(arrShift);
  liveSheet.getRange(1, 21, arrHourly.length,    5).setValues(arrHourly);

  liveSheet.getRange(1, 25, trendFontColors.length, 1).setFontColors(trendFontColors).setFontWeight("bold");

  // Section header formatting
  liveSheet.getRange(1, 1,  1, 4).setBackground("#f4cccc").setFontColor("#000000").setFontWeight("bold");
  liveSheet.getRange(1, 6,  1, 3).setBackground("#fff2cc").setFontColor("#000000").setFontWeight("bold");
  liveSheet.getRange(1, 10, 1, 3).setBackground("#fce5cd").setFontColor("#000000").setFontWeight("bold");
  // Stage section header — orange/amber to distinguish from idle
  liveSheet.getRange(stageRowStart, 10, 1, 3).setBackground("#ffe0b2").setFontColor("#000000").setFontWeight("bold");
  liveSheet.getRange(stageRowStart + 1, 10, 1, 3).setFontSize(9).setFontColor("#555555").setFontWeight("normal");
  liveSheet.getRange(stageRowStart + 2, 10, 1, 3).setFontWeight("bold");
  liveSheet.getRange(1, 14, 1, 7).setBackground("#d9ead3").setFontColor("#000000").setFontWeight("bold");
  liveSheet.getRange(1, 21, 1, 5).setBackground("#cfe2f3").setFontColor("#000000").setFontWeight("bold");

  // Column sub-headers bold
  liveSheet.getRange(2, 1,  1, 25).setFontWeight("bold");
  // Idle banner rows — smaller, muted
  liveSheet.getRange(2, 10, 1, 3).setBackground("#fdf5eb").setFontSize(9).setFontColor("#555555").setFontWeight("normal");
  liveSheet.getRange(3, 10, 1, 3).setFontWeight("bold"); // Idle column headers

  if (sortedHours.length > 0) {
    liveSheet.getRange(arrHourly.length, 21, 1, 5).setFontWeight("bold");
  }

  // Conditional format: avg time heatmap on Live Shift leaderboard (cols 18-19)
  var liveRules = [];
  if (arrShift.length > 2) {
    var avgWallyRange = liveSheet.getRange(3, 18, arrShift.length - 2, 1);
    var avgCpuRange   = liveSheet.getRange(3, 19, arrShift.length - 2, 1);
    var heatmapRule = SpreadsheetApp.newConditionalFormatRule()
      .setGradientMinpointWithValue("#b7e1cd", SpreadsheetApp.InterpolationType.MIN, "")
      .setGradientMidpointWithValue("#ffffff",  SpreadsheetApp.InterpolationType.PERCENTILE, "50")
      .setGradientMaxpointWithValue("#f4cccc", SpreadsheetApp.InterpolationType.MAX, "")
      .setRanges([avgWallyRange, avgCpuRange])
      .build();
    liveRules.push(heatmapRule);
  }
  if (liveRules.length > 0) liveSheet.setConditionalFormatRules(liveRules);
  if (isNewLiveSheet) liveSheet.autoResizeColumns(1, 25);

  // ── PPH Trends ────────────────────────────────────────────
  var arrPphTrends = [["📈 HISTORICAL PPH AVERAGES", "", "", ""], ["Day of Week", "Avg Volume", "Avg Hours", "Avg PPH"]];
  if (pphSheet) {
    var pphData = pphSheet.getDataRange().getValues();
    var pphDict = {};
    for (var p = 1; p < pphData.length; p++) {
      var rawDate = pphData[p][0];
      var pVol = parseFloat(String(pphData[p][1]).replace(/[^\d.-]/g, ""));
      var pHrs = parseFloat(String(pphData[p][2]).replace(/[^\d.-]/g, ""));
      if (rawDate && !isNaN(pVol) && !isNaN(pHrs)) {
        var dObj = new Date(rawDate);
        if (!isNaN(dObj.getTime())) {
          var dk = Utilities.formatDate(dObj, Session.getScriptTimeZone(), "yyyy-MM-dd");
          pphDict[dk] = {v:pVol, h:pHrs, dateObj:dObj};
        }
      }
    }
    var dowPPH = {"Mon":{v:0,h:0,c:0},"Tue":{v:0,h:0,c:0},"Wed":{v:0,h:0,c:0},
                  "Thu":{v:0,h:0,c:0},"Fri":{v:0,h:0,c:0},"Sat":{v:0,h:0,c:0},"Sun":{v:0,h:0,c:0}};
    var totalV=0, totalH=0, totalC=0;
    for (var dk2 in pphDict) {
      var pd = pphDict[dk2];
      var dow2 = daysOfWeek[pd.dateObj.getDay()];
      dowPPH[dow2].v += pd.v; dowPPH[dow2].h += pd.h; dowPPH[dow2].c++;
      totalV += pd.v; totalH += pd.h; totalC++;
    }
    ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].forEach(function(day){
      if (dowPPH[day].c > 0) {
        var aV = Math.round(dowPPH[day].v / dowPPH[day].c);
        var aH = (dowPPH[day].h / dowPPH[day].c).toFixed(2);
        arrPphTrends.push([day, aV, aH, Math.round(aV / aH)]);
      } else {
        arrPphTrends.push([day, "-", "-", "-"]);
      }
    });
    if (totalC > 0) {
      var oV = Math.round(totalV / totalC);
      var oH = (totalH / totalC).toFixed(2);
      arrPphTrends.push(["OVERALL", oV, oH, Math.round(oV / oH)]);
    } else {
      arrPphTrends.push(["OVERALL", "-", "-", "-"]);
    }
    pphSheet.getRange(1, 9, Math.max(15, arrPphTrends.length), 4).clear();
    pphSheet.getRange(1, 9, arrPphTrends.length, 4).setValues(arrPphTrends);
    pphSheet.getRange(1, 9, 2, 4).setFontWeight("bold");
    pphSheet.getRange(1, 9, 1, 4).setBackground("#d9ead3");
    if (arrPphTrends.length > 2) pphSheet.getRange(arrPphTrends.length, 9, 1, 4).setFontWeight("bold");
  }

  // ── KPI Dashboard ─────────────────────────────────────────
  // A shift still running is left out of the scores, or everyone on it would look slow
  // until it ended. The month and all-time counts include it.
  var running = activeKeys.length > 0 || newShiftCutoffIdx > -1;
  writeKpi(kpiSheet, buildKpi(kpiRows, running ? latestLogicalShift : "", latestLogicalShift, monthStats, allTimeStats));
}

// ============================================================
// HELPER FUNCTIONS
// ============================================================
function toDateString(val) {
  if (!val) return "";
  if (val instanceof Date) {
    var y = val.getFullYear();
    var m = ("0" + (val.getMonth() + 1)).slice(-2);
    var d = ("0" + val.getDate()).slice(-2);
    return y + "-" + m + "-" + d;
  }
  return String(val).split("T")[0];
}

function toTimeString(val) {
  if (!val) return "";
  if (val instanceof Date) {
    return ("0" + val.getHours()).slice(-2) + ":" + ("0" + val.getMinutes()).slice(-2);
  }
  var match = String(val).match(/\d{1,2}:\d{2}/);
  return match ? match[0] : String(val);
}

function getLogicalShiftDate(dateStr, endStr, shiftStartStr) {
  if (!dateStr || !endStr || !shiftStartStr) return dateStr;
  var endParts   = endStr.toString().split(":");
  var shiftParts = shiftStartStr.toString().split(":");
  var endMins    = parseInt(endParts[0],   10) * 60 + parseInt(endParts[1],   10);
  var shiftMins  = parseInt(shiftParts[0], 10) * 60 + parseInt(shiftParts[1], 10);
  if (endMins < shiftMins) {
    var parts = dateStr.split("-");
    if (parts.length === 3) {
      var d = new Date(parseInt(parts[0]), parseInt(parts[1])-1, parseInt(parts[2]), 12, 0, 0);
      d.setDate(d.getDate() - 1);
      return d.getFullYear() + "-" +
             ("0" + (d.getMonth()+1)).slice(-2) + "-" +
             ("0" + d.getDate()).slice(-2);
    }
  }
  return dateStr;
}

function calcMinutesDiff(time1, time2) {
  var p1 = time1.split(":");
  var p2 = time2.split(":");
  var m1 = parseInt(p1[0], 10) * 60 + parseInt(p1[1], 10);
  var m2 = parseInt(p2[0], 10) * 60 + parseInt(p2[1], 10);
  if (m2 < m1) m2 += 1440;
  return m2 - m1;
}

// Minutes worth averaging. Blank, zero and all-day values are typing or clock mistakes.
function isRealTime(mins) { return mins > 0 && mins <= 480; }

function sinceNoon(text) {
  var m = String(text).match(/(\d{1,2}):(\d{2})/);
  return m ? (parseInt(m[1], 10) * 60 + parseInt(m[2], 10) + 720) % 1440 : -1;
}

// Names as they were before the final roster (app v7.29). Counted as the same person;
// the rows themselves keep what was written.
var NAME_ALIASES = {"Robert W": "Robert", "Matt R": "Matt", "Lorena R": "Lorena", "Russell H": "Russell",
                    "Trevon C": "Tre", "David F": "David", "Eddie F": "Eddie"};
function statName(raw) {
  var n = String(raw || "").trim();
  n = n.charAt(0).toUpperCase() + n.slice(1);
  return NAME_ALIASES[n] || n;
}

function addStat(obj, name, type, dur, status, helpers) {
  var get = function(n) {
    return obj[n] || (obj[n] = {total:0, wally:0, cpu:0, wallyTime:0, cpuTime:0, wallyTimed:0, cpuTimed:0, helped:0});
  };
  if (status !== "completed") return;
  var s = get(name), real = isRealTime(dur);
  s.total++;
  if (type === "Wally") { s.wally++; if (real) { s.wallyTime += dur; s.wallyTimed++; } }
  if (type === "CPU")   { s.cpu++;   if (real) { s.cpuTime   += dur; s.cpuTimed++; } }
  (helpers || []).forEach(function(h) { get(h).helped++; });
}

function buildLeaderboardArray(title, obj) {
  var arr  = [[title, "", "", "", "", "", ""], ["Unloader", "Wallies", "CPUs", "Overall", "Avg Wally (m)", "Avg CPU (m)", "Helped"]];
  var list = [];
  for (var n in obj) {
    var s = obj[n];
    list.push([
      n, s.wally, s.cpu, s.total,
      s.wallyTimed > 0 ? Math.round(s.wallyTime / s.wallyTimed) : "-",
      s.cpuTimed   > 0 ? Math.round(s.cpuTime   / s.cpuTimed)   : "-",
      s.helped || ""
    ]);
  }
  list.sort(function(a,b){ return b[3] - a[3]; });
  if (list.length === 0) list.push(["No data yet.", "", "", "", "", "", ""]);
  return arr.concat(list);
}
// ============================================================
// IDLE SUMMARY (v6.19)
// ============================================================
// Idle = minutes a door sat empty between a completion and the next trailer's
// arrival, as measured by the app (Wally Tracker col T, "Idle Time"). From app
// v7.22 it excludes time the door was marked unavailable and never spans a
// Start Shift, and the first trailer on a door each shift has none.
//
// Rebuilds the "Idle Summary" sheet on every dashboard refresh:
//   By Shift: one row per shift date, newest first. Gaps, total, average,
//             longest gap and its door, then total idle per door 9-16.
//   By Door:  each door over the last IDLE_DOOR_WINDOW shifts.
// The sheet is cleared and rewritten each time, so don't put your own
// notes or formulas on it.
var IDLE_SUMMARY_SHEET = "Idle Summary";
var IDLE_DOORS = [9, 10, 11, 12, 13, 14, 15, 16];
var IDLE_MAX_SHIFTS = 60;     // shift rows listed
var IDLE_DOOR_WINDOW = 14;    // shifts covered by the By Door table
var IDLE_MAX_MINS = 480;      // same sanity cap the Live View uses

function updateIdleSummary(ss, sourceSheet) {
  var data = sourceSheet.getDataRange().getValues();
  var shifts = {};   // logicalDate -> {gaps,total,maxM,maxDoor,doors:{door:{c,m,max}}}

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    var status = row[13];
    if (status !== "completed" && status !== "incomplete") continue;
    var idleRaw = row[19];
    if (idleRaw === "" || idleRaw === null || idleRaw === undefined) continue;
    var idle = parseFloat(idleRaw);
    if (isNaN(idle) || idle < 0 || idle > IDLE_MAX_MINS) continue;
    var door = parseInt(row[1], 10);
    if (isNaN(door)) continue;

    var rEnd = toTimeString(row[7]), rStart = toTimeString(row[6]);
    var date = getLogicalShiftDate(toDateString(row[0]), rEnd !== "" ? rEnd : rStart, toTimeString(row[15]));
    if (!date) continue;

    var s = shifts[date] || (shifts[date] = {gaps: 0, total: 0, maxM: -1, maxDoor: "", doors: {}});
    s.gaps++; s.total += idle;
    if (idle > s.maxM) { s.maxM = idle; s.maxDoor = door; }
    var d = s.doors[door] || (s.doors[door] = {c: 0, m: 0, max: 0});
    d.c++; d.m += idle; if (idle > d.max) d.max = idle;
  }

  var dates = Object.keys(shifts).sort().reverse();
  var width = 6 + IDLE_DOORS.length;
  var pad = function (r) { while (r.length < width) r.push(""); return r; };

  var out = [];
  out.push(pad(["IDLE SUMMARY - minutes a door sat empty between a completion and the next arrival (unavailable time excluded)"]));
  out.push(pad([]));
  out.push(pad(["BY SHIFT"]));
  var head = ["Shift Date", "Gaps", "Total Idle (m)", "Avg Idle (m)", "Longest Gap (m)", "Longest On Door"];
  IDLE_DOORS.forEach(function (n) { head.push("Door " + n + " (m)"); });
  out.push(head);
  var byShiftHeaderRow = out.length;

  if (dates.length === 0) out.push(pad(["No idle data yet. It fills in as trailers are completed with app v7.21 or later."]));
  dates.slice(0, IDLE_MAX_SHIFTS).forEach(function (date) {
    var s = shifts[date];
    var r = [date, s.gaps, Math.round(s.total), Math.round(s.total / s.gaps), Math.round(s.maxM), "Door " + s.maxDoor];
    IDLE_DOORS.forEach(function (n) { r.push(s.doors[n] ? Math.round(s.doors[n].m) : 0); });
    out.push(r);
  });

  out.push(pad([]));
  var windowDates = dates.slice(0, IDLE_DOOR_WINDOW);
  out.push(pad(["BY DOOR - last " + windowDates.length + " shift" + (windowDates.length === 1 ? "" : "s")]));
  out.push(pad(["Door", "Gaps", "Total Idle (m)", "Avg Idle (m)", "Longest Gap (m)", "Avg Idle per Shift (m)"]));
  var byDoorHeaderRow = out.length;
  IDLE_DOORS.forEach(function (n) {
    var c = 0, m = 0, max = 0;
    windowDates.forEach(function (date) {
      var d = shifts[date].doors[n];
      if (d) { c += d.c; m += d.m; if (d.max > max) max = d.max; }
    });
    out.push(pad(["Door " + n, c, Math.round(m), c ? Math.round(m / c) : "-", c ? Math.round(max) : "-",
                  windowDates.length ? Math.round(m / windowDates.length) : "-"]));
  });

  var sheet = ss.getSheetByName(IDLE_SUMMARY_SHEET);
  if (!sheet) sheet = ss.insertSheet(IDLE_SUMMARY_SHEET);
  sheet.clear();
  sheet.getRange(1, 1, out.length, width).setValues(out);
  sheet.getRange(1, 1).setFontWeight("bold");
  sheet.getRange(3, 1).setFontWeight("bold");
  sheet.getRange(byShiftHeaderRow, 1, 1, width).setFontWeight("bold").setBackground("#cfe2f3");
  sheet.getRange(byDoorHeaderRow - 1, 1).setFontWeight("bold");
  sheet.getRange(byDoorHeaderRow, 1, 1, 6).setFontWeight("bold").setBackground("#cfe2f3");
}
// --- END OF SCRIPT v6.19 ---

// ============================================================
// LOOKUP (v6.20) — past trailers for the app's Logs search
// ============================================================
var LOOKUP_LIMIT = 50;
var LOOKUP_MAX_FAILS = 10;

function handleLookup(json) {
  var reply = function(o) {
    o.lookup = true;   // tells the app this script understands lookups
    return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  };
  try {
    var secret = PropertiesService.getScriptProperties().getProperty("LOOKUP_PASSCODE") || "";
    if (secret.length < 6) return reply({ok: false, code: "setup"});

    var cache = CacheService.getScriptCache();
    var fails = parseInt(cache.get("lookupFails") || "0", 10);
    if (fails >= LOOKUP_MAX_FAILS) return reply({ok: false, code: "locked"});

    var req = JSON.parse(json);
    if (String(req.passcode || "") !== secret) {
      cache.put("lookupFails", String(fails + 1), 600);
      return reply({ok: false, code: "passcode"});
    }

    var q = String(req.q || "").trim().toUpperCase();
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Wally Tracker");
    if (req.usual && sheet && sheet.getLastRow() > 1) {
      return reply({ok: true, usual: usualTimes(sheet.getRange(2, 1, sheet.getLastRow() - 1, 21).getValues())});
    }
    if (q.length < 2 || !sheet || sheet.getLastRow() < 2) return reply({ok: true, total: 0, rows: []});

    // Same columns as the trailer upload above. Newest rows are at the bottom.
    var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 21).getValues();
    var rows = [], total = 0;
    for (var i = data.length - 1; i >= 0; i--) {
      var r = data[i];
      if (r[2] !== "Wally" && r[2] !== "CPU") continue;
      if ((r[3] + "\n" + r[4] + "\n" + r[5]).toUpperCase().indexOf(q) === -1) continue;
      total++;
      if (rows.length < LOOKUP_LIMIT) rows.push({
        date: toDateString(r[0]), door: r[1], type: r[2], id: String(r[3]),
        account: String(r[4]), unloader: String(r[5]),
        start: toTimeString(r[6]), end: toTimeString(r[7]),
        status: String(r[13]), minutes: r[20]
      });
    }
    return reply({ok: true, total: total, rows: rows});
  } catch (err) {
    Logger.log("Lookup error: " + err.message);
    return reply({ok: false, code: "busy"});
  }
}

// Normal unload times in minutes. Types: median and average of the last 30 days, and
// whether that is 10% off the 30 days before. CPU accounts: median of every trailer once
// there are USUAL_MIN of them, and the newest five against the ones before.
var USUAL_MIN = 5;

function usualTimes(data) {
  var DAY = 86400000, newest = 0;
  var times = data.map(function(r) {
    var t = r[0] instanceof Date ? r[0].getTime() : Date.parse(r[0]);
    if (r[13] === "completed" && t > newest) newest = t;
    return t;
  });
  var median = function(a) {
    var s = a.slice().sort(function(x, y) { return x - y; }), m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  var mean = function(a) { return a.reduce(function(x, y) { return x + y; }, 0) / a.length; };
  var dir = function(now, before) {
    if (now.length < USUAL_MIN || before.length < USUAL_MIN) return 0;
    var d = median(now) / median(before) - 1;
    return d >= 0.1 ? 1 : d <= -0.1 ? -1 : 0;
  };
  var recent = {Wally: [], CPU: []}, earlier = {Wally: [], CPU: []}, idle = [], accounts = {};
  for (var i = data.length - 1; i >= 0; i--) {          // newest first
    var r = data[i], type = r[2], age = newest - times[i];
    if (r[13] !== "completed" || !recent[type]) continue;
    var gap = parseFloat(r[19]), mins = parseFloat(r[20]);
    if (age < 30 * DAY && gap >= 0 && gap <= 480) idle.push(gap);
    if (!isRealTime(mins)) continue;
    if (age < 30 * DAY) recent[type].push(mins);
    else if (age < 60 * DAY) earlier[type].push(mins);
    var acc = String(r[4]).trim().toUpperCase();
    if (type === "CPU" && acc) (accounts["a:" + acc] = accounts["a:" + acc] || []).push(mins);
  }
  var kind = function(t) {
    return recent[t].length < USUAL_MIN ? null
      : {mins: median(recent[t]), avg: mean(recent[t]), dir: dir(recent[t], earlier[t])};
  };
  var out = {wally: kind("Wally"), cpu: kind("CPU"), idle: idle.length ? mean(idle) : null, accounts: {}};
  Object.keys(accounts).forEach(function(k) {
    var a = accounts[k];
    if (a.length >= USUAL_MIN) out.accounts[k.slice(2)] = [median(a), dir(a.slice(0, 5), a.slice(5))];
  });
  return out;
}

// ============================================================
// KPI DASHBOARD (v6.23)
// ============================================================
// Score = half speed, half output. 100 is the team average over the last 30 days.
//   Speed:  usual minutes for the trailers someone did, divided by the minutes they took.
//   Output: usual minutes of work finished per shift worked. A help counts half.
// "Usual" is the median for that CPU account (five or more trailers), else for the type,
// so a hard CPU earns more than a quick Wally. Times under KPI_MIN_MINS or over 8 hours
// count for output but not for speed.
var KPI_DAYS = 30, KPI_MIN_TRAILERS = 10, KPI_WEEKS = 8, KPI_WEEK_MIN = 5, KPI_MIN_MINS = 5, KPI_COLS = 13;

function dayNumber(date) { return Math.round(Date.parse(date + "T00:00:00Z") / 86400000); }

// Returns {grid, marks}. marks: {row, kind} and {row, col, good} say what to colour.
function buildKpi(all, skipDate, today, monthStats, allTimeStats) {
  var end = dayNumber(today), DASH = "\u2013";
  var rows = all.filter(function(r) { r.day = dayNumber(r.date); return r.date !== skipDate && r.day <= end; });
  var median = function(a) {
    var s = a.slice().sort(function(x, y) { return x - y; }), m = Math.floor(s.length / 2);
    return !s.length ? 0 : s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  var timed = function(r) { return r.mins >= KPI_MIN_MINS; };
  var pick = function(type) { return rows.filter(function(r) { return r.type === type && timed(r) && end - r.day < 90; }).map(function(r) { return r.mins; }); };
  var typical = {Wally: median(pick("Wally")) || 50, CPU: median(pick("CPU")) || 60}, byAccount = {};
  rows.forEach(function(r) {
    if (r.type === "CPU" && r.account && timed(r)) (byAccount["a:" + r.account] = byAccount["a:" + r.account] || []).push(r.mins);
  });
  Object.keys(byAccount).forEach(function(k) { byAccount[k] = byAccount[k].length >= 5 ? median(byAccount[k]) : 0; });
  var usual = function(r) { return (r.type === "CPU" && byAccount["a:" + r.account]) || typical[r.type]; };

  // Everyone's numbers between two ages in days, newest shift = 0.
  var tally = function(from, to) {
    var people = {}, team = {n: 0, w: 0, c: 0, wt: 0, wn: 0, ct: 0, cn: 0, idle: 0, gaps: 0, usual: 0, took: 0, shifts: {}, earned: 0, worked: 0};
    var get = function(n) {
      return people["p:" + n] || (people["p:" + n] = {name: n, n: 0, w: 0, c: 0, wt: 0, wn: 0, ct: 0, cn: 0, helped: 0, usual: 0, took: 0, earned: 0, days: {}});
    };
    rows.forEach(function(r) {
      var age = end - r.day;
      if (age < from || age >= to) return;
      var u = usual(r), named = r.name && ["Unassigned", "Unknown"].indexOf(r.name) === -1;
      [team].concat(named ? [get(r.name)] : []).forEach(function(p) {
        p.n++; p[r.type === "CPU" ? "c" : "w"]++;
        (p.shifts || p.days)[r.date] = true;
        if (timed(r)) {
          p.usual += u; p.took += r.mins;
          if (r.type === "CPU") { p.ct += r.mins; p.cn++; } else { p.wt += r.mins; p.wn++; }
        }
      });
      if (named) get(r.name).earned += u;
      r.helpers.forEach(function(h) { var p = get(h); p.helped++; p.earned += u / 2; p.days[r.date] = true; });
      if (r.idle >= 0 && r.idle <= 480) { team.idle += r.idle; team.gaps++; }
    });
    Object.keys(people).forEach(function(k) {
      var p = people[k]; p.shifts = Object.keys(p.days).length; team.earned += p.earned; team.worked += p.shifts;
    });
    team.shifts = Object.keys(team.shifts).length;
    return {people: people, team: team};
  };
  var now = tally(0, KPI_DAYS), before = tally(KPI_DAYS, 2 * KPI_DAYS), T = now.team, B = before.team;
  var baseSpeed = T.took ? T.usual / T.took : 1, baseOutput = T.worked ? T.earned / T.worked : 1;
  var speedOf = function(p) { return p.took ? 100 * p.usual / p.took / baseSpeed : null; };
  var scoreOf = function(p) {
    var speed = speedOf(p);
    return speed === null || p.n < KPI_MIN_TRAILERS ? null : (speed + 100 * p.earned / p.shifts / baseOutput) / 2;
  };
  var avg = function(sum, n) { return n ? sum / n : null; };
  var whole = function(v) { return v === null ? DASH : Math.round(v); };
  var tenth = function(v) { return v === null ? DASH : Math.round(v * 10) / 10; };

  var grid = [], marks = [];
  var add = function(cells, kind) {
    var row = cells.slice(); while (row.length < KPI_COLS) row.push("");
    grid.push(row); if (kind) marks.push({row: grid.length, kind: kind});
    return grid.length;
  };
  // Change as text; `better` is 1 when a rise is good, -1 when a drop is, 0 for neither.
  var change = function(row, col, a, b, better, unit) {
    if (a === null || b === null || (unit === "%" && !b)) { grid[row - 1][col - 1] = DASH; return; }
    var d = Math.round(unit === "%" ? 100 * (a - b) / b : a - b);
    grid[row - 1][col - 1] = Math.abs(d) < 3 ? "steady" : (d > 0 ? "\u25B2 " : "\u25BC ") + Math.abs(d) + unit;
    if (Math.abs(d) >= 3 && better) marks.push({row: row, col: col, good: d * better > 0});
  };

  // ── Team ──
  add(["TEAM: LAST " + KPI_DAYS + " DAYS"], "title");
  add(["Measure", "", "Now", "Before", "Change"], "head");
  [["Wallies per shift", avg(T.w, T.shifts), avg(B.w, B.shifts), 0],
   ["CPUs per shift", avg(T.c, T.shifts), avg(B.c, B.shifts), 0],
   ["Overall per shift", avg(T.n, T.shifts), avg(B.n, B.shifts), 1],
   ["Avg Wally (m)", avg(T.wt, T.wn), avg(B.wt, B.wn), -1],
   ["Avg CPU (m)", avg(T.ct, T.cn), avg(B.ct, B.cn), -1],
   ["Avg idle between trailers (m)", avg(T.idle, T.gaps), avg(B.idle, B.gaps), -1]
  ].forEach(function(m) { change(add([m[0], "", tenth(m[1]), tenth(m[2]), ""]), 5, m[1], m[2], m[3], "%"); });
  add(["Before = the " + KPI_DAYS + " days before that. Overall = Wallies + CPUs. Green is better, red is worse."], "note");
  add([]);

  // ── Top staff ──
  var ranked = Object.keys(now.people).map(function(k) { var p = now.people[k]; p.score = scoreOf(p); return p; })
    .filter(function(p) { return p.score !== null; })
    .sort(function(a, b) { return b.score - a.score || b.n - a.n; });
  add(["TOP STAFF: LAST " + KPI_DAYS + " DAYS"], "title");
  add(["Rank", "Unloader", "Score", "Speed", "Output", "Wallies", "CPUs", "Overall", "Helped", "Overall / Shift", "Avg Wally (m)", "Avg CPU (m)", "Score Change"], "head");
  var first = grid.length + 1;
  ranked.forEach(function(p, i) {
    var old = before.people["p:" + p.name], was = old ? scoreOf(old) : null;
    var row = add([i + 1, p.name, Math.round(p.score), Math.round(speedOf(p)), Math.round(100 * p.earned / p.shifts / baseOutput),
      p.w, p.c, p.n, p.helped || "", tenth(p.n / p.shifts), whole(avg(p.wt, p.wn)), whole(avg(p.ct, p.cn)), "new"], i < 3 ? "top" : "");
    if (was !== null) change(row, 13, p.score, was, 1, "");
  });
  if (ranked.length) marks.push({kind: "scale", row: first, col: 3, rows: ranked.length, cols: 3});
  else add(["", "Nobody has " + KPI_MIN_TRAILERS + " overall yet."]);
  add(["Score is half speed, half output. 100 is the team average. Speed compares each trailer with its usual time (CPUs by account). Output is work finished per shift; a help counts half."], "note");
  add(["Needs " + KPI_MIN_TRAILERS + " overall (Wallies + CPUs). A shift still running is added when it ends."], "note");
  add([]);

  // ── Speed by week ──
  var monday = end - (end + 3) % 7, weeks = [];              // day 0 was a Thursday
  for (var w = KPI_WEEKS - 1; w >= 0; w--) weeks.push(monday - 7 * w);
  add(["SPEED BY WEEK"], "title");
  add(["", "Unloader"].concat(weeks.map(function(d) { return "'" + new Date(d * 86400000).toISOString().slice(5, 10).replace("-", "/"); }), ["Direction"]), "head");
  first = grid.length + 1;
  ranked.slice().sort(function(a, b) { return a.name.localeCompare(b.name); }).forEach(function(p) {
    var sums = weeks.map(function() { return {n: 0, usual: 0, took: 0}; });
    rows.forEach(function(r) {
      var k = Math.floor((r.day - weeks[0]) / 7);
      if (r.name === p.name && timed(r) && k >= 0 && k < KPI_WEEKS) { sums[k].n++; sums[k].usual += usual(r); sums[k].took += r.mins; }
    });
    var join = function(list) {
      var t = list.reduce(function(a, x) { return {n: a.n + x.n, usual: a.usual + x.usual, took: a.took + x.took}; }, {n: 0, usual: 0, took: 0});
      return t.n >= 2 * KPI_WEEK_MIN ? speedOf(t) : null;
    };
    var row = add(["", p.name].concat(sums.map(function(x) { return x.n >= KPI_WEEK_MIN ? Math.round(speedOf(x)) : DASH; }), [DASH]));
    change(row, 3 + KPI_WEEKS, join(sums.slice(-3)), join(sums.slice(0, -3)), 1, "");
  });
  if (ranked.length) marks.push({kind: "scale", row: first, col: 3, rows: ranked.length, cols: KPI_WEEKS});
  add(["Weeks start on the Monday shown. Wallies and CPUs together, 100 is the team average, higher is faster. A dash means fewer than " + KPI_WEEK_MIN + " trailers. Direction: last 3 weeks against the 5 before."], "note");
  add([]);

  // ── Totals ──
  add(["TOTALS: ALL TIME"], "title");
  add(["", "Unloader", "Wallies", "CPUs", "Overall", "This Month", "Avg Wally (m)", "Avg CPU (m)", "Helped"], "head");
  Object.keys(allTimeStats).sort(function(a, b) { return allTimeStats[b].total - allTimeStats[a].total || a.localeCompare(b); }).forEach(function(n) {
    var a = allTimeStats[n];
    add(["", n, a.wally, a.cpu, a.total, monthStats[n] ? monthStats[n].total : "", whole(avg(a.wallyTime, a.wallyTimed)), whole(avg(a.cpuTime, a.cpuTimed)), a.helped || ""]);
  });
  return {grid: grid, marks: marks};
}

function writeKpi(sheet, kpi) {
  var n = kpi.grid.length, fill = function(v) { return kpi.grid.map(function(r) { return r.map(function() { return v; }); }); };
  var back = fill("#ffffff"), ink = fill("#000000"), weight = fill("normal"), size = fill(10), align = fill("center"), rules = [];
  kpi.grid.forEach(function(r, i) { align[i][0] = r[0] === "" || typeof r[0] === "number" ? "center" : "left"; align[i][1] = "left"; });
  var paint = function(a, row, v) { for (var c = 0; c < KPI_COLS; c++) a[row - 1][c] = v; };
  kpi.marks.forEach(function(m) {
    if (m.kind === "title") { paint(back, m.row, "#0f172a"); paint(ink, m.row, "#ffffff"); paint(weight, m.row, "bold"); paint(size, m.row, 12); }
    else if (m.kind === "head") { paint(back, m.row, "#e2e8f0"); paint(weight, m.row, "bold"); }
    else if (m.kind === "note") { paint(ink, m.row, "#64748b"); paint(size, m.row, 9); }
    else if (m.kind === "top") { paint(weight, m.row, "bold"); back[m.row - 1][0] = back[m.row - 1][1] = "#fde68a"; }
    else if (m.kind === "scale") {
      rules.push(SpreadsheetApp.newConditionalFormatRule()
        .setGradientMinpointWithValue("#f4cccc", SpreadsheetApp.InterpolationType.NUMBER, "60")
        .setGradientMidpointWithValue("#ffffff", SpreadsheetApp.InterpolationType.NUMBER, "100")
        .setGradientMaxpointWithValue("#b7e1cd", SpreadsheetApp.InterpolationType.NUMBER, "140")
        .setRanges([sheet.getRange(m.row, m.col, m.rows, m.cols)]).build());
    } else { ink[m.row - 1][m.col - 1] = m.good ? "#047857" : "#b91c1c"; weight[m.row - 1][m.col - 1] = "bold"; }
  });
  sheet.clearConditionalFormatRules();
  sheet.clear();
  sheet.getRange(1, 1, n, KPI_COLS).setValues(kpi.grid).setBackgrounds(back).setFontColors(ink)
    .setFontWeights(weight).setFontSizes(size).setHorizontalAlignments(align);
  sheet.setConditionalFormatRules(rules);
  sheet.setColumnWidth(1, 60); sheet.setColumnWidth(2, 150); sheet.setColumnWidths(3, KPI_COLS - 2, 92);
}
