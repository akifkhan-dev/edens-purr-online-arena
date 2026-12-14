// Executed under the regional exchange lock. Client-visible identifiers are friend codes.
export function friendship(book,user,name,req,pose,now){
  const {op,code,other,own,point,item}=req;
  const self=book.cats[user];
  self.code=own;self.name=name;
  self.inbox??=[];self.links??={};
  const error=message=>({error:message});
  const contact=c=>Object.values(book.cats).find(p=>p.code===c);
  const pair=contact(code);
  if(op!=='list'){
    if(!code||!pair||pair===self)return error('Ask that cat to open Friends on this server.');
    const mine=self.links[code];
    if(op==='ask'){
      if(mine||pair.inbox.includes(own)||self.inbox.includes(code)||pair.inbox.length>=32)return error('Request already pending or inbox full.');
      pair.inbox.push(own);
    }else if(op==='accept'||op==='decline'){
      if(!self.inbox.includes(code))return error('Request expired.');
      self.inbox=self.inbox.filter(c=>c!==code);
      if(op==='accept'){
        self.links[code]={progress:0};pair.links[own]={progress:0};
      }
    }else{
      if(!mine||!pair.links[own])return error('Only accepted friends can do this.');
      const theirs=pair.links[own];
      if(op==='remove'){delete self.links[code];delete pair.links[own];}
      else if(op==='gift'){
        if(!self.stock[item]||now<(mine.next||0))return error('Check stock or wait a minute.');
        self.stock[item]--;pair.stock[item]++;mine.next=now+60000;
      }else if(op==='quest'){
        const site=[{x:100,z:0},{x:14,z:106},{x:-100,z:0}][mine.progress];
        const near=p=>site&&p?.course===-1&&Math.hypot(p.x-site.x,p.z-site.z)<7;
        if(!near(pose)||!near(other)||!point)return error('Both friends must stand near the marked gate.');
        mine.progress++;theirs.progress=mine.progress;
        if(mine.progress===3){self.stock[10]++;pair.stock[10]++;}
      }else if(!other||!point)return error('Your friend is offline.');
    }
  }
  const info=c=>({code:c,name:contact(c)?.name||'Cat'});
  return {code:own,inbox:self.inbox.map(info),friends:Object.keys(self.links).map(c=>({...info(c),progress:self.links[c].progress})),stock:self.stock};
}
