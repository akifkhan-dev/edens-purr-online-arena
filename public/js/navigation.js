import {actionCode} from './preferences.js';
import {reliefMap} from './relief-map.js';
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
 const relief=reliefMap(map,cat),chart=relief.draw;
 el('atlas-open').addEventListener('click',chart);
 function keys(event){
   if(event.repeat||event.ctrlKey||event.metaKey||event.altKey||ctx.current()||document.querySelector('dialog[open]')||ctx.lens.active||explore.building||el('wander').hidden)return;
   const id={KeyI:'satchel',KeyL:'atlas-open',KeyX:'quick-wheel',KeyN:'nav-open'}[actionCode(event)];
   if(id){event.preventDefault();el(id).click();}
 }
 window.addEventListener('keydown',keys);
 return {legend,club,stop(){
   relief.remove();search.oninput=null;close();club.stop();panel.onclick=null;wheel.querySelectorAll(':scope > button').forEach(n=>n.remove());
   el('atlas-open').removeEventListener('click',chart);window.removeEventListener('keydown',keys);
   for(const id of ['nav-open','bag-shortcut','satchel','quick-wheel','saga-open','square-open','voice-open','sky-note'])el(id).onclick=null;
 }};
}
