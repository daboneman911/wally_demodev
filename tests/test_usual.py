"""The "usually 55 min" hint, trend arrows, and usualTimes() from Code.gs in Node."""
import json, os, subprocess
from playwright.sync_api import sync_playwright
from _shift import Shift
CODE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'apps-script', 'Code.gs')
NODE = r"""
const usualTimes=new Function(require('fs').readFileSync(process.argv[1],'utf8')+';return usualTimes')(),rows=[];
const add=(day,type,acc,mins,st='completed',idle='')=>{const r=Array(21).fill('');r[0]=day%2?new Date(Date.UTC(2026,9,day)):new Date(Date.UTC(2026,9,day)).toISOString().slice(0,10);r[2]=type;r[4]=acc;r[13]=st;r[19]=idle;r[20]=mins;rows.push(r)};
for(let i=0;i<6;i++)add(5,'Wally','',40);                       // 30 to 60 days before the newest
for(let i=0;i<6;i++)add(6,'CPU','slow',50);
for(let i=0;i<4;i++)add(7,'CPU','FEW',20);
for(let i=0;i<6;i++)add(8,'CPU',9172,80);
for(let i=0;i<5;i++)add(50,'Wally','',60,'completed',20);add(50,'Wally','',1440);add(50,'Wally','',300,'incomplete',400);
for(let i=0;i<5;i++)add(51,'CPU',' SLOW ',70,'completed',10);add(51,'CPU','constructor','');
console.log(JSON.stringify([usualTimes(rows),usualTimes([])]))"""
with sync_playwright() as p:
    s = Shift(p); pg = s.pg
    run = subprocess.run(['node', '-e', NODE, CODE], capture_output=True, text=True)
    u, none = json.loads(run.stdout or '[{},{}]'); print(run.stderr[:600])
    s.check('Wallies: last 30 days, slower, bad times left out', u.get('wally'), {'mins': 60, 'avg': 60, 'dir': 1})
    s.check('accounts: five or more, number and spaces read', u.get('accounts'), {'SLOW': [50, 1], '9172': [80, 0]})
    s.check('idle', u.get('idle'), 15)
    s.check('empty sheet', none, {'wally': None, 'cpu': None, 'idle': None, 'accounts': {}})

    hint = lambda: pg.inner_text('#usual-hint') if pg.is_visible('#usual-hint') else None
    arrow = lambda sel: pg.evaluate("q=>{const e=document.querySelector(q+' .trend');return e?(e.classList.contains('up')?'up':'down'):''}", sel)
    pg.evaluate("()=>{window.calls=0;window.reply={ok:false,code:'x'};window.fetch=async(u,r)=>{if(!String(r.body).startsWith('LOOKUP'))throw Error('off');calls++;window.sent=r.body;return{json:async()=>reply}}}")
    opened = lambda: (pg.evaluate("async()=>{openArrivalModal(9);await 0}"), pg.wait_for_timeout(50))
    opened(); s.check('no passcode: nothing asked or shown', (pg.evaluate("()=>calls"), hint()), (0, None))
    pg.evaluate("()=>{localStorage.setItem('ps9_sheet_passcode','secret99');reply={ok:true,lookup:true,total:0,rows:[]}}")
    opened(); opened(); s.check('older script: asked once, nothing shown', (pg.evaluate("()=>calls"), hint()), (1, None))
    pg.evaluate("u=>{reply={ok:true,lookup:true,usual:u}}", {'wally': {'mins': 46, 'avg': 50, 'dir': -1}, 'cpu': {'mins': 56.5, 'avg': 60, 'dir': 0}, 'idle': 20, 'accounts': {'QV2CA': [55, 1]}})
    s.at(21, 5); opened(); s.check('Wally', (hint(), arrow('#usual-hint')), ('Wallies usually 46 min', 'down'))
    s.check('passcode in the body', '"usual":true' in pg.evaluate("()=>sent"), True)
    pg.click('#opt-cpu'); s.check('CPU, no account yet', (hint(), arrow('#usual-hint')), ('CPUs usually 57 min', ''))
    pg.fill('#input-account-id', 'qv2ca'); s.check('by account', (hint(), arrow('#usual-hint')), ('QV2CA usually 55 min', 'up'))
    pg.fill('#input-account-id', 'constructor'); s.check('unknown account', hint(), 'CPUs usually 57 min')
    pg.evaluate("()=>pickCpuSuggest('input-account-id','QV2CA')"); s.check('tapped suggestion', hint(), 'QV2CA usually 55 min')
    n = pg.evaluate("()=>calls"); s.at(23, 0); opened(); s.check('kept for 12 hours', pg.evaluate("()=>calls"), n)
    pg.evaluate("()=>{usual=null;reply={ok:false};loadUsual()}"); s.check('kept after a restart', pg.evaluate("()=>usual.wally.mins"), 46)
    pg.evaluate("()=>closeModal('input-modal')")
    # tonight's averages against 30 days
    def run(door, h, mins):
        for i in range(3):
            s.at(h + i, 0, 30); s.onboard(door, f'{door}{h}{i}', 'Tre'); s.at(h + i, mins, 30); s.finish(door)
            if i == 1: pg.evaluate("()=>updateAverages()"); early.append(arrow('#avg-wally'))
    early = []; pg.evaluate("()=>{confirmStartShift(false)}"); run(9, 20, 30); pg.evaluate("()=>updateAverages()")
    s.check('two are not enough, three faster ones are', (early, pg.inner_text('#avg-wally'), arrow('#avg-wally')), ([''], '30m', 'down'))
    pg.evaluate("()=>{usual.wally.avg=32;updateAverages()}"); s.check('about the same: no arrow', arrow('#avg-wally'), '')
    pg.evaluate("()=>{usual.wally.avg=20;updateAverages()}"); s.check('slower', arrow('#avg-wally'), 'up')
    s.done()
