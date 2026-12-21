import {writeSlot,readWorld} from './explore.js';
import {localKey,syncSlots} from './cloud-sync.js';
import {accountPanel} from './account.js';

let scope='';
try{scope=localStorage.getItem('eden.activeScope')||'';}catch{}
export const slotKey=i=>localKey(i,scope);
export const pendingKey=i=>'eden.house.pending.'+scope+i;
export function vaultPanel(refresh,active){
 const el=id=>document.getElementById(id);
 const root=el('cloud-panel'),notice=el('cloud-note'),dialog=el('worlds'),settings=el('sync-options');
 let busy=false,epoch=0,profile,sync,open=false,conflicts=[];
 const entry=(text,run)=>{
   const v=document.createElement(run?'button':'p');v.textContent=text;
   if(run)v.onclick=run;root.append(v);return v;
 };
 const notify=(msg,problems=[])=>{
   conflicts=problems;
   el('sync-note').textContent=el('sync-hud').textContent=msg;
   el('sync-note').classList.toggle('attention',problems.length>0);
 };
 async function api(body){
   if(!profile)throw Error('Waiting for the game server. Local saves are still available.');
   const r=await fetch('/api/vault',{method:'POST',
     headers:{'Content-Type':'application/json','X-Eden-Vault':'1','X-Eden-Owner':profile.id},
     body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
   const data=await r.json().catch(()=>({}));
   if(!r.ok||(!data.ok&&data.owner!==profile.id)){
     throw Object.assign(Error(data.error||'Could not reach your cloud profile.'),{status:r.status});
   }
   return data;
 }
 async function request(body,done=draw){
   if(busy)return;
   const stamp=epoch;busy=true;notice.textContent='Contacting the server…';
   try{
     const data=await api(body);
     if(stamp!==epoch&&body.op!=='recover')return;
     notice.textContent='';await done(data);
   }catch(e){notice.textContent=e.message==='changed'?'A local slot changed. Refresh Cloud saves and try again.':e.message||'Local saves are still here.';}
   finally{busy=false;}
 }
 const list=()=>request({op:'list'});
 function draw({slots}){
   root.replaceChildren();
   for(let i=1;i<=3;i++){
     const s=slots[i],prev=localStorage.getItem(slotKey(i));
     const title=entry('Cloud '+i+' · '+(s?s.name+' · '+new Date(s.time).toLocaleString():'Empty'));
     if(conflicts.includes(i)){
       title.classList.add('attention');
       entry('Back up to keep this device’s version, or restore to keep the cloud version.');
     }
     if(prev)entry('Back up slot '+i,()=>{
       if(localStorage.getItem(slotKey(i))!==prev)return list();
       if(!s||confirm('Replace cloud slot '+i+' with this device’s save?'))request({op:'push',slot:i,version:s?.version||0,save:prev},async data=>{
         await sync.record(i,prev,data.slots[i].version);
         conflicts=conflicts.filter(x=>x!==i);draw(data);notice.textContent='Slot '+i+' backed up.';sync.schedule();
       });
     });
     if(s)entry('Restore slot '+i,()=>request({op:'pull',slot:i},async data=>{
       if(data.version!==s.version)throw Error('The cloud save has changed. Refresh and try again.');
       const world=readWorld(data.save);
       if(prev&&!confirm('Load '+world.name+' in slot '+i+'? The current local save will become its backup.'))return;
       writeSlot(localStorage,slotKey(i),prev,data.save);
       await sync.record(i,data.save,data.version);
       conflicts=conflicts.filter(x=>x!==i);refresh();draw({slots});notice.textContent='Restored slot '+i+'.';sync.schedule();
     }));
   }
   entry('Keep your one-use recovery key private. It grants access to your profile, wallet and cloud slots.');
   entry('Create a recovery key',()=>{
     if(confirm('Replace any previous unused recovery key?'))request({op:'issue'},d=>{
       const v=document.createElement('textarea');v.readOnly=true;v.value=d.key;
       v.setAttribute('aria-label','Private recovery key');root.replaceChildren(v);v.select();
       entry('Save this key privately now. You won’t see it again.');entry('Done',list);
     });
   });
   const input=document.createElement('input');input.type='password';input.autocomplete='off';input.placeholder='Recovery key';input.setAttribute('aria-label',input.placeholder);root.append(input);
   entry('Recover account',()=>{
     if(input.value.trim()&&confirm('Switch profiles? Keep your current recovery key first. Each profile has separate local slots.'))request({op:'recover',code:input.value.trim()},()=>location.reload());
   });
 }
 function show(){
   open=true;
   if(!sync){notice.textContent='Connect to the game server to use Cloud saves.';return;}
   settings.hidden=false;
   el('sync-enable').checked=sync.enabled();
   el('sync-now').disabled=!sync.enabled();
   accountPanel(el('account-panel'),profile,notice);
   el('public-code').value=profile.friendCode||'';
   el('copy-public-code').textContent='Copy code';
   el('copy-public-code').onclick=async()=>{
     const code=el('public-code'),button=el('copy-public-code');
     try{await navigator.clipboard.writeText(code.value);button.textContent='Copied!'}
     catch{code.focus();code.select();button.textContent='Code selected'}
   };
   el('cloud-open').scrollIntoView({block:'start'});
   list().then(()=>{if(open)el('cloud-open').scrollIntoView({block:'start'});});
 }
 el('cloud-open').onclick=show;
 el('sync-enable').onchange=async e=>{
   const on=e.target.checked;
   el('sync-now').disabled=!on;
   await sync.toggle(on);if(open)list();
 };
 el('sync-now').onclick=async()=>{await sync.run();if(open)list();};
 dialog.addEventListener('close',()=>{
   epoch++;open=false;settings.hidden=true;el('account-panel').replaceChildren();
   root.replaceChildren();notice.textContent='';
 });
 window.addEventListener('eden-profile',({detail:user})=>{
   if(!user.id||profile?.id===user.id)return;
   if(profile){sync?.stop();location.reload();return;}
   profile=user;
   try{
     // Adopt the original unscoped saves once. A newly signed-in profile
     // cannot claim the previous player's slots or queued house edits.
     if(!localStorage.getItem('eden.localOwner'))localStorage.setItem('eden.localOwner',user.id);
     const next=localStorage.getItem('eden.localOwner')===user.id?'':user.id+'.';
     if(scope!==next&&active()){notice.textContent='Reload to switch profiles.';return;}
     scope=next;
     localStorage.setItem('eden.activeScope',scope);
     if(dialog.open)refresh();
     sync=syncSlots({owner:user.id,storage:localStorage,key:slotKey,request:api,write:writeSlot,active,notify,
       refresh:()=>{if(dialog.open)refresh();}});
     if(sync.enabled())sync.run();else notify('Automatic sync off');
     if(open)show();
   }catch{notice.textContent='Allow site storage for cloud sync.';}
 });
 window.addEventListener('storage',e=>{
   if(e.key==='eden.activeScope'&&e.newValue!==scope){sync?.stop();location.reload();}
 });
 const resume=()=>{if(!document.hidden)sync?.run();};
 window.addEventListener('online',resume);
 document.addEventListener('visibilitychange',resume);
 return {changed:()=>sync?.schedule(),flush:()=>sync?.run(),removed:i=>sync?.removed(i)};
}
