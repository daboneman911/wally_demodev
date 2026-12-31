// Wally Dashboard -- Grace window, completions, moves, idle alerts, logs and export.
// Loaded as a classic script from index.html; all files share one global scope.

    // -- GRACE PERIOD (attribution window) -------------------
    // Hour boundaries are anchored to the shift start MINUTE, not to :00. The window
    // runs for 10 minutes after each boundary, so a 20:00 start gives :00-:10, a 20:15
    // start gives :15-:25 and a 19:30 start gives :30-:40.
    const GRACE_WINDOW_MINUTES=10;
    function minutesIntoShiftHour(date){const{shiftStart}=getShiftTimeWindows();return((date.getMinutes()-shiftStart.getMinutes())+60)%60}
    function isInGraceWindow(date){return minutesIntoShiftHour(date)<GRACE_WINDOW_MINUTES}
    function getGraceWindowLabel(){
        const{shiftStart}=getShiftTimeWindows();const s=shiftStart.getMinutes();
        const pad=n=>String(n).padStart(2,'0');
        return':'+pad(s)+'-:'+pad((s+GRACE_WINDOW_MINUTES)%60)}
    function updateAttributionModalText(date,doorNum){
        const el=byId('attribution-window-text');if(!el)return;
        const t=date.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
        el.textContent=(doorNum!=null?'Door '+doorNum:'Trailer')+' completed at '+t+'. Assign completion to previous hour or current hour.'}
    function populateUnloaderSelect(){const ids=['select-unloader','edit-select-unloader','edit-active-unloader','filter-unloader-select','req-unloader-select','manual-unloader'];ids.forEach(id=>{const el=byId(id);if(!el)return;const isFilter=id==='filter-unloader-select';el.innerHTML=isFilter?'<option value="All">All Unloaders</option>':'<option value="" selected>Unassigned</option>';teamNamesSorted.forEach(name=>{const opt=document.createElement('option');opt.value=name;opt.innerText=name;el.appendChild(opt)});if(!isFilter)el.innerHTML+='<option value="Custom">Custom / Other</option>'})}
    function checkManualCustomUnloader(s){byId('manual-custom-unloader').style.display=s.value==='Custom'?'block':'none'}
    function openManualAddModal(){byId('manual-wally-id').value='';byId('manual-trailer-id').value='';byId('manual-account-id').value='';initCpuSuggest();resetCpuSuggest();byId('manual-unloader').value='';byId('manual-custom-unloader').style.display='none';byId('manual-chk-hott').checked=false;byId('manual-chk-recycle').checked=false;byId('manual-chk-gv').checked=false;setManualType('Wally');byId('manual-hour-select').value='1';byId('manual-add-modal').style.display='flex'}
    function setManualType(t){manualType=t;byId('manual-opt-wally').classList.toggle('selected',t==='Wally');byId('manual-opt-cpu').classList.toggle('selected',t==='CPU');byId('manual-wally-inputs').style.display=t==='Wally'?'block':'none';byId('manual-cpu-inputs').style.display=t==='CPU'?'block':'none'}
    function confirmManualAdd(){let id=manualType==='Wally'?byId('manual-wally-id').value:byId('manual-trailer-id').value;if(!id)return alert("Please enter an ID");id=id.toUpperCase();let account='',cpuOpts=[];if(manualType==='CPU'){account=byId('manual-account-id').value.toUpperCase();if(byId('manual-chk-hott').checked)cpuOpts.push('HOTT');if(byId('manual-chk-recycle').checked)cpuOpts.push('RECYCLE');if(byId('manual-chk-gv').checked)cpuOpts.push('GV')}let unl=byId('manual-unloader').value;if(unl==='Custom'){unl=byId('manual-custom-unloader').value.trim();if(!unl)return alert("Please enter custom unloader name");unl=unl.toLowerCase().split(' ').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' ')}if(!unl)unl="Unassigned";const selectedHour=parseInt(byId('manual-hour-select').value),now=Date.now(),{shiftStart}=getShiftTimeWindows(),targetEffective=shiftStart.getTime()+(selectedHour-1)*3600000;let offset=now-targetEffective;if(offset<0)offset=0;const logEntry={door:0,id:id,account:account,type:manualType,unloader:unl,assistants:[],start:now-15*60000,end:now,dateKey:dateKeyFromTs(now),shiftKey:currentShiftKey(),duration:15*60000,durationMinutes:15,statOffset:offset,logId:Date.now().toString(36)+Math.random().toString(36).substr(2),duplicate:false,completionHour:getCompletionHour(now-offset),cpuOptions:cpuOpts,status:'completed',manual:true};historyLog.unshift(logEntry);if(manualType==='CPU')rememberCpuEntry(id,account);sendToWebhook(logEntry,'end');saveHistory();closeModal('manual-add-modal');renderDashboard();if(byId('tab-logs').classList.contains('active'))renderLogs();showSaveToast()}
    function switchTab(tabId,btn){document.querySelectorAll('.tab-content').forEach(el=>el.classList.remove('active'));byId(`tab-${tabId}`).classList.add('active');document.querySelectorAll('.tab-btn').forEach(el=>{el.classList.remove('active');el.setAttribute('aria-selected','false')});if(btn){btn.classList.add('active');btn.setAttribute('aria-selected','true')}else{const icons=document.querySelectorAll('.tab-btn'),idx=['dashboard','logs','hours','tools','settings'].indexOf(tabId);if(idx>=0){icons[idx].classList.add('active');icons[idx].setAttribute('aria-selected','true')}}if(tabId==='dashboard')renderDashboard();if(tabId==='logs'){currentVisibleLogs=50;renderLogs()}if(tabId==='hours')htRenderAll();const fab=document.getElementById('ht-fab-btn');if(fab){fab.classList.toggle('visible',tabId==='hours');}}
    function closeModal(id){const m=byId(id);if(m)m.style.display='none';window.scrollTo(0,0)}
    function checkDuplicateWally(id){const{shiftStart}=getShiftTimeWindows();return historyLog.find(l=>l.type==='Wally'&&l.id===id&&l.end>=shiftStart.getTime())}
    function continueWithDuplicate(){closeModal('duplicate-wally-modal');if(pendingWallyDuplicate){const{doorNum,wallyId,unloader,startTime,noteFields}=pendingWallyDuplicate;const logId=Date.now().toString(36)+Math.random().toString(36).substr(2);doors[doorNum]={status:'active',start:startTime,laborStart:(unloader&&unloader!=='Unassigned')?startTime:null,id:wallyId,account:"",type:'Wally',unloader:unloader||"Unassigned",isDuplicate:true,unavailable:false,lastCompletionTime:doors[doorNum]?doors[doorNum].lastCompletionTime:null,idleExcludeMs:doorIdleExcludedMs(doors[doorNum],Date.now()),cpuOptions:[],assignments:[{name:unloader||"Unassigned",start:startTime,end:null}],logId:logId};sendToWebhook({door:doorNum,id:wallyId,account:'',type:'Wally',unloader:unloader||"Unassigned",assistants:[],start:startTime,laborStart:(unloader&&unloader!=='Unassigned')?startTime:null,end:null,dateKey:dateKeyFromTs(startTime),durationMinutes:null,statOffset:0,logId:logId,duplicate:true,completionHour:null,cpuOptions:[],status:'active',manual:false},'start');commitOnboardingNoteFields(wallyId,noteFields,startTime);if(isFirstOnboard){isFirstOnboard=false;localStorage.setItem('ps9_is_first_onboard','false')}saveDoors();closeModal('input-modal');renderDashboard();showSaveToast();pendingWallyDuplicate=null;maybePromptStartShift(wallyId)}}
    function setCpuReplacement(type){
        // Mutual exclusion -- only one CPU replacement checkbox active at a time
        const chkCpu=byId('chk-replace-cpu'),chkWally=byId('chk-replace-wally');
        if(!chkCpu||!chkWally)return;
        // Runs after the switch has moved, so a second tap turns it back off.
        if(type==='CPU'&&chkCpu.checked)chkWally.checked=false;
        if(type==='Wally'&&chkWally.checked)chkCpu.checked=false;
    }
    function confirmCompleteDoor(){
        if(!detailDoor)return;
        const d=doors[detailDoor];
        let cpuNext=false;
        if(d.type==='Wally'){
            // Wally: single optional checkbox
            cpuNext=!!(byId('chk-cpu-next')&&byId('chk-cpu-next').checked);
        }else{
            // CPU: replacement selection is optional
            const replaceCpu=byId('chk-replace-cpu')&&byId('chk-replace-cpu').checked;
            const replaceWally=byId('chk-replace-wally')&&byId('chk-replace-wally').checked;
            cpuNext=replaceCpu?'CPU':replaceWally?'Wally':false;
        }
        completeDoor(detailDoor,false,cpuNext);
    }
    function completeDoor(doorNum,force=false,cpuNext=false){const d=doors[doorNum];if(d.status==='staged'||(!force&&(!d.unloader||d.unloader==='Unassigned'))){closeModal('active-detail-modal');byId('req-unloader-select').value="";byId('unloader-required-modal').style.display='flex';return}const now=new Date(),{shiftStart}=getShiftTimeWindows();// Attribution window is anchored to shift start minute + slider offset
        let shouldCheck=false;if(d.type==='Wally'){const inWindow=isInGraceWindow(now);shouldCheck=(attributionConfig.enabled&&!config.disableWindow&&(now-shiftStart>3600000)&&inWindow)}if(shouldCheck){pendingCompletion={doorNum,time:now.getTime(),cpuNext};updateAttributionModalText(now,doorNum);byId('hour-attribution-modal').style.display='flex'}else finalizeCompletion(doorNum,now.getTime(),0,cpuNext)}
    function checkReqCustom(s){byId('req-custom-unloader').style.display=s.value==='Custom'?'block':'none'}
    function saveRequiredUnloader(){let unl=byId('req-unloader-select').value;if(unl==='Custom')unl=byId('req-custom-unloader').value.trim();if(!unl)return alert("Please select an unloader");if(unl!=="Unassigned"&&unl===byId('req-custom-unloader').value.trim())unl=unl.toLowerCase().split(' ').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' ');const d=doors[detailDoor];const now=Date.now();d.unloader=unl;d.status='active';if(!d.laborStart)d.laborStart=now;if(d.assignments.length>0){if(d.assignments[d.assignments.length-1].name==='Unassigned')d.assignments[d.assignments.length-1]={name:unl,start:now,end:null};else d.assignments.push({name:unl,start:now,end:null})}else d.assignments=[{name:unl,start:now,end:null}];saveDoors();closeModal('unloader-required-modal');completeDoor(detailDoor,true)}
    function resolveAttribution(choice){closeModal('hour-attribution-modal');if(!pendingCompletion)return;let offset=0;if(choice==='Previous')offset=(minutesIntoShiftHour(new Date(pendingCompletion.time))+1)*60000;finalizeCompletion(pendingCompletion.doorNum,pendingCompletion.time,offset,pendingCompletion.cpuNext!=null?pendingCompletion.cpuNext:false);pendingCompletion=null}
    function moveDoor(destination,countAsCompletion=false){const d=doors[detailDoor],now=Date.now();if(d.assignments&&d.assignments.length>0){const last=d.assignments[d.assignments.length-1];if(!last.end)last.end=now}const assistantNames=(d.assignments||[]).map(a=>a.name).filter(n=>n!==d.unloader&&n!=='Unassigned');d.start=Math.min(d.start,now);const status=(destination==='Incomplete')?'incomplete':'moved';const logEntry={door:detailDoor,id:d.id,account:d.account||"",type:d.type,unloader:d.unloader,assistants:assistantNames,helpers:closedHelpers(d,now,d.unloader),start:d.start,end:now,dateKey:dateKeyFromTs(now),shiftKey:currentShiftKey(),duration:now-d.start,durationMinutes:Math.round((now-d.start)/60000),statOffset:0,logId:d.logId,duplicate:d.isDuplicate||false,completionHour:countAsCompletion?getCompletionHour(now):'',cpuOptions:d.cpuOptions||[],status:status,moveDest:destination,...doorTimings(d,now)};historyLog.unshift(logEntry);const mins=ms=>ms==null?null:Math.round(ms/60000);sendToWebhook({...logEntry,laborStart:d.laborStart||null,dwellMinutes:mins(logEntry.dwellMs),idleBeforeMinutes:mins(logEntry.idleMs)},'end');saveHistory();doors[detailDoor]={status:'empty',start:0,id:'',type:'',unloader:'',unavailable:false,lastCompletionTime:now,assignments:[]};saveDoors();renderDashboard();showSaveToast()}
    function finalizeCompletion(doorNum,endTime,offset,cpuNext=false){const d=doors[doorNum];
        // A start time set for later tonight, and the trailer finished before it.
        let start=Math.min(d.start,endTime);const laborStart=Math.min(d.laborStart||d.start,endTime);if(start!==d.start){d.start=start;if(d.laborStart)d.laborStart=laborStart}if(d.assignments&&d.assignments.length>0){const last=d.assignments[d.assignments.length-1];if(!last.end)last.end=endTime}const durationMap={};if(d.assignments&&d.assignments.length>0){d.assignments.forEach(a=>{if(a.name==='Unassigned')return;const dur=(a.end||endTime)-a.start;if(!durationMap[a.name])durationMap[a.name]=0;durationMap[a.name]+=dur})}else{if(d.unloader!=='Unassigned')durationMap[d.unloader]=endTime-laborStart}let primaryUnloader=d.unloader,maxDur=-1;Object.keys(durationMap).forEach(name=>{if(durationMap[name]>maxDur){maxDur=durationMap[name];primaryUnloader=name}});if(!primaryUnloader||primaryUnloader==='Unassigned')primaryUnloader="Unknown";const helpers=closedHelpers(d,endTime,primaryUnloader);const assistants=Object.keys(durationMap).filter(n=>n!==primaryUnloader&&!helpers.some(h=>h.name===n));const doorDuration=endTime-start;const unloadDuration=endTime-laborStart;const dwellMinutes=Math.round((laborStart-start)/60000);const timings=doorTimings(d,endTime);timings.dwellMs=Math.max(0,laborStart-start);const idleBeforeMinutes=timings.idleMs===null?null:Math.round(timings.idleMs/60000);const logEntry={door:doorNum,id:d.id,account:d.account||"",type:d.type,unloader:primaryUnloader,assistants:assistants,helpers,start:start,laborStart:laborStart,end:endTime,dateKey:dateKeyFromTs(endTime),shiftKey:currentShiftKey(),duration:doorDuration,durationMinutes:Math.round(doorDuration/60000),unloadDurationMinutes:Math.round(unloadDuration/60000),dwellMinutes:dwellMinutes,idleBeforeMinutes:idleBeforeMinutes,...timings,statOffset:offset,logId:d.logId,duplicate:d.isDuplicate||false,completionHour:getCompletionHour(endTime-offset),cpuOptions:d.cpuOptions||[],status:'completed',noteSnapshot:d.type==='Wally'?getNoteObj(d.id):null};closeModal('active-detail-modal');historyLog.unshift(logEntry);sendToWebhook(logEntry,'end');
        // Share sheet logic:
        // Wally + cpuNext=false: "Door X done"
        // Wally + cpuNext=true:  "Door X done" -> then "Door X CPU"
        // CPU   + cpuNext=true:  "Door X CPU" only (no "done" first)
        // Share sheet logic:
        // Wally + cpuNext=false: "Door X done"
        // Wally + cpuNext=true:  "Door X done\nDoor X CPU"  (both lines, single share)
        // CPU   + cpuNext=true:  "Door X CPU"
        // CPU   + cpuNext=false: no share
        const skipShare=!!(byId('chk-skip-share')&&byId('chk-skip-share').checked);
        if(navigator.share&&!skipShare){
            let shareText='';
            if(d.type==='Wally'){
                // Wally done: always share. If CPU next, append second line.
                shareText=cpuNext?`Door ${doorNum} done\nDoor ${doorNum} CPU`:`Door ${doorNum} done`;
            }else if(d.type==='CPU'){
                // CPU done: share based on which replacement was selected
                if(cpuNext==='Wally')shareText=`Door ${doorNum} Wally`;
                else if(cpuNext==='CPU')shareText=`Door ${doorNum} CPU`;
            }
            if(shareText){
                navigator.share({text:shareText}).catch(err=>console.log('Share dismissed:',err));
            }
        }
        saveHistory();doors[doorNum]={status:'empty',start:0,laborStart:null,id:'',type:'',unloader:'',unavailable:false,lastCompletionTime:endTime,assignments:[]};saveDoors();renderDashboard();showSaveToast()}
    function updateStats(){const{thisHourStart,thisHourEnd,lastHourStart,lastHourEnd}=getShiftTimeWindows();let tw=0,tc=0,hw=0,lhw=0;thisShiftLogs().forEach(l=>{if(!logCounts(l))return;const t=l.end-(l.statOffset||0);if(l.type==='Wally'){tw++;if(t>=thisHourStart.getTime()&&t<thisHourEnd.getTime())hw++;else if(t>=lastHourStart.getTime()&&t<lastHourEnd.getTime())lhw++}else if(l.type==='CPU')tc++});byId('stat-total-wally').innerText=tw;byId('stat-total-cpu').innerText=tc;byId('stat-hour-wally').innerText=hw;byId('stat-last-wally').innerText=lhw;const ov=byId('stat-total-overall');if(ov)ov.innerText=tw+tc;}
    function nowOrFrozen(){return(shiftState==='idle'&&shiftEndTime)?shiftEndTime:Date.now();}
    function renderDashboard(){updateStats();updateAverages();if(byId('tab-logs').classList.contains('active'))renderLogStats();updateNameplateHours();renderDoorGrid()}
    function openActiveDetails(doorNum){detailDoor=doorNum;const d=doors[doorNum];setSheetDoor('detail',doorNum);byId('detail-type').innerText=d.type;byId('detail-id').innerText=d.id;byId('detail-unloader').innerText=d.unloader||"Unassigned";byId('detail-time').innerText=new Date(d.start).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});const now=Date.now();showDoorHelpers(doorNum);byId('detail-duration').innerText=Math.max(0,Math.floor((now-d.start)/60000))+"m";const ar=byId('row-account');if(d.account){ar.style.display='flex';byId('detail-account').innerText=d.account}else ar.style.display='none';const rowOpts=byId('row-cpu-opts');if(d.type==='CPU'&&d.cpuOptions&&d.cpuOptions.length>0){rowOpts.style.display='flex';byId('detail-cpu-opts').innerText=d.cpuOptions.join(', ')}else rowOpts.style.display='none';const laborStart=d.laborStart||d.start;const dwell=Math.round((laborStart-d.start)/60000);if(d.laborStart&&d.laborStart>d.start){byId('row-labor-start').style.display='flex';byId('detail-labor-time').innerText=new Date(d.laborStart).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});byId('row-unload-time').style.display='flex';byId('detail-unload-duration').innerText=Math.max(0,Math.floor((now-d.laborStart)/60000))+"m";byId('row-dwell').style.display='flex';byId('detail-dwell').innerText=dwell+"m"}else{byId('row-labor-start').style.display='none';byId('row-unload-time').style.display='none';byId('row-dwell').style.display='none'}
        // Show CPU-next checkbox for both Wally and CPU doors, always reset it
        const cpuNextRow=byId('row-cpu-next');
        const wallyRow=byId('cpu-next-wally-row');
        const cpuRow=byId('cpu-next-cpu-row');
        const chk=byId('chk-cpu-next');
        const chkCpu=byId('chk-replace-cpu');
        const chkWally=byId('chk-replace-wally');
        // Reset all
        if(chk)chk.checked=false;
        if(chkCpu)chkCpu.checked=false;
        if(chkWally)chkWally.checked=false;
        // Set door number refs
        document.querySelectorAll('.cpu-next-door-num-ref').forEach(el=>el.innerText=doorNum);
        const cpuDoorSpan=byId('cpu-next-door-num');
        if(cpuDoorSpan)cpuDoorSpan.innerText=doorNum;
        if(cpuNextRow)cpuNextRow.style.display='block';
        if(d.type==='Wally'){
            if(wallyRow)wallyRow.style.display='block';
            if(cpuRow)cpuRow.style.display='none';
        }else{
            if(wallyRow)wallyRow.style.display='none';
            if(cpuRow)cpuRow.style.display='block';
        }
        const skipShareChk=byId('chk-skip-share');if(skipShareChk)skipShareChk.checked=false;
        byId('active-detail-modal').style.display='flex'}
    function openEditActiveModal(doorNum){const d=doors[doorNum];byId('edit-active-original-door').value=doorNum;byId('edit-active-id').value=d.id;byId('edit-active-account').value=d.account||"";const us=byId('edit-active-unloader');us.value=d.unloader||"";if(us.selectedIndex===-1){us.value='Custom';checkActiveCustomUnloader(us);byId('edit-active-custom-unloader').value=d.unloader}else checkActiveCustomUnloader(us);setEditActiveType(d.type);const opts=d.cpuOptions||[];byId('edit-active-chk-hott').checked=opts.includes('HOTT');byId('edit-active-chk-recycle').checked=opts.includes('RECYCLE');byId('edit-active-chk-gv').checked=opts.includes('GV');const arrDate=new Date(d.start);byId('edit-active-arrival-time').value=`${arrDate.getHours().toString().padStart(2,'0')}:${arrDate.getMinutes().toString().padStart(2,'0')}`;const laborSrc=d.laborStart||d.start;const labDate=new Date(laborSrc);byId('edit-active-labor-time').value=`${labDate.getHours().toString().padStart(2,'0')}:${labDate.getMinutes().toString().padStart(2,'0')}`;byId('edit-active-labor-time').dataset.autofill=d.laborStart?'':byId('edit-active-labor-time').value;const sel=byId('edit-active-door-select');sel.innerHTML='';for(let i=DOORS_START;i<=DOORS_END;i++){if(i===doorNum||doors[i].status==='empty'){const opt=document.createElement('option');opt.value=i;opt.innerText=`Door ${i}`;if(i===doorNum)opt.selected=true;sel.appendChild(opt)}}byId('edit-active-modal').style.display='flex'}
    function setEditActiveType(t){byId('active-opt-wally').classList.toggle('selected',t==='Wally');byId('active-opt-cpu').classList.toggle('selected',t==='CPU');byId('edit-active-modal').dataset.type=t;byId('edit-active-account-row').style.display=t==='CPU'?'block':'none';const optsContainer=byId('edit-active-options-container');if(optsContainer)optsContainer.style.display=(t==='CPU')?'block':'none';const idLabel=byId('edit-id-label');if(idLabel)idLabel.innerText=t==='Wally'?'Wally Number':'Trailer Number'}
    function checkActiveCustomUnloader(s){byId('edit-active-custom-unloader').style.display=s.value==='Custom'?'block':'none'}
    function saveActiveEdit(){const orig=parseInt(byId('edit-active-original-door').value),dest=parseInt(byId('edit-active-door-select').value);let unl=byId('edit-active-unloader').value;if(unl==='Custom')unl=byId('edit-active-custom-unloader').value.trim();if(!unl)unl="Unassigned";else if(unl!=="Unassigned"&&unl===byId('edit-active-custom-unloader').value.trim())unl=unl.toLowerCase().split(' ').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' ');const type=byId('edit-active-modal').dataset.type;let cpuOpts=[];if(type==='CPU'){if(byId('edit-active-chk-hott').checked)cpuOpts.push('HOTT');if(byId('edit-active-chk-recycle').checked)cpuOpts.push('RECYCLE');if(byId('edit-active-chk-gv').checked)cpuOpts.push('GV')}function parseTimeToTs(inputId,refTs){const val=byId(inputId).value;if(!val)return refTs;const[h,m]=val.split(':').map(Number);const ref=new Date(refTs);let d=new Date(ref);d.setHours(h,m,0,0);let diff=d.getTime()-ref.getTime();if(diff>12*3600000)d.setDate(d.getDate()-1);else if(diff<-12*3600000)d.setDate(d.getDate()+1);return d.getTime()}const newArrival=parseTimeToTs('edit-active-arrival-time',doors[orig].start);const newLaborRaw=parseTimeToTs('edit-active-labor-time',doors[orig].laborStart||doors[orig].start);const d=doors[orig],now=Date.now();
        // Dwell = arrival -> labor start. A staged door has no labor start yet, and the Labor
        // Start field is pre-filled with the arrival time only as a placeholder: saving it
        // unchanged used to record labor at arrival, i.e. 0 dwell. Staying Unassigned keeps
        // no labor start; assigning someone starts labor now unless a time was typed.
        const labInp=byId('edit-active-labor-time'),labUntouched=!!labInp.dataset.autofill&&labInp.value===labInp.dataset.autofill;
        let newLabor=newLaborRaw<newArrival?newArrival:newLaborRaw;
        if(unl==='Unassigned')newLabor=null;else if(!d.laborStart&&labUntouched)newLabor=Math.max(now,newArrival);let newAssignments=[...(d.assignments||[])];if(newArrival!==doors[orig].start&&newAssignments.length>0)newAssignments[0].start=newLabor;if(d.unloader!==unl){if(newAssignments.length>0)newAssignments[newAssignments.length-1].end=now;newAssignments.push({name:unl,start:now,end:null})}const newStatus=(unl==='Unassigned')?'staged':'active';const data={status:newStatus,start:newArrival,laborStart:newLabor,id:byId('edit-active-id').value.trim().toUpperCase(),account:byId('edit-active-account').value.trim().toUpperCase(),type:type,unloader:unl,unavailable:false,lastCompletionTime:doors[orig].lastCompletionTime,idleExcludeMs:d.idleExcludeMs||0,cpuOptions:cpuOpts,assignments:newStatus==='staged'?[]:newAssignments,helpers:newStatus==='staged'?[]:helpersOf(d).filter(h=>h.name!==unl),logId:d.logId};if(dest!==orig){
            // Idle belongs to the door, not the trailer: take the new bay's own last
            // completion and leave the old bay with the one it had.
            const to=doors[dest];data.lastCompletionTime=to.lastCompletionTime||null;data.idleExcludeMs=doorIdleExcludedMs(to,now);
            doors[dest]=data;doors[orig]={status:'empty',start:0,id:'',type:'',unloader:'',unavailable:false,lastCompletionTime:d.lastCompletionTime,unavailableMs:d.idleExcludeMs||0,assignments:[]}}else doors[orig]=data;saveDoors();sendToWebhook({stage:'update',door:dest,id:data.id,account:data.account||'',type:data.type,unloader:data.unloader||'',helpers:data.helpers,assistants:data.assignments?data.assignments.map(a=>a.name).filter(n=>n!==data.unloader):[],start:data.start,laborStart:data.laborStart,end:null,dateKey:dateKeyFromTs(data.start),durationMinutes:null,statOffset:0,logId:data.logId,duplicate:data.isDuplicate||false,completionHour:null,cpuOptions:data.cpuOptions||[],status:newStatus,manual:false,shiftStart:getShiftStartTime()},'update');closeModal('edit-active-modal');renderDashboard();showSaveToast()}
    function checkCustomUnloader(s){byId('input-custom-unloader').style.display=s.value==='Custom'?'block':'none'}
    function confirmArrival(stageOnly=false){const idVal=currentType==='Wally'?byId('input-wally-id').value:byId('input-trailer-id').value;if(!idVal)return alert("Missing ID");const fId=idVal.toUpperCase(),fAcc=(currentType==='CPU'?byId('input-account-id').value:'').toUpperCase();let unl=byId('select-unloader').value;if(unl==='Custom'){unl=byId('input-custom-unloader').value;if(unl)unl=unl.toLowerCase().split(' ').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' ')}let arrivalTime=Date.now(),cTime=byId('input-onboard-time').value;if(cTime){const now=new Date(),[h,m]=cTime.split(':').map(Number);const d=new Date(now);d.setHours(h,m,0,0);
        // Last night's time typed after midnight, or a start set for later tonight (8:00 PM
        // entered at 7:32). Always going back a day made those trailers 24 hours too long.
        if(d-now>12*3600000)d.setDate(d.getDate()-1);arrivalTime=d.getTime()}const noteFields=currentType==='Wally'?collectOnboardNoteFields():null;if(!stageOnly&&currentType==='Wally'){const dup=checkDuplicateWally(fId);if(dup){pendingWallyDuplicate={doorNum:currentDoor,wallyId:fId,unloader:unl||"Unassigned",startTime:arrivalTime,stageOnly:false,noteFields};byId('dup-wally-id').textContent=fId;byId('dup-door').textContent=`Door ${dup.door}`;byId('dup-time').textContent=new Date(dup.end).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});byId('dup-unloader').textContent=dup.unloader;byId('duplicate-wally-modal').style.display='flex';return}}let cpuOpts=[];if(currentType==='CPU'){if(byId('chk-hott').checked)cpuOpts.push('HOTT');if(byId('chk-recycle').checked)cpuOpts.push('RECYCLE');if(byId('chk-gv').checked)cpuOpts.push('GV')}const effectiveUnloader=stageOnly?'Unassigned':(unl||"Unassigned");const hasRealUnloader=effectiveUnloader!=='Unassigned';const laborStart=(stageOnly||!hasRealUnloader)?null:arrivalTime;const effectiveStatus=stageOnly?'staged':'active';const logId=Date.now().toString(36)+Math.random().toString(36).substr(2);doors[currentDoor]={status:effectiveStatus,start:arrivalTime,laborStart:laborStart,id:fId,account:fAcc,type:currentType,unloader:effectiveUnloader,isDuplicate:false,unavailable:false,lastCompletionTime:doors[currentDoor]?doors[currentDoor].lastCompletionTime:null,idleExcludeMs:doorIdleExcludedMs(doors[currentDoor],Date.now()),cpuOptions:cpuOpts,assignments:(stageOnly||!hasRealUnloader)?[]:[{name:effectiveUnloader,start:arrivalTime,end:null}],logId:logId};sendToWebhook({door:currentDoor,id:fId,account:fAcc,type:currentType,unloader:effectiveUnloader,assistants:[],start:arrivalTime,laborStart:laborStart,end:null,dateKey:dateKeyFromTs(arrivalTime),durationMinutes:null,statOffset:0,logId:logId,duplicate:false,completionHour:null,cpuOptions:cpuOpts,status:effectiveStatus,manual:false},'start');if(currentType==='Wally')commitOnboardingNoteFields(fId,noteFields,arrivalTime);else rememberCpuEntry(fId,fAcc);if(isFirstOnboard){isFirstOnboard=false;localStorage.setItem('ps9_is_first_onboard','false')}saveDoors();closeModal('input-modal');renderDashboard();showSaveToast();maybePromptStartShift(fId)}
    function openArrivalModal(specificDoor=null){if(specificDoor)currentDoor=specificDoor;else{currentDoor=null;for(let i=DOORS_START;i<=DOORS_END;i++)if(doors[i].status==='empty'&&!doors[i].unavailable){currentDoor=i;break}}if(!currentDoor)return alert("No bays available!");setSheetDoor('modal',currentDoor);loadUsual();byId('input-wally-id').value='';byId('input-trailer-id').value='';initCpuSuggest();resetCpuSuggest();byId('input-account-id').value='';byId('select-unloader').value="";byId('input-custom-unloader').style.display='none';byId('chk-hott').checked=false;byId('chk-recycle').checked=false;byId('chk-gv').checked=false;const tIn=byId('input-onboard-time');if(historyLog.length===0)tIn.value=getShiftStartTime();else{const now=new Date();tIn.value=`${now.getHours().toString().padStart(2,'0')}:${now.getMinutes().toString().padStart(2,'0')}`}const form=byId('onboard-form-container'),msg=byId('unavailable-msg');form.style.display=doors[currentDoor].unavailable?'none':'block';msg.style.display=doors[currentDoor].unavailable?'block':'none';const cpuOnly=!!config.cpuOnly;byId('onboard-type-selector').style.display=cpuOnly?'none':'';setType(cpuOnly?'CPU':'Wally');resetOnboardNoteFields();byId('input-modal').style.display='flex';if(!doors[currentDoor].unavailable)setTimeout(()=>{const f=byId(cpuOnly?'input-trailer-id':'input-wally-id');if(f)f.focus()},100);updateOnboardingNotePreview('')}
    // Time a door spends marked unavailable is not idle time. Track it so the next
    // trailer's idle (previous completion -> arrival) leaves it out.
    function doorIdleExcludedMs(d,now){if(!d)return 0;return(d.unavailableMs||0)+(d.unavailable&&d.unavailableSince?Math.max(0,now-d.unavailableSince):0)}
    function handleAvailabilityToggle(){const d=doors[currentDoor],now=Date.now();if(!d.unavailable){d.unavailable=true;d.unavailableSince=now}else{d.unavailableMs=doorIdleExcludedMs(d,now);d.unavailable=false;delete d.unavailableSince}saveDoors();renderDashboard();showSaveToast();closeModal('input-modal')}
    // CPU suggestion bar: up to 3 taps under the Trailer Number and Account Number
    // boxes, ranked by the sheet's counts (js/cpu-data.js) plus this phone's own
    // (ps9_cpu_seen, weighted x3 so what this crew types now wins). Nothing shows
    // unless it helps: a finished prefix, typed digits or an exact account hide it.
    const CPU_SUGGEST_MAX=3;
    function cpuSeen(){const o=loadJSON('ps9_cpu_seen',isObject,()=>({}));return{prefixes:isObject(o.prefixes)?o.prefixes:{},accounts:isObject(o.accounts)?o.accounts:{}}}
    function cpuScores(kind){const base=kind==='prefix'?CPU_PREFIX_COUNTS:CPU_ACCOUNT_COUNTS,seen=cpuSeen()[kind==='prefix'?'prefixes':'accounts'],out={};Object.keys(base).forEach(k=>out[k]=base[k]);Object.keys(seen).forEach(k=>out[k]=(out[k]||0)+3*(+seen[k]||0));return out}
    function rememberCpuEntry(trailerId,account){try{const s=cpuSeen(),m=String(trailerId||'').toUpperCase().match(/^([A-Z]{2,6})\d/);if(m)s.prefixes[m[1]]=(+s.prefixes[m[1]]||0)+1;const a=String(account||'').toUpperCase().replace(/\s+/g,'');if(/^[A-Z0-9]{3,8}$/.test(a))s.accounts[a]=(+s.accounts[a]||0)+1;localStorage.setItem('ps9_cpu_seen',JSON.stringify(s))}catch(e){}}
    function cpuSuggestions(kind,val){val=String(val||'').toUpperCase();const sc=cpuScores(kind),rank=(a,b)=>sc[b]-sc[a]||(a<b?-1:1);
        if(kind==='prefix'){const m=val.match(/^([A-Z]*)(.*)$/),letters=m[1],rest=m[2];if(letters&&rest)return[];if(!letters)return Object.keys(sc).sort(rank).slice(0,CPU_SUGGEST_MAX);if(sc[letters]!==undefined)return[];return Object.keys(sc).filter(k=>k.startsWith(letters)).sort(rank).slice(0,CPU_SUGGEST_MAX)}
        if(!val||sc[val]!==undefined&&!Object.keys(sc).some(k=>k!==val&&k.startsWith(val)))return[];const keys=Object.keys(sc).filter(k=>k!==val),starts=keys.filter(k=>k.startsWith(val)).sort(rank);return starts.concat(val.length>=2?keys.filter(k=>!k.startsWith(val)&&k.includes(val)).sort(rank):[]).slice(0,CPU_SUGGEST_MAX)}
    function attachCpuSuggest(inputId,kind){const inp=byId(inputId);if(!inp||inp.dataset.suggest)return;inp.dataset.suggest=kind;inp.setAttribute('autocomplete','off');inp.setAttribute('autocorrect','off');inp.setAttribute('spellcheck','false');const bar=document.createElement('div');bar.className='cpu-suggest';bar.id=inputId+'-suggest';inp.insertAdjacentElement('afterend',bar);inp.addEventListener('input',()=>renderCpuSuggest(inputId));inp.addEventListener('focus',()=>renderCpuSuggest(inputId))}
    function renderCpuSuggest(inputId){const inp=byId(inputId),bar=byId(inputId+'-suggest');if(!inp||!bar)return;const kind=inp.dataset.suggest,list=cpuSuggestions(kind,inp.value);if(kind==='prefix'&&!/^[A-Z]/.test(inp.value.toUpperCase()))inp.removeAttribute('inputmode');bar.innerHTML=list.map(v=>`<button type="button" class="cpu-suggest-opt" data-value="${v}" onmousedown="event.preventDefault()" onclick="pickCpuSuggest('${inputId}','${v}')">${v}</button>`).join('');bar.classList.toggle('show',list.length>0)}
    function pickCpuSuggest(inputId,v){const inp=byId(inputId);if(!inp)return;if(inp.dataset.suggest==='prefix'){const digits=inp.value.toUpperCase().replace(/^[A-Z]+/,'').replace(/^[\s-]+/,'');inp.value=v+digits;inp.setAttribute('inputmode','numeric')}else inp.value=v;renderCpuSuggest(inputId);renderUsualHint();if(inp.dataset.suggest==='prefix')inp.blur();inp.focus();const n=inp.value.length;try{inp.setSelectionRange(n,n)}catch(e){}}
    function initCpuSuggest(){attachCpuSuggest('input-trailer-id','prefix');attachCpuSuggest('input-account-id','account');attachCpuSuggest('manual-trailer-id','prefix');attachCpuSuggest('manual-account-id','account')}
    function resetCpuSuggest(){['input-trailer-id','input-account-id','manual-trailer-id','manual-account-id'].forEach(id=>{const b=byId(id+'-suggest');if(b){b.innerHTML='';b.classList.remove('show')}})}
    function setType(t){currentType=t;byId('opt-wally').classList.toggle('selected',t==='Wally');byId('opt-cpu').classList.toggle('selected',t==='CPU');byId('wally-inputs').style.display=t==='Wally'?'block':'none';byId('cpu-inputs').style.display=byId('cpu-cargo').style.display=t==='CPU'?'block':'none';renderUsualHint();updateOnboardNoteSummary()}
    // The averages under the totals, this shift: unload time (labor start to finish) of
    // counted Wallies and CPUs, and idle (a trailer done to the next one arriving).
    function updateAverages(){
        const live=shiftState!=='idle',u=usual||{};
        // The arrow is tonight against the last 30 days, once there are enough to compare.
        const set=(id,min,normal,n)=>{const el=byId(id);el.innerHTML=min===null?'--':fmtIdleMins(min)+trendArrow(trendDir(min,normal,n));return el};
        const unload=(id,t,normal)=>{const ms=live?thisShiftLogs().filter(l=>logCounts(l)&&l.type===t).map(logUnloadMs).filter(v=>v!==null):[],a=statAvg(ms);set(id,a===null?null:a/STAT_MIN,normal&&normal.avg,ms.length)};
        unload('avg-wally','Wally',u.wally);unload('avg-cpu','CPU',u.cpu);
        const st=idleStatsThisShift(),idle=live&&st.gaps?st.avg:null;
        set('open-bays-avg-idle',idle,u.idle,st.gaps).classList.toggle('alert',idle!==null&&Math.round(idle)>IDLE_ALERT_MINUTES)}
    // -- LOG FILTERS ------------------------------------------
    // The door buttons above the list act at once. The filter window works on a copy
    // (logFilterDraft) so every tap shows straight away, and Show Logs applies it.
    const NO_LOG_FILTER={door:'All',unloader:'All',type:'All',timeRange:'All',search:'',date:'All'};
    let logFilterDraft=null;
    function logMatches(l,f){
        if(f.date!=='All'&&l.dateKey!==f.date)return false;
        if(f.door!=='All'&&l.door!=f.door)return false;
        if(f.unloader!=='All'&&l.unloader!==f.unloader)return false;
        if(f.type!=='All'&&l.type!==f.type)return false;
        if(f.search){
            const n=getNoteObj(l.id),note=n?(n.tags.map(t=>t.value).join(' ')+' '+(n.text||'')).toUpperCase():'';
            if(!l.id.includes(f.search)&&!(l.account||'').includes(f.search)&&String(l.door)!==f.search&&!note.includes(f.search))return false}
        if(f.timeRange!=='All'){
            const w=getShiftTimeWindows(),t=l.end-(l.statOffset||0),last=f.timeRange==='LastHour';
            if(t<(last?w.lastHourStart:w.thisHourStart).getTime()||t>=(last?w.lastHourEnd:w.thisHourEnd).getTime())return false}
        return true}
    function doorFilterButtons(cls,sel,fn){
        const b=(v,t,l)=>`<button type="button" class="${cls}${String(sel)===String(v)?' active':''}" aria-pressed="${String(sel)===String(v)}" aria-label="${l}" onclick="${fn}(${v==='All'?"'All'":v})">${t}</button>`;
        let h=b('All','All','All doors');for(let i=DOORS_START;i<=DOORS_END;i++)h+=b(i,i,'Door '+i);return h}
    function renderDoorChips(){byId('log-door-chips').innerHTML=doorFilterButtons('log-door-chip',activeLogFilter.door,'setLogFilter')}
    // Tapping the door that is already picked goes back to all of them.
    function setLogFilter(v){activeLogFilter.door=(v!=='All'&&String(activeLogFilter.door)===String(v))?'All':v;renderLogs()}
    function openFilterModal(){
        logFilterDraft={...activeLogFilter};
        // Names from the logs too, so someone no longer on the team can still be found.
        const names=[...new Set([...teamNamesSorted,...historyLog.map(l=>l.unloader).filter(Boolean)])].sort((a,b)=>a.localeCompare(b));
        byId('filter-unloader-select').innerHTML='<option value="All">All Unloaders</option>'+names.map(n=>`<option value="${escHTML(n)}">${escHTML(n)}</option>`).join('');
        renderFilterDraft();byId('filter-modal').style.display='flex'}
    function renderFilterDraft(){
        const f=logFilterDraft,n=historyLog.filter(l=>logMatches(l,f)).length;
        byId('filter-grid').innerHTML=doorFilterButtons('filter-btn',f.door,'pickFilterDoor');
        byId('filter-type-grid').innerHTML=['All','Wally','CPU'].map(t=>`<button type="button" class="filter-btn${f.type===t?' active':''}" aria-pressed="${f.type===t}" onclick="pickLogFilter('type','${t}')">${t}</button>`).join('');
        byId('filter-unloader-select').value=f.unloader;byId('filter-date-input').value=f.date==='All'?'':f.date;
        byId('filter-apply-btn').textContent=n?`Show ${n} Log${n===1?'':'s'}`:'No Logs Match'}
    function pickLogFilter(k,v){logFilterDraft[k]=v;renderFilterDraft()}
    function pickFilterDoor(v){pickLogFilter('door',v)}
    function resetFilterDraft(){logFilterDraft={...NO_LOG_FILTER};renderFilterDraft()}
    function applyFilter(){activeLogFilter=logFilterDraft;byId('log-search').value=activeLogFilter.search;closeModal('filter-modal');renderLogs()}
    function clearLogFilter(){activeLogFilter={...NO_LOG_FILTER};byId('log-search').value='';renderLogs()}
    // Opening Logs from a dashboard tile or a door starts from a clean filter.
    function openLogsWith(f){
        ['input-modal','active-detail-modal','door-options-modal','door-history-modal'].forEach(closeModal);
        activeLogFilter={...NO_LOG_FILTER,...f};byId('log-search').value='';switchTab('logs')}
    function viewStatLogs(type){openLogsWith(type==='Hour-0'?{timeRange:'ThisHour',type:'Wally'}:type==='Hour-1'?{timeRange:'LastHour',type:'Wally'}:type==='All'?{}:{type})}
    function viewDoorLogs(n){openLogsWith({door:n})}
    let currentVisibleLogs=50,filteredLogsCache=[];
    function renderLogs(){const list=byId('logs-list');if(!list)return;const filterDisplay=byId('active-filter-display'),filterText=byId('filter-text-display'),sVal=byId('log-search').value.trim().toUpperCase();activeLogFilter.search=sVal;renderSheetSearch(sVal);filteredLogsCache=[];historyLog.forEach((l,masterIndex)=>{if(logMatches(l,activeLogFilter))filteredLogsCache.push({log:l,masterIndex:masterIndex})});const isFiltering=Object.values(activeLogFilter).some(v=>v!=='All'&&v!=='');if(filterDisplay){filterDisplay.style.display=isFiltering?'flex':'none';if(isFiltering){const p=[];if(activeLogFilter.date!=='All')p.push(activeLogFilter.date);if(activeLogFilter.door!=='All')p.push("Door "+activeLogFilter.door);if(activeLogFilter.unloader!=='All')p.push(activeLogFilter.unloader);if(activeLogFilter.type!=='All')p.push(activeLogFilter.type);if(activeLogFilter.timeRange!=='All')p.push(activeLogFilter.timeRange==='ThisHour'?'This hour':'Last hour');if(activeLogFilter.search)p.push(`"${activeLogFilter.search}"`);filterText.innerText=p.join(' + ')}}renderDoorChips();byId('log-filter-btn').classList.toggle('active',isFiltering);list.innerHTML='';currentVisibleLogs=50;renderLogBatch();renderLogStats()}
    function renderLogBatch(){const list=byId('logs-list'),loadMore=byId('logs-load-more');if(filteredLogsCache.length===0){list.innerHTML='<div style="text-align:center;color:var(--text-muted);margin-top:20px;">No logs found.</div>';loadMore.style.display='none';return}const frag=document.createDocumentFragment(),batch=filteredLogsCache.slice(list.children.length,currentVisibleLogs);batch.forEach(item=>{const l=item.log,idx=item.masterIndex,card=document.createElement('div');card.className='log-card';const dur=Math.round(l.duration/60000);const unloadDur=l.unloadDurationMinutes!=null?l.unloadDurationMinutes:dur;const dwell=l.dwellMinutes||0;let statusPill='';if(l.status==='moved')statusPill=`<span class="log-tag tag-gray"><i class="ph ph-arrows-left-right"></i> ${l.moveDest}</span>`;else if(l.status==='incomplete')statusPill=`<span class="log-tag tag-red"><i class="ph ph-x-circle"></i> Incomplete</span>`;else{statusPill=`<span class="log-tag tag-black">${l.type}</span>`;if(l.duplicate)statusPill+=` <span class="log-tag tag-red">DUP</span>`;if(l.type==='CPU'&&l.cpuOptions&&l.cpuOptions.length>0)l.cpuOptions.forEach(opt=>{statusPill+=` <span class="log-tag tag-gray">${opt}</span>`})}statusPill+=`<span class="log-tag tag-line">${l.completionHour?getHourText(l.completionHour):'--'}</span>`;if(l.manual)statusPill+=` <span class="log-tag tag-gray"><i class="ph ph-pencil-simple-line"></i> Manual</span>`;if(l.idleBeforeMinutes!=null&&l.idleBeforeMinutes>=0)statusPill+=` <span class="log-tag tag-idle"><i class="ph ph-timer"></i> Idle: ${l.idleBeforeMinutes}m</span>`;const timeRange=`${new Date(l.start).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})} - ${new Date(l.end).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}`;const hasN=l.type==='Wally'&&noteHasContent(l.id);const noteIcon=l.type==='Wally'?`<button class="note-icon-btn ${hasN?'has-note':''}" onclick="openNoteModal('${l.id}','log')"><i class="ph ph-note${hasN?'-pencil':''}"></i></button>`:'';const dwellStr=dwell>0?`<div class="log-footer-item" style="color:var(--accent-orange);"><i class="ph ph-hourglass"></i> Dwell ${dwell}m</div>`:'';card.innerHTML=`<div class="log-info"><div class="log-header-row"><span class="log-door-pill" onclick="viewDoorLogs(${l.door})">Door ${l.door}</span><div class="log-title">${l.id}${noteIcon}<span class="log-account">${l.account?l.account:''}</span></div></div><div class="log-tags-row">${statusPill}</div><div class="log-footer-row"><div class="log-footer-item"><i class="ph ph-user"></i> ${l.unloader}${escHTML(helpersOf(l).map(h=>' + '+h.name).join(''))}</div><div class="log-footer-item"><i class="ph ph-clock"></i> ${timeRange}</div>${dwellStr}</div></div><div class="log-right-col"><div style="text-align:right;"><div class="log-duration">${unloadDur}<span style="font-size:14px;font-weight:700;">m</span></div><div class="log-duration-label">Unload</div>${dwell>0?`<div style="font-size:10px;color:var(--text-muted);font-weight:600;margin-top:2px;">${dur}m Door</div>`:''}</div><div class="log-actions-row">${(Date.now()-l.end<120000&&l.status==='completed'&&!l.manual)?`<button class="log-mini-btn" onclick="revertLog(${idx})"><i class="ph ph-arrow-u-up-left"></i></button>`:''}<button class="log-mini-btn" onclick="openEditLogModal(${idx})"><i class="ph ph-pencil-simple"></i></button></div></div>`;frag.appendChild(card)});list.appendChild(frag);loadMore.style.display=(currentVisibleLogs<filteredLogsCache.length)?'block':'none'}
    function loadMoreLogs(){currentVisibleLogs+=50;renderLogBatch()}
    function revertLog(i){const l=historyLog[i];if(!l||l.manual||!doors[l.door]||Date.now()-l.end>120000||doors[l.door].status!=='empty')return alert("Cannot revert");doors[l.door]={status:'active',start:l.start,laborStart:l.laborStart||l.start,id:l.id,account:l.account,type:l.type,unloader:l.unloader,unavailable:false,lastCompletionTime:l.idleFrom||null,idleExcludeMs:l.idleExcludeMs||0,cpuOptions:l.cpuOptions||[],assignments:[{name:l.unloader,start:l.laborStart||l.start,end:null}],helpers:helpersOf(l).map(h=>({...h,end:h.end>=l.end?null:h.end})),logId:l.logId};historyLog.splice(i,1);saveDoors();saveHistory();renderDashboard();renderLogs()}
    function openEditLogModal(i){const l=historyLog[i];byId('edit-log-index').value=i;byId('edit-input-id').value=l.id;const sel=byId('edit-select-unloader');sel.innerHTML='<option value="">Unassigned</option>';teamNamesSorted.forEach(n=>{const o=document.createElement('option');o.value=n;o.innerText=n;sel.appendChild(o)});if(l.unloader&&l.unloader!=='Unassigned'&&!teamNamesSorted.includes(l.unloader)){const o=document.createElement('option');o.value=l.unloader;o.innerText=l.unloader+' (not on team)';sel.appendChild(o)}sel.value=l.unloader;setEditType(l.type);const opts=l.cpuOptions||[];byId('edit-log-chk-hott').checked=opts.includes('HOTT');byId('edit-log-chk-recycle').checked=opts.includes('RECYCLE');byId('edit-log-chk-gv').checked=opts.includes('GV');byId('edit-completion-hour').value=l.completionHour;fillLogTimes(l);showLogHelpers(l);byId('edit-log-modal').style.display='flex'}
    // -- CORRECTING A LOG'S TIMES -----------------------------
    const timeInputVal=(ts)=>{if(!ts)return'';const d=new Date(ts);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
    const LOG_TIME_FIELDS={start:'edit-log-arrival',labor:'edit-log-labor',end:'edit-log-finish'};
    // Moved and incomplete logs only know labor start through their dwell; none if it
    // was never assigned.
    function logLaborStart(l){if(l.status!=='completed'&&statNum(l.dwellMs))return l.dwellMs<l.end-l.start?l.start+l.dwellMs:null;return l.laborStart||(l.status==='completed'?l.start:null)}
    function fillLogTimes(l){const t={start:l.start,labor:logLaborStart(l),end:l.end};
        Object.keys(LOG_TIME_FIELDS).forEach(k=>{const el=byId(LOG_TIME_FIELDS[k]);el.value=el.dataset.was=timeInputVal(t[k])});previewLogTimes()}
    // Hour of the shift the log belongs to, which is not always the current one.
    function logShiftStart(l){const[y,mo,d]=(l.shiftKey||shiftKeyFromTs(l.end)).split('-').map(Number),[h,m]=getShiftStartTime().split(':').map(Number);return new Date(y,mo-1,d,h,m).getTime()}
    function logHourAt(l,ts){return Math.max(1,Math.floor((ts-logShiftStart(l))/3600000)+1)}
    // What came next on the door after this log: its idle runs from this finish time.
    function nextOnDoor(l){const log=historyLog.find(x=>x!==l&&x.door===l.door&&x.idleFrom===l.end);if(log)return{log,start:log.start,id:log.id};
        const d=doors[l.door];if(!d||d.lastCompletionTime!==l.end)return null;return{door:d,start:d.status==='empty'?null:d.start,id:d.id}}
    // Reads the form. A field left alone keeps its exact stored time, seconds included; a
    // typed one lands on whichever day is nearest the old time, so midnight works out.
    function readLogTimes(l){const was={start:l.start,labor:logLaborStart(l),end:l.end},t={};let changed=false,missing=false;
        Object.keys(LOG_TIME_FIELDS).forEach(k=>{const el=byId(LOG_TIME_FIELDS[k]);if(el.value===el.dataset.was){t[k]=was[k];return}
            changed=true;if(!el.value){t[k]=null;if(k!=='labor'||l.status==='completed')missing=true;return}
            const ref=was[k]||l.start,[h,m]=el.value.split(':').map(Number),d=new Date(ref);d.setHours(h,m,0,0);
            if(d-ref>12*3600000)d.setDate(d.getDate()-1);else if(ref-d>12*3600000)d.setDate(d.getDate()+1);t[k]=d.getTime()});
        const min=(ts)=>Math.floor(ts/60000),out={...t,changed,startChanged:t.start!==l.start,endChanged:t.end!==l.end,error:''};if(!changed)return out;
        if(missing)out.error='Arrived, Labor Start and Finished all need a time.';
        else if(min(t.end)<min(t.start))out.error='Finished is before Arrived.';
        else if(t.labor&&(min(t.labor)<min(t.start)||min(t.labor)>min(t.end)))out.error='Labor Start has to be between Arrived and Finished.';
        else if(t.end>Date.now())out.error='Finished is in the future.';
        else{const next=nextOnDoor(l);
            if(out.startChanged&&l.idleFrom&&min(t.start)<min(l.idleFrom))out.error=`Door ${l.door}'s trailer before this one finished at ${fmtStatClock(l.idleFrom)}. Fix that one first if it's wrong.`;
            else if(out.endChanged&&next&&next.start&&min(t.end)>min(next.start))out.error=`The next trailer on Door ${l.door} (${next.id}) arrived at ${fmtStatClock(next.start)}. Fix that one first if it's wrong.`}
        // Same minute, different seconds: keep them in order.
        if(!out.error){if(l.idleFrom&&out.startChanged)out.start=Math.max(out.start,l.idleFrom);if(out.labor)out.labor=Math.max(out.labor,out.start);out.end=Math.max(out.end,out.labor||out.start)}
        return out}
    function previewLogTimes(){const l=historyLog[parseInt(byId('edit-log-index').value)],el=byId('edit-log-times-preview');if(!l||!el)return;const t=readLogTimes(l);
        el.classList.toggle('error',!!t.error);if(t.error){el.textContent=t.error;return}
        const idle=t.startChanged?doorIdleGapMs({start:t.start,lastCompletionTime:l.idleFrom,idleExcludeMs:l.idleExcludeMs}):logIdleMs(l),m=(ms)=>fmtIdleMins(ms/60000);
        el.textContent=(idle===null?'':`Idle before ${m(idle)} \u00b7 `)+(t.labor?`Dwell ${m(t.labor-t.start)} \u00b7 Unload ${m(t.end-t.labor)}`:`Waited ${m(t.end-t.start)}, no labor start`)}
    // A new finish time moves the Completion Hour with it; it can still be changed after.
    function logFinishChanged(){const l=historyLog[parseInt(byId('edit-log-index').value)];previewLogTimes();if(!l||!l.completionHour)return;const t=readLogTimes(l);
        byId('edit-completion-hour').value=t.endChanged&&t.end?logHourAt(l,t.end):l.completionHour}
    function setLogIdle(l){l.idleMs=doorIdleGapMs({start:l.start,lastCompletionTime:l.idleFrom,idleExcludeMs:l.idleExcludeMs});if(l.status==='completed')l.idleBeforeMinutes=l.idleMs===null?null:Math.round(l.idleMs/60000)}
    // Everything derived from the times follows, including the next trailer's idle.
    function applyLogTimes(l,t){const next=t.endChanged?nextOnDoor(l):null,min=(ms)=>Math.round(ms/60000);
        l.start=t.start;l.end=t.end;l.timesSet=true;l.dateKey=dateKeyFromTs(t.end);l.duration=t.end-t.start;l.durationMinutes=min(l.duration);
        l.dwellMs=(t.labor||t.end)-t.start;
        if(t.labor){l.laborStart=t.labor;l.unloadDurationMinutes=min(t.end-t.labor);if(l.status==='completed')l.dwellMinutes=min(l.dwellMs)}
        if(t.startChanged&&l.idleFrom!==undefined)setLogIdle(l);
        if(next&&next.log){next.log.idleFrom=t.end;setLogIdle(next.log);if(next.log.status==='completed')sendToWebhook(next.log,'end')}
        else if(next){next.door.lastCompletionTime=t.end;saveDoors()}}
    function confirmLogEdit(){const i=parseInt(byId('edit-log-index').value),id=byId('edit-input-id').value.toUpperCase(),unl=byId('edit-select-unloader').value,type=byId('edit-log-modal').dataset.type;let cpuOpts=[];if(type==='CPU'){if(byId('edit-log-chk-hott').checked)cpuOpts.push('HOTT');if(byId('edit-log-chk-recycle').checked)cpuOpts.push('RECYCLE');if(byId('edit-log-chk-gv').checked)cpuOpts.push('GV')}const l=historyLog[i],times=readLogTimes(l);if(times.error)return alert(times.error);const newHour=parseInt(byId('edit-completion-hour').value);const oldId=historyLog[i].id;historyLog[i].id=id;historyLog[i].unloader=unl;if(l.helpers)l.helpers=l.helpers.filter(h=>h.name!==unl);historyLog[i].type=type;historyLog[i].cpuOptions=cpuOpts;
        if(times.changed)applyLogTimes(l,times);
        // An hour that differs from the finish time is recorded the way the grace window
        // does it, as an offset. The finish time itself is never bent to fit.
        if(newHour>0&&(newHour!==parseInt(l.completionHour)||times.endChanged)){l.completionHour=newHour;l.statOffset=logHourAt(l,l.end)===newHour?0:l.end-(logShiftStart(l)+newHour*3600000-5*60000)}
        if(wallyNotes[oldId]&&oldId!==id){wallyNotes[id]=wallyNotes[oldId];delete wallyNotes[oldId];saveNotes()}saveHistory();sendToWebhook(historyLog[i],'end');closeModal('edit-log-modal');renderLogs();renderDashboard();showSaveToast()}
    function openExportModal(){byId('export-modal').style.display='flex'}
    // toLocale strings use a narrow no-break space before AM/PM, which the PDF font and
    // some spreadsheets cannot show.
    const plainSpaces=(s)=>String(s).replace(/[\u202f\u00a0]/g,' ');
    const exportMins=(ms)=>ms===null?'':Math.round(ms/60000);
    function buildLogsCSV(){
        const cell=(v)=>{const s=plainSpaces(v==null?'':v);return/[",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s},yn=(v)=>v?'Yes':'No',when=(ts)=>ts?new Date(ts).toLocaleString():'';
        const head=['Type','ID','Account','Door','Unloader','Duration(mins)','StartTime','EndTime','StartHour','EndHour','Duplicate','Hour','Options','Status','Manual','MoveDest','LaborStart','Unload(mins)','Dwell(mins)','IdleBefore(mins)','ShiftDate','Assistants','Helpers'];
        const rows=historyLog.map(l=>[l.type,l.id,l.account,l.door,l.unloader,Math.round(l.duration/60000),when(l.start),when(l.end),new Date(l.start).getHours(),new Date(l.end).getHours(),yn(l.duplicate),l.completionHour,(l.cpuOptions||[]).join(';'),l.status||'completed',yn(l.manual),l.moveDest,
            when(l.manual&&!l.timesSet?null:logLaborStart(l)),exportMins(logUnloadMs(l)),exportMins(logDwellMs(l)),exportMins(logIdleMs(l)),l.shiftKey||shiftKeyFromTs(l.end),(l.assistants||[]).join(';'),helpersOf(l).map(h=>h.name+' '+Math.round(helperMins(h))+'m').join(';')]);
        return[head,...rows].map(r=>r.map(cell).join(',')).join('\n')+'\n'}
    function exportLogsCSV(){closeModal('export-modal');const a=document.createElement('a');a.href=window.URL.createObjectURL(new Blob([buildLogsCSV()],{type:'text/csv'}));a.download='wally-logs.csv';a.click()}
    // Same numbers as the Logs tab, from the same functions. Covers tonight, or the last
    // shift still on the phone when tonight has nothing yet.
    function exportLogsPDF(){closeModal('export-modal');if(!window.jspdf)return alert("PDF library loading.");
        const key=thisShiftLogs().length||!historyLog.length?currentShiftKey():historyLog[0].shiftKey||shiftKeyFromTs(historyLog[0].end),logs=thisShiftLogs(key),
            doc=new window.jspdf.jsPDF(),now=new Date(),avg=(a)=>a.length?fmtIdleMins(statAvg(a)):'--',mins=(ms)=>ms===null?'--':fmtIdleMins(ms/60000),clock=(ts)=>plainSpaces(fmtStatClock(ts)),
            hourly=hourlyStatsThisShift(key),idle=idleStatsThisShift(key),dwell=dwellStatsThisShift(key),counted=logs.filter(logCounts),unload=counted.map(logUnloadMs).filter(v=>v!==null).map(v=>v/60000);
        doc.setFontSize(18);doc.text(`PS9 Wally Tracker Report - ${new Date(key+'T12:00').toLocaleDateString()}`,14,20);
        doc.setFontSize(11);doc.text(plainSpaces(`Generated: ${now.toLocaleString()}`),14,28);
        doc.text(`Unloaded: ${counted.length}   Avg unload: ${avg(unload)}   Avg idle: ${idle.gaps?fmtIdleMins(idle.avg):'--'}   Avg dwell: ${dwell.waited?fmtIdleMins(dwell.avg):'--'}`,14,35);
        let y=44;const table=(title,head,body)=>{if(!body.length)return;if(y>250){doc.addPage();y=20}doc.setFontSize(13);doc.text(title,14,y);doc.autoTable({startY:y+3,head:[head],body,styles:{fontSize:9}});y=doc.lastAutoTable.finalY+12};
        const byDoor=(m)=>Object.entries(m).filter(([,d])=>d.c>0).sort((a,b)=>b[1].m-a[1].m||a[0]-b[0]);
        table('Unloaders',['Name','Wally','CPU','Total','Helped','Avg Unload'],Object.entries(unloaderStatsThisShift(key)).filter(([,s])=>statCredit(s)>0).sort((a,b)=>statCredit(b[1])-statCredit(a[1])||a[0].localeCompare(b[0])).map(([n,s])=>[n,s.w,s.c,s.t,s.helps.length||'',avg(s.unload)]));
        table('Hourly Breakdown',['Hour','Wally','CPU','Total','Avg Unload'],hourly.rows.map(r=>[getHourText(r.hour),r.w,r.c,r.t,avg(r.unload)]));
        table('Idle Time',['Door','Gaps','Avg','Longest','Total'],byDoor(idle.doors).map(([k,d])=>['Door '+k,d.c,fmtIdleMins(d.m/d.c),fmtIdleMins(d.max),fmtIdleMins(d.m)]));
        table('Dwell Time',['Door','Waited','Avg','Longest','Total'],byDoor(dwell.doors).map(([k,d])=>['Door '+k,d.c+' of '+d.n,fmtIdleMins(d.m/d.c),fmtIdleMins(d.max),fmtIdleMins(d.m)]));
        table('Trailers',['Arrived','Finished','Door','Type','ID','Unloader','Unload','Dwell','Idle','Hour'],logs.map(l=>{let type=l.type+(l.duplicate?' (DUP)':'');
            if(l.status==='moved')type=`MOVED: ${l.moveDest}`;else if(l.status==='incomplete')type='INCOMPLETE';else if(l.type==='CPU'&&l.cpuOptions&&l.cpuOptions.length)type+=`\n${l.cpuOptions.join(',')}`;
            return[clock(l.start),clock(l.end),l.door||'Manual',type,l.id,l.unloader||'Unassigned',mins(logUnloadMs(l)),mins(logDwellMs(l)),mins(logIdleMs(l)),logCounts(l)?getHourText(parseInt(l.completionHour)):'--']}));
        doc.save(`wally-report-${key}.pdf`)}
    function setEditType(t){byId('edit-opt-wally').classList.toggle('selected',t==='Wally');byId('edit-opt-cpu').classList.toggle('selected',t==='CPU');byId('edit-log-modal').dataset.type=t;const c=byId('edit-log-options-container');if(c)c.style.display=(t==='CPU')?'block':'none'}
    function setLaborTimeNow(){const n=new Date();byId('edit-active-labor-time').value=n.getHours().toString().padStart(2,'0')+':'+n.getMinutes().toString().padStart(2,'0');}
    // A CPU leaves the wall instead of being marked incomplete: logged as moved, never counted.
    const MOVE_OFF_WALL='Off the Wall';
    function openMoveMenu(){closeModal('active-detail-modal');
        const cpu=doors[detailDoor].type==='CPU',sel=byId('move-dest-select');
        sel.lastElementChild.value=cpu?MOVE_OFF_WALL:'Incomplete';sel.lastElementChild.textContent=cpu?MOVE_OFF_WALL:'Incomplete (no unload)';
        sel.onchange=()=>{byId('move-off-note').style.display=sel.value===MOVE_OFF_WALL?'':'none'};
        sel.selectedIndex=cpu?sel.options.length-1:0;sel.onchange();
        byId('move-menu-title').textContent=cpu?'Move Trailer':'Move / Mark Incomplete';byId('move-menu-modal').style.display='flex'}
