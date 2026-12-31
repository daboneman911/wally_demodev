// Wally Dashboard -- What is normal: the "usually 55 min" hint and the trend arrows.
// Loaded as a classic script from index.html; all files share one global scope.
//
// Logs are cleared from this phone after a day, so the sheet script works the figures out
// (usualTimes in apps-script/Code.gs, v6.22) and a small copy is kept here for offline.
// {wally:{mins,avg,dir}, cpu:{...}, idle, accounts:{ACC:[mins,dir]}}: mins is the median,
// avg the 30-day average, dir 1 when it has been getting slower and -1 when faster.

    const USUAL_KEY='ps9_usual',USUAL_FRESH_MS=12*3600000,USUAL_RETRY_MS=3600000,TREND_MIN_COUNT=3,TREND_SHARE=0.1;
    let usual=null;
    function loadUsual(){
        const saved=loadJSON(USUAL_KEY,isObject,()=>({}));usual=isObject(saved.data)?saved.data:null;
        const wait=saved.got&&saved.got===saved.tried?USUAL_FRESH_MS:USUAL_RETRY_MS;
        if(!sheetPasscode()||!navigator.onLine||Date.now()-(saved.tried||0)<wait)return;
        saved.tried=Date.now();localStorage.setItem(USUAL_KEY,JSON.stringify(saved));
        return lookupSheet('',{usual:true}).then(res=>{
            if(!isObject(res.usual))return;            // no signal, or a script before v6.22
            usual=saved.data=res.usual;saved.got=saved.tried;localStorage.setItem(USUAL_KEY,JSON.stringify(saved));
            renderUsualHint();updateAverages()})}
    // Up is slower, down is faster.
    function trendArrow(dir){return dir>0?'<i class="ph ph-arrow-up trend up" role="img" aria-label="slower than usual"></i>':dir<0?'<i class="ph ph-arrow-down trend down" role="img" aria-label="faster than usual"></i>':''}
    function trendDir(now,normal,count){if(now===null||!normal||count<TREND_MIN_COUNT)return 0;const d=(now-normal)/normal;return d>=TREND_SHARE?1:d<=-TREND_SHARE?-1:0}
    function renderUsualHint(){
        const el=byId('usual-hint');if(!el)return;
        const cpu=currentType==='CPU',acc=cpu?byId('input-account-id').value.trim().toUpperCase():'';
        const own=usual&&usual.accounts&&Object.prototype.hasOwnProperty.call(usual.accounts,acc)?usual.accounts[acc]:null;
        const all=usual&&usual[cpu?'cpu':'wally'],mins=own?own[0]:all&&all.mins,dir=own?own[1]:all&&all.dir;
        el.style.display=mins?'':'none';
        el.innerHTML=mins?`<i class="ph ph-timer"></i><span>${own?escHTML(acc):cpu?'CPUs':'Wallies'} usually <b>${Math.round(mins)} min</b></span>${trendArrow(dir)}`:''}
