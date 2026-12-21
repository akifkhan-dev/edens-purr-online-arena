let owner,loading;
window.addEventListener('eden-profile',e=>{owner=e.detail.id});
async function identify(){
  const r=await fetch('/api/session',{cache:'no-store',signal:AbortSignal.timeout(18000)});
  if(!r.ok)throw Error('Connect to the game server to continue.');
  return (await r.json()).profile.userId;
}
export async function support(body){
  if(!owner){
    loading??=identify().finally(()=>{loading=null});
    owner=await loading;
  }
  const r=await fetch('/api/support',{method:'POST',headers:{'Content-Type':'application/json','X-Eden-Support':'1','X-Eden-Owner':owner},
    body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
  const data=await r.json().catch(()=>null);
  if(!r.ok||!data)throw Error(data?.error||'Could not reach support. Please retry.');
  return data;
}
export const issueRef=id=>'#'+id.slice(0,8).toUpperCase();
export const date=value=>new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
export function element(tag,text,cls){
  const node=document.createElement(tag);
  node.textContent=text;
  if(cls)node.className=cls;
  return node;
}
