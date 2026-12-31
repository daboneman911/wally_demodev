// Wally Dashboard -- Helpers: extra people on a trailer, per door, with part credit.
// Loaded as a classic script from index.html; all files share one global scope.
//
// The unloader keeps the completion. Each helper gets HELPER_CREDIT on top, listed apart
// from the completions, so the trailer totals still count every trailer once.
// `helpers` is [{name,start,end}] on a door and on its log (end is null while helping).
// `assistants` is something else: unloaders who were swapped out. A swap is also how a
// wrong name gets corrected, so it earns no credit.

    const HELPER_CREDIT=0.5;
    const helpersOf=x=>(x&&x.helpers)||[];
    const helperMins=(h,now)=>Math.max(0,((h.end||now)-h.start)/60000);
    const helperNames=x=>helpersOf(x).map(h=>h.name).join(', ');
    const withHelpers=x=>(x.unloader||'Unassigned')+helpersOf(x).map(h=>' + '+h.name).join('');
    const fmtCredit=n=>{const c=n*HELPER_CREDIT,w=Math.floor(c);return'+'+(c%1===0.5?(w||'')+'\u00bd':c)};
    // The list as it goes on a log: everyone's time stopped, and never the unloader.
    function closedHelpers(d,end,unloader){return helpersOf(d).filter(h=>h.name!==unloader).map(h=>{const e=Math.min(h.end||end,end);return{name:h.name,start:Math.min(h.start,e),end:e}})}
    function sendDoorUpdate(n){const d=doors[n];
        sendToWebhook({stage:'update',door:n,id:d.id,account:d.account||'',type:d.type,unloader:d.unloader||'',helpers:helpersOf(d),
            assistants:(d.assignments||[]).map(a=>a.name).filter(x=>x!==d.unloader),start:d.start,laborStart:d.laborStart,end:null,dateKey:dateKeyFromTs(d.start),
            durationMinutes:null,statOffset:0,logId:d.logId,duplicate:d.isDuplicate||false,completionHour:null,cpuOptions:d.cpuOptions||[],status:d.status,manual:false},'update')}

    let helperFor=null;                      // {door:n} or {log:entry}
    const helperTarget=()=>helperFor.log||doors[helperFor.door];
    function openDoorHelpers(n){helperFor={door:n};openHelperModal()}
    function openLogHelpers(){const l=historyLog[parseInt(byId('edit-log-index').value)];if(l){helperFor={log:l};openHelperModal()}}
    function openHelperModal(){renderHelpers();byId('helper-modal').style.display='flex'}
    function renderHelpers(){
        const t=helperTarget(),live=!helperFor.log,now=Date.now(),list=helpersOf(t);
        byId('helper-sub').textContent='Door '+(live?helperFor.door:t.door)+' \u00b7 '+t.type+' '+t.id+' \u00b7 '+(t.unloader||'Unassigned');
        byId('helper-list').innerHTML=list.map((h,i)=>`<div class="detail-row"><span class="opt-text"><b>${escHTML(h.name)}</b><small>${live&&!h.end?'Helping':'Helped'} ${Math.round(helperMins(h,now))}m</small></span><span class="helper-btns">${live&&!h.end?`<button class="settings-btn-inline" onclick="finishHelper(${i})">Done</button>`:''}<button class="modal-close-btn" onclick="removeHelper(${i})" aria-label="Remove ${escHTML(h.name)}"><i class="ph ph-trash"></i></button></span></div>`).join('');
        byId('helper-list').style.display=list.length?'':'none';
        const taken=new Set([t.unloader,...list.filter(h=>!live||!h.end).map(h=>h.name)]);
        byId('helper-select').innerHTML='<option value="">Choose a person</option>'+teamNamesSorted.filter(n=>!taken.has(n)).map(n=>`<option value="${escHTML(n)}">${escHTML(n)}</option>`).join('')+'<option value="Custom">Custom / Other</option>';
        byId('helper-custom').value='';byId('helper-custom').style.display='none'}
    function addHelper(){
        const t=helperTarget(),sel=byId('helper-select').value,name=sel==='Custom'?formatPersonName(byId('helper-custom').value.trim()):sel;
        if(!name)return alert('Choose who is helping.');
        if(name===t.unloader)return alert(name+' is already the unloader on this trailer.');
        const again=helpersOf(t).find(h=>h.name===name);
        if(again&&(helperFor.log||!again.end))return alert(name+' is already helping on this trailer.');
        // Back for more: the earlier minutes are kept by moving the start back.
        if(again){again.start=Date.now()-(again.end-again.start);again.end=null}
        else t.helpers=[...helpersOf(t),helperFor.log?{name,start:logLaborStart(t)||t.start,end:t.end}:{name,start:Math.max(Date.now(),t.laborStart||0),end:null}];
        saveHelpers()}
    function finishHelper(i){const h=helperTarget().helpers[i];h.end=Math.max(h.start,Date.now());saveHelpers()}
    function removeHelper(i){helperTarget().helpers.splice(i,1);saveHelpers()}
    function saveHelpers(){
        if(helperFor.log){saveHistory();sendToWebhook(helperFor.log,'end');renderLogs();showLogHelpers(helperFor.log)}
        else{saveDoors();sendDoorUpdate(helperFor.door);showDoorHelpers(helperFor.door)}
        renderHelpers();renderDashboard();showSaveToast()}
    function showDoorHelpers(n){const d=doors[n];byId('row-helpers').style.display=hasUnloader(d)?'flex':'none';byId('detail-helpers').textContent=helperNames(d)||'Add'}
    function showLogHelpers(l){byId('edit-log-helpers').textContent=helperNames(l)||'Add'}
