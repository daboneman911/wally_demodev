"""CPU Only Mode: onboarding opens on CPU with the Wally option hidden.

Off by default; turning it on persists across a reload; onboarding still
saves a normal CPU record; turning it off brings the picker back on Wally.
"""
import os
PORT = os.environ.get('WALLY_TEST_PORT', '8899')
from playwright.sync_api import sync_playwright


def modal_state(pg):
    return pg.evaluate("""()=>({type:currentType,
        picker:getComputedStyle(byId('onboard-type-selector')).display!=='none',
        cpuForm:getComputedStyle(byId('cpu-inputs')).display!=='none'})""")


with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 393, 'height': 852})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    url = f'http://localhost:{PORT}/index.html'
    pg.route("https://script.google.com/**", lambda r: r.abort())  # never write to the real sheet
    pg.goto(url)
    pg.wait_for_selector('text=Home', timeout=10000)
    ok = True

    pg.evaluate("()=>{openArrivalModal();}")
    s = modal_state(pg)
    print(f'default: {s}'); ok &= s == {'type': 'Wally', 'picker': True, 'cpuForm': False}
    pg.evaluate("()=>closeModal('input-modal')")

    pg.evaluate("()=>toggleSwitch('cpu-only')")
    pg.reload(); pg.wait_for_selector('text=Home', timeout=10000)
    pg.wait_for_function("()=>byId('switch-cpu-only').classList.contains('checked')", timeout=3000)
    on = pg.evaluate("()=>({cfg:config.cpuOnly,sw:byId('switch-cpu-only').classList.contains('checked')})")
    print(f'after reload: {on}'); ok &= on == {'cfg': True, 'sw': True}

    pg.evaluate("()=>{window.maybePromptStartShift=()=>{};openArrivalModal();}")
    door = pg.evaluate("()=>currentDoor")
    s = modal_state(pg)
    print(f'cpu only: {s}'); ok &= s == {'type': 'CPU', 'picker': False, 'cpuForm': True}
    try:
        pg.wait_for_function("()=>document.activeElement&&document.activeElement.id==='input-trailer-id'", timeout=3000)
    except Exception:
        pass
    foc = pg.evaluate("()=>document.activeElement&&document.activeElement.id")
    print(f'focused: {foc}'); ok &= foc == 'input-trailer-id'

    pg.type('#input-trailer-id', 'MTRZ561234')
    pg.click('#btn-start-unload')
    pg.wait_for_timeout(300)
    saved = pg.evaluate("(d)=>({id:doors[d].id,type:doors[d].type,status:doors[d].status})", door)
    print(f'saved: {saved}'); ok &= saved == {'id': 'MTRZ561234', 'type': 'CPU', 'status': 'active'}

    pg.evaluate("()=>toggleSwitch('cpu-only')")
    pg.evaluate("()=>{openArrivalModal();}")
    s = modal_state(pg)
    print(f'turned off: {s}'); ok &= s == {'type': 'Wally', 'picker': True, 'cpuForm': False}

    if errs: print('page errors:', errs); ok = False
    b.close()
    print('ALL PASS' if ok else 'FAILED')
