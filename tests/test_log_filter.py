"""Log filters: the highlight follows every tap and the list matches it."""
from playwright.sync_api import sync_playwright
from _shift import Shift

with sync_playwright() as p:
    s = Shift(p); pg = s.pg
    ann, bob = pg.evaluate("()=>teamNames.slice(0,2)")
    for i, (door, wid, unl) in enumerate([(9, '101', ann), (12, '102', bob), (12, '103', ann)]):
        s.at(20, 5 + i * 10); s.onboard(door, wid, unl); s.at(20, 12 + i * 10); s.finish(door)
    pg.evaluate("()=>{const l=historyLog.find(l=>l.id==='103');l.type='CPU';l.unloader='Old Hand'}")
    pg.click('#tab-btn-logs')
    CARDS = "()=>[...document.querySelectorAll('#logs-list .log-card .log-title')].map(e=>e.childNodes[0].textContent).sort()"
    on = lambda sel: pg.evaluate("s=>[...document.querySelectorAll(s+' .active')].map(e=>e.textContent)", sel)
    btn = lambda: pg.inner_text('#filter-apply-btn')

    s.check('starts on All', (on('#log-door-chips'), pg.evaluate(CARDS)), (['All'], ['101', '102', '103']))
    for d, want in ((12, ['102', '103']), (9, ['101']), (16, [])):
        pg.click(f'#log-door-chips >> text="{d}"')
        s.check(f'door {d} button', (on('#log-door-chips'), pg.evaluate(CARDS)), ([str(d)], want))
    s.check('filter bar names it', pg.inner_text('#filter-text-display'), 'Door 16')
    pg.click('#log-door-chips >> text="16"')
    s.check('same door again goes back to all', (on('#log-door-chips'), len(pg.evaluate(CARDS))), (['All'], 3))

    # the window: every tap moves the highlight and the count; nothing applies until Show
    pg.click('#log-filter-btn')
    seen = []
    for d in (9, 12, 13):
        pg.click(f'#filter-grid >> text="{d}"'); seen.append((on('#filter-grid'), btn()))
    s.check('window highlight and count', seen, [(['9'], 'Show 1 Log'), (['12'], 'Show 2 Logs'), (['13'], 'No Logs Match')])
    s.check('list untouched so far', len(pg.evaluate(CARDS)), 3)
    pg.click('#filter-grid >> text="12"'); pg.click('#filter-type-grid >> text="CPU"')
    pg.click('#filter-apply-btn')
    s.check('applied', (pg.evaluate(CARDS), on('#log-door-chips'), pg.inner_text('#filter-text-display')), (['103'], ['12'], 'Door 12 + CPU'))
    s.check('filter button lit', pg.evaluate("()=>byId('log-filter-btn').classList.contains('active')"), True)
    pg.click('#log-filter-btn')
    s.check('window reopens on it', (on('#filter-grid'), on('#filter-type-grid')), (['12'], ['CPU']))
    pg.click('#filter-grid >> text="9"'); pg.click('#filter-modal .modal-close-btn')
    s.check('closing changes nothing', pg.evaluate(CARDS), ['103'])

    # a door's own logs must not inherit that CPU filter
    pg.evaluate("()=>viewDoorLogs(12)")
    s.check('door logs start clean', pg.evaluate(CARDS), ['102', '103'])
    pg.click('#log-filter-btn'); pg.click('#filter-modal >> text=Clear Filters')
    pg.select_option('#filter-unloader-select', 'Old Hand'); pg.click('#filter-apply-btn')
    s.check('someone not on the team', pg.evaluate(CARDS), ['103'])
    pg.click('.filter-clear')
    s.check('Clear', (len(pg.evaluate(CARDS)), pg.is_visible('#active-filter-display')), (3, False))
    pg.evaluate("()=>viewStatLogs('Hour-0')")
    s.check('hour tile is named', pg.inner_text('#filter-text-display'), 'Wally + This hour')
    pg.fill('#log-search', '103'); pg.wait_for_function("()=>activeLogFilter.search==='103'")
    s.done()
