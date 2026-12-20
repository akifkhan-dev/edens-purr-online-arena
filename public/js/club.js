import {today, goals, collection, changeCareer, dayNumber} from './career.js';

const byId=id=>document.getElementById(id);
const titles={daily:'Daily treats',history:'Match history',rankings:'Global leaderboard',party:'Private room'};
function el(tag,txt,cls='') {
  const node=document.createElement(tag);
  node.className=cls;
  if (txt!=null) node.textContent=txt;
  return node;
}
function button(text,fn,disabled=false) {
  const b=el('button',text,'club-action');
  b.type='button';
  b.disabled=disabled;
  b.onclick=fn;
  return b;
}
function row(title,subtitle,control,icon) {
  const r=el('div',null,'club-row');
  if (icon) r.append(icon);
  const info=el('div',null,'club-info');
  info.append(el('strong',title),el('small',subtitle));
  r.append(info);
  if (control) r.append(control);
  return r;
}

export function initClub({profile,bridge,apply,sendRoom}) {
  const dialog=byId('club'), content=byId('club-items'), notice=byId('club-notice');
  let tab, busy=false, party=null, request=0, offset=0;
  const online=()=>typeof window.io==='function';
  const current=()=>today(profile.career,dayNumber(Date.now()+offset));
  function badge() {
    const c=current();
    const count=goals(c).filter(g=>!g.claimed && g.current===g.target).length;
    byId('daily-ready').textContent=count?'• '+count:'';
    byId('private-label').textContent=party ? party.code : 'Private room';
    wardrobe(c);
    byId('club-balance').textContent='🪙 '+profile.walletPoints;
  }
  async function action(type,id) {
    if (busy) return;
    busy=true;
    const before=profile.walletPoints;
    const pin=id==='bow'||(id==='accessory'&&current().accessory==='bow');
    const status=dialog.open?notice:byId(pin?'hat-charms':'artifact-charms');
    notice.textContent='Saving…';
    try {
      let totals;
      if (online()) {
        if (!bridge()?.connected) throw Error('OFFLINE');
        const res=await fetch('/api/career',{method:'POST',credentials:'include',
          headers:{'Content-Type':'application/json'},body:JSON.stringify({type,id})});
        const data=await res.json();
        if (!res.ok) throw Error(data.error);
        totals=data;
      } else {
        const {career,delta}=changeCareer(profile.career,before,{type,id});
        totals={career,walletPoints:before+delta};
      }
      apply(totals);
      render();
      notice.textContent=type==='claim' ? '+'+(totals.walletPoints-before)+' points saved' :
        type==='remove' ? 'Removed' : type==='buy' ? 'Unlocked and equipped' : 'Equipped';
    } catch (err) {
      notice.textContent=err.message==='NEED_POINTS' ? 'Earn more points to unlock this.' : 'Could not save. Reconnect and try again.';
    } finally {
      if(status!==notice)status.append(el('small',notice.textContent,'club-note'));
      busy=false;
    }
  }
  function daily(c) {
    content.append(el('p','Claim your login bonus each day to grow your streak. Resets at midnight UTC.','club-note'));
    for (const goal of goals(c)) {
      const ready=goal.current>=goal.target;
      const btn=button(goal.claimed?'Claimed':ready?'Claim +'+goal.points:'+'+goal.points+' pts',
        ()=>action('claim',goal.id),goal.claimed||!ready);
      btn.dataset.claim=goal.id;
      const block=row(goal.name,goal.id==='login'?'Up to 110 points per day':goal.current+' / '+goal.target,btn,
        el('span',({login:'🎁',orb:'🧶',boop:'🐾',finish:'🏆'})[goal.id],'club-icon'));
      if (goal.id!=='login') {
        const progress=el('progress');
        progress.max=goal.target;
        progress.value=goal.current;
        block.querySelector('.club-info').append(progress);
      }
      content.append(block);
    }
  }
  function wardrobe(c) {
    const hats=byId('hat-charms'),artifacts=byId('artifact-charms');
    hats.replaceChildren();artifacts.replaceChildren();
    for (const item of collection) {
      const equipped=c[item.slot]===item.id, owned=c.owned.includes(item.id);
      const b=button(equipped?'Remove':owned?'Equip':'Buy · '+item.price,
        ()=>action(equipped?'remove':owned?'wear':'buy',equipped?item.slot:item.id),!owned && profile.walletPoints<item.price);
      b.dataset.item=item.id;
      const sample=el('span',item.icon,'club-icon');
      const host=item.id==='bow'?hats:artifacts;
      host.append(row(item.name,'One charm at a time'+(equipped?' · Wearing':owned?' · Owned':''),b,sample));
    }
  }
  function history(c) {
    content.append(el('p','Your last 20 matches on this profile.','club-note'));
    if (!c.history.length) content.append(el('p','Play a match to see your results here.'));
    for (const r of c.history) {
      const reason={boop:'Booped out',freeze:'Frozen out',quit:'Left early',disconnect:'Disconnected'}[r.reason];
      const result=reason || (r.won?'Won':'Finished')+' · #'+r.rank;
      const date=new Date(r.time).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
      content.append(row(result+' · '+r.mode,'Level '+r.level+' · Round '+r.round+' · '+date,
        el('strong',r.score+' pts','club-value')));
    }
  }
  async function rankings(token) {
    content.append(el('p','Best score per player in completed public matches. Top 50 and your own rank.','club-note'));
    if (!online()) return content.append(el('p','Connect to the multiplayer server to see global scores.'));
    const status=el('p','Loading rankings…');
    content.append(status);
    try {
      const res=await fetch('/api/rankings',{cache:'no-store'});
      if (!res.ok) throw Error();
      const {rows}=await res.json();
      if (token!==request) return;
      status.textContent=rows.some(r=>r.me)?'':'Finish a public match with points to join the board.';
      for (const r of rows) {
        const node=row(r.name+(r.me?' · You':''),'Best match',el('strong',r.score+' pts','club-value'),el('span','#'+r.rank,'club-icon'));
        if (r.me) node.classList.add('club-me');
        content.append(node);
      }
    } catch {status.textContent='Cannot load rankings. Close and reopen to retry.';}
  }
  function rooms() {
    if (!bridge()?.connected) return content.append(el('p','Private rooms require the online multiplayer server.'));
    if (!party) {
      content.append(el('p','Create a room, share its code with friends and mark yourself ready. Or join a friend below.','club-note'),
        button('Create private room',()=>sendRoom('create')));
      const form=el('form',null,'club-row');
      const input=el('input');
      input.id='invite-code';input.placeholder='Room code';input.maxLength=6;
      input.setAttribute('aria-label','Room code');
      input.autocomplete='off';
      const join=button('Join',null);
      join.type='submit';
      form.append(input,join);
      form.onsubmit=e=>{
        e.preventDefault();
        const code=input.value.trim().toUpperCase();
        if (/^[A-Z0-9]{6}$/.test(code)) sendRoom('join',code);
        else notice.textContent='Enter all six characters.';
      };
      content.append(form);
      return;
    }
    const copy=button('Copy code',async()=>{
      try {await navigator.clipboard.writeText(party.code);notice.textContent='Code copied';}
      catch {notice.textContent='Select the code above to copy it.';}
    });
    const invite=row(party.code,'Share with friends',copy);
    invite.classList.add('club-invite');
    content.append(invite,el('p','Two or more players • The match starts when everyone is ready. The lowest player level sets the map. Daily goals count. Levels and global ranks stay unchanged.','club-note'));
    for (const m of party.members) content.append(row(m.name+(m.id===bridge().playerId?' · You':''),'Level '+m.level,el('strong',m.ready?'Ready':'Waiting','club-value')));
    const ready=party.members.find(m=>m.id===bridge().playerId)?.ready;
    content.append(button(party.active?'Match in progress':ready?'Cancel ready':'Ready to play',()=>sendRoom('ready'),party.active),
      button('Leave room',()=>sendRoom('leave')));
  }
  function render() {
    badge();
    if (!dialog.open) return;
    request++;
    content.replaceChildren();
    byId('club-title').textContent=titles[tab];
    dialog.querySelectorAll('[data-club]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.club===tab)));
    if (tab==='rankings') rankings(request);
    else ({daily,history,party:rooms})[tab](current());
  }
  function open(name) {
    tab=name;
    notice.textContent='';
    if (!dialog.open) dialog.showModal();
    content.scrollTop=0;
    render();
  }
  for (const b of document.querySelectorAll('[data-club]')) b.onclick=()=>open(b.dataset.club);
  byId('club-close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog) dialog.close();});
  let day=current().day;
  setInterval(()=>{if(current().day!==day){day=current().day;render();}},15000);
  badge();
  return {open,close:()=>dialog.close(),badge,
    setClock(now){if(Number.isFinite(now)) offset=now-Date.now();badge();},
    setParty(value){party=value;badge();if(tab==='party' && dialog.open) render();},
    error(msg){if(!dialog.open) open('party');notice.textContent=msg;},
    refresh(){render();}};
}
