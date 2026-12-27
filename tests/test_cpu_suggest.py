"""CPU suggestion bar under Trailer Number and Account Number.

Trailer: empty -> the 3 most used prefixes; letters -> matching prefixes;
a finished prefix or digits typed after letters -> nothing. A tap fills the
prefix, keeps digits already typed and asks for the number pad.
Account: hidden when empty; typing narrows by start, then by contains; an
exact, unextendable account hides it. Saved entries are learned
(ps9_cpu_seen) and outrank the sheet's counts.
"""
import os
PORT = os.environ.get('WALLY_TEST_PORT', '8899')
from playwright.sync_api import sync_playwright


def opts(pg, inp):
    return pg.evaluate("""(id)=>{const b=byId(id+'-suggest');
        return b&&b.classList.contains('show')?[...b.querySelectorAll('.cpu-suggest-opt')].map(x=>x.dataset.value):[];}""", inp)


with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 393, 'height': 852})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route("https://script.google.com/**", lambda r: r.abort())  # never write to the real sheet
    pg.goto(f'http://localhost:{PORT}/index.html')
    pg.wait_for_selector('text=Home', timeout=10000)
    pg.evaluate("()=>{window.maybePromptStartShift=()=>{};}")
    ok = True

    def check(label, got, want):
        global ok
        good = got == want
        ok &= good
        print(f'{label}: {got}  {"OK" if good else "FAIL (want " + str(want) + ")"}')

    door = pg.evaluate("()=>{openArrivalModal(); setType('CPU'); return currentDoor;}")
    T, A = 'input-trailer-id', 'input-account-id'
    pg.focus('#' + T)
    check('trailer empty', opts(pg, T), ['MTRZ', 'PIFZ', 'MRLZ'])
    pg.type('#' + T, 'M')
    check('trailer M', opts(pg, T), ['MTRZ', 'MRLZ', 'MEQZ'])
    pg.type('#' + T, 'L')
    check('trailer ML', opts(pg, T), ['MLNZ'])
    pg.click(f'#{T}-suggest [data-value="MLNZ"]')
    check('picked MLNZ value', pg.input_value('#' + T), 'MLNZ')
    check('inputmode', pg.get_attribute('#' + T, 'inputmode'), 'numeric')
    check('bar after full prefix', opts(pg, T), [])
    pg.type('#' + T, '901234')
    check('bar with digits', opts(pg, T), [])

    pg.fill('#' + T, '')
    pg.type('#' + T, '561234')
    check('digits first', opts(pg, T), ['MTRZ', 'PIFZ', 'MRLZ'])
    pg.click(f'#{T}-suggest [data-value="PIFZ"]')
    check('prefix prepended', pg.input_value('#' + T), 'PIFZ561234')

    pg.focus('#' + A)
    check('account empty', opts(pg, A), [])
    pg.type('#' + A, 'C')
    got = opts(pg, A)
    check('account C starts with C', len(got) == 3 and all(x.startswith('C') for x in got) and got[0] == 'CMXCA', True)
    pg.fill('#' + A, '')
    pg.type('#' + A, 'MXC')
    check('account MXC (contains)', opts(pg, A)[:1], ['CMXCA'])
    pg.fill('#' + A, '')
    pg.type('#' + A, 'MMCCA')
    check('exact account', opts(pg, A), [])
    pg.fill('#' + A, '')
    pg.type('#' + A, 'QV')
    pg.click(f'#{A}-suggest [data-value="QV2CA"]')
    check('picked account', pg.input_value('#' + A), 'QV2CA')

    # a new account and prefix, saved twice, are learned and rank first
    pg.fill('#' + A, 'ZZTOP')
    pg.fill('#' + T, 'MZZZ100001')
    pg.click('#btn-start-unload')
    pg.wait_for_timeout(200)
    saved = pg.evaluate("(d)=>({id:doors[d].id,account:doors[d].account})", door)
    check('saved', saved, {'id': 'MZZZ100001', 'account': 'ZZTOP'})
    seen = pg.evaluate("()=>JSON.parse(localStorage.getItem('ps9_cpu_seen'))")
    check('learned', seen, {'prefixes': {'MZZZ': 1}, 'accounts': {'ZZTOP': 1}})
    pg.evaluate("()=>{const s=JSON.parse(localStorage.getItem('ps9_cpu_seen'));s.accounts.ZZTOP=100;s.prefixes.MZZZ=100;localStorage.setItem('ps9_cpu_seen',JSON.stringify(s));}")
    pg.evaluate("()=>{openArrivalModal(); setType('CPU');}")
    check('reopened bar cleared', opts(pg, T), [])
    pg.focus('#' + T)
    check('learned prefix ranks first', opts(pg, T)[:1], ['MZZZ'])
    pg.focus('#' + A)
    pg.type('#' + A, 'Z')
    check('learned account', opts(pg, A), ['ZZTOP'])

    # manual add has the same bars
    pg.evaluate("()=>{closeModal('input-modal'); openManualAddModal(); if(typeof setManualType==='function')setManualType('CPU');}")
    has = pg.evaluate("()=>!!byId('manual-trailer-id-suggest')&&!!byId('manual-account-id-suggest')")
    check('manual add bars present', has, True)

    if errs: print('page errors:', errs); ok = False
    b.close()
    print('ALL PASS' if ok else 'FAILED')
