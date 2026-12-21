// Game logic uses the original action codes. Only hardware events go through this map.
const groups = {
  'Movement': {KeyW:'Forward',KeyS:'Back',KeyA:'Left',KeyD:'Right',ShiftLeft:'Sprint',KeyE:'Hop',Space:'Boop / dash'},
  'Actions': {KeyG:'Interact',KeyF:'Collect',KeyQ:'Senses / power',Digit1:'Purr',KeyM:'Meow',Digit4:'Cheer'},
  'Camera': {KeyZ:'Turn left',KeyC:'Turn right',KeyR:'Recenter',Minus:'Zoom out',Equal:'Zoom in',KeyV:'Change view'},
  'Menus & exploration': {KeyO:'Settings',KeyP:'PawPhone / purr',KeyN:'Navigator',KeyI:'Backpack',KeyL:'Atlas',KeyX:'Quick wheel',KeyJ:'Journal',KeyB:'Build',KeyH:'Go home',KeyT:'Trail'}
};
const labels=Object.assign({},...Object.values(groups));
const actions=Object.keys(labels);
const allowed=code=>/^(Key[A-Z]|Digit[0-9]|Space|ShiftLeft|Minus|Equal|Comma|Period|Slash|BracketLeft|BracketRight)$/.test(code);
const names={ShiftLeft:'Shift',Minus:'-',Equal:'=',Comma:',',Period:'.',Slash:'/',BracketLeft:'[',BracketRight:']'};
const short=code=>names[code]||code.replace(/^(Key|Digit)/,'');
const physical=code=>code==='ShiftRight'?'ShiftLeft':code;

export function keyboard(saved={}){
  let keys,reverse;
  function load(data){
    keys=Object.fromEntries(actions.map(a=>[a,data?.[a]??a]));
    reverse=new Map(actions.map(a=>[keys[a],a]));
    if(reverse.size!==actions.length||!Object.values(keys).every(k=>typeof k==='string'&&allowed(k))) load({});
  }
  load(saved);
  return {
    code(input){
      const key=physical(input);
      if(!allowed(key))return key;
      return reverse.get(key) || (key==='Digit2'?'KeyM':null);
    },
    label:a=>short(keys[a]),
    assign(action,input){
      const next=physical(input);
      if(!actions.includes(action)||!allowed(next))return false;
      const other=reverse.get(next);
      if(other)keys[other]=keys[action];
      keys[action]=next;
      load(keys);
      return other===action?null:other;
    },
    reset:()=>load({}),
    snapshot:()=>({...keys})
  };
}
let stored;
try{stored=JSON.parse(localStorage.getItem('eden.device.keys'));}catch{}
const mapping=keyboard(stored);
export const actionCode=e=>mapping.code(e.code);
export const shortcut=mapping.label;
const el=id=>document.getElementById(id);
function showHints(){
  for(const node of document.querySelectorAll('[data-key]'))node.textContent=shortcut(node.dataset.key);
  for(const [id,name,key] of [['trip-action','Interact','KeyG'],['phone-open','PawPhone','KeyP'],['btn-pounce','Boop or dash','Space'],['btn-hop','Hop','KeyE'],['cat-senses','Senses','KeyQ'],['arena-settings','Settings','KeyO'],
    ['journal-open','Discovery journal','KeyJ'],['nav-open','Explore menu','KeyN'],
    ['atlas-open','Island map','KeyL'],['quick-wheel','Action wheel','KeyX'],['satchel','Backpack','KeyI']]){
    const button=el(id),value=shortcut(key);
    button.setAttribute('aria-keyshortcuts',value);
    button.title=name+' ('+value+')';
    if(button.hasAttribute('aria-label'))button.setAttribute('aria-label',button.title);
  }
  el('joystick-zone').title='Move with '+['KeyW','KeyA','KeyS','KeyD'].map(shortcut).join(' / ')+' or arrows. Tab toggles the cursor. '+shortcut('KeyR')+' recenters.';
}
export function setupPreferences({audio,devicePref,clear,refresh}){
  const dialog=el('game-settings'),notice=el('mapping-message'),list=el('binding-list');
  let waiting;
  function cancel(){
    if(waiting)waiting.removeAttribute('aria-pressed');
    waiting=null;
    notice.textContent='Select an action, then press a key. Shared keys swap actions.';
  }
  function persist(){
    try{localStorage.setItem('eden.device.keys',JSON.stringify(mapping.snapshot()));}
    catch{notice.textContent+=' Storage unavailable. Changes apply until reload.';}
    clear();
    showHints();
  }
  for(const [heading,entries] of Object.entries(groups)){
    const title=document.createElement('h3');
    title.textContent=heading;
    list.append(title);
    for(const [code,label] of Object.entries(entries)){
      const btn=document.createElement('button'),key=document.createElement('kbd');
      key.dataset.key=code;
      btn.dataset.bind=code;
      btn.append(label,key);
      btn.onclick=()=>{
        const active=btn===waiting;
        cancel();
        if(active)return;
        waiting=btn;
        btn.setAttribute('aria-pressed','true');
        notice.textContent='Press a new key for '+label+' or Esc to cancel.';
      };
      list.append(btn);
    }
  }
  dialog.addEventListener('keydown',e=>{
    if(!waiting)return;
    if(e.code==='Tab'){cancel();return;}
    e.preventDefault();
    e.stopPropagation();
    if(e.code==='Escape'){cancel();return;}
    if(e.repeat)return;
    const id=waiting.dataset.bind;
    const other=e.ctrlKey||e.metaKey||e.altKey?false:mapping.assign(id,e.code);
    if(other===false){notice.textContent='Choose a letter, number, Shift, Space, − = , . / [ ] or Esc to cancel.';return;}
    cancel();
    notice.textContent=labels[id]+' → '+shortcut(id)+(other?' · '+labels[other]+' → '+shortcut(other):'');
    persist();
  },true);
  el('reset-keys').onclick=()=>{
    cancel();mapping.reset();notice.textContent='Original shortcuts restored.';persist();
  };
  dialog.querySelector('details').open=matchMedia('(pointer:coarse)').matches;
  const panes=[...dialog.querySelectorAll('[data-pane]')];
  for(const tab of panes)tab.onclick=()=>{
    cancel();
    for(const item of panes){
      item.setAttribute('aria-pressed',String(item===tab));
      el(item.dataset.pane).hidden=item!==tab;
    }
    el('preferences-body').scrollTop=0;
  };
  for(const button of document.querySelectorAll('[data-settings]'))button.onclick=()=>{
    button.closest('dialog')?.close();
    clear();
    panes[0].click();
    dialog.showModal();
    refresh();
  };
  dialog.onclose=()=>{cancel();clear();refresh();};
  dialog.querySelectorAll('[data-done]').forEach(b=>b.onclick=()=>dialog.close());
  el('master-vol').value=audio.masterVolume*100;
  el('master-vol').oninput=e=>{
    audio.masterVolume=Number(e.target.value)/100;
    devicePref('master',e.target.value);
    audio.syncMixer();
  };
  el('mute-all').checked=audio.muted;
  el('mute-all').onchange=e=>{
    audio.muted=e.target.checked;
    devicePref('muted',audio.muted);
    audio.syncMixer();
  };
  for(const id of ['reduce-motion','invert-look']){
    const box=el(id);
    box.checked=devicePref(id)==='true';
    document.body.classList.toggle(id,box.checked);
    box.onchange=()=>{
      document.body.classList.toggle(id,box.checked);
      devicePref(id,box.checked);
    };
  }
  showHints();
  cancel();
}
