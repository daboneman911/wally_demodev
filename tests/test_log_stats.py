"""Logs tab statistics (v7.37), driven through a real shift on a fixed clock.

1. Idle and dwell count while the next trailer is still on the door, and Now runs.
2. Unloader table: counts, average unload, current door.
3. Hourly table: an hour with nothing done shows 0; the current hour is marked.
4. Row details list each gap / wait with its clock times; one row open at a time.
5. The 15 s refresh updates open sections on the Logs tab, and keeps the open row.
6. Undo keeps dwell and idle; editing a log keeps its real finish time.
7. Moving a trailer to another bay uses that bay's own idle.
8. Incomplete bays and uncounted moves are not completions, also after a reload.
9. Names are escaped; fits 375px.
"""
import datetime, os, sys
from playwright.sync_api import sync_playwright

PORT = os.environ.get('WALLY_TEST_PORT', '8899')
SHOT = sys.argv[1] if len(sys.argv) > 1 else None
T = lambda h, m, s=0: datetime.datetime(2026, 11, 25, h, m, s)
STUB = "()=>{window.obsValidateAgainstDOP=()=>false;window.confirm=()=>true;window.alert=()=>{}}"

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 375, "height": 812})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.route("https://script.google.com/**", lambda r: r.abort())
    ok = True

    def check(name, got, want):
        global ok
        good = got == want
        ok &= good
        print(f"{'ok  ' if good else 'BAD '} {name}: {got}" + ('' if good else f'  (want {want})'))

    def at(*t): pg.clock.set_system_time(T(*t))

    def onboard(door, wid, unl='', stage=False):
        pg.evaluate("""([door,wid,unl,stage])=>{openArrivalModal(door);setType('Wally');byId('input-wally-id').value=wid;
            byId('select-unloader').value=unl;byId('input-onboard-time').value='';confirmArrival(stage)}""", [door, wid, unl, stage])

    def edit(door, unl, dest=None):
        pg.evaluate("""([door,unl,dest])=>{openEditActiveModal(door);byId('edit-active-unloader').value=unl;
            if(dest)byId('edit-active-door-select').value=dest;saveActiveEdit()}""", [door, unl, dest])

    def finish(door): pg.evaluate("d=>finalizeCompletion(d,Date.now(),0)", door)

    def rows(sec):
        return pg.eval_on_selector_all(f'#{sec}-stats-body tr.stat-row', 'rs=>rs.map(r=>[...r.cells].map(c=>c.innerText.replace(/\\s+/g," ").trim()))')

    def tiles(): return pg.eval_on_selector_all('.log-tile-val', 'x=>x.map(e=>e.textContent)')

    pg.clock.install(time=T(19, 50))
    pg.goto(f"http://localhost:{PORT}/index.html")
    pg.wait_for_selector("text=Home", timeout=10000)
    pg.evaluate(STUB)
    at(20, 0); pg.evaluate("()=>confirmStartShift(false)")
    ann, bob = pg.evaluate("()=>teamNamesSorted.slice(0,2)")

    at(20, 5); onboard(9, 'A1', ann)
    at(20, 30); finish(9)                         # 25 min unload, hour 1
    at(20, 50); onboard(9, 'A2', stage=True)      # 20 min idle
    at(21, 2); edit(9, ann)                       # 12 min dwell, still on the door
    at(20, 10); onboard(10, 'B1', bob)
    at(20, 45); finish(10)                        # 35 min, hour 1; door 10 now empty
    at(21, 0); onboard(11, 'C1', stage=True)      # waiting
    at(22, 10)
    pg.click('#tab-btn-logs')
    check('tiles', tiles(), ['2', '0', '20m', '12m'])
    for s in ('unloader', 'hourly', 'idle', 'dwell'):
        pg.evaluate("s=>openStatSection(s)", s)

    check('1. idle rows', rows('idle'), [['Door 10', '85m', '0', '--', '--', '0m'], ['Door 9', '--', '1', '20m', '20m', '20m']])
    check('1. dwell rows', rows('dwell'), [['Door 11', '70m', '0/0', '--', '--', '0m'], ['Door 9', '--', '1/2', '12m', '12m', '12m']])
    check('2. unloaders', sorted(rows('unloader')), sorted([[f'{ann} Door 9 · 68m', '1', '0', '1', '25m'], [bob, '1', '0', '1', '35m']]))
    hr = rows('hourly')
    check('3. hourly', [r[1:] for r in hr], [['2', '0', '2', '30m'], ['0', '0', '0', '--'], ['0', '0', '0', '--']])
    check('3. current hour marked', [('now' in r[0]) for r in hr], [False, False, True])

    pg.click('#idle-stats-body tr[data-key="9"]')
    d = pg.inner_text('#idle-stats-body .stat-detail')
    check('4. idle detail has times', all(x in d for x in ['8:30', '8:50', 'A2', '20m']), True)
    pg.click('#idle-stats-body tr[data-key="10"]')
    d = pg.inner_text('#idle-stats-body .stat-detail')
    check('4. one open row, running gap', pg.locator('#idle-stats-body .stat-detail').count() == 1 and 'still empty' in d, True)
    pg.click('#unloader-stats-body tr >> nth=0'); pg.click('#hourly-stats-body tr[data-key="1"]'); pg.click('#dwell-stats-body tr[data-key="9"]')
    check('4. dwell detail names the unloader', ann in pg.inner_text('#dwell-stats-body .stat-detail'), True)
    if SHOT:
        pg.evaluate("()=>byId('tab-logs').scrollTop=0"); pg.screenshot(path=SHOT + '-1.png')
        pg.evaluate("()=>byId('idle-content').previousElementSibling.scrollIntoView()"); pg.screenshot(path=SHOT + '-2.png')

    pg.clock.run_for(5 * 60000 + 20000)         # the refresh fires every 15 s
    check('5. refresh ticks', (rows('idle')[0][1], rows('dwell')[0][1]), ('90m', '75m'))
    check('5. open row kept', pg.locator('#idle-stats-body tr.stat-row.open').get_attribute('data-key'), '10')
    over = pg.evaluate("()=>{const t=byId('tab-logs');return [t.scrollWidth-t.clientWidth,...[...document.querySelectorAll('.stats-content-area,.stat-box,.log-tile')].map(e=>e.scrollWidth-e.clientWidth)].reduce((a,b)=>Math.max(a,b))}")
    check('9. fits 375px', over <= 0, True)

    at(22, 20); finish(9)
    at(22, 21); pg.evaluate("()=>revertLog(0)")
    at(22, 25); finish(9)
    check('6. undo keeps dwell and idle', pg.evaluate("()=>[historyLog[0].dwellMinutes,historyLog[0].idleBeforeMinutes,historyLog[0].unloadDurationMinutes]"), [12, 20, 83])
    e = pg.evaluate("""(bob)=>{const l=historyLog[0],end=l.end;openEditLogModal(0);byId('edit-select-unloader').value=bob;confirmLogEdit();
        const same=l.end===end&&l.completionHour===3;openEditLogModal(0);byId('edit-completion-hour').value='2';confirmLogEdit();
        return [same,l.unloader===bob,l.end===end,l.completionHour,getCompletionHour(l.end-l.statOffset)]}""", bob)
    check('6. log edit keeps finish time', e, [True, True, True, 2, 2])
    check('6. hour moved in table', [r[3] for r in rows('hourly')], ['2', '1', '0'])

    # 7. door 10 empty since 20:45; a trailer put on 12 by mistake at 22:30 belongs on 10
    at(22, 30); onboard(12, 'D1', bob); edit(12, bob, 10)
    check('7. moved bay idle', pg.evaluate("()=>[Math.round(doorIdleGapMs(doors[10])/60000),doors[12].lastCompletionTime]"), [105, None])

    # 8. uncounted move, then End Shift closes the rest as incomplete
    at(22, 40); pg.evaluate("()=>{detailDoor=10;moveDoor('Yard',false)}")
    at(23, 0); pg.evaluate("()=>confirmEndShift(false)")
    pg.reload(); pg.wait_for_selector("text=Home"); pg.evaluate(STUB)
    check('8. only real completions counted', pg.inner_text('#stat-total-overall'), '3')
    pg.click('#tab-btn-logs')
    t = tiles()    # idle (20+105)/2 sits on a rounding edge; dwell (12 + C1's 120 never worked)/2
    check('8. tiles after end shift', [t[0], t[1], t[2] in ('62m', '63m'), t[3]], ['3', '--', True, '66m'])

    pg.evaluate("()=>{historyLog[historyLog.length-1].unloader='<img src=x>\\'\"';saveHistory();openStatSection('unloader');renderLogStats()}")
    pg.evaluate("()=>[...document.querySelectorAll('#unloader-stats-body .stat-row')].find(r=>r.dataset.key.includes('<img')).click()")
    check('9. names escaped', pg.evaluate("()=>[document.querySelectorAll('#unloader-stats-body img').length,document.querySelectorAll('#unloader-stats-body .stat-detail').length]"), [0, 1])

    print('\nALL PASS' if ok and not errs else '\nFAILURES')
    print('errors:', errs if errs else 'none')
    b.close()
