import {writeSlot,readWorld} from './explore.js';
export function vaultPanel(refresh){
 const root=document.getElementById('cloud-panel'),notice=document.getElementById('cloud-note');
 const key=i=>'eden.explore.v1.'+i;
 let busy=false,epoch=0;
 const entry=(text,run)=>{
   const v=document.createElement(run?'button':'p');v.textContent=text;
   if(run)v.onclick=run;root.append(v);return v;
 };
 async function request(body,done=draw){
   if(busy)return;
   const stamp=epoch;busy=true;notice.textContent='Contacting the server…';
   try{
     const r=await fetch('/api/vault',{method:'POST',headers:{'Content-Type':'application/json','X-Eden-Vault':'1'},body:JSON.stringify(body)});
     const data=await r.json();
     if(stamp!==epoch&&body.op!=='recover')return;
     if(!r.ok)throw Error(data.error||'Try again later.');
     notice.textContent='';done(data);
   }catch(e){notice.textContent=e.message==='changed'?'A local slot changed. Refresh Cloud saves and try again.':e.message||'Server unavailable. Your local saves are still here.';}
   finally{busy=false;}
 }
 const list=()=>{root.parentElement.scrollTop=document.getElementById('cloud-open').offsetTop;request({op:'list'});};
 function draw({slots}){
   root.replaceChildren();
   for(let i=1;i<=3;i++){
     const s=slots[i],prev=localStorage.getItem(key(i));
     entry('Cloud '+i+' · '+(s?s.name+' · '+new Date(s.time).toLocaleString():'Empty'));
     if(prev)entry('Back up slot '+i,()=>{
       if(localStorage.getItem(key(i))!==prev)return list();
       if(!s||confirm('Replace cloud slot '+i+' with this device’s save?'))request({op:'push',slot:i,version:s?.version||0,save:prev},data=>{draw(data);notice.textContent='Slot '+i+' backed up.';});
     });
     if(s)entry('Restore slot '+i,()=>request({op:'pull',slot:i},data=>{
       if(data.version!==s.version)throw Error('The cloud save has changed. Refresh and try again.');
       const world=readWorld(data.save);
       if(prev&&!confirm('Load '+world.name+' in slot '+i+'? The current local save will become its backup.'))return;
       writeSlot(localStorage,key(i),prev,data.save);
       refresh();draw({slots});notice.textContent='Restored slot '+i+'.';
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
     if(input.value.trim()&&confirm('Switch profiles on this device? Save your current recovery key first. Local slots stay unchanged.'))request({op:'recover',code:input.value.trim()},()=>location.reload());
   });
 }
 document.getElementById('cloud-open').onclick=list;
 document.getElementById('worlds').addEventListener('close',()=>{epoch++;root.replaceChildren();notice.textContent='';});
}
