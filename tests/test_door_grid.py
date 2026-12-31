"""The dashboard: centred header, one card per door, door colors, state shown on the ring and in words, taps."""
from playwright.sync_api import sync_playwright
from _shift import Shift

with sync_playwright() as p:
    s = Shift(p); pg = s.pg
    ann, bob = pg.evaluate("()=>teamNames.slice(0,2)")
    card = lambda n: pg.evaluate("n=>{const b=document.querySelector(`#door-grid [data-door='${n}']`),t=q=>(b.querySelector(q)||{}).textContent||'';return [b.className.match(/st-(\\w+)/)[1],t('.door-ring em,.open-min'),t('.door-text b,.door-open'),t('.door-text small'),t('.door-tag')]}", n)
    s.at(20, 5); s.onboard(9, '101', ann); s.at(20, 20); s.finish(9)
    s.at(20, 25, 30); s.onboard(11, '<b>9', ann); s.onboard(14, '5610', '', True)
    pg.evaluate("()=>{wallyNotes['<B>9']=[{tags:[{value:'TIRES',type:'predefined'}],text:'',timestamp:1}];doors[16].unavailable=true;renderDashboard()}")

    s.check('eight cards in order', pg.evaluate("()=>[...document.querySelectorAll('#door-grid .door-card')].map(e=>+e.dataset.door)"), list(range(9, 17)))
    s.check('working, text escaped', card(11), ['ok', '0m', 'Wally <B>9', ann, ''])
    s.check('note marker', pg.locator("[data-door='11'] .door-note").count(), 1)
    s.check('staged', card(14), ['staged', '0m', 'Wally 5610', 'No unloader', 'Staged'])
    s.check('open, unavailable, unused', (card(9), card(16), card(10)), (['open', '5m', 'Open', '', ''], ['off', '', 'Unavailable', 'Tap to reopen', ''], ['open', '', 'Open', '', '']))
    got = []
    for h, m in ((21, 9), (21, 11), (21, 26)):
        s.at(h, m, 30); pg.evaluate("()=>renderDashboard()"); got.append((card(11)[0], card(11)[4]))
    s.check('past 45 and 60 minutes, colour and words', got, [('ok', ''), ('warn', 'Over 45m'), ('crit', 'Critical')])
    s.check('idle too long', card(9), ['idle', '66m', 'Open', '', ''])
    s.check('the window tile matches', pg.evaluate("()=>{openActiveDetails(11);const c=q=>getComputedStyle(document.querySelector(q)).backgroundColor,r=c('#detail-door-num')===c('[data-door=\"11\"] .door-head');closeModal('active-detail-modal');return r}"), True)

    G, P, O, X = 'rgb(5, 150, 105)', 'rgb(124, 58, 237)', 'rgb(234, 88, 12)', 'rgb(100, 116, 139)'
    look = pg.evaluate("""()=>[...document.querySelectorAll('.door-card')].map(c=>{const h=getComputedStyle(c.querySelector('.door-head')),open=c.classList.contains('is-open');
        return [open?h.color:h.backgroundColor,h.color!=='rgb(255, 255, 255)'&&getComputedStyle(c).borderTopStyle==='dashed'&&parseFloat(getComputedStyle(c.querySelector('.door-open')).fontSize)>20]})""")
    s.check('each door has its own color', [x[0] for x in look][:7], [G, P, O, P, O, O, O])
    s.check('unavailable is striped', 'gradient' in pg.evaluate("()=>getComputedStyle(document.querySelector('[data-door=\"16\"] .door-head')).backgroundImage"), True)
    s.check('only open doors are hollow with a large OPEN (11, 14 taken, 16 unavailable)', [x[1] for x in look], [True, True, False, True, True, False, True, False])
    s.check('unavailable tile is gray', pg.evaluate("()=>{setSheetDoor('detail',16);return getComputedStyle(byId('detail-door-num')).backgroundColor}"), X)
    s.check('state colors still on the ring', pg.evaluate("()=>[11,14].map(n=>getComputedStyle(document.querySelector(`[data-door='${n}'] .arc`)).stroke)"), ['rgb(220, 38, 38)', P])

    MID = "l=>l.map(q=>{const r=document.querySelector(q).getBoundingClientRect();return Math.abs(r.left+r.width/2-innerWidth/2)<1.5})"
    s.check('title, signature, meter centered', pg.evaluate(MID, ['.nameplate-title', '#nameplate-sub', '#nameplate-hours']), [True] * 3)
    s.check('signature', 'by Fitz Joseph' in pg.inner_text('#nameplate-sub'), True)
    s.check('nothing clipped or off the side', pg.evaluate("()=>{const t=byId('tab-dashboard');return t.scrollWidth<=t.clientWidth&&[...document.querySelectorAll('.stat-label,.door-head,.shift-meter')].every(e=>e.scrollWidth<=e.clientWidth)}"), True)
    s.check('no view setting left', pg.evaluate("()=>[!!document.getElementById('view-night'),'view' in config]"), [False, False])

    pg.click("[data-door='10']"); s.check('open door onboards', pg.inner_text('#modal-door-num'), '10'); pg.click('#input-modal .modal-close-btn')
    pg.click("[data-door='11']"); s.check('busy door opens details', pg.inner_text('#detail-id'), '<B>9'); pg.click('#active-detail-modal .modal-close-btn')
    pg.click('#nameplate-hours'); s.check('meter opens shift options', pg.is_visible('#shift-menu-modal'), True); pg.click('#shift-menu-modal .modal-close-btn')
    pg.evaluate("()=>confirmEndShift(true)")
    s.check('Start button centered', pg.evaluate(MID, ['#btn-shift-action']), [True])

    # averages by type, counts at the doors, and a CPU moved off the wall
    s.at(22, 0); pg.evaluate("()=>{confirmStartShift(false)}")
    avgs = lambda: pg.evaluate("()=>{renderDashboard();return ['avg-wally','avg-cpu','open-bays-avg-idle'].map(i=>byId(i).textContent)}")
    now = lambda: pg.evaluate("()=>[...document.querySelectorAll('#now-bar span')].map(e=>e.textContent)")
    def cpu(n, wid): pg.evaluate("([n,w,u])=>{openArrivalModal(n);setType('CPU');byId('input-trailer-id').value=w;byId('input-account-id').value='QV7';byId('select-unloader').value=u;byId('input-onboard-time').value='';confirmArrival(false)}", [n, wid, ann])
    pg.evaluate("()=>{historyLog=[];doors[16].unavailable=true;renderDashboard()}")
    s.check('nothing yet', (avgs(), now()), (['--'] * 3, ['7Open', '0Wallies', '0CPUs']))
    s.onboard(9, '201', ann); s.onboard(10, '202', bob); cpu(11, 'HLXN1'); s.onboard(13, '203', '', True)
    s.check('at the doors, staged included', (avgs(), now()), (['--'] * 3, ['3Open', '3Wallies', '1CPU']))
    s.at(22, 20, 1); s.finish(9); s.at(22, 40, 1); s.finish(10); s.at(22, 50, 1); s.finish(11)
    s.check('Wally and CPU averages apart', avgs(), ['30m', '50m', '--'])
    s.at(22, 55, 1); s.onboard(9, '204', ann); s.at(23, 0, 1); cpu(10, 'HLXN2')
    s.check('idle = finish to next arrival: (35+20)/2', pg.evaluate("()=>[doors[9],doors[10]].map(d=>Math.round(doorIdleGapMs(d)/60000)).concat(Math.round(idleStatsThisShift().avg*10)/10)"), [35, 20, 27.5])
    s.at(23, 30, 1); before = avgs()[:2]; totals = "()=>['stat-total-wally','stat-total-cpu','stat-total-overall'].map(i=>byId(i).innerText)"; t0 = pg.evaluate(totals)
    pg.click("[data-door='9']"); pg.click('#active-detail-modal .sheet-opts-btn'); pg.click('#opt-move')
    opts = "()=>[...byId('move-dest-select').options].map(o=>o.value)"
    s.check('Wally keeps Incomplete', pg.evaluate(opts), ['Small Sort', 'Bulk Directs', 'Incomplete']); pg.click('#move-menu-modal .modal-close-btn')
    pg.click("[data-door='10']"); pg.click('#active-detail-modal .sheet-opts-btn'); s.check('CPU row', pg.inner_text('#opt-move'), 'Move trailer\nSmall Sort, Bulk Directs or off the wall'); pg.click('#opt-move')
    s.check('CPU has Off the Wall instead', pg.evaluate(opts), ['Small Sort', 'Bulk Directs', 'Off the Wall'])
    pg.click('#move-menu-modal .btn-primary')
    s.check('not asked to count it', pg.is_visible('#move-count-modal'), False)
    s.check('trailer kept as moved', pg.evaluate("()=>{const l=historyLog[0];return [l.id,l.account,l.unloader,l.status,l.moveDest,l.completionHour]}"), ['HLXN2', 'QV7', ann, 'moved', 'Off the Wall', ''])
    s.check('sheet row has its times', pg.evaluate("()=>{const q=JSON.parse(localStorage.getItem('ps9_webhook_queue')).filter(x=>x.id==='HLXN2').pop();return [q.status,q.completionHour,!!q.laborStart,q.idleBeforeMinutes]}"), ['moved', '', True, 20])
    s.check('no total or average changed', (pg.evaluate(totals), avgs()[:2]), (t0, before))
    s.at(23, 38, 30); pg.evaluate("()=>renderDashboard()"); s.check('door open, idle from the move', card(10)[:3], ['open', '8m', 'Open'])
    pg.evaluate("()=>{switchTab('logs');openEditLogModal(0);byId('edit-select-unloader').value=teamNames[1];confirmLogEdit()}"); s.check('still not counted after an edit', (pg.evaluate("()=>historyLog[0].unloader"), pg.evaluate("()=>logCounts(historyLog[0])")), (bob, False))
    s.check('shown as moved in Logs', 'Off the Wall' in pg.inner_text('#logs-list'), True); pg.evaluate("()=>switchTab('dashboard')")

    # settings: only shift things under Shift Management
    where = pg.evaluate("()=>['setting-shift-start','switch-auto-shift','shift-schedule-group','switch-cpu-only','switch-en-window','restore-file-input','offline-status','sheet-passcode','team-management-list'].map(i=>byId(i).closest('.settings-section-body').id)")
    s.check('settings sections', where, ['sec-shift'] * 5 + ['sec-data', 'sec-data', 'sec-sheet', 'sec-team'])
    s.done()
