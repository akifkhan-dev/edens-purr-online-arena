import {support,issueRef,date,element} from './support-api.js';

const el=id=>document.getElementById(id);
const dialog=el('help-center'),form=el('bug-form'),note=el('help-note');
const sections={report:form,mine:el('my-reports'),install:el('install-pane')};
let installPrompt,installed=false,view,version=0;

const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function guide(){
  const done=installed||standalone();
  el('install-eden').hidden=done||!installPrompt;
  const android=/Android/i.test(navigator.userAgent);
  el('install-guide').textContent=done?'Eden’s Purr is installed.':
    installPrompt?'Choose Install above, then confirm in your browser.':
    android?'In Chrome on Android, open ⋮ and select Add to Home screen → Install.':
    /iPhone|iPad/i.test(navigator.userAgent)?'In Safari, tap Share → Add to Home Screen.':
    'In Chrome or Edge on desktop, use the install icon in the address bar or the browser’s Apps menu. On Android, use Chrome → ⋮ → Add to Home screen.';
}
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;guide()});
window.addEventListener('appinstalled',()=>{installed=true;installPrompt=null;guide()});
el('install-eden').onclick=async()=>{
  const prompt=installPrompt;if(!prompt)return;
  installPrompt=null;
  try{
    await prompt.prompt();
    if((await prompt.userChoice).outcome==='accepted')installed=true;
  }catch{note.textContent='Use the install option in your browser menu.'}
  guide();
};
if('serviceWorker' in navigator && window.isSecureContext)
  navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>{});

async function historyList(){
  const stamp=++version,list=el('report-list');
  list.replaceChildren(element('p','Looking up your reports…'));
  el('admin-link').hidden=true;
  try{
    const result=await support({op:'mine'});
    if(stamp!==version)return;
    el('admin-link').hidden=!result.admin;
    list.replaceChildren(element('small','Your friend code · '+result.code));
    if(!result.rows.length)list.append(element('p','You haven’t sent any reports yet.'));
    for(const r of result.rows){
      const card=element('article','');
      card.append(element('span',r.status,'badge'),element('b',issueRef(r.id)+' · '+r.category),
        element('small',r.area+' · '+date(r.created)),element('p',r.details));
      list.append(card);
    }
  }catch(err){if(stamp===version)list.replaceChildren(element('p',err.message))}
}
function tab(next){
  view=next;version++;
  note.textContent='';
  for(const [key,section] of Object.entries(sections))section.hidden=next!==key;
  for(const button of dialog.querySelectorAll('[data-help]'))button.setAttribute('aria-pressed',String(button.dataset.help===next));
  if(next==='mine')historyList();
  if(next==='install')guide();
  dialog.scrollTop=0;
}
function area(){
  if(el('graphics-help').open)return 'Startup';
  if(!el('wander').hidden)return 'Explore';
  return el('hud-overlay').classList.contains('hidden')?'Menu':'Arena';
}
function openHelp(next){
  if(document.pointerLockElement)document.exitPointerLock();
  if(!el('bug-text').value&&area()==='Startup')el('bug-category').value='Graphics';
  tab(next);dialog.showModal();
}
for(const b of document.querySelectorAll('[data-help-open]'))b.onclick=()=>openHelp(b.dataset.helpOpen);
for(const b of dialog.querySelectorAll('[data-help]'))b.onclick=()=>tab(b.dataset.help);
el('refresh-reports').onclick=historyList;
el('help-close').onclick=()=>dialog.close();
dialog.addEventListener('keydown',e=>e.stopPropagation());
window.addEventListener('keydown',e=>{
  if(e.key==='F8'&&!e.repeat&&!dialog.open){e.preventDefault();openHelp('report')}
});
form.onsubmit=async e=>{
  e.preventDefault();
  const details=el('bug-text').value.trim();
  if(details.length<8){note.textContent='Add at least eight characters about what happened.';return}
  const body={op:'report',area:area(),category:el('bug-category').value,details};
  if(el('bug-diag').checked)body.diagnostics={width:innerWidth,height:innerHeight,touch:navigator.maxTouchPoints>0,standalone:standalone()};
  const submit=form.querySelector('button');
  if(submit.disabled)return;
  submit.disabled=true;note.textContent='Sending…';
  try{
    const {id}=await support(body);
    if(el('bug-text').value.trim()===details)form.reset();
    if(view==='report')note.textContent='Report '+issueRef(id)+' received. Follow it in My reports.';
    if(view==='mine')historyList();
  }catch(err){if(view==='report')note.textContent=err.message+' Your draft is still here.'}
  finally{submit.disabled=false}
};
const pause=el('pause-note');
window.addEventListener('eden-paused',e=>{
  pause.querySelector('span').textContent='Multiplayer paused until '+date(e.detail)+'. Reload after the pause to rejoin.';
  pause.hidden=false;
});
pause.querySelector('button').onclick=()=>{pause.hidden=true};
