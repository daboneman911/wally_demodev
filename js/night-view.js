// Wally Dashboard -- Night Shift view: a second look for the Home tab, picked in Settings.
// Loaded as a classic script from index.html; all files share one global scope.
// The header and totals are the same elements as the default view, restyled by
// body.view-night in css/app.css. Only the doors are drawn here.

    const DASHBOARD_VIEWS=['default','night'];
    function applyDashboardView(){
        const night=config.view==='night';
        document.body.classList.toggle('view-night',night);
        DASHBOARD_VIEWS.forEach(v=>{const b=byId('view-'+v),on=v===(night?'night':'default');b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))});
        renderNightDoors()}
    function setDashboardView(v){config.view=DASHBOARD_VIEWS.includes(v)?v:'default';savePreferences();applyDashboardView();showSaveToast()}
    // What one door shows: minutes, colour state, how full its ring is, and two lines of text.
    function nightDoor(n){
        const d=doors[n],now=nowOrFrozen(),since=t=>Math.max(0,now-t)/60000;
        if(d.status==='active'||d.status==='staged'){
            const working=d.status==='active'&&hasUnloader(d),min=since(working?(d.laborStart||d.start):d.start);
            return{state:working?dwellState(min):'staged',min,fill:Math.min(100,min/60*100),line1:d.id,
                line2:working?d.unloader:d.status==='staged'?'Staged':'Waiting',type:d.type,note:d.type==='Wally'&&noteHasContent(d.id)}}
        if(d.unavailable)return{state:'off',line1:'Closed',line2:'Unavailable'};
        if(!d.lastCompletionTime||shiftState==='idle')return{state:'open',line1:'Open',line2:'Ready'};
        const min=Math.max(0,since(d.lastCompletionTime)-doorIdleExcludedMs(d,now)/60000),late=min>IDLE_ALERT_MINUTES;
        return{state:late?'idle':'open',min,fill:late?100:0,line1:'Open',line2:late?'Idle too long':'Idle'}}
    function nightDoorHTML(n){
        const v=nightDoor(n),mins=v.min==null?'':Math.floor(v.min)+'m';
        const label='Door '+n+', '+[v.type,v.line1,v.line2,mins&&mins.replace('m',' minutes'),v.note&&'has notes'].filter(Boolean).join(', ');
        return`<button type="button" class="night-door ${v.state}" data-door="${n}" aria-label="${escHTML(label)}">
            <span class="night-ring"><svg viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="34"/>${v.fill?`<circle class="arc" cx="38" cy="38" r="34" pathLength="100" stroke-dasharray="${v.fill.toFixed(1)} 100"/>`:''}</svg>
            <b class="night-num-${n}">${n}</b><em>${mins||(v.state==='off'?'off':'open')}</em>${v.type?`<i class="night-type">${v.type==='Wally'?'W':'C'}</i>`:''}${v.note?'<i class="night-note"></i>':''}</span>
            <span class="night-l1">${escHTML(v.line1)}</span><span class="night-l2">${escHTML(v.line2)}</span></button>`}
    let nightDoorsHTML='';
    function renderNightDoors(){
        if(config.view!=='night')return;
        let html='',used=0,free=0;
        for(let i=DOORS_START;i<=DOORS_END;i++){html+=nightDoorHTML(i);if(doors[i].status!=='empty')used++;else if(!doors[i].unavailable)free++}
        // Redrawn only on a change, so the 15 second refresh never eats a tap or the focus.
        if(html!==nightDoorsHTML)byId('night-doors').innerHTML=nightDoorsHTML=html;
        const st=shiftState==='idle'?{gaps:0}:idleStatsThisShift(),avg=st.gaps?Math.round(st.avg):null,el=byId('night-doors-sum');
        el.textContent=(used?used+' in use':free+' open')+(avg===null?'':' \u00b7 avg idle '+avg+'m');
        el.classList.toggle('alert',avg!==null&&avg>IDLE_ALERT_MINUTES)}
    function initNightView(){
        byId('night-doors').addEventListener('click',e=>{
            const b=e.target.closest('.night-door');if(!b)return;
            const n=parseInt(b.dataset.door);
            if(doors[n].status==='empty')openArrivalModal(n);else openActiveDetails(n)});
        applyDashboardView()}
