"""Searching the Google Sheet from Logs, and the lookup in apps-script/Code.gs (run in Node on a mock sheet)."""
import json, os, subprocess
from playwright.sync_api import sync_playwright
from _shift import Shift

CODE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'apps-script', 'Code.gs')
NODE = r"""
const fs=require('fs');let props={},cache={},writes=0,locks=0;
const pad=r=>r.concat(Array(21).fill('')).slice(0,21);
const R=(d,door,t,id,acc,u,st='completed')=>{const r=pad([d,door,t,id,acc,u,'21:10','21:52']);r[13]=st;r[20]=38;return r};
let rows=[R('2026-11-20',9,'Wally',5589,'','Lorena'),pad(['2026-11-20','-','NEW SHIFT','5589']),R(new Date(2026,10,21),10,'CPU','MTRZ1','QV2','Matt'),R('2026-11-22',12,'Wally','5589','','Tre','incomplete')];
const sheet={getLastRow:()=>rows.length+1,getRange:(r,c,n,w)=>({getValues:()=>rows.slice(r-2,r-2+n),setValues:()=>{writes++},getValue:()=>'Date'}),appendRow:()=>{writes++},insertRowBefore:()=>{writes++}};
global.SpreadsheetApp={getActiveSpreadsheet:()=>({getSheetByName:()=>sheet,insertSheet:()=>{writes++;return sheet}})};
global.PropertiesService={getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:()=>{}})};
global.CacheService={getScriptCache:()=>({get:k=>cache[k]||null,put:(k,v)=>{cache[k]=v}})};
global.LockService={getScriptLock:()=>({waitLock:()=>{locks++},releaseLock:()=>{}})};
global.Logger={log:()=>{}};global.ContentService={MimeType:{JSON:1},createTextOutput:t=>({setMimeType:()=>t})};
const load=src=>new Function(src+';return doPost')();
const post=load(fs.readFileSync(process.argv[1],'utf8')),ask=(q,p,f=post)=>JSON.parse(f({postData:{contents:'LOOKUP'+JSON.stringify({q,passcode:p})}}));
const out={};out.unset=ask('5589','').code;props.LOOKUP_PASSCODE='12345';out.short=ask('5589','12345').code;props.LOOKUP_PASSCODE='secret99';
out.wrong=ask('5589','nope').code;out.found=ask('5589','secret99');out.name=ask('matt','secret99').rows;out.one=ask('5','secret99').total;
out.locks=locks;out.writes=writes;for(let i=0;i<9;i++)ask('5589','x');out.locked=ask('5589','secret99').code;cache={};
rows=Array.from({length:80},(_,i)=>R('2026-11-22',9,'Wally','77'+i,'','Tre'));const m=ask('77','secret99');out.many=[m.total,m.rows.length,m.rows[0].id];
// the script before v6.20 must refuse a lookup without writing
const old=load(fs.readFileSync(process.argv[1],'utf8').replace(/  var body = [\s\S]*?substring\(6\)\);\n/,''));writes=0;out.old=ask('5589','secret99',old).ok;out.oldWrites=writes;
console.log(JSON.stringify(out))"""

with sync_playwright() as p:
    s = Shift(p); pg = s.pg
    run = subprocess.run(['node', '-e', NODE, CODE], capture_output=True, text=True)
    o = json.loads(run.stdout or '{}') or print(run.stderr[:800])
    s.check('refused with no or a short passcode set, or a wrong one', (o['unset'], o['short'], o['wrong']), ('setup', 'setup', 'passcode'))
    s.check('found, newest first, separators left out', (o['found']['total'], [(r['door'], r['id'], r['status']) for r in o['found']['rows']]), (2, [(12, '5589', 'incomplete'), (9, '5589', 'completed')]))
    s.check('by name, date cell read', [(r['id'], r['date']) for r in o['name']], [('MTRZ1', '2026-11-21')])
    s.check('one letter finds nothing', o['one'], 0)
    s.check('reads only: no lock, no writes', (o['locks'], o['writes']), (0, 0))
    s.check('ten wrong passcodes lock it', o['locked'], 'locked')
    s.check('capped at 50, newest first', o['many'], [80, 50, '7779'])
    s.check('old script refuses it and writes nothing', (o['old'], o['oldWrites']), (False, 0))

    # app side
    pg.click('#tab-btn-logs')
    find = lambda q: pg.evaluate("q=>{byId('log-search').value=q;renderLogs()}", q)
    find('5'); s.check('nothing for one letter', pg.inner_html('#sheet-search'), '')
    find('5589'); pg.click('#sheet-search-btn')
    s.check('no passcode yet: opens the setting', pg.is_visible('#sheet-passcode'), True)
    pg.fill('#sheet-passcode', '123'); pg.click('#sec-sheet .settings-btn-inline')
    s.check('too short is refused', (len(pg.evaluate("()=>alerts")), pg.inner_text('#sheet-passcode-status')), (1, 'Not set'))
    pg.fill('#sheet-passcode', 'secret99'); pg.click('#sec-sheet .settings-btn-inline')
    s.check('saved, box cleared, not in backups', (pg.inner_text('#sheet-passcode-status'), pg.input_value('#sheet-passcode'), 'secret99' in pg.evaluate("()=>JSON.stringify(buildBackup())")), ('Saved on this phone', '', False))
    pg.click('#tab-btn-logs')
    s.check('lost signal', 'Could not reach' in pg.evaluate("async()=>{await runSheetSearch();return byId('sheet-search').innerText}"), True)
    def answer(o, q='5589'):
        pg.evaluate("o=>{window.sent=null;window.fetch=async(u,r)=>{sent=[u,r.body];return{json:async()=>o}}}", o); find(''); find(q); pg.click('#sheet-search-btn')
        pg.wait_for_function("()=>!/Searching/.test(byId('sheet-search').innerText)"); return pg.inner_text('#sheet-search')
    s.check('old script', 'needs its update' in answer({'ok': False, 'error': 'Unexpected token'}), True)
    s.check('wrong passcode', 'not right' in answer({'ok': False, 'lookup': True, 'code': 'passcode'}), True)
    t = answer({'ok': True, 'lookup': True, 'total': 2, 'rows': [dict(o['found']['rows'][0], unloader='<img src=x onerror=alert(1)>'), o['found']['rows'][1]]})
    s.check('results', ('2 results' in t, 'Wally 5589' in t, '<img src=x' in t, 'incomplete' in t, pg.locator('#sheet-search img').count()), (True, True, True, True, 0))
    url, body = pg.evaluate("()=>sent")
    s.check('passcode in the body only', ('secret99' in url, body.startswith('LOOKUP{')), (False, True))
    find('77'); s.check('new search clears old results', 'Wally 5589' in pg.inner_text('#sheet-search'), False)
    s.done()
