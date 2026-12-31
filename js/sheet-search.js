// Wally Dashboard -- Looks up past trailers in the Google Sheet from the Logs search box.
// Loaded as a classic script from index.html; all files share one global scope.
//
// The request is "LOOKUP" followed by JSON, so it is not valid JSON on purpose: a sheet
// script older than v6.20 fails to read it and answers ok:false. Plain JSON would reach
// that script's trailer branch and be written to the sheet as a blank trailer.
// The passcode is checked by the script (Script Property LOOKUP_PASSCODE), because the
// web address in js/core.js is public. It stays on this device and out of backups.

    const PASSCODE_KEY='ps9_sheet_passcode',PASSCODE_MIN=6;
    let sheetSearchSeq=0;
    const sheetPasscode=()=>localStorage.getItem(PASSCODE_KEY)||'';
    async function lookupSheet(q,more){
        let data;
        try{
            const r=await fetch(WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:'LOOKUP'+JSON.stringify({q,...more,passcode:sheetPasscode()})});
            data=await r.json()}
        catch(e){return{error:'Could not reach the spreadsheet. Check your signal and try again.'}}
        if(data&&data.lookup!==true)return{error:'The spreadsheet script needs its update before it can be searched.'};
        const why={setup:'The spreadsheet has no passcode yet. Add LOOKUP_PASSCODE to the script first.',passcode:'That passcode is not right. Check it in Settings, under Spreadsheet Search.',
            locked:'Too many wrong passcodes. Try again in 10 minutes.',busy:'The spreadsheet had a problem. Try again.'};
        return data.ok?data:{error:why[data.code]||why.busy}}
    // Under the log list: offers the lookup for whatever is typed in the search box.
    function renderSheetSearch(q){
        const box=byId('sheet-search');if(!box||box.dataset.q===q)return;
        box.dataset.q=q;sheetSearchSeq++;
        if(q.length<2){box.innerHTML='';return}
        box.innerHTML=sheetPasscode()
            ?`<button class="btn-primary btn-secondary" id="sheet-search-btn" onclick="runSheetSearch()"><i class="ph ph-table"></i><span>Search Spreadsheet for ${escHTML(q)}</span></button>`
            :'<button class="btn-primary btn-secondary" id="sheet-search-btn" onclick="openSheetSettings()"><i class="ph ph-table"></i><span>Set Up Spreadsheet Search</span></button>'}
    async function runSheetSearch(){
        const box=byId('sheet-search'),q=box.dataset.q,seq=++sheetSearchSeq;
        box.innerHTML='<p class="sheet-note" role="status">Searching the spreadsheet\u2026</p>';
        const res=await lookupSheet(q);
        if(seq!==sheetSearchSeq)return;                    // the search box moved on
        if(res.error){box.innerHTML=`<p class="sheet-note" role="alert">${escHTML(res.error)}</p><button class="btn-primary btn-secondary" onclick="runSheetSearch()">Try Again</button>`;return}
        const rows=res.rows||[],n=res.total||rows.length;
        box.innerHTML=`<div class="modal-field-label" role="status">${n?`Spreadsheet: ${n} result${n===1?'':'s'}${n>rows.length?', newest '+rows.length+' shown':''}`:'Nothing in the spreadsheet for '+escHTML(q)}</div>`
            +(rows.length?'<div class="sheet-card">'+rows.map(sheetRowHTML).join('')+'</div>':'')}
    function sheetRowHTML(r){
        const times=[r.start,r.end].filter(Boolean).join(' \u2013 '),bits=[r.date,'Door '+r.door,times].filter(Boolean).join(' \u00b7 ');
        const who=[r.unloader||'Unassigned',r.account,r.status&&r.status!=='completed'?r.status:''].filter(Boolean).join(' \u00b7 ');
        return`<div class="detail-row"><span class="opt-text"><b>${escHTML(r.type+' '+r.id)}</b><small>${escHTML(bits)}</small><small>${escHTML(who)}</small></span><span class="detail-value">${r.minutes===''||r.minutes==null?'':escHTML(String(r.minutes))+'m'}</span></div>`}
    function openSheetSettings(){switchTab('settings');if(!byId('sec-sheet').classList.contains('open'))toggleSection('sec-sheet');byId('sheet-passcode').focus()}
    function renderSheetSettings(){byId('sheet-passcode-status').textContent=sheetPasscode()?'Saved on this phone':'Not set'}
    function saveSheetPasscode(){
        const inp=byId('sheet-passcode'),v=inp.value.trim();
        if(v&&v.length<PASSCODE_MIN)return alert('Use at least '+PASSCODE_MIN+' characters.');
        if(v)localStorage.setItem(PASSCODE_KEY,v);else localStorage.removeItem(PASSCODE_KEY);
        inp.value='';inp.blur();byId('sheet-search').dataset.q='';renderSheetSettings();localStorage.removeItem(USUAL_KEY);loadUsual();showSaveToast()}
