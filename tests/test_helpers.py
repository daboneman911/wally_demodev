"""Helpers: half credit for people who help on a trailer, without changing trailer totals."""
from playwright.sync_api import sync_playwright
from _shift import Shift

with sync_playwright() as p:
    s = Shift(p); pg = s.pg
    a, b, c, d = pg.evaluate("()=>teamNamesSorted.slice(0,4)")
    stats = lambda: pg.evaluate("()=>Object.fromEntries(Object.entries(unloaderStatsThisShift()).map(([n,s])=>[n,[s.t,s.helps.length,statCredit(s)]]))")
    sent = lambda i: pg.evaluate("i=>JSON.parse(localStorage.getItem('ps9_webhook_queue')).filter(x=>x.id===i).pop()", i)
    def pick(name):
        pg.select_option('#helper-select', name); pg.click('#helper-modal .btn-primary:not(.btn-secondary)')

    # add one from the door
    s.at(20, 5); s.onboard(9, '101', a); s.onboard(10, '102', b)
    s.at(20, 20); pg.click("[data-door='9']"); s.check('row says Add', pg.inner_text('#detail-helpers'), 'Add')
    pg.click('#row-helpers')
    s.check('unloader is not offered', a in pg.evaluate("()=>[...byId('helper-select').options].map(o=>o.value)"), False)
    pg.click('#helper-modal .btn-primary:not(.btn-secondary)'); s.check('nobody chosen', len(pg.evaluate("()=>alerts")), 1)
    pick(c); s.check('listed', pg.inner_text('#helper-list').split('\n')[0], c)
    s.check('sent to the sheet', sent('101')['helpers'], [{'name': c, 'minutes': 0}])
    s.at(20, 35, 1); pg.evaluate("()=>finishHelper(0)"); s.at(20, 40, 1)
    s.check('Done stops the time', 'Helped 15m' in pg.evaluate("()=>{renderHelpers();return byId('helper-list').innerText}"), True)
    pick(c); s.at(20, 45, 1); s.check('back again adds up', round(pg.evaluate("()=>helperMins(doors[9].helpers[0],Date.now())")), 20)
    pick(d); s.check('two helpers fit the card', pg.evaluate("()=>doorView(9).sub"), f'{a} +2'); pg.evaluate("()=>removeHelper(1)"); s.check('a mistake is removed', pg.evaluate("()=>helperNames(doors[9])"), c)
    pg.select_option('#helper-select', 'Custom'); pg.fill('#helper-custom', 'zed <b>x'); pg.click('#helper-modal .btn-primary:not(.btn-secondary)')
    s.check('custom name escaped', (pg.locator('#helper-list b b').count(), pg.evaluate("()=>doors[9].helpers.length")), (0, 2)); pg.evaluate("()=>removeHelper(1)")
    pg.click('#helper-modal .btn-secondary'); pg.click('#active-detail-modal .modal-close-btn')
    s.check('card shows both', pg.inner_text("[data-door='9'] .door-text small"), f'{a} + {c}')
    s.check('helping now, in stats', pg.evaluate("n=>unloaderStatsThisShift()[n].now.map(x=>[x.door,x.help])", c), [[9, True]])

    # finish: unloader keeps 1, helper gets a half, totals count it once
    s.at(21, 0); s.finish(9)
    s.check('credit', stats(), {a: [1, 0, 1], c: [0, 1, 0.5], b: [0, 0, 0]})
    s.check('totals count it once', pg.evaluate("()=>[byId('stat-total-wally').innerText,byId('stat-total-overall').innerText]"), ['1', '1'])
    s.check('average is the unloader\'s only', pg.evaluate("n=>unloaderStatsThisShift()[n].unload.length", c), 0)
    s.check('time stopped at the finish', pg.evaluate("()=>historyLog[0].helpers[0].end===historyLog[0].end"), True)
    pg.evaluate("()=>{switchTab('logs');toggleStats('unloader')}")
    s.check('shown in the table', '+\u00bd help' in pg.inner_text('#unloader-stats-body'), True)
    s.check('shown on the log', f'{a} + {c}' in pg.inner_text('#logs-list'), True)
    s.check('credit text', pg.evaluate("()=>[1,2,3].map(fmtCredit)"), ['+\u00bd', '+1', '+1\u00bd'])

    # a swap is not a help
    pg.evaluate("([n])=>{openEditActiveModal(10);byId('edit-active-unloader').value=n;saveActiveEdit()}", [d]); s.at(21, 50); s.finish(10)
    s.check('swapped-out unloader gets no credit', stats()[b][2] + stats()[d][2], 1)

    # forgot one: add it to the finished log
    pg.evaluate("()=>openEditLogModal(historyLog.findIndex(l=>l.id==='102'))"); pg.click('#edit-log-modal .helper-row'); pick(c)
    s.check('added afterwards', (pg.inner_text('#edit-log-helpers'), stats()[c]), (c, [0, 2, 1])); pg.click('#helper-modal .btn-secondary')
    pg.evaluate("n=>{byId('edit-select-unloader').value=n;confirmLogEdit()}", c)
    s.check('helper made unloader is not both', (stats()[c], pg.evaluate("()=>historyLog.find(l=>l.id==='102').helpers.length")), ([1, 1, 1.5], 0))
    s.check('CSV', f'{c} ' in pg.evaluate("()=>buildLogsCSV().split('\\n').find(r=>r.includes(',101,'))"), True)

    # edits, renames, moves
    pg.evaluate("()=>switchTab('dashboard')"); s.at(22, 0); s.onboard(11, '103', a); pg.evaluate("n=>{openDoorHelpers(11);byId('helper-select').value=n;addHelper();closeModal('helper-modal')}", b)
    pg.evaluate("()=>{openEditActiveModal(11);byId('edit-active-door-select').value='12';saveActiveEdit()}")
    s.check('follows the trailer to another door', pg.evaluate("()=>helperNames(doors[12])"), b)
    pg.evaluate("n=>{renameTeamMember(n,'Newname',{});renameInRecords(n,'Newname',{})}", b); s.check('renamed', pg.evaluate("()=>helperNames(doors[12])"), 'Newname')
    s.at(22, 30); pg.evaluate("()=>{pphLog=[{ts:1,volume:9000,hrs:18,pph:500}];confirmEndShift(false)}")
    s.check('incomplete: kept, no credit', (pg.evaluate("()=>helperNames(historyLog[0])"), 'Newname' in stats()), ('Newname', False))
    e = pg.evaluate("()=>JSON.parse(localStorage.getItem('ps9_webhook_queue')).filter(x=>x.dataType==='SHIFT_END').pop()")
    s.check('volume goes with the shift end', (e['volume'], e['volumeHours'], e['pph'], e['pphTarget']), (9000, 18, 500, 500))

    # a start time set for later tonight is not last night
    pg.evaluate("()=>confirmStartShift(false)")
    def typed(door, t): pg.evaluate("([n,t,u])=>{openArrivalModal(n);setType('Wally');byId('input-wally-id').value='T'+n;byId('select-unloader').value=u;byId('input-onboard-time').value=t;confirmArrival(false)}", [door, t, a])
    s.at(19, 32); typed(13, '20:00'); s.check('later tonight', pg.evaluate("()=>Math.round((doors[13].start-Date.now())/60000)"), 28)
    s.at(21, 0, 1); s.finish(13); s.check('one hour, not 25', pg.evaluate("()=>historyLog[0].unloadDurationMinutes"), 60)
    s.at(21, 10); typed(14, '22:00'); s.at(21, 30); s.finish(14); s.check('finished before its start: never negative', pg.evaluate("()=>[historyLog[0].durationMinutes,historyLog[0].unloadDurationMinutes,logUnloadMs(historyLog[0])]"), [0, 0, None])
    s.at(0, 10); typed(15, '23:50'); s.check('after midnight still goes back', pg.evaluate("()=>Math.round((doors[15].start-Date.now())/60000)"), -20)
    s.done()
