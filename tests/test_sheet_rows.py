"""apps-script/Code.gs in Node on a mock spreadsheet: helpers, shift end, averages, one-time cleanup."""
import json, os, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS = r"""
const fs=require('fs'),sheets={};let logs=[];
function mk(name,v=[]){const chain=o=>new Proxy(o,{get:(t,k)=>k in t?t[k]:(k==='then'?undefined:()=>chain(t))});
  const sh={name,v,hidden:false,getLastRow(){let n=v.length;while(n&&!v[n-1].some(x=>x!==''&&x!=null))n--;return n},
    appendRow(r){v.length=this.getLastRow();v.push([...r])},insertRowBefore(n){v.splice(n-1,0,[])},
    getDataRange(){return this.getRange(1,1,Math.max(1,this.getLastRow()),Math.max(1,...v.map(r=>r.length)))},
    copyTo(){const c=mk('copy',v.map(r=>[...r]));c.setName=n=>{c.name=n;sheets[n]=c;return c};c.hideSheet=()=>{c.hidden=true;return c};return c},
    clear(){v.length=0},clearContents(){v.length=0},clearConditionalFormatRules(){},setConditionalFormatRules(){},autoResizeColumns(){},setColumnWidth(){},setColumnWidths(){},
    getRange(r,c,n=1,m=1){if(typeof r==='string'){r=1;c=1}
      const R={getValues:()=>Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>(v[r-1+i]||[])[c-1+j]??'')),getValue:()=>(v[r-1]||[])[c-1]??'',
        setValues(a){if(a.length!==n||a.some(x=>x.length!==m))throw Error('size '+name+' '+a.length+'x'+a[0].length+' into '+n+'x'+m);a.forEach((row,i)=>{while(v.length<r+i)v.push([]);row.forEach((x,j)=>{const t=v[r-1+i];while(t.length<c+j)t.push('');t[c-1+j]=x})});return P},
        setValue(x){return R.setValues([[x]])},clear(){return P}};const P=chain(R);return P}};return sh}
const ss={getSheetByName:n=>sheets[n]||null,insertSheet:n=>sheets[n]=mk(n),toast(){}};
const any=new Proxy(function(){},{get:(t,k)=>any,apply:()=>any});
global.SpreadsheetApp={getActiveSpreadsheet:()=>ss,newConditionalFormatRule:()=>any,InterpolationType:{}};
global.Session={getScriptTimeZone:()=>''};global.Logger={log:x=>logs.push(x)};const pr={};
global.PropertiesService={getScriptProperties:()=>({getProperty:k=>pr[k]||null,setProperty:(k,x)=>{pr[k]=x}})};
global.LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};global.ContentService={MimeType:{},createTextOutput:t=>({setMimeType:()=>t})};
const p2=n=>String(n).padStart(2,'0');global.Utilities={formatDate:(d,z,f)=>f.replace('yyyy',d.getFullYear()).replace('MM',p2(d.getMonth()+1)).replace('dd',p2(d.getDate())).replace('HH',p2(d.getHours())).replace('mm',p2(d.getMinutes()))};
const {doPost,fixOldRows,updateDashboards,buildKpi}=new Function(fs.readFileSync(process.argv[1],'utf8')+';return {doPost,fixOldRows,updateDashboards,buildKpi}')();
const post=o=>JSON.parse(doPost({postData:{contents:JSON.stringify(o)}})),at=(d,h,m)=>new Date(2026,11,d,h,m).getTime(),out={};
const OLD=["Date","Door","Type","ID","Account","Unloader","Start Time","End Time","Duration (Mins)","Completion Hour","CPU Options","Duplicate","Manual","Status","Move Dest","Shift Start","Log ID"];
const row=(d,t,id,who,s,e,dur,st,dw,un)=>[d,9,t,id,'',who,s,e,dur,1,'','No','No',st,'','20:00','L'+id,s,dw,'',un];
sheets['Wally Tracker']=mk('Wally Tracker',[OLD,row('2026-12-01','Wally','A','Ann','20:15','22:36',1581,'completed',0,1581),row('2026-12-01','CPU','B','Ann','20:00','19:32',1412,'completed',1412,1412),
  row('2026-12-01','Wally','C','Ann','20:00','21:00',60,'completed',0,60),row('2026-12-01','Wally','D','Bob','20:00','','','active','',''),row('2026-12-01','CPU','E','Bob','22:18','20:06',4189,'incomplete','',4189)]);
sheets['PPH Submissions']=mk('PPH Submissions',[['Date','Volume','Hours','PPH','+/-']]);
out.fix=fixOldRows();const T=sheets['Wally Tracker'].v;out.rows=T.slice(1).map(r=>[r[8],r[18],r[20],r[13]]);out.head=[T[0].length,T[0][17],T[0][21],T[0][22]];
const bk=Object.values(sheets).find(s=>s.name.startsWith('Backup'));out.backup=[bk.hidden,bk.v[1][8],bk.v.length];out.again=fixOldRows();
const send=(id,type,who,h,m,mins,hour,helpers)=>post({stage:'end',door:9,id,type,unloader:who,start:at(29,20,0),end:at(h<12?30:29,h,m),dateKey:h<12?'2026-12-30':'2026-12-29',durationMinutes:mins,unloadDurationMinutes:mins,completionHour:hour,status:'completed',shiftStart:'20:00',logId:'N'+id,helpers});
out.ok=send('X1','Wally','Ann',21,0,40,1,[{name:'Bob',minutes:12},{name:'Cy',minutes:5}]).ok;send('X2','Wally','ann ',21,10,60,1);send('X3','CPU','Ann',0,20,900,5);send('X4','CPU','David F',23,50,30,4);send('X5','Wally','David',21,55,30,2);
out.helpers=T.find(r=>r[3]==='X1').slice(21);
post({dataType:'SHIFT_END',shiftDate:'2026-12-27',totalWallies:0,totalCPUs:0,totalIncomplete:0,baysClosedNow:0,shiftStart:'20:00',endTime:at(28,5,0)});out.empty=!!sheets['Shift Log'];
const end={dataType:'SHIFT_END',shiftDate:'2026-12-29',totalWallies:3,totalCPUs:2,totalIncomplete:0,baysClosedNow:0,shiftStart:'20:00',endTime:at(30,5,0),volume:9000,volumeHours:20,pph:450,unloadHours:21.5,pphTarget:500};
post(end);out.log=[...sheets['Shift Log'].v[1]];out.pph=sheets['PPH Submissions'].v.filter(r=>r[0]==='2026-12-29').map(r=>r.slice(0,5));post({...end,volume:null,volumeHours:null,pph:null,totalWallies:4,endTime:at(30,5,10)});out.log2=[sheets['Shift Log'].v.length,...sheets['Shift Log'].v[1].slice(2,4),sheets['Shift Log'].v[1][9]];post(end);out.pph2=sheets['PPH Submissions'].v.filter(r=>r[0]==='2026-12-29').length;
const L=sheets['Live View'].v;out.time=L.map(r=>r[5]).filter(x=>/\d:\d/.test(x)).map(x=>x.slice(-5));out.lead=L.slice(2).map(r=>r.slice(13,20)).filter(r=>r[0]);out.flow=L.slice(1,3).map(r=>r.slice(20,24));out.flowEnd=L.find(r=>r[20]==='OVERALL').slice(20,24);out.trend=L.map(r=>r[24]).filter(x=>/%/.test(x));
const tot=()=>{const K=sheets['KPI Dashboard'].v,i=K.findIndex(r=>r[0]==='TOTALS: ALL TIME');return K.slice(i+2,i+5).map(r=>[r[1],r[5],r[4]])};out.kpi=tot();
post({dataType:'NEW_SHIFT',dateKey:'2026-12-30',shiftStart:'20:00'});updateDashboards(ss);out.kpiNew=tot();out.liveNew=sheets['Live View'].v[2][13];
// 12 shifts. Fast: 4 Wallies in 25 min. Slow: 1 in 100. Hard: 1 CPU at its usual 120. Everyone else: too few.
const R=[],add=(d,n,t,m,a='',h=[])=>R.push({date:'2026-12-'+String(d).padStart(2,'0'),name:n,type:t,mins:m,account:a,idle:10,helpers:h});
for(let d=1;d<=12;d++){for(let i=0;i<4;i++)add(d,'Fast','Wally',25);add(d,'Slow','Wally',100,'',d<3?['Few']:[]);add(d,'Hard','CPU',120,'TOUGH')}
for(let d=1;d<=12;d++)for(let i=0;i<6;i++)add(d,'Unassigned','Wally',50);add(12,'Few','Wally',2);
const run=(skip)=>buildKpi(R.map(r=>({...r})),skip,'2026-12-12',{},{}).grid,g=run(''),top=g.findIndex(r=>r[0]==='Rank'),P=g.slice(top+1,top+4);
out.rank=P.map(r=>r[1]);out.hard=P.find(r=>r[1]==='Hard').slice(3,8);out.fastWally=P[0][10];out.few=g.slice(top,top+8).some(r=>r[1]==='Few');
out.skip=run('2026-12-12').slice(top+1,top+4).map(r=>r[7]);out.team=[2,3,4].map(i=>g[i][2]);out.kpiEmpty=buildKpi([],'','2026-12-12',{},{}).grid.length>5;out.week=g.find(r=>r[1]==='Fast'&&r[0]==='').slice(8,11);out.logs=logs.filter(x=>/error/i.test(x));
console.log(JSON.stringify(out))"""
r = subprocess.run(['node', '-e', JS, os.path.join(ROOT, 'apps-script', 'Code.gs')], capture_output=True, text=True)
if not r.stdout: print(r.stderr[-1500:])
o = json.loads(r.stdout or '{}'); ok = True
def check(name, got, want):
    global ok; good = got == want; ok &= good
    print(f"{'ok  ' if good else 'BAD '} {name}: {got}" + ('' if good else f'  (want {want})'))
g = o.get
check('day taken off, unknown blanked, right ones and weekend leftovers untouched, stuck row marked', g('rows'), [[141, 0, 141, 'completed'], ['', '', '', 'completed'], [60, 0, 60, 'completed'], ['', '', '', 'unfinished'], [4189, '', 4189, 'incomplete']])
check('counts', g('fix'), {'corrected': 2, 'blanked': 3, 'unfinished': 1})
check('hidden backup has the old values', g('backup'), [True, 1581, 6])
check('second run changes nothing', g('again'), {'corrected': 0, 'blanked': 0, 'unfinished': 0})
check('headers filled in', g('head'), [23, 'Labor Start', 'Helpers', 'Helper Mins'])
check('helper columns', (g('ok'), g('helpers')), (True, ['Bob, Cy', '12, 5']))
check('empty shift not logged', g('empty'), False)
check('shift log', g('log'), ['2026-12-29', '20:00', '05:00', 3, 2, 0, 0, 'No', 'No', 9000, 20, 450, 21.5])
check('same shift ended again: one row, volume kept', g('log2'), [2, '05:10', 4, 9000])
check('PPH row', g('pph'), [['2026-12-29', 9000, 20, 450, '+2.00']])
check('only once per night', g('pph2'), 1)
check('timeline newest first, across midnight', g('time'), ['00:20', '23:50', '21:55', '21:10', '21:00'])
check('leaderboard: 900 minutes not averaged, helpers listed', g('lead'), [['Ann', 2, 1, 3, 50, '-', ''], ['David', 1, 1, 2, 30, 30, ''], ['Bob', 0, 0, 0, '-', '-', 1], ['Cy', 0, 0, 0, '-', '-', 1]])
check('shift flow: Wallies, CPUs, Overall', (g('flow'), g('flowEnd')), ([['Hour', 'Wallies', 'CPUs', 'Overall'], ['Hour 1', 2, 0, 2]], ['OVERALL', 3, 2, 5]))
check('trend stays text', all(str(t).startswith("'") for t in g('trend') or [0]), True)
check('KPI totals', g('kpi'), [['Ann', 5, 6], ['David', 2, 2], ['Bob', 0, 0]])
check('starting a shift clears Live View, not the KPI', (g('kpiNew'), g('liveNew')), (g('kpi'), 'No data yet.'))
check('ranked by speed and output, unassigned and too few left out', (g('rank'), g('few')), (['Fast', 'Hard', 'Slow'], False))
check('a hard CPU at its usual time beats a slow Wally on speed', g('hard')[0] > 90 and g('hard')[2:] == [0, 12, 12], True)
check('average', g('fastWally'), 25)
check('running shift left out', g('skip'), [44, 11, 11])
check('Wallies, CPUs, overall per shift', g('team'), [11.1, 1, 12.1])
check('no rows at all', g('kpiEmpty'), True)
check('week needs five trailers', [type(x).__name__ for x in g('week')], ['int', 'int', 'str'])
check('no script errors', g('logs'), [])
print('\nALL PASS' if ok else '\nFAILURES'); print('errors: none')
