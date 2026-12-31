// Wally Dashboard -- The dashboard's eight door cards.
// Loaded as a classic script from index.html; all files share one global scope.
// The header has the door's own color (door-N classes, also used for the door tile at the
// top of each window). The ring, tag, tint and border show its state (st-* classes), and
// every state also has its own icon or words. A filled header means the door is taken; an
// open door (is-open) is hollow: outlined, no fill, with a large OPEN.

    // Unload time: orange past 45 minutes, red past an hour.
    const dwellState=min=>min>60?'crit':min>45?'warn':'ok';
    // An empty door turns yellow once it has sat longer than this while a shift runs.
    const IDLE_ALERT_MINUTES=10;
    function doorView(n){
        const d=doors[n],now=nowOrFrozen(),since=t=>Math.max(0,now-t)/60000;
        if(d.status==='active'||d.status==='staged'){
            const working=d.status==='active'&&hasUnloader(d),min=since(working?(d.laborStart||d.start):d.start);
            const state=working?dwellState(min):'staged';
            return{state,min,type:d.type,note:d.type==='Wally'&&noteHasContent(d.id),
                title:d.type==='Wally'?'Wally '+d.id:d.id,sub:working?d.unloader:'No unloader',
                tag:{staged:d.status==='staged'?'Staged':'Waiting',warn:'Over 45m',crit:'Critical'}[state]||'',
                icon:{staged:'pause',warn:'warning',crit:'warning'}[state]}}
        if(d.unavailable)return{state:'off',title:'Unavailable',sub:'Tap to reopen',icon:'prohibit'};
        if(!d.lastCompletionTime||shiftState==='idle')return{state:'open',title:'Open',sub:'Ready',icon:'plus'};
        const min=Math.max(0,since(d.lastCompletionTime)-doorIdleExcludedMs(d,now)/60000);
        return min>IDLE_ALERT_MINUTES?{state:'idle',min,title:'Open',sub:'No trailer',tag:'Idle',icon:'warning'}
            :{state:'open',min,title:'Open',sub:'Idle '+Math.floor(min)+' min'}}
    function doorCardHTML(n){
        const v=doorView(n),mins=v.min==null?'':Math.floor(v.min)+'m',fill=v.state==='open'||v.min==null?0:Math.min(100,v.min/60*100);
        const label='Door '+n+', '+[v.type,v.title,v.sub,v.tag,mins&&Math.floor(v.min)+' minutes',v.note&&'has notes'].filter(Boolean).join(', ');
        return`<button type="button" class="door-card door-${n} st-${v.state}${v.title==='Open'?' is-open':''}" data-door="${n}" aria-label="${escHTML(label)}">
            <span class="door-head"><b>Door ${n}</b>${v.type?`<i class="door-type">${v.type==='Wally'?'W':'CPU'}</i>`:''}</span>
            <span class="door-body"><span class="door-ring"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/>${fill?`<circle class="arc" cx="24" cy="24" r="21" pathLength="100" stroke-dasharray="${fill.toFixed(1)} 100"/>`:''}</svg>${v.icon?`<i class="ph-fill ph-${v.icon}"></i>`:''}${mins?`<em>${mins}</em>`:''}</span>
            <span class="door-text"><b>${escHTML(v.title)}</b><small>${escHTML(v.sub)}</small>${v.tag||v.note?`<span class="door-tags">${v.tag?`<i class="door-tag">${v.tag}</i>`:''}${v.note?'<i class="door-note">Note</i>':''}</span>`:''}</span></span></button>`}
    let doorGridHTML='';
    // Redrawn only on a change, so the 15 second refresh never eats a tap or the focus.
    function renderDoorGrid(){
        let html='';for(let i=DOORS_START;i<=DOORS_END;i++)html+=doorCardHTML(i);
        if(html!==doorGridHTML)byId('door-grid').innerHTML=doorGridHTML=html}
    function initDoorGrid(){
        byId('door-grid').addEventListener('click',e=>{
            const b=e.target.closest('.door-card');if(!b)return;
            const n=parseInt(b.dataset.door);
            if(doors[n].status==='empty')openArrivalModal(n);else openActiveDetails(n)})}
