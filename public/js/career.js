// The server uses its own clock and match events. Static practice runs the
// same rules against a separate browser save.
export const dayNumber = (time = Date.now()) => Math.floor(time / 86400000);
export const collection = [
  {id:'blossom',slot:'skin',name:'Cherry blossom',price:180,colors:[0xec89aa,0xfff4de,0xa73a60,0xffc6a3]},
  {id:'tide',slot:'skin',name:'Lagoon',price:300,colors:[0x41b7b2,0xdffff4,0x175577,0x94ffda]},
  {id:'dusk',slot:'skin',name:'Twilight',price:480,colors:[0x7351ad,0xfbcbe9,0x30265b,0xff9f70]},
  {id:'bow',slot:'accessory',name:'Velvet bow',price:120,icon:'🎀'},
  {id:'wings',slot:'accessory',name:'Sky wings',price:320,icon:'🪽'},
  {id:'orbit',slot:'accessory',name:'Star orbit',price:520,icon:'🪐'}
];

export function today(raw={}, day=dayNumber()) {
  const current = raw.day === day;
  const streak = current ? raw.streak || 0 : raw.day === day-1 && raw.claimed?.includes('login') ? raw.streak : 0;
  return {...raw,day,streak,claimed:current ? [...(raw.claimed||[])] : [],
    counts:current ? {...raw.counts} : {}, owned:[...(raw.owned||[])],
    skin:raw.skin || 'none',accessory:raw.accessory || 'none',history:raw.history || []};
}

export function goals(c) {
  const orbs = [10,15,20][c.day%3], boops = [3,2,4][c.day%3];
  const streak = c.streak + (c.claimed.includes('login') ? 0 : 1);
  return [
    {id:'login',name:'Daily login · Day '+streak,target:1,points:50+10*Math.min(6,streak-1)},
    {id:'orb',name:'Collect '+orbs+' orbs',target:orbs,points:60},
    {id:'boop',name:'Land '+boops+' boops',target:boops,points:80},
    {id:'finish',name:'Finish all three rounds',target:1,points:120}
  ].map(g=>({...g,current:g.id==='login'?1:Math.min(g.target,c.counts[g.id]||0),claimed:c.claimed.includes(g.id)}));
}

// Returns a new value to keep failed claims and purchases atomic.
export function changeCareer(raw, wallet, event, day=dayNumber()) {
  const c=today(raw,day);
  let delta=0;
  if (event.type==='claim') {
    const goal=goals(c).find(g=>g.id===event.id);
    if (!goal || goal.current<goal.target) throw Error('GOAL_INCOMPLETE');
    if (!goal.claimed) {
      c.claimed.push(goal.id);
      if (goal.id==='login') c.streak++;
      delta=goal.points;
    }
  } else if (event.type==='buy' || event.type==='wear') {
    const item=collection.find(i=>i.id===event.id);
    if (!item) throw Error('UNKNOWN_ITEM');
    if (!c.owned.includes(item.id)) {
      if (event.type!=='buy') throw Error('ITEM_LOCKED');
      if (wallet<item.price) throw Error('NEED_POINTS');
      c.owned.push(item.id);
      delta=-item.price;
    }
    c[item.slot]=item.id;
  } else if (event.type==='remove') {
    if (!['skin','accessory'].includes(event.id)) throw Error('UNKNOWN_SLOT');
    c[event.id]='none';
  } else if (event.type==='orb' || event.type==='boop') {
    c.counts[event.type]=(c.counts[event.type]||0)+1;
  } else if (event.type==='result') {
    const r=event.record;
    if (r.reason==='finished') {
      c.counts.finish=(c.counts.finish||0)+1;
      if (r.mode==='public') c.best=Math.max(c.best||0,r.score);
    }
    c.history=[r,...c.history].slice(0,20);
  } else throw Error('UNKNOWN_ACTION');
  return {career:c,delta};
}

export function matchRecord(result,mode,round,id) {
  return {time:Date.now(),mode,round,level:result.level,reason:result.reason,
    score:result.score,won:!!result.won,
    rank:result.ranked?.some(c=>c.id===id) ? 1+result.ranked.filter(c=>c.score>result.score).length : null,
    winner:result.winners?.[0]?.name || null};
}
