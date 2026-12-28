"""Every window looks the same: header, close button, cards, fields and buttons, at 375px."""
import json
from playwright.sync_api import sync_playwright
from _shift import Shift

LOOK = """()=>{
  document.head.insertAdjacentHTML('beforeend','<style>*{animation:none!important;transition:none!important}</style>');
  const cs=(e,ks)=>{const c=getComputedStyle(e);return ks.map(k=>c[k]).join('|')},out={seen:{},bad:[],n:0};
  const same=(kind,id,v)=>{(out.seen[kind]=out.seen[kind]||{});(out.seen[kind][v]=out.seen[kind][v]||[]).push(id)};
  const size=e=>{const r=e.getBoundingClientRect();return Math.round(r.width)+'x'+Math.round(r.height)};
  openArrivalModal(12);openDoorOptions(12);openDoorHistory();openOnboardNotes();openFilterModal();openChecklist();
  document.querySelectorAll('.modal-overlay').forEach(m=>m.style.display='none');
  document.querySelectorAll('.modal-overlay,.h-modal-overlay').forEach(m=>{
    out.n++;const h=m.classList.contains('h-modal-overlay');h?m.classList.add('open'):m.style.display='flex';
    const sh=m.firstElementChild,head=sh.firstElementChild,id=m.id;
    if(!head||!head.classList.contains('sheet-head'))return out.bad.push(id+': no header');
    same('window',id,cs(sh,['backgroundColor','borderTopLeftRadius','paddingLeft','paddingTop']));
    same('title',id,cs(head.querySelector('h2'),['fontSize','fontWeight','color','textAlign','letterSpacing']));
    same('icon size',id,size(head.firstElementChild));
    const x=head.querySelector('.modal-close-btn');
    if(!x){if(id!=='hour-attribution-modal')out.bad.push(id+': no close button')}
    else{same('close',id,size(x)+cs(x,['backgroundColor','color']));
      const r=x.getBoundingClientRect(),s=sh.getBoundingClientRect();same('close place',id,Math.round(s.right-r.right)+'')}
    sh.querySelectorAll('.sheet-card').forEach(e=>same('card',id,cs(e,['backgroundImage','borderTopColor','borderTopLeftRadius'])));
    sh.querySelectorAll('.form-input:not(textarea)').forEach(e=>same('field',id,cs(e,['backgroundColor','borderTopColor','borderTopLeftRadius','fontFamily'])));
    sh.querySelectorAll('.btn-primary').forEach(e=>{
      const k=(e.className.match(/btn-(secondary|stage|danger)/)||['','main'])[1];
      same('button '+k,id,cs(e,['backgroundColor','color','fontSize','fontWeight','borderTopLeftRadius','minHeight'].filter(p=>!(p==='minHeight'&&e.closest('.note-custom-tag-row')))) .replace(/\\|58px$/,''))});
    if(sh.scrollWidth>sh.clientWidth)out.bad.push(id+': wider than the phone');
    sh.querySelectorAll('button,input,select,textarea').forEach(e=>{const r=e.getBoundingClientRect();
      if(r.width&&(r.left<0||r.right>innerWidth+0.5)&&!e.closest('.notes-filter-row'))out.bad.push(id+': '+(e.id||e.textContent)+' runs off the side')});
    sh.querySelectorAll('input[type=checkbox]').forEach(e=>{if(!e.classList.contains('switch')&&!e.closest('.option-toggle'))out.bad.push(id+': plain checkbox '+e.id)});
    h?m.classList.remove('open'):m.style.display='none'});
  return out}"""

with sync_playwright() as p:
    s = Shift(p); pg = s.pg
    raw = pg.evaluate("()=>fetch('index.html').then(r=>r.text())")
    r = pg.evaluate(LOOK)
    s.check('windows checked', r['n'] >= 37, True)
    s.check('problems', r['bad'], [])
    for kind, looks in r['seen'].items():
        if len(looks) > 1: print(json.dumps(looks, indent=1)[:900])
        s.check(f'{kind}: one look', len(looks), 1)
    part = raw[raw.index('<!-- WINDOWS'):]
    import re
    inline = [x for x in re.findall(r'style="([^"]*)"', part) if re.search(r'color|background|font|border', x)]
    s.check('no one-off colors or fonts in window markup', inline, [])
    s.done()
