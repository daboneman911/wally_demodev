"""Press and hold the Start button, or the live hours meter, to switch CPU Only Mode.

A tap still opens its usual sheet, a hold never does, and sliding away or a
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
    asked = []   # Start Shift asks with a browser confirm()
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
    good = len(asked) == 1 and asked[0].startswith('Start a new shift?')
    ok &= good; print(f'tap Start still asks to start: {good}  {asked}')
    asked.clear()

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

    pg.evaluate("()=>{confirmStartShift(false);}"); pg.wait_for_timeout(300)
    if SHOTS: pg.wait_for_timeout(300); pg.screenshot(path=f'{SHOTS}/live.png')
    press('#nameplate-hours', 900)
    check('hold meter: off', OFF, [])
    press('#nameplate-hours', 50)
    check('tap meter: menu', OFF, ['shift-menu-modal'])
    pg.evaluate("()=>closeModal('shift-menu-modal')")

    pg.evaluate("()=>toggleSwitch('cpu-only')")
    check('Settings switch shows the tag', ON, [])

    if errs: print('page errors:', errs); ok = False
    b.close()
    print('ALL PASS' if ok else 'FAILED')
