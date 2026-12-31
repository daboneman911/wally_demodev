"""The options button on a door: right rows per door, notes, history, unavailable, edit and move."""
from playwright.sync_api import sync_playwright
from _shift import Shift

with sync_playwright() as p:
    s = Shift(p); pg = s.pg
    pg.evaluate("()=>{config.shareOnComplete=false}")
    ann = pg.evaluate("()=>teamNames[0]")
    rows = lambda: pg.evaluate("()=>[...document.querySelectorAll('#door-options-list .opt-row')].filter(e=>e.getClientRects().length).map(e=>e.id.slice(4))")
    shown = lambda i: pg.is_visible('#' + i)
    s.at(20, 5); s.onboard(12, '101', ann); s.at(20, 40); s.finish(12); s.at(20, 54)
    pg.evaluate("()=>{wallyNotes['5589']=[{tags:[{value:'TIRES',type:'predefined'}],text:'<b>loose</b>',timestamp:1}];renderDashboard()}")

    # open door
    pg.click('#door-grid [data-door=\"12\"]')
    s.check('header', (pg.inner_text('#modal-door-num'), pg.inner_text('#modal-door-sub')), ('12', 'Open \u00b7 idle 14m'))
    order = pg.evaluate("()=>['input-wally-id','select-unloader','input-onboard-time','btn-start-unload','btn-stage'].map(i=>byId(i).getBoundingClientRect()).every((r,i,a)=>!i||r.top>a[i-1].top||r.left>a[i-1].left)")
    s.check('number, unloader, time, Start, Stage', order, True)
    s.check('fits with no scrolling', pg.evaluate("()=>{const m=document.querySelector('#input-modal .modal-sheet');return m.scrollHeight<=m.clientHeight&&m.scrollWidth<=m.clientWidth}"), True)
    s.check('no notes on the main view', shown('onboard-tag-chips'), False)
    pg.fill('#input-wally-id', '5589')
    s.check('on file line, text escaped', pg.inner_text('#onboarding-note-preview').strip(), 'On file: TIRES \u00b7 <b>loose</b>')
    pg.click('#input-modal .sheet-opts-btn')
    s.check('open door rows', rows(), ['notes', 'history', 'unavailable'])
    s.check('history count', pg.inner_text('#opt-history-sub'), '1 trailer tonight')

    pg.click('#opt-notes'); pg.click('#onboard-tag-chips >> text=GAYLORDS'); pg.fill('#onboard-note-text', 'Back half')
    pg.click('#onboard-notes-modal >> text=Done')
    s.check('picked notes show on main', 'New note: GAYLORDS \u00b7 Back half' in pg.inner_text('#onboarding-note-preview'), True)
    s.check('badge', pg.inner_text('#onboard-note-badge'), '2')
    pg.click('#input-modal .sheet-opts-btn'); pg.click('#opt-history')
    s.check('history list', pg.inner_text('#door-history-list').split('\n')[0], 'Wally 101')
    pg.click('#door-history-modal .modal-close-btn')
    s.check('back on the form, number kept', pg.input_value('#input-wally-id'), '5589')
    pg.click('#opt-cpu')
    s.check('CPU: cargo shown, badge and note line gone', (shown('cpu-cargo'), shown('onboard-note-badge'), shown('onboarding-note-preview')), (True, False, False))
    pg.click('#input-modal .sheet-opts-btn'); s.check('CPU rows', rows(), ['history', 'unavailable'])
    pg.click('#door-options-modal >> text=Done'); pg.click('#opt-wally')
    pg.fill('#input-onboard-time', ''); pg.select_option('#select-unloader', ann); pg.click('#btn-start-unload')
    s.check('notes saved on start', pg.evaluate("()=>[doors[12].id,noteSummary(getNoteObj('5589'))]"), ['5589', 'GAYLORDS \u00b7 Back half'])

    # door in use
    pg.click('#door-grid [data-door=\"12\"]')
    s.check('active header', (pg.inner_text('#detail-door-title'), pg.inner_text('#detail-door-sub')), ('Unloading', 'Wally 5589 \u00b7 0m'))
    pg.click('#active-detail-modal .sheet-opts-btn')
    s.check('active rows', rows(), ['notes', 'edit', 'move', 'helpers', 'history'])
    pg.click('#opt-notes'); pg.fill('#note-text', 'All loose'); pg.click('#note-modal >> text=Save')
    s.check('note saved, back on the door', (pg.evaluate("()=>getNoteObj('5589').text"), shown('active-detail-modal')), ('All loose', True))
    pg.click('#active-detail-modal .sheet-opts-btn'); pg.click('#opt-edit')
    s.check('edit opens', (shown('edit-active-modal'), shown('edit-active-account-row')), (True, False))
    pg.select_option('#edit-active-door-select', '13'); pg.click('#edit-active-modal >> text=Save Changes')
    s.check('moved to 13', pg.evaluate("()=>[doors[12].status,doors[13].id]"), ['empty', '5589'])
    pg.click('#door-grid [data-door=\"13\"]'); pg.click('#active-detail-modal .sheet-opts-btn'); pg.click('#opt-move')
    s.check('move opens', shown('move-menu-modal'), True); pg.click('#move-menu-modal .modal-close-btn')

    # unavailable, and back
    pg.click('#door-grid [data-door=\"16\"]'); pg.click('#input-modal .sheet-opts-btn'); pg.click('#opt-unavailable')
    s.check('unavailable', pg.evaluate("()=>doors[16].unavailable"), True)
    pg.click('#door-grid [data-door=\"16\"]')
    s.check('form replaced', (shown('onboard-form-container'), shown('btn-toggle-availability'), pg.inner_text('#modal-door-sub')), (False, True, 'Unavailable'))
    pg.click('#btn-toggle-availability')
    s.check('available again', pg.evaluate("()=>doors[16].unavailable"), False)

    # finishing a CPU: one replacement at a time, and it can be switched off
    pg.evaluate("()=>{openArrivalModal(10);setType('CPU');byId('input-trailer-id').value='MTRZ1';confirmArrival(false);openActiveDetails(10)}")
    st = lambda: pg.evaluate("()=>[byId('chk-replace-cpu').checked,byId('chk-replace-wally').checked]")
    got = []
    for c in ('cpu', 'wally', 'wally'): pg.click(f'#chk-replace-{c}'); got.append(st())
    s.check('replacement switches', got, [[True, False], [False, True], [False, False]])

    # New Note, closed and reopened, keeps a single number field
    pg.evaluate("()=>{closeModal('active-detail-modal');for(let i=0;i<2;i++){openNoteModal('','manager');closeModal('note-modal')}}")
    s.check('one number field', pg.evaluate("()=>document.querySelectorAll('#note-new-id-input').length"), 1)
    s.check('no pop-ups', pg.evaluate("()=>alerts"), [])
    s.done()
