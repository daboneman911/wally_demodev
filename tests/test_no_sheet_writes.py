"""Tests can never write to the real sheet.

With no route() blocking, a completed door and a NEW_SHIFT still produce no
request to script.google.com: the automation guard in js/core.js fails the
send like a lost signal and the records stay queued.
"""
import os
PORT = os.environ.get('WALLY_TEST_PORT', '8899')
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 393, 'height': 852})
    hits = []
    pg.on('request', lambda r: hits.append(r.url) if 'script.google' in r.url else None)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://localhost:{PORT}/index.html')
    pg.wait_for_selector('text=Home', timeout=10000)
    pg.evaluate("""()=>{window.maybePromptStartShift=()=>{};config.shareOnComplete=false;navigator.share=undefined;
        openArrivalModal(9);byId('input-wally-id').value='1111';byId('select-unloader').value=teamNames[0];confirmArrival(false);
        openActiveDetails(9);confirmCompleteDoor();
        attemptWebhook({dataType:'NEW_SHIFT',dateKey:'2000-01-01',shiftStart:'20:00'});}""")
    pg.wait_for_timeout(1500)
    queued = pg.evaluate("()=>JSON.parse(localStorage.getItem('ps9_webhook_queue')||'[]').length")
    ok = not hits and queued >= 2 and not errs
    print(f'requests to the sheet: {len(hits)}  records kept queued: {queued}  page errors: {errs}')
    b.close()
    print('ALL PASS' if ok else 'FAILED')
