"""Dashboard View: default is untouched, Night Shift is centred, shows every door, and is remembered."""
from playwright.sync_api import sync_playwright
from _shift import Shift

with sync_playwright() as p:
    s = Shift(p); pg = s.pg
    ann, bob = pg.evaluate("()=>teamNames.slice(0,2)")
    vis = lambda sel: pg.is_visible(sel)
    door = lambda n: pg.evaluate("n=>{const b=document.querySelector(`.night-door[data-door='${n}']`);return [b.className.split(' ')[1],b.querySelector('em').textContent,b.querySelector('.night-l1').textContent,b.querySelector('.night-l2').textContent]}", n)
    s.check('starts on the default view', (vis('#open-bays-grid'), vis('#night-doors'), pg.evaluate("()=>config.view")), (True, False, 'default'))

    s.at(20, 5); s.onboard(9, '101', ann); s.at(20, 20); s.finish(9)
    s.at(20, 25); s.onboard(11, '<b>9', ann); s.onboard(14, '5610', '', True)
    pg.evaluate("()=>{wallyNotes['<B>9']=[{tags:[{value:'TIRES',type:'predefined'}],text:'',timestamp:1}];doors[16].unavailable=true}")

    pg.evaluate("()=>{switchTab('settings');byId('view-night').scrollIntoView=()=>{}}")
    if not vis('#view-night'): pg.evaluate("()=>{for(let e=byId('view-night');e;e=e.parentElement)if(e.id&&byId('caret-'+e.id)){toggleSection(e.id);break}}")
    look = lambda i: pg.evaluate("i=>{const c=getComputedStyle(byId(i));return c.color!==c.backgroundColor}", i)
    pg.click('#view-night')
    s.check('picker shows the choice, readable', (pg.get_attribute('#view-night', 'aria-pressed'), pg.get_attribute('#view-default', 'aria-pressed'), look('view-night'), look('view-default')), ('true', 'false', True, True))
    pg.click('#tab-btn-dashboard')
    s.check('night replaces the two grids', (vis('#open-bays-grid'), vis('#active-trailers-grid'), pg.locator('.night-door').count()), (False, False, 8))

    s.check('working door, text escaped', door(11), ['ok', '0m', '<B>9', ann])
    s.check('note marker', pg.locator(".night-door[data-door='11'] .night-note").count(), 1)
    s.check('staged', door(14), ['staged', '0m', '5610', 'Staged'])
    s.check('idle, unavailable, never used', (door(9), door(16), door(10)), (['open', '5m', 'Open', 'Idle'], ['off', 'off', 'Closed', 'Unavailable'], ['open', 'open', 'Open', 'Ready']))
    got = []
    for h, m in ((21, 9), (21, 11), (21, 26)):
        s.at(h, m); pg.evaluate("()=>renderDashboard()"); got.append(door(11)[0])
    s.check('green, orange past 45, red past 60, same as default', (got, pg.evaluate("()=>document.querySelector('#active-trailers-grid .bay-11').classList.contains('status-crit')")), (['ok', 'warn', 'crit'], True))
    s.check('idle too long', door(9), ['idle', '66m', 'Open', 'Idle too long'])

    MID = "l=>l.map(q=>{const r=document.querySelector(q).getBoundingClientRect();return Math.abs(r.left+r.width/2-innerWidth/2)<1.5})"
    s.check('title, signature and meter centered', pg.evaluate(MID, ['.nameplate-title', '#nameplate-sub', '#nameplate-hours']), [True] * 3)
    s.check('signature', 'by Fitz Joseph' in pg.inner_text('#nameplate-sub'), True)
    s.check('totals all there', pg.evaluate("()=>['stat-total-wally','stat-total-cpu','stat-hour-wally','stat-last-wally','stat-total-overall'].every(i=>{const r=byId(i).getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return e&&byId(i).closest('.stat-card').contains(e)})"), True)
    s.check('nothing runs off the side', pg.evaluate("()=>{const t=byId('tab-dashboard');return t.scrollWidth<=t.clientWidth}"), True)

    pg.click(".night-door[data-door='10']"); s.check('open door onboards', pg.inner_text('#modal-door-num'), '10'); pg.click('#input-modal .modal-close-btn')
    pg.click(".night-door[data-door='11']"); s.check('busy door opens details', pg.inner_text('#detail-id'), '<B>9'); pg.click('#active-detail-modal .modal-close-btn')
    pg.click('#nameplate-hours'); s.check('meter opens shift options', vis('#shift-menu-modal'), True); pg.click('#shift-menu-modal .modal-close-btn')

    pg.reload(); pg.wait_for_selector('#tab-btn-dashboard'); pg.wait_for_function("()=>document.querySelectorAll('.night-door').length===8")
    s.check('remembered after reopening', pg.evaluate("()=>[config.view,document.body.classList.contains('view-night')]"), ['night', True])
    pg.evaluate("()=>{shiftState='idle';updateNameplate()}")
    s.check('Start button centered', (vis('#btn-shift-action'), pg.evaluate(MID, ['#btn-shift-action'])), (True, [True]))
    pg.evaluate("()=>setDashboardView('default')")
    s.check('back to default', (vis('#open-bays-grid'), vis('#night-doors'), pg.evaluate("()=>document.body.classList.contains('view-night')")), (True, False, False))
    s.done()
