// Local progress remains playable offline. Only the browser that opts in
// may exchange saves, and the server verifies the expected profile and revision.
export const localKey=(slot,scope='')=>'eden.explore.v1.'+scope+slot;

export function planSync(local,remote,base,active=false){
  if(!local)return remote&&!base?.deleted&&!active?'pull':'skip';
  if(!remote)return base?.version?'conflict':'push';
  if(base?.deleted)return 'conflict';
  if(!base||base.version!==remote.version){
    if(active)return 'conflict';
    return !base||base.digest!==local?'compare':'pull';
  }
  return base.digest===local?'skip':'push';
}

async function digest(value){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
}

export function syncSlots({owner,storage,key,request,write,active,notify,refresh}){
  const prefix='eden.sync.'+owner+'.';
  const enabled=()=>storage.getItem(prefix+'on')==='yes';
  const base=i=>JSON.parse(storage.getItem(prefix+i)||'null');
  let running=false,timer,again=false,failures=0,stopped=false;
  const current=()=>!stopped&&enabled();
  const record=async(i,save,version)=>{
    const hash=await digest(save);
    const prev=base(i);
    if(!prev||prev.version<=version)storage.setItem(prefix+i,JSON.stringify({version,digest:hash}));
  };
  const removed=i=>storage.setItem(prefix+i,JSON.stringify({deleted:true}));
  async function run(){
    if(!current())return;
    if(running){again=true;return;}
    clearTimeout(timer);timer=null;running=true;again=false;
    const conflicts=[];
    try{
      notify('Saving…');
      const {slots}=await request({op:'list'});
      for(const i of [1,2,3]){
        if(!current())return;
        const k=key(i),raw=storage.getItem(k),s=slots[i],prev=base(i);
        const hash=raw?await digest(raw):null;
        const plan=planSync(hash,s,prev,active(i));
        if(!current())return;
        if(plan==='conflict'){conflicts.push(i);continue;}
        if(plan==='push'){
          if(storage.getItem(k)!==raw){again=true;continue;}
          const result=await request({op:'push',slot:i,version:s?.version||0,save:raw});
          if(!base(i)?.deleted)await record(i,raw,result.slots[i].version);
        }
        if(plan==='pull'||plan==='compare'){
          const data=await request({op:'pull',slot:i});
          if(!current())return;
          if(data.version!==s.version||storage.getItem(k)!==raw){again=true;continue;}
          if(data.save!==raw){
            if(plan==='compare'||active(i)){conflicts.push(i);continue;}
            write(storage,k,raw,data.save);
            refresh();
          }
          await record(i,data.save,data.version);
        }
      }
      failures=0;
      if(current())notify(conflicts.length?'Review slot '+conflicts.join(', ')+' in Cloud saves':'Cloud synced',conflicts);
    }catch(e){
      if(current()){
        if(e.status===409)notify('Cloud changed · Review saves',[1,2,3]);
        else if(e.status===400||e.status===413)notify('Save rejected · Check Cloud saves');
        else{
          notify('Local save only · Retrying');
          failures++;clearTimeout(timer);
          timer=setTimeout(run,Math.min(120000,5000*2**Math.min(5,failures)));
        }
      }
    }finally{
      running=false;
      if(again&&current())schedule();
    }
  }
  function schedule(){
    if(!current()||timer)return;
    if(running){again=true;return;}
    timer=setTimeout(run,15000);
  }
  function toggle(on){
    storage.setItem(prefix+'on',on?'yes':'no');
    clearTimeout(timer);timer=null;
    if(on)return run();
    notify('Automatic sync off');
  }
  return {run,schedule,toggle,record,removed,enabled,stop(){stopped=true;clearTimeout(timer);}};
}
