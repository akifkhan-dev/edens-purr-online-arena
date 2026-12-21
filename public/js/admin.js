import {support,issueRef,date,element as make} from './support-api.js';
const el=id=>document.getElementById(id);
const feedback=el('feedback'),dialog=el('change'),list=el('rows');
let op='reports',page=0,generation=0,target,adminCode;
const button=(text,action)=>{
  const b=make('button',text);b.type='button';b.onclick=action;return b;
};
function manage(p,paused){
  target={code:p.code,paused};
  el('target').textContent=p.name+' · '+p.code;
  el('duration').hidden=paused;
  el('explanation').textContent=paused?'The player can reconnect as soon as they reload the game.':
    'This disconnects the player from all live rooms. Their profile and saves stay available.';
  el('apply').textContent=paused?'Restore multiplayer':'Pause multiplayer';
  el('action-error').textContent='';
  el('action').reset();dialog.showModal();
}
el('cancel').onclick=()=>dialog.close();
el('action').onsubmit=async e=>{
  e.preventDefault();
  const reason=el('reason').value.trim();
  if(reason.length<4){el('action-error').textContent='Enter a reason.';return}
  el('apply').disabled=true;
  try{
    await support({op:'moderate',code:target.code,hours:target.paused?0:Number(el('hours').value),reason});
    dialog.close();await load();
  }catch(e){el('action-error').textContent=e.message}
  finally{el('apply').disabled=false}
};
function render(r){
  const card=make('article',''),row=make('div','','row');
  const identity=r.name+' · '+r.code;
  if(op==='reports'){
    card.append(make('span',r.status,'badge'),make('b',issueRef(r.id)+' · '+r.category+' / '+r.area),
      make('small',identity+' · '+date(r.created)),make('p',r.details));
    const d=r.diagnostics;
    if(d)card.append(make('small',[d.width+' × '+d.height,d.touch?'Touch':'No touch',d.standalone?'App':'Browser'].join(' · ')));
    for(const status of ['Open','Reviewing','Resolved'])if(status!==r.status){
      row.append(button(({Open:'Reopen',Reviewing:'Review',Resolved:'Resolve'})[status],async e=>{
        e.currentTarget.disabled=true;
        try{await support({op:'review',id:r.id,status});await load()}
        catch(err){feedback.textContent=err.message;for(const b of row.children)b.disabled=false}
      }));
    }
    row.append(button('Find player',()=>{el('query').value=r.code;el('filter').value='All';select('players')}));
  }else if(op==='players'){
    const paused=Date.parse(r.until)>Date.now();
    card.append(make('span',paused?'Paused':r.online?'Online':'Offline','badge'),make('b',identity),
      make('small','Level '+r.level+' · '+r.region+(paused?' · Until '+date(r.until):'')));
    if(r.code!==adminCode)row.append(button(paused?'Restore multiplayer':'Pause multiplayer',()=>manage(r,paused)));
    else row.append(make('small','Your admin profile'));
  }else{
    card.append(make('b',identity),make('small',date(r.created)+' · '+(r.until?'Paused until '+date(r.until):'Multiplayer restored')),make('p',r.reason));
  }
  if(row.childElementCount)card.append(row);
  return card;
}
async function load(){
  const stamp=++generation;
  feedback.textContent='Updating…';list.replaceChildren();
  const req={op,page};
  if(op==='reports'&&el('status').value!=='All')req.status=el('status').value;
  if(op==='players')Object.assign(req,{query:el('query').value,filter:el('filter').value});
  try{
    const {counts,rows,more}=await support(req);
    if(stamp!==generation)return;
    if(!rows.length&&page>0){page--;return load()}
    el('stats').replaceChildren(...[['Players',counts.players],['Online',counts.online],['Open reports',counts.open],['Paused',counts.paused]].map(([key,n])=>{
      const box=make('div',key);box.prepend(make('b',n));return box;
    }));
    list.replaceChildren(...rows.map(render));
    if(!rows.length)list.append(make('article','No matching entries.'));
    el('previous').disabled=page===0;el('next').disabled=!more;
    el('page').textContent='Page '+(page+1);
    el('pages').hidden=page===0&&!more;
    feedback.textContent='';el('desk').hidden=false;
  }catch(e){if(stamp===generation){el('desk').hidden=true;feedback.textContent=e.message+' Reload to retry.'}}
}
function select(next){
  op=next;page=0;
  for(const b of document.querySelectorAll('[data-op]'))b.setAttribute('aria-pressed',String(b.dataset.op===next));
  el('status').hidden=op!=='reports';
  el('query').hidden=el('filter').hidden=op!=='players';
  el('refresh').textContent=op==='players'?'Search':'Refresh';
  load();
}
for(const b of document.querySelectorAll('[data-op]'))b.onclick=()=>select(b.dataset.op);
el('previous').onclick=()=>{if(page>0){page--;load()}};
el('next').onclick=()=>{page++;load()};
el('tools').onsubmit=e=>{e.preventDefault();select(op)};
el('filter').onchange=el('status').onchange=()=>select(op);
window.addEventListener('pageshow',async()=>{
  try{
    const {code,admin}=await support({op:'mine'});
    if(!admin){feedback.textContent='Sign in through Cloud saves with the designated Google-linked player. If you already linked your profile, sign out and sign in again.';return}
    adminCode=code;select('reports');
  }catch(e){feedback.textContent=e.message}
});
window.addEventListener('pagehide',()=>{generation++;el('desk').hidden=true;list.replaceChildren();dialog.close()});
