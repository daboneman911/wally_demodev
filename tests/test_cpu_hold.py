"""Tap the Start button, or the live hours meter, for options including CPU Only Mode;
press and hold to switch the mode directly.

A tap opens the sheet, a hold never does, and sliding away or a
cancelled touch (scroll) does nothing.
"""
import os
from _boot import boot
from playwright.sync_api import sync_playwright

SHOTS = os.environ.get('WALLY_SHOTS')
STATE = """()=>({on:config.cpuOnly,sw:byId('switch-cpu-only').classList.contains('checked'),
    saved:!!JSON.parse(localStorage.getItem('ps9_preferences')||'{}').cpuOnly,
    tag:[...document.querySelectorAll('.cpu-only-tag')].some(e=>e.getClientRects().length>0)})"""
OPEN = "()=>[...document.querySelectorAll('.modal-overlay')].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.id)"
ON = {'on': True, 'sw': True, 'saved': True, 'tag': True}
OFF = {'on': False, 'sw': False, 'saved': False, 'tag': False}

with sync_playwright() as p:
    b, pg, errs = boot(p)
    ok = True
    asked = []   # the sheet carries the warning, so no browser confirm()
    pg.on('dialog', lambda d: (asked.append(d.message), d.dismiss()))

    def check(name, state, modals):
        global ok
        s, m = pg.evaluate(STATE), pg.evaluate(OPEN)
        good = s == state and m == modals and not asked
        ok &= good
        print(f'{name}: {good}  {s} open={m}')

    def press(sel, ms, slide=0):
        r = pg.locator(sel).bounding_box()
        x, y = r['x'] + r['width'] / 2, r['y'] + r['height'] / 2
        pg.mouse.move(x, y); pg.mouse.down()
        if slide: pg.mouse.move(x + slide, y)
        pg.wait_for_timeout(ms); pg.mouse.up(); pg.wait_for_timeout(100)

    pg.evaluate("()=>{shiftState='idle';updateNameplate();}")
    check('start: off', OFF, [])
    press('#btn-shift-action', 900)
    check('hold Start: on', ON, [])
    toast = pg.inner_text('#cpu-mode-toast')
    ok &= toast == 'CPU Only Mode on'; print('toast:', toast)
    if SHOTS: pg.wait_for_timeout(300); pg.screenshot(path=f'{SHOTS}/idle.png')

    press('#btn-shift-action', 50)   # straight after a hold, a tap still works
    check('tap Start: options', ON, ['shift-menu-modal'])
    BTNS = "()=>[...document.querySelectorAll('#shift-menu-modal .btn-primary')].filter(e=>e.getClientRects().length).map(e=>e.textContent.trim())"
    btns = pg.evaluate(BTNS); good = btns == ['Start Shift'] and 'clears all logs' in pg.inner_text('#shift-menu-sub')
    ok &= good; print(f'idle options: {good}  {btns}')
    if SHOTS: pg.wait_for_timeout(300); pg.screenshot(path=f'{SHOTS}/menu_idle.png')
    pg.click('#shift-menu-cpu'); check('sheet switch: off, sheet stays', OFF, ['shift-menu-modal'])
    pg.click('#shift-menu-cpu'); check('sheet switch: on', ON, ['shift-menu-modal'])
    pg.click('#shift-menu-modal .modal-close-btn')

    press('#btn-shift-action', 900, slide=120)
    check('slide off: unchanged', ON, [])

    r = pg.locator('#btn-shift-action').bounding_box()
    pg.mouse.move(r['x'] + 20, r['y'] + 20); pg.mouse.down()
    pg.evaluate("()=>window.dispatchEvent(new PointerEvent('pointercancel'))")
    pg.wait_for_timeout(800)
    check('scroll cancels: unchanged', ON, [])
    pg.evaluate("()=>window.dispatchEvent(new PointerEvent('pointerup'))")
    pg.mouse.move(2, 2); pg.mouse.up()

    pg.reload(); pg.wait_for_selector('text=Home', timeout=10000)
    pg.wait_for_function("()=>byId('switch-cpu-only').classList.contains('checked')", timeout=3000)
    check('after reload: still on', ON, [])

    # a trailer onboard is still asked about; none starts straight away
    pg.evaluate("()=>{doors[9].status='active';doors[9].type='CPU';doors[9].id='X1';doors[9].start=Date.now();}")
    press('#btn-shift-action', 50); pg.click('#shift-menu-start')
    check('trailer onboard: asked', ON, ['start-shift-bays-modal'])
    pg.click('#start-shift-bays-modal .modal-close-btn')
    pg.evaluate("()=>{doors[9].status='empty';}")
    press('#btn-shift-action', 50); pg.click('#shift-menu-start'); pg.wait_for_timeout(300)
    check('Start Shift: started', ON, [])
    live = pg.evaluate("()=>shiftState"); ok &= live == 'live'; print('state:', live)
    if SHOTS: pg.wait_for_timeout(300); pg.screenshot(path=f'{SHOTS}/live.png')
    press('#nameplate-hours', 900)
    check('hold meter: off', OFF, [])
    press('#nameplate-hours', 50)
    check('tap meter: menu', OFF, ['shift-menu-modal'])
    btns = pg.evaluate(BTNS); good = btns == ['Update Volume', 'View Breakdown', 'End Shift']
    ok &= good; print(f'live options: {good}  {btns}')
    if SHOTS: pg.wait_for_timeout(300); pg.screenshot(path=f'{SHOTS}/menu_live.png')
    pg.evaluate("()=>closeModal('shift-menu-modal')")

    pg.evaluate("()=>toggleSwitch('cpu-only')")
    check('Settings switch shows the tag', ON, [])

    if errs: print('page errors:', errs); ok = False
    b.close()
    print('ALL PASS' if ok else 'FAILED')
