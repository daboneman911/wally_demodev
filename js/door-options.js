// Wally Dashboard -- The round options button on a door: notes, edit, move, history, unavailable.
// Loaded as a classic script from index.html; all files share one global scope.

    let optionsDoor=null;
    // Paints a window's door tile and the line under its title.
    function setSheetDoor(prefix,n,sub){
        const c=byId(prefix+'-door-num')||byId(prefix+'-num');
        c.textContent=n;c.className='sheet-door door-'+n+' st-'+doorView(n).state;
        const s=byId(prefix+'-door-sub')||byId(prefix+'-sub');
        if(s)s.textContent=sub||doorStateText(n);
        if(prefix==='detail'){const d=doors[n];byId('detail-door-title').textContent=d.status==='staged'?'Staged':hasUnloader(d)?'Unloading':'Waiting'}}
    const hasUnloader=d=>!!d.unloader&&d.unloader!=='Unassigned';
    function doorStateText(n){
        const d=doors[n],now=Date.now(),min=t=>Math.max(0,Math.floor((now-t)/60000));
        if(d.status==='active'||d.status==='staged'){
            const at=(d.status==='active'&&hasUnloader(d))?(d.laborStart||d.start):d.start;
            return d.type+' '+d.id+' \u00b7 '+min(at)+'m'+(d.status==='active'&&hasUnloader(d)?'':' waiting')}
        if(d.unavailable)return'Unavailable';
        if(!d.lastCompletionTime||shiftState==='idle')return'Open';
        return'Open \u00b7 idle '+Math.floor(Math.max(0,now-d.lastCompletionTime-doorIdleExcludedMs(d,now))/60000)+'m'}
    // Tonight's finished trailers on a door, newest first.
    function doorHistory(n){return thisShiftLogs().filter(l=>l.door==n).sort((a,b)=>b.end-a.end)}
    function openDoorOptions(n){
        optionsDoor=n;const d=doors[n],inUse=d.status!=='empty',type=inUse?d.type:currentType;
        setSheetDoor('door-options',n);
        const show=(id,on)=>{byId(id).style.display=on?'':'none'};
        show('opt-notes',type==='Wally'&&!d.unavailable);show('opt-edit',inUse);show('opt-move',inUse);show('opt-helpers',inUse&&hasUnloader(d));byId('opt-helpers-sub').textContent=helperNames(d)||'Someone else on this trailer';show('opt-unavailable',!inUse);
        const note=inUse?getNoteObj(d.id):collectOnboardNoteFields();
        byId('opt-notes-sub').textContent=(note&&noteSummary(note))||'Tags and a short note';
        byId('opt-move-title').textContent=type==='CPU'?'Move trailer':'Move or mark incomplete';
        byId('opt-move-sub').textContent='Small Sort, Bulk Directs or '+(type==='CPU'?'off the wall':'no unload');
        const c=doorHistory(n).length;
        byId('opt-history-sub').textContent=c?c+' trailer'+(c===1?'':'s')+' tonight':'Nothing finished here tonight';
        byId('opt-unavailable-switch').classList.toggle('checked',!!d.unavailable);
        byId('opt-unavailable').setAttribute('aria-pressed',String(!!d.unavailable));
        byId('door-options-modal').style.display='flex'}
    function doorOptNotes(){
        closeModal('door-options-modal');
        if(doors[optionsDoor].status==='empty')openOnboardNotes();else openEditNoteFromActive()}
    function doorOptEdit(){closeModal('door-options-modal');openEditActiveModalFromDetail()}
    function doorOptMove(){closeModal('door-options-modal');openMoveMenu()}
    function doorOptUnavailable(){closeModal('door-options-modal');currentDoor=optionsDoor;handleAvailabilityToggle()}
    function openEditActiveModalFromDetail(){closeModal('active-detail-modal');openEditActiveModal(detailDoor)}
    // The door stays open underneath, so saving or closing the note lands back on it.
    function openEditNoteFromActive(){const d=doors[detailDoor];if(d)openNoteModal(d.id,'active')}
    function openDoorHistory(){
        const rows=doorHistory(optionsDoor),t=ts=>new Date(ts).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
        setSheetDoor('door-history',optionsDoor,rows.length+' trailer'+(rows.length===1?'':'s')+' tonight');
        byId('door-history-list').innerHTML=rows.map(l=>{
            const u=logUnloadMs(l),label=l.status==='incomplete'?'Incomplete':l.status==='moved'?'Moved':u?Math.round(u/60000)+'m':'\u2013';
            return`<div class="detail-row"><span class="opt-text"><b>${escHTML(l.type+' '+l.id)}</b><small>${escHTML(withHelpers(l))} \u00b7 ${t(l.start)} \u2013 ${t(l.end)}</small></span><span class="detail-value">${label}</span></div>`}).join('')
            ||'<div class="detail-row"><span class="detail-label">Nothing finished on this door tonight.</span></div>';
        closeModal('door-options-modal');byId('door-history-modal').style.display='flex'}
