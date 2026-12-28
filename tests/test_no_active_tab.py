"""The Active tab is gone and the dashboard still covers everything it did.

Five tabs, no Active panel or badge; switchTab without a button highlights the
right tab; a staged and an active door show on the dashboard; through the
dashboard's door detail you can assign, note, edit and finish; every tab
opens; no page errors throughout (including the 15 s refresh tick).
"""
import os
PORT = os.environ.get('WALLY_TEST_PORT', '8899')
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 393, 'height': 852})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
    pg.route("https://script.google.com/**", lambda r: r.abort())  # never write to the real sheet
    pg.goto(f'http://localhost:{PORT}/index.html')
    pg.wait_for_selector('text=Home', timeout=10000)
    pg.evaluate("()=>{window.maybePromptStartShift=()=>{};config.shareOnComplete=false;navigator.share=undefined;}")
    ok = True

    def check(label, got, want):
        global ok
        good = got == want
        ok &= good
        print(f'{label}: {got}  {"OK" if good else "FAIL (want " + repr(want) + ")"}')

    gone = pg.evaluate("""()=>({tabs:document.querySelectorAll('.tab-btn').length,
        panel:!!byId('tab-active'), btn:!!byId('tab-btn-active'), badge:!!byId('badge-active'),
        fnRender:typeof renderActiveTab, fnBadges:typeof updateTabBadges})""")
    check('active tab removed', gone, {'tabs': 5, 'panel': False, 'btn': False, 'badge': False,
                                      'fnRender': 'undefined', 'fnBadges': 'undefined'})

    for t in ['logs', 'hours', 'tools', 'settings', 'dashboard']:
        sel = pg.evaluate("(t)=>{switchTab(t);const a=document.querySelector('.tab-btn.active');return a&&a.getAttribute('aria-controls');}", t)
        check(f'switchTab({t}) highlights', sel, f'tab-{t}')

    # one staged Wally, one active CPU, straight through onboarding
    pg.evaluate("""()=>{const name=teamNames[0];
        openArrivalModal(9); byId('input-wally-id').value='5589'; confirmArrival(true);
        openArrivalModal(10); setType('CPU'); byId('input-trailer-id').value='MTRZ561234';
        byId('input-account-id').value='MMCCA'; const s=byId('select-unloader');
        s.value=name; confirmArrival(false); return name;}""")
    pg.wait_for_timeout(300)
    st = pg.evaluate("()=>[doors[9].status,doors[10].status]")
    check('door statuses', st, ['staged', 'active'])
    circles = pg.evaluate("""()=>[9,10].map(n=>{const c=document.querySelector(`#door-grid [data-door="${n}"]`);
        return c?[c.classList.contains('st-staged'),c.querySelector('.door-head').innerText.replace(/\\s+/g,' ').trim()]:null})""")
    check('dashboard circles (staged?, label)', circles, [[True, 'DOOR 9 W'], [False, 'DOOR 10 CPU']])
    pg.click('#door-grid [data-door="10"]')
    pg.wait_for_timeout(200)
    det = pg.evaluate("()=>[byId('detail-door-num').innerText,byId('detail-id').innerText]")
    check('tap shows the trailer', det, ['10', 'MTRZ561234'])
    pg.evaluate("()=>closeModal('active-detail-modal')")

    # assign the staged door via the dashboard detail -> Edit
    name = pg.evaluate("()=>teamNames[1]")
    pg.evaluate("()=>{openActiveDetails(9); openEditActiveModalFromDetail();}")
    pg.select_option('#edit-active-unloader', name)
    pg.evaluate("()=>saveActiveEdit()")
    pg.wait_for_timeout(300)
    st = pg.evaluate("()=>({s:doors[9].status,u:doors[9].unloader})")
    check('assigned from dashboard', st, {'s': 'active', 'u': name})

    # note from the detail modal
    pg.evaluate("()=>{openActiveDetails(9); openEditNoteFromActive();}")
    pg.wait_for_timeout(200)
    note_open = pg.evaluate("()=>getComputedStyle(byId('note-modal')).display!=='none'")
    check('note opens from detail', note_open, True)
    pg.fill('#note-text', 'heavy') if pg.query_selector('#note-text') else None
    pg.evaluate("()=>{if(typeof saveNote==='function')saveNote(); else closeModal('note-modal');}")

    # finish both from the detail modal
    before = pg.evaluate("()=>historyLog.length")
    pg.evaluate("()=>{attributionConfig.enabled=false; openActiveDetails(9); confirmCompleteDoor();}")
    pg.wait_for_timeout(300)
    pg.evaluate("()=>{openActiveDetails(10); confirmCompleteDoor();}")
    pg.wait_for_timeout(300)
    done = pg.evaluate("()=>({h:historyLog.length,d9:doors[9].status,d10:doors[10].status})")
    check('finished from dashboard', done, {'h': before + 2, 'd9': 'empty', 'd10': 'empty'})

    # dashboard refresh tick runs clean
    pg.evaluate("()=>startDashboardRefresh()")
    pg.wait_for_timeout(15500)

    if errs: print('page errors:', errs); ok = False
    else: print('no page errors')
    b.close()
    print('ALL PASS' if ok else 'FAILED')
