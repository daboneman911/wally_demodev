"""Demo mode is gone and nothing else depended on it.

No demo controls, banner or functions; a phone stored in the old 'demo'
shift state boots as idle; a normal shift starts, completes a door (with a
Revert button on the fresh log) and ends with no page errors.
"""
import os
PORT = os.environ.get('WALLY_TEST_PORT', '8899')
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 393, 'height': 852})
    ctx.add_init_script("if(!sessionStorage.getItem('seeded')){localStorage.setItem('ps9_shift_state','demo');sessionStorage.setItem('seeded','1');}")
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
    pg.route("https://script.google.com/**", lambda r: r.abort())  # never write to the real sheet
    pg.goto(f'http://localhost:{PORT}/index.html')
    pg.wait_for_selector('text=Home', timeout=10000)
    ok = True

    def check(label, got, want):
        global ok
        good = got == want
        ok &= good
        print(f'{label}: {got}  {"OK" if good else "FAIL (want " + repr(want) + ")"}')

    gone = pg.evaluate("""()=>({sec:!!byId('sec-demo'), banner:!!byId('demo-banner'), sw:!!byId('switch-demo-mode'),
        fns:['startDemoShift','randomArrival','updateDemoBanner','stepDoor','setDemoType','startDemo'].filter(f=>typeof window[f]==='function'),
        demoActive:typeof demoActive, cfg:Object.keys(config).filter(k=>['replenish','noWebhook','autoComplete','simulateWindow','doorCount','demoType'].includes(k)),
        settingsText:/demo/i.test(byId('tab-settings').innerText.replace(/Changelog[\\s\\S]*/,''))})""")
    check('demo removed', gone, {'sec': False, 'banner': False, 'sw': False, 'fns': [], 'demoActive': 'undefined', 'cfg': [], 'settingsText': False})
    check('stored demo state boots idle', pg.evaluate("()=>shiftState"), 'idle')

    pg.evaluate("()=>{window.confirm=()=>true;config.shareOnComplete=false;navigator.share=undefined;confirmStartShift(false);}")
    pg.wait_for_timeout(300)
    check('shift live', pg.evaluate("()=>shiftState"), 'live')
    pg.evaluate("""()=>{openArrivalModal(9);byId('input-wally-id').value='5589';
        byId('select-unloader').value=teamNames[0];byId('input-onboard-time').value='';confirmArrival(false);}""")
    pg.wait_for_timeout(200)
    pg.evaluate("()=>{attributionConfig.enabled=false;openActiveDetails(9);confirmCompleteDoor();}")
    pg.wait_for_timeout(400)
    done = pg.evaluate("()=>({door:doors[9].status,log:historyLog[0]&&historyLog[0].id,status:historyLog[0]&&historyLog[0].status})")
    check('door completed', done, {'door': 'empty', 'log': '5589', 'status': 'completed'})
    pg.evaluate("()=>switchTab('logs')")
    pg.wait_for_timeout(300)
    check('revert offered on fresh log', pg.evaluate("()=>/revertLog\\(/.test(byId('logs-list').innerHTML)"), True)
    q = pg.evaluate("()=>{const q=JSON.parse(localStorage.getItem('ps9_webhook_queue')||'[]');return q.length+(window.__sent||0)}")
    print(f'webhook payloads queued or sent: {q}')

    pg.evaluate("()=>confirmEndShift(false)")
    pg.wait_for_timeout(300)
    check('shift ended', pg.evaluate("()=>shiftState"), 'idle')

    if errs: print('page errors:', errs); ok = False
    else: print('no page errors')
    b.close()
    print('ALL PASS' if ok else 'FAILED')
