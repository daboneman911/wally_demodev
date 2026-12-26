"""CPU trailer prefix chips on the Onboard modal.

Tapping a chip fills the prefix, keeps typed digits, swaps an existing prefix,
highlights the active chip, and the ID is saved with the prefix.
"""
import os
PORT = os.environ.get('WALLY_TEST_PORT', '8899')
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 393, 'height': 852})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://localhost:{PORT}/index.html')
    pg.wait_for_selector('text=Home', timeout=10000)
    pg.evaluate("()=>{window.maybePromptStartShift=()=>{};}")
    ok = True

    door = pg.evaluate("()=>{openArrivalModal(); setType('CPU'); return currentDoor;}")
    n = pg.eval_on_selector_all('#cpu-prefix-chips .cpu-prefix-chip', 'e=>e.length')
    print(f'chips rendered: {n}'); ok &= n == 14

    pg.click('#cpu-prefix-chips [data-prefix="MTRZ"]')
    pg.type('#input-trailer-id', '561234')
    v = pg.input_value('#input-trailer-id')
    im = pg.get_attribute('#input-trailer-id', 'inputmode')
    print(f'after MTRZ + digits: {v} inputmode={im}'); ok &= v == 'MTRZ561234' and im == 'numeric'

    pg.click('#cpu-prefix-chips [data-prefix="PIFZ"]')
    v = pg.input_value('#input-trailer-id')
    sel = pg.eval_on_selector_all('.cpu-prefix-chip.selected', 'e=>e.map(x=>x.dataset.prefix)')
    print(f'swap to PIFZ: {v} selected={sel}'); ok &= v == 'PIFZ561234' and sel == ['PIFZ']

    pg.fill('#input-trailer-id', '')
    pg.type('#input-trailer-id', 'mrlz5')
    sel = pg.eval_on_selector_all('.cpu-prefix-chip.selected', 'e=>e.map(x=>x.dataset.prefix)')
    print(f'typed mrlz5 -> selected={sel}'); ok &= sel == ['MRLZ']
    pg.fill('#input-trailer-id', '')
    pg.dispatch_event('#input-trailer-id', 'input')
    im = pg.get_attribute('#input-trailer-id', 'inputmode')
    print(f'cleared -> inputmode={im}'); ok &= im is None

    pg.click('#cpu-prefix-chips [data-prefix="MEQZ"]')
    pg.type('#input-trailer-id', '260001')
    pg.click('#btn-start-unload')
    pg.wait_for_timeout(300)
    saved = pg.evaluate("(d)=>({id:doors[d].id,type:doors[d].type})", door)
    print(f'saved: {saved}'); ok &= saved == {'id': 'MEQZ260001', 'type': 'CPU'}

    pg.evaluate("()=>{openArrivalModal(); setType('CPU');}")
    sel = pg.eval_on_selector_all('.cpu-prefix-chip.selected', 'e=>e.length')
    print(f'reopened: field empty, none selected: {sel == 0}'); ok &= sel == 0

    if errs: print('page errors:', errs); ok = False
    b.close()
    print('ALL PASS' if ok else 'FAILED')
