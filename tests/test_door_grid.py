"""The dashboard: centred header, one card per door, door colors, state shown on the ring and in words, taps."""
from playwright.sync_api import sync_playwright
from _shift import Shift

with sync_playwright() as p:
    s = Shift(p); pg = s.pg
    ann, bob = pg.evaluate("()=>teamNames.slice(0,2)")
    card = lambda n: pg.evaluate("n=>{const b=document.querySelector(`#door-grid [data-door='${n}']`),t=q=>(b.querySelector(q)||{}).textContent||'';return [b.className.match(/st-(\\w+)/)[1],t('.door-ring em'),t('.door-text b'),t('.door-text small'),t('.door-tag')]}", n)
    s.at(20, 5); s.onboard(9, '101', ann); s.at(20, 20); s.finish(9)
    s.at(20, 25, 30); s.onboard(11, '<b>9', ann); s.onboard(14, '5610', '', True)
    pg.evaluate("()=>{wallyNotes['<B>9']=[{tags:[{value:'TIRES',type:'predefined'}],text:'',timestamp:1}];doors[16].unavailable=true;renderDashboard()}")

    s.check('eight cards in order', pg.evaluate("()=>[...document.querySelectorAll('#door-grid .door-card')].map(e=>+e.dataset.door)"), list(range(9, 17)))
    s.check('working, text escaped', card(11), ['ok', '0m', 'Wally <B>9', ann, ''])
    s.check('note marker', pg.locator("[data-door='11'] .door-note").count(), 1)
    s.check('staged', card(14), ['staged', '0m', 'Wally 5610', 'No unloader', 'Staged'])
    s.check('open, unavailable, unused', (card(9), card(16), card(10)), (['open', '5m', 'Open', 'Idle 5 min', ''], ['off', '', 'Unavailable', 'Tap to reopen', ''], ['open', '', 'Open', 'Ready', '']))
    got = []
    for h, m in ((21, 9), (21, 11), (21, 26)):
        s.at(h, m, 30); pg.evaluate("()=>renderDashboard()"); got.append((card(11)[0], card(11)[4]))
    s.check('past 45 and 60 minutes, colour and words', got, [('ok', ''), ('warn', 'Over 45m'), ('crit', 'Critical')])
    s.check('idle too long', card(9), ['idle', '66m', 'Open', 'No trailer', 'Idle'])
    s.check('the window tile matches', pg.evaluate("()=>{openActiveDetails(11);const c=q=>getComputedStyle(document.querySelector(q)).backgroundColor,r=c('#detail-door-num')===c('[data-door=\"11\"] .door-head');closeModal('active-detail-modal');return r}"), True)

    G, P, O, X = 'rgb(5, 150, 105)', 'rgb(124, 58, 237)', 'rgb(234, 88, 12)', 'rgb(100, 116, 139)'
    look = pg.evaluate("""()=>[...document.querySelectorAll('.door-card')].map(c=>{const h=getComputedStyle(c.querySelector('.door-head')),open=h.backgroundColor==='rgb(255, 255, 255)';
        return [open?h.color:h.backgroundColor,open&&getComputedStyle(c).borderTopStyle==='dashed'&&parseFloat(getComputedStyle(c.querySelector('.door-text b')).fontSize)>20]})""")
    s.check('each door has its own color', [x[0] for x in look][:7], [G, P, O, P, O, O, O])
    s.check('unavailable is striped', 'gradient' in pg.evaluate("()=>getComputedStyle(document.querySelector('[data-door=\"16\"] .door-head')).backgroundImage"), True)
    s.check('only open doors are hollow with a large OPEN (11, 14 taken, 16 unavailable)', [x[1] for x in look], [True, True, False, True, True, False, True, False])
    s.check('unavailable tile is gray', pg.evaluate("()=>{setSheetDoor('detail',16);return getComputedStyle(byId('detail-door-num')).backgroundColor}"), X)
    s.check('state colors still on the ring', pg.evaluate("()=>[9,11,14].map(n=>getComputedStyle(document.querySelector(`[data-door='${n}'] .arc`)).stroke)"), ['rgb(251, 191, 36)', 'rgb(220, 38, 38)', P])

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

    # settings: only shift things under Shift Management
    where = pg.evaluate("()=>['setting-shift-start','switch-auto-shift','shift-schedule-group','switch-cpu-only','switch-en-window','restore-file-input','offline-status','sheet-passcode','team-management-list'].map(i=>byId(i).closest('.settings-section-body').id)")
    s.check('settings sections', where, ['sec-shift'] * 5 + ['sec-data', 'sec-data', 'sec-sheet', 'sec-team'])
    s.done()
