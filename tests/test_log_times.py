"""Correcting a finished log's times through the Edit Log modal (v7.38)."""
import sys
from _shift import Shift
from playwright.sync_api import sync_playwright

LOG = "id=>{const l=historyLog.find(l=>l.id===id);return [l.dwellMinutes,l.unloadDurationMinutes,l.durationMinutes,l.idleBeforeMinutes,l.completionHour]}"

with sync_playwright() as p:
    s = Shift(p); pg = s.pg
    log = lambda i: pg.evaluate(LOG, i)

    def edit(wid, save=True, **f):
        """Open the modal, type times, save. Returns (preview, hour select, alerts)."""
        pg.evaluate("id=>{alerts.length=0;openEditLogModal(historyLog.findIndex(l=>l.id===id))}", wid)
        for k, v in f.items():
            pg.fill('#edit-log-' + k, v)
        out = pg.inner_text('#edit-log-times-preview'), pg.input_value('#edit-completion-hour')
        if save:
            pg.click('#edit-log-modal .btn-primary')
        pg.evaluate("()=>closeModal('edit-log-modal')")
        return (*out, pg.evaluate("()=>[...alerts]"))

    ann = pg.evaluate("()=>teamNamesSorted[0]")
    s.at(20, 10); s.onboard(9, '101', stage=True)
    s.at(20, 20); s.assign(9, ann)
    s.at(21, 10, 20); s.finish(9)                 # really done 20:50, tapped 20 min late
    s.at(21, 20); s.onboard(9, '102', ann)
    s.at(21, 50); s.finish(9)
    s.at(22, 0); s.onboard(9, '103', ann)
    pg.click('#tab-btn-logs')
    s.check('before', [log('101'), log('102')], [[10, 50, 60, None, 2], [0, 30, 30, 10, 2]])

    before = pg.evaluate("()=>JSON.stringify(historyLog)")
    edit('101')
    s.check('saving untouched changes nothing', pg.evaluate("()=>JSON.stringify(historyLog)") == before, True)

    pg.evaluate("()=>localStorage.setItem('ps9_webhook_queue','[]')")
    r = edit('101', finish='20:50')
    s.check('preview and hour follow the finish time', r, ('Dwell 10m · Unload 30m', '1', []))
    s.check('late finish corrected', log('101'), [10, 30, 40, None, 1])
    s.check("next trailer's idle follows", log('102'), [0, 30, 30, 30, 2])
    q = pg.evaluate("()=>JSON.parse(localStorage.getItem('ps9_webhook_queue')).map(x=>[x.id,x.unloadDurationMinutes,x.idleBeforeMinutes,x.completionHour]).sort()")
    s.check('sheet gets both', q, [['101', 30, None, 1], ['102', 30, 30, 2]])

    edit('102', finish='21:40')
    s.check('trailer still on the door gets the new gap', pg.evaluate("()=>Math.round(doorIdleGapMs(doors[9])/60000)"), 20)
    edit('102', labor='21:25', arrival='21:15')
    s.check('arrival and labor', log('102'), [10, 15, 25, 25, 2])
    s.check('average idle on the tile', pg.locator('.log-tile-val').nth(2).inner_text(), '23m')   # (25+20)/2

    n = pg.evaluate("()=>JSON.stringify(historyLog)")
    for name, wid, f, word in [('before arrival', '102', {'finish': '21:10'}, 'before Arrived'), ('labor outside', '102', {'labor': '21:45'}, 'between'),
                               ('future', '102', {'finish': '22:30'}, 'future'), ('blank', '102', {'arrival': ''}, 'need a time'),
                               ('over previous', '102', {'arrival': '20:40'}, 'before this one finished'), ('over next', '101', {'finish': '21:30'}, 'next trailer')]:
        r = edit(wid, **f)
        s.check('rejected: ' + name, word in r[0] and len(r[2]) == 1, True)
    s.check('rejected edits changed nothing', pg.evaluate("()=>JSON.stringify(historyLog)") == n, True)

    # finish time and a different hour, as with the grace window
    pg.evaluate("()=>{openEditLogModal(historyLog.findIndex(l=>l.id==='102'));byId('edit-completion-hour').value='1';confirmLogEdit()}")
    s.check('hour can still differ from the finish', pg.evaluate("()=>{const l=historyLog.find(l=>l.id==='102');return [l.completionHour,new Date(l.end).getHours(),getCompletionHour(l.end-l.statOffset)]}"), [1, 21, 1])

    # across midnight, and the empty door's running idle follows
    s.at(23, 50); s.onboard(10, '104', ann)
    s.at(0, 30); s.finish(10)
    edit('104', finish='23:58')
    s.check('back across midnight', log('104'), [0, 8, 8, None, 4])
    s.check('empty door idle runs from the new finish', pg.evaluate("()=>Math.floor(idleNow()[10].m)"), 32)
    edit('104', finish='00:05')
    s.check('and forward again', log('104'), [0, 15, 15, None, 5])

    # edited the next morning, after the shift day has rolled over
    pg.evaluate("()=>confirmEndShift(true)")
    s.pg.clock.set_system_time(__import__('datetime').datetime(2026, 11, 26, 14, 0))
    edit('104', finish='23:55')
    s.check("next day uses the log's own shift", log('104'), [0, 5, 5, None, 4])

    pg.evaluate("()=>openEditLogModal(0)")
    s.check('fits 375px', pg.evaluate("()=>{const m=document.querySelector('#edit-log-modal .modal-sheet');return m.scrollWidth<=m.clientWidth}"), True)
    if len(sys.argv) > 1:
        pg.wait_for_timeout(400); pg.screenshot(path=sys.argv[1])
    s.done()
