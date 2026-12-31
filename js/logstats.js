// Wally Dashboard -- Logs tab statistics: tiles, unloaders, hourly, idle and dwell time.
// Loaded as a classic script from index.html; all files share one global scope.
//
// Everything here describes tonight's shift only (thisShiftLogs) plus what is on the
// doors right now. Times are kept in milliseconds and rounded only for display.
//   Idle   = a door's previous completion -> its next arrival, unavailable time left out.
//   Dwell  = arrival -> labor start.
//   Unload = labor start -> completion.
// Averages, longest and total use finished gaps/waits. The one still running is shown
// on its own under "Now", so a door that emptied a minute ago does not drag its average down.

    const STAT_MIN=60000;
    const statEsc=(s)=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
    const statNum=(v)=>typeof v==='number'&&isFinite(v)&&v>=0;
    // Plain minutes everywhere ("75m", not "1h 15m") -- easier to compare at a glance.
    function fmtIdleMins(m){return Math.round(m)+'m'}
    function fmtLiveMins(m){return Math.floor(m)+'m'}   // running timers floor, as the Dashboard's do
    function fmtStatClock(ts){return new Date(ts).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}

    // -- TIMING OF ONE TRAILER --------------------------------
    // Idle before the trailer now on door d, or null for the first of the shift: a
    // completion from last night is not 17 hours of idle on tonight's first trailer.
    function doorIdleGapMs(d){const from=d.lastCompletionTime;
        if(!from||d.start<from||shiftKeyFromTs(from)!==shiftKeyFromTs(d.start))return null;
        return Math.max(0,d.start-from-(d.idleExcludeMs||0))}
    // Stamped on every log. Local only: sendToWebhook picks its own fields.
    function doorTimings(d,end){return{idleMs:doorIdleGapMs(d),idleFrom:d.lastCompletionTime||null,idleExcludeMs:d.idleExcludeMs||0,dwellMs:Math.max(0,(d.laborStart||end)-d.start)}}
    // A completion for counting: not a bay closed as incomplete, not a move left uncounted.
    function logCounts(l){return!!l.completionHour&&l.status!=='incomplete'}
    // The fallbacks read logs saved before 7.37, which only had whole minutes.
    function logIdleMs(l){return statNum(l.idleMs)?l.idleMs:statNum(l.idleBeforeMinutes)?l.idleBeforeMinutes*STAT_MIN:null}
    function logDwellMs(l){return statNum(l.dwellMs)?l.dwellMs:l.status==='completed'&&statNum(l.dwellMinutes)?l.dwellMinutes*STAT_MIN:null}
    // Null when the unload was not really timed: manual entries carry a made-up 15 min
    // (until their times are typed in through Edit), and
    // an unloader picked at the moment of finishing gives 0.
    function logUnloadMs(l){if(l.status!=='completed'||(l.manual&&!l.timesSet))return null;
        const ms=l.laborStart&&l.end?l.end-l.laborStart:statNum(l.unloadDurationMinutes)?l.unloadDurationMinutes*STAT_MIN:null;
        return statNum(ms)&&ms>=STAT_MIN?ms:null}
    function occupiedDoors(){const out=[];for(let i=DOORS_START;i<=DOORS_END;i++){const d=doors[i];if(d&&(d.status==='active'||d.status==='staged'))out.push([i,d])}return out}
    const statAvg=(a)=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;

    // -- IDLE TIME --------------------------------------------
    // Minutes. A gap counts from the moment the next trailer arrives, not once it is done.
    function idleStatsThisShift(key=currentShiftKey()){const doorsMap={};let total=0,gaps=0,max=-1,maxDoor=null;
        const add=(door,ms,start,from,excl,id)=>{if(ms===null)return;const v=ms/STAT_MIN;gaps++;total+=v;if(v>max){max=v;maxDoor=door}
            const d=doorsMap[door]||(doorsMap[door]={c:0,m:0,max:0,list:[]});d.c++;d.m+=v;if(v>d.max)d.max=v;
            d.list.push({from:from||start-ms,to:start,m:v,excl:(excl||0)/STAT_MIN,id})};
        occupiedDoors().forEach(([i,d])=>{if(shiftKeyFromTs(d.start)===key)add(i,doorIdleGapMs(d),d.start,d.lastCompletionTime,d.idleExcludeMs,d.id)});
        thisShiftLogs(key).forEach(l=>add(l.door,logIdleMs(l),l.start,l.idleFrom,l.idleExcludeMs,l.id));
        return{total,gaps,avg:gaps?total/gaps:0,max,maxDoor,doors:doorsMap}}
    // Doors empty this minute: {door:{m,off}}. Only while a shift runs, like the bay timers.
    function idleNow(){const out={};if(shiftState==='idle')return out;const now=nowOrFrozen();
        for(let i=DOORS_START;i<=DOORS_END;i++){const d=doors[i];if(!d||d.status!=='empty'||!d.lastCompletionTime)continue;
            out[i]={m:Math.max(0,now-d.lastCompletionTime-doorIdleExcludedMs(d,now))/STAT_MIN,off:!!d.unavailable,from:d.lastCompletionTime}}
        return out}

    // -- DWELL TIME -------------------------------------------
    // Averages are over the trailers that actually waited, so the many 0s from trailers
    // onboarded with an unloader don't hide real waits. Counted from labor start.
    function dwellStatsThisShift(key=currentShiftKey()){const doorsMap={};let total=0,trailers=0,waited=0,max=-1,maxDoor=null;
        const add=(door,ms,start,id,who)=>{if(ms===null)return;const v=ms/STAT_MIN;trailers++;
            const d=doorsMap[door]||(doorsMap[door]={n:0,c:0,m:0,max:0,list:[]});d.n++;d.list.push({from:start,to:start+ms,m:v,id,who});
            if(Math.round(v)<=0)return;waited++;total+=v;if(v>max){max=v;maxDoor=door}d.c++;d.m+=v;if(v>d.max)d.max=v};
        occupiedDoors().forEach(([i,d])=>{if(d.laborStart&&shiftKeyFromTs(d.start)===key)add(i,Math.max(0,d.laborStart-d.start),d.start,d.id,d.unloader)});
        thisShiftLogs(key).forEach(l=>add(l.door,logDwellMs(l),l.start,l.id,l.unloader));
        return{total,trailers,waited,avg:waited?total/waited:0,max,maxDoor,doors:doorsMap}}
    // Trailers on a door with no unloader yet.
    function dwellNow(){const out={};if(shiftState==='idle')return out;const now=nowOrFrozen();
        occupiedDoors().forEach(([i,d])=>{if(!d.laborStart)out[i]={m:Math.max(0,now-d.start)/STAT_MIN,from:d.start,id:d.id}});return out}

    // -- UNLOADERS --------------------------------------------
    const statCredit=s=>s.t+s.helps.length*HELPER_CREDIT;
    function unloaderStatsThisShift(key=currentShiftKey()){const people={};
        const get=(n)=>{n=n||'Unassigned';return people[n]||(people[n]={w:0,c:0,t:0,assists:0,helps:[],unload:[],hours:{},logs:[],now:[]})};
        thisShiftLogs(key).forEach(l=>{if(!logCounts(l))return;const s=get(l.unloader);
            if(l.type==='Wally')s.w++;else if(l.type==='CPU')s.c++;s.t++;
            s.hours[l.completionHour]=(s.hours[l.completionHour]||0)+1;s.logs.push(l);
            const u=logUnloadMs(l);if(u!==null)s.unload.push(u/STAT_MIN);
            (l.assistants||[]).forEach(a=>{if(a&&a!=='Unassigned')get(a).assists++});
            helpersOf(l).forEach(h=>get(h.name).helps.push([l,h]))});
        const now=nowOrFrozen();
        occupiedDoors().forEach(([i,d])=>{if(!d.laborStart||!d.unloader||d.unloader==='Unassigned')return;
            const last=(d.assignments||[]).slice(-1)[0],since=last&&last.name===d.unloader&&last.start?last.start:d.laborStart;
            get(d.unloader).now.push({door:i,m:Math.max(0,now-since)/STAT_MIN});
            helpersOf(d).forEach(h=>{if(!h.end)get(h.name).now.push({door:i,m:helperMins(h,now),help:true})})});
        return people}

    // -- HOURLY -----------------------------------------------
    // Uses the hour stored on the record rather than recomputing it against the current
    // shift start. The stored value is the hour the completion was actually attributed to,
    // grace-window adjustment included, and cannot drift into negative buckets.
    // Every hour so far gets a row, so an hour with nothing done shows as 0.
    function hourlyStatsThisShift(key=currentShiftKey()){const by={};let max=0;
        thisShiftLogs(key).forEach(l=>{if(!logCounts(l))return;const k=parseInt(l.completionHour);if(!(k>0))return;if(k>max)max=k;
            const h=by[k]||(by[k]={w:0,c:0,t:0,unload:[],who:{},logs:[]});if(l.type==='Wally')h.w++;else if(l.type==='CPU')h.c++;h.t++;
            const n=l.unloader||'Unassigned';h.who[n]=(h.who[n]||0)+1;h.logs.push(l);const u=logUnloadMs(l);if(u!==null)h.unload.push(u/STAT_MIN)});
        const live=shiftState==='live'&&key===currentShiftKey(),cur=live?getCompletionHour(Date.now()):0,last=Math.max(max,cur<=12?cur:0),rows=[];
        for(let k=1;k<=last;k++)rows.push(Object.assign({hour:k,live:k===cur},by[k]||{w:0,c:0,t:0,unload:[],who:{},logs:[]}));
        const done=rows.filter(r=>!r.live),best=rows.reduce((b,r)=>r.t>(b?b.t:0)?r:b,null);
        return{rows,cur,best,perHour:done.length?done.reduce((s,r)=>s+r.t,0)/done.length:null}}

    // -- RENDERING --------------------------------------------
    // Tapping a row opens its detail; one open row per section, kept across refreshes.
    const statOpenRow={unloader:null,hourly:null,idle:null,dwell:null};
    const STAT_SECTIONS={unloader:['stats-content','stats-caret',()=>calculateAndRenderStats()],hourly:['hourly-content','hourly-caret',()=>calculateAndRenderHourlyStats()],
        idle:['idle-content','idle-caret',()=>calculateAndRenderIdleStats()],dwell:['dwell-content','dwell-caret',()=>calculateAndRenderDwellStats()]};
    // Leaves the page alone when nothing changed, so a refresh cannot disturb a tap or focus.
    function setStatHtml(el,html){if(el&&el._statHtml!==html){el._statHtml=html;el.innerHTML=html}}
    function statBox(lbl,val,sub){return`<div class="stat-box"><div class="stat-label">${lbl}</div><div class="stat-box-val">${val}</div>${sub?`<div class="stat-sub">${sub}</div>`:''}</div>`}
    function statRow(sec,key,cells,detail){const open=statOpenRow[sec]===String(key);
        return`<tr class="stat-row${open?' open':''}" tabindex="0" aria-expanded="${open}" data-sec="${sec}" data-key="${statEsc(key)}" onclick="toggleStatRow(this)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleStatRow(this)}">${cells.map(c=>`<td>${c}</td>`).join('')}</tr>`
            +(open?`<tr class="stat-detail"><td colspan="${cells.length}">${detail()}</td></tr>`:'')}
    function statLine(left,right){return`<div class="stat-line"><span>${left}</span><b>${right}</b></div>`}
    function statEmpty(cols,msg){return`<tr><td colspan="${cols}" class="stat-empty">${msg}</td></tr>`}
    function toggleStatRow(tr){const sec=tr.dataset.sec,key=tr.dataset.key;statOpenRow[sec]=statOpenRow[sec]===key?null:key;STAT_SECTIONS[sec][2]();
        const again=[...document.querySelectorAll('.stat-row')].find(r=>r.dataset.sec===sec&&r.dataset.key===key);if(again)again.focus({preventScroll:true})}
    function toggleStats(sec){const[c,i,render]=STAT_SECTIONS[sec],el=byId(c),show=el.style.display!=='block';el.style.display=show?'block':'none';
        byId(i).className=show?'ph ph-caret-up':'ph ph-caret-down';if(show)render()}
    function openStatSection(sec){const el=byId(STAT_SECTIONS[sec][0]);if(el.style.display!=='block')toggleStats(sec);el.previousElementSibling.scrollIntoView({block:'start'})}
    // Tiles plus whichever sections are open. Runs every 15 s while the Logs tab is showing.
    function renderLogStats(){renderLogTiles();Object.values(STAT_SECTIONS).forEach(([c,,render])=>{const el=byId(c);if(el&&el.style.display==='block')render()})}

    function renderLogTiles(){const el=byId('log-tiles');if(!el)return;
        const logs=thisShiftLogs().filter(logCounts),unload=statAvg(logs.map(logUnloadMs).filter(v=>v!==null)),hs=hourlyStatsThisShift(),
            idle=idleStatsThisShift(),dwell=dwellStatsThisShift(),empty=Object.values(idleNow()).filter(d=>!d.off).length,waiting=Object.keys(dwellNow()).length,
            cur=hs.rows.find(r=>r.live),prev=cur?hs.rows[cur.hour-2]:null;
        const tile=(sec,lbl,val,sub)=>`<button class="log-tile" onclick="openStatSection('${sec}')"><span class="stat-label">${lbl}</span><span class="log-tile-val">${val}</span><span class="stat-sub">${sub}</span></button>`;
        setStatHtml(el,tile('unloader','Unloaded',logs.length,unload===null?'&nbsp;':'avg '+fmtIdleMins(unload/STAT_MIN))
            +tile('hourly','This Hour',cur?cur.t:'--',prev?'last '+prev.t:'&nbsp;')
            +tile('idle','Avg Idle',idle.gaps?fmtIdleMins(idle.avg):'--',empty+' empty')
            +tile('dwell','Avg Dwell',dwell.waited?fmtIdleMins(dwell.avg):'--',waiting+' waiting'))}

    function logLine(l){const u=logUnloadMs(l);return statLine(`${fmtStatClock(l.end)} &middot; ${l.door?'Door '+l.door:'Manual'} &middot; ${statEsc(l.id)}`,u===null?'--':fmtIdleMins(u/STAT_MIN))}
    function calculateAndRenderStats(){const tb=byId('unloader-stats-body');if(!tb)return;
        const rows=Object.entries(unloaderStatsThisShift()).sort((a,b)=>statCredit(b[1])-statCredit(a[1])||a[0].localeCompare(b[0]));
        setStatHtml(tb,rows.length?rows.map(([n,s])=>{const avg=statAvg(s.unload);
            return statRow('unloader',n,[statEsc(n)+s.now.map(x=>`<div class="stat-sub live">${x.help?'Helping door':'Door'} ${x.door} &middot; ${fmtLiveMins(x.m)}</div>`).join(''),s.w,s.c,s.t+(s.helps.length?`<div class="stat-sub">${fmtCredit(s.helps.length)} help</div>`:''),avg===null?'--':fmtIdleMins(avg)],()=>{
                const hrs=Object.keys(s.hours).sort((a,b)=>a-b).map(k=>`<span class="log-tag">${getHourText(parseInt(k))}: ${s.hours[k]}</span>`).join('');
                return(hrs?`<div class="log-tags-row">${hrs}</div>`:'')
                    +(s.unload.length?statLine('Fastest / longest unload',fmtIdleMins(Math.min(...s.unload))+' / '+fmtIdleMins(Math.max(...s.unload))):'')
                    +(s.assists?statLine('Swapped off',s.assists+' trailer'+(s.assists===1?'':'s')):'')
                    +s.helps.map(([l,h])=>statLine(`Helped &middot; ${l.door?'Door '+l.door:'Manual'} &middot; ${statEsc(l.id)}`,fmtIdleMins(helperMins(h)))).join('')
                    +(s.logs.map(logLine).join('')||'<div class="stat-sub">Nothing finished yet.</div>')})}).join(''):statEmpty(5,'Nothing unloaded yet this shift.'))}

    function calculateAndRenderHourlyStats(){const tb=byId('hourly-stats-body');if(!tb)return;const st=hourlyStatsThisShift(),start=getShiftTimeWindows().shiftStart.getTime(),cur=st.rows.find(r=>r.live);
        setStatHtml(byId('hourly-summary'),st.rows.length?statBox('Per Hour',st.perHour===null?'--':st.perHour.toFixed(1),'finished hours')+statBox('Best',st.best?st.best.t:'--',st.best?getHourText(st.best.hour):'&nbsp;')+statBox('This Hour',cur?cur.t:'--',cur?'so far':'&nbsp;'):'');
        setStatHtml(tb,st.rows.length?st.rows.map(r=>{const avg=statAvg(r.unload),from=start+(r.hour-1)*3600000;
            return statRow('hourly',r.hour,[getHourText(r.hour)+`<div class="stat-sub${r.live?' live':''}">${fmtStatClock(from)}${r.live?' &middot; now':''}</div>`,r.w,r.c,r.t,avg===null?'--':fmtIdleMins(avg)],()=>
                r.t?`<div class="log-tags-row">${Object.entries(r.who).sort((a,b)=>b[1]-a[1]).map(([n,c])=>`<span class="log-tag">${statEsc(n)}: ${c}</span>`).join('')}</div>`+r.logs.map(logLine).join(''):'<div class="stat-sub">Nothing finished this hour.</div>')}).join(''):statEmpty(5,'Nothing unloaded yet this shift.'))}

    // Doors in the finished map plus doors running right now, worst first.
    function statDoorRows(finished,now){return[...new Set([...Object.keys(finished),...Object.keys(now)])].map(k=>({door:k,d:finished[k]||{n:0,c:0,m:0,max:0,list:[]},now:now[k]||null}))
        .sort((a,b)=>(b.d.m+(b.now&&!b.now.off?b.now.m:0))-(a.d.m+(a.now&&!a.now.off?a.now.m:0))||a.door-b.door)}
    const statDoorSub=(st)=>st.maxDoor?'D'+st.maxDoor:'&nbsp;';
    function calculateAndRenderIdleStats(){const tb=byId('idle-stats-body');if(!tb)return;const st=idleStatsThisShift(),now=idleNow(),rows=statDoorRows(st.doors,now),
            running=Object.values(now).filter(d=>!d.off);
        const cell=(n)=>!n?'--':n.off?'Off':`<span class="${n.m>IDLE_ALERT_MINUTES?'stat-alert':'stat-live'}">${fmtLiveMins(n.m)}</span>`;
        if(!rows.length){setStatHtml(byId('idle-summary'),'');setStatHtml(tb,statEmpty(6,'No idle gaps recorded yet this shift.'));return}
        setStatHtml(byId('idle-summary'),statBox('Avg Gap',st.gaps?fmtIdleMins(st.avg):'--',st.gaps+(st.gaps===1?' gap':' gaps'))+statBox('Longest',st.gaps?fmtIdleMins(st.max):'--',statDoorSub(st))
            +statBox('Total',fmtIdleMins(st.total),'all doors')+statBox('Now',running.length,running.length===1?'door empty':'doors empty'));
        setStatHtml(tb,rows.map(({door,d,now:n})=>statRow('idle',door,['Door '+door,cell(n),d.c,d.c?fmtIdleMins(d.m/d.c):'--',d.c?fmtIdleMins(d.max):'--',fmtIdleMins(d.m)],()=>
            (n?statLine(`${fmtStatClock(n.from)} &rarr; ${n.off?'unavailable':'still empty'}`,fmtLiveMins(n.m)):'')
            +d.list.map(g=>statLine(`${fmtStatClock(g.from)} &rarr; ${fmtStatClock(g.to)} &middot; ${statEsc(g.id)}${Math.round(g.excl)>0?`<div class="stat-sub">${fmtIdleMins(g.excl)} unavailable left out</div>`:''}`,fmtIdleMins(g.m))).join(''))).join(''))}

    function calculateAndRenderDwellStats(){const tb=byId('dwell-stats-body');if(!tb)return;const st=dwellStatsThisShift(),now=dwellNow(),waiting=Object.keys(now).length,
            rows=statDoorRows(st.doors,now).filter(r=>r.d.c>0||r.now);
        if(!rows.length){setStatHtml(byId('dwell-summary'),'');setStatHtml(tb,statEmpty(6,st.trailers?'No trailer has waited for labor this shift.':'No dwell recorded yet this shift.'));return}
        setStatHtml(byId('dwell-summary'),statBox('Avg Wait',st.waited?fmtIdleMins(st.avg):'--','per wait')+statBox('Longest',st.waited?fmtIdleMins(st.max):'--',statDoorSub(st))
            +statBox('Waited',st.waited,'of '+st.trailers)+statBox('Now',waiting,'waiting'));
        setStatHtml(tb,rows.map(({door,d,now:n})=>statRow('dwell',door,['Door '+door,n?`<span class="stat-live">${fmtLiveMins(n.m)}</span>`:'--',d.c+'/'+d.n,d.c?fmtIdleMins(d.m/d.c):'--',d.c?fmtIdleMins(d.max):'--',fmtIdleMins(d.m)],()=>
            (n?statLine(`${fmtStatClock(n.from)} &rarr; still waiting &middot; ${statEsc(n.id)}`,fmtLiveMins(n.m)):'')
            +d.list.map(g=>statLine(`${fmtStatClock(g.from)} &rarr; ${fmtStatClock(g.to)} &middot; ${statEsc(g.id)}<div class="stat-sub">${statEsc(g.who||'Unassigned')}</div>`,fmtIdleMins(g.m))).join(''))).join(''))}
