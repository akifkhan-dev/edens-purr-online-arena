import {guardians} from './guardians.js';
import {square} from './square.js';
import {crops} from './haven-rules.js';
const el=id=>document.getElementById(id);
export function navigation(ctx){
 const {explore,cat,clear,fair,borough}=ctx;
 const panel=el('navigator'),wheel=el('orbit'),ui=el('pocket'),content=ui.querySelector('section'),map=el('isle-chart');
 const close=()=>{ui.close();wheel.close();panel.close();};
 function open(d){clear();close();d.showModal();d.scrollTop=0;}
 function page(title){
   ui.querySelector('h2').textContent=title;content.replaceChildren();
   content.classList.toggle('notes',title==='The lantern stage');
   open(ui);
 }
 function add(text,fn){
   const b=document.createElement(fn?'button':'p');b.textContent=text;if(fn)b.onclick=fn;content.append(b);
 }
 const options={...ctx,page,add,close};
 const legend=guardians(options),club=square(options);
 const to=id=>()=>{close();el(id).click();};
 function bag(){
   const w=explore.state,h=w.haven;
   page('Backpack');
   add(w.points+' house points · '+w.orbs+' orbs · '+w.yarn+' yarn');
   add('Seeds  /  Harvest\n'+crops.map((name,i)=>name+'   '+h.seeds[i]+'  /  '+h.basket[i]).join('\n'));
   add(w.owned.length+' building pieces · '+(w.album?.seen.length||0)+' discoveries · '+w.story.pics.length+' photos');
   add('Wallet, artifacts & shops',()=>{close();borough.inventory();});
   add('House inventory',to('open-builder'));add('Garden & skills',to('my-cat'));
   add('Collection book',()=>{close();fair.book();});
   add('Photo album',to('house-album'));
 }
 panel.onclick=e=>{
   if(e.target.closest('section button')&&e.target.id!=='save-world')panel.close();
 };
 const search=el('explore-search');
 function filter(){
   const text=search.value.toLowerCase().trim();
   for(const section of panel.querySelectorAll('section')){
     let found=false;
     for(const b of section.querySelectorAll('button')){
       const match=(b.textContent+' '+(b.title||'')).toLowerCase().includes(text);
       if(match)found=true;b.classList.toggle('filtered',!match);
     }
     section.classList.toggle('filtered',!found);
     if(section.previousElementSibling?.tagName==='H3')section.previousElementSibling.classList.toggle('filtered',!found);
   }
 }
 search.oninput=filter;
 el('nav-open').onclick=()=>{search.value='';filter();open(panel);};
 el('bag-shortcut').onclick=el('satchel').onclick=bag;
 el('quick-wheel').onclick=()=>open(wheel);
 el('saga-open').onclick=legend.book;
 el('square-open').onclick=()=>{close();fair.camp();};
 el('voice-open').onclick=legend.voices;
 const shortcuts=[['Map','atlas-open'],['Camera','photo-start'],['Home','go-home'],['Square','square-open'],['Story','saga-open'],['Town','town-open'],['Friends','friends-open'],['Save','save-world']];
 shortcuts.forEach(([text,id],j)=>{
   const a=j*Math.PI/4,b=document.createElement('button');b.textContent=text;
   b.style.left=(50+34*Math.sin(a))+'%';b.style.top=(50-34*Math.cos(a))+'%';b.onclick=to(id);wheel.append(b);
 });
 map.innerHTML='<svg viewBox="0 0 360 240" aria-hidden="true"><path fill="#fae2b2" stroke="#fff6cc" stroke-width="6" d="M25 116Q5 52 61 45Q82 12 136 36Q183 -8 222 30Q282 17 293 43Q364 61 319 125Q362 173 279 207Q239 197 183 231Q147 235 120 206Q27 229 38 167Z"/><path fill="#a1c780" d="M40 102Q35 43 98 65Q183 5 276 52L311 141Q242 219 170 206Q39 204 40 102Z"/><path stroke="#fff0be" fill="none" stroke-width="6" stroke-linecap="round" d="M59 72L180 120 294 75M54 160L180 120 284 156M180 36V205"/><ellipse cx="277" cy="169" rx="38" ry="19" fill="#478fbd"/><path d="M125 209L157 156 191 209Z M168 207L195 155 239 206Z" fill="#fff7eb"/></svg>';
 for(const [i,[name,x,y]] of [['Woods',20,31],['Caves',50,16],['Fields',80,31],['Lake',80,68],['Snowpaw',50,83],['Ruins',20,68],['Home',50,50]].entries()){
   const b=document.createElement('button');b.style.left=x+'%';b.style.top=y+'%';b.textContent=name;
   b.onclick=()=>{if(i===6){el('atlas').close();el('go-home').click();}else el('region-list').children[i].click();};map.append(b);
 }
 const pin=document.createElement('i');map.append(pin);
 function chart(){pin.style.left=50+cat.position.x*.30+'%';pin.style.top=50+cat.position.z*.34+'%';}
 el('atlas-open').addEventListener('click',chart);
 function keys(event){
   if(event.repeat||event.ctrlKey||event.metaKey||event.altKey||ctx.current()||document.querySelector('dialog[open]')||ctx.lens.active||explore.building||el('wander').hidden)return;
   const id={KeyI:'satchel',KeyL:'atlas-open',KeyX:'quick-wheel',KeyN:'nav-open'}[event.code];
   if(id){event.preventDefault();el(id).click();}
 }
 window.addEventListener('keydown',keys);
 return {legend,club,stop(){
   search.oninput=null;close();club.stop();panel.onclick=null;wheel.querySelectorAll(':scope > button').forEach(n=>n.remove());
   el('atlas-open').removeEventListener('click',chart);window.removeEventListener('keydown',keys);
   for(const id of ['nav-open','bag-shortcut','satchel','quick-wheel','saga-open','square-open','voice-open','sky-note'])el(id).onclick=null;
 }};
}
