// Town coordinates are shared with the regional transaction validator.
export const stores=[
 ['Orchard Market','Pip',-13,12,0x468867],['Buttercup Café','Maple',-13,0,0xd86b45],
 ['Velvet Boutique','Iris',-13,-12,0x9563a1],['Oak & Linen','Teak',13,-12,0x307a90],
 ['Little Paws','Bean',13,0,0xda647f],['Starlit Cinema','Luna',13,12,0x455496]
];
export const spots=[...stores.map(([name,,x,z])=>[name,x,z]),
 ['Allotment',-5,-19],['Mill pond',0,-21],['Clock tower',5,-19],['Picnic table',0,8],
 ['Coral garden',-10,8,42],['Captain’s cabin',0,-15,42],['Crystal seam',12,0,43],['Sunken temple',0,-16,43]];
export const jobs=[
 ['Delivery cat',[[0,'Pick up parcel'],[3,'Drop off parcel'],[4,'Collect signature']]],
 ['Chef',[[0,'Gather ingredients'],[1,'Mix batter'],[1,'Bake biscuits',5],[9,'Serve picnic']]],
 ['Farmer',[[6,'Sow seeds'],[7,'Fill watering can'],[6,'Water sprouts'],[6,'Harvest',12],[0,'Sell produce']]],
 ['Photographer',[[8,'Photograph clock'],[10,'Photograph coral'],[4,'Deliver prints']]],
 ['Fisher',[[7,'Cast line'],[7,'Reel in',4],[1,'Deliver silver trout']]],
 ['Treasure hunter',[[11,'Search the wreck'],[12,'Mine crystal'],[13,'Excavate relic'],[5,'Donate relic']]]
];
export const fashions=['Peach lantern','Marine lantern','Plum lantern','Honey lantern','Rose chaise','Lagoon chaise','Lilac chaise','Sunburst chaise'];
export const colours=[0xff846a,0x239aaf,0x8850ac,0xffbd38];
export const stockFor=now=>{
 const week=Math.floor((now+3*86400000)/604800000);
 return [week%4,4+(week+1)%4];
};
export const distance=(p,[,x,z,course=41])=>p?.course===course?Math.hypot(p.x-x,p.z-z):Infinity;
export function wallet(){
 return {snacks:[0,0],coins:30,crystals:0,items:0,cape:-1,chair:-1,done:[0,0,0,0,0,0],task:null};
}
export function validWallet(a){
 const int=(n,max=1e12)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
 const t=a?.task;
 return !!a&&Array.isArray(a.snacks)&&a.snacks.length===2&&a.snacks.every(n=>int(n,99))&&int(a.coins)&&int(a.crystals)&&int(a.items,255)&&
 [a.cape,a.chair].every((v,i)=>v===-1||int(v-i*4,3)&&(a.items&(1<<v)))&&
 Array.isArray(a.done)&&a.done.length===6&&a.done.every(n=>int(n))&&
 (t===null||t&&int(t.job,5)&&int(t.step,jobs[t.job][1].length-1)&&int(t.ready,1e14));
}
function validHistory(k){
 const optional=(key,max)=>k[key]===undefined||Number.isSafeInteger(k[key])&&k[key]>=0&&k[key]<=max;
 return optional('job',2)&&optional('lastVisit',1e14)&&optional('leftAt',1e14)&&optional('tricks',7)&&optional('bond',20)&&
   (k.guardian===undefined||typeof k.guardian==='string'&&k.guardian.length<=18);
}
export function validFamily(f){
 return f===undefined||!!f&&validWallet(f.practice)&&Array.isArray(f.kids)&&f.kids.length<=4&&
 (f.alumni===undefined||Array.isArray(f.alumni)&&f.alumni.length<=64&&f.alumni.every(a=>a&&validHistory(a)&&typeof a.name==='string'&&a.name.length>0&&a.name.length<=18&&[a.colour,a.patch,a.pattern].every((x,i)=>Number.isInteger(x)&&x>=0&&x<=(i===2?2:16777215))))&&
 f.kids.every((k,i)=>k&&(k.guardian===undefined||typeof k.guardian==='string'&&k.guardian.length<=18)&&typeof k.name==='string'&&k.name.length>0&&k.name.length<=18&&
 [k.colour,k.patch,k.pattern,k.parent+1,k.tricks,k.bond,k.born,k.next].every((n,j)=>Number.isSafeInteger(n)&&n>=0&&n<=[16777215,16777215,2,i,7,20,1e14,1e14][j])&&Number.isInteger(k.parent))&&
 Number.isInteger(f.active)&&f.active>=-1&&f.active<f.kids.length;
}
export const growth=(k,time)=>Math.min(1,Math.max(0,time-k.born)/172800000+k.bond*.045);
// Returns a message on rejection. Validate first so memory and SQL have identical behaviour.
export function trade(a,{op,item,step},pose,now){
 const by=i=>distance(pose,spots[i])<=4.4;
 if(op==='view')return;
 if(op==='start'){
   if(a.task||!jobs[item]||pose?.course!==41)return 'Start one shift at a time in town.';
   a.task={job:item,step:0,ready:now+1200};
 }else if(op==='quit')a.task=null;
 else if(op==='work'){
   const t=a.task;
   if(!t||t.job!==item||step!==t.step)return 'Refresh your shift.';
   const route=jobs[item][1];
   if(!by(route[step][0])||now<t.ready)return 'Move closer or wait for the task to be ready.';
   if(step+1===route.length){
     a.coins+=15+5*route.length;a.done[item]++;a.task=null;
     if(a.done.reduce((x,y)=>x+y,0)%3===0)a.crystals++;
   }else{
     t.step++;t.ready=now+(route[t.step][2]||1.2)*1000;
   }
 }else if(op==='snack'){
   if(![0,1].includes(item)||!by(item)||a.snacks[item]>=99||a.coins<(item+1)*3)return 'Check your coins, location and pantry.';
   a.coins-=(item+1)*3;a.snacks[item]++;
 }else if(op==='eat'){
   if(![0,1].includes(item)||!a.snacks[item])return 'Pantry empty.';
   a.snacks[item]--;
 }else if(op==='buy'){
   if(!stockFor(now).includes(item)||!by(item<4?2:3)||a.items&(1<<item))return 'Visit the right shop and check this week’s stock.';
   const price=item<4?45:65;
   if(a.coins<price||item>=4&&!a.crystals)return 'Finish more shifts for coins and moon crystals.';
   a.coins-=price;if(item>=4)a.crystals--;
   a.items|=1<<item;a[item<4?'cape':'chair']=item;
 }else if(op==='equip'||op==='resell'){
   if(!fashions[item]||!(a.items&(1<<item)))return 'That item is unavailable.';
   const key=item<4?'cape':'chair';
   if(op==='equip')a[key]=a[key]===item?-1:item;
   else{a.items^=1<<item;a.coins+=item<4?22:32;if(a[key]===item)a[key]=-1;}
 }else return 'Unknown action.';
}

export const adulthood=k=>k.born+Math.round(172800000*(1-k.bond*.045));
export function countdown(k,now){
 const left=Math.max(0,Math.ceil((adulthood(k)-now)/1000));
 return [Math.floor(left/3600),Math.floor(left/60)%60,left%60].map(n=>String(n).padStart(2,'0')).join(':');
}
export function graduate(f,i,time=Date.now()){
 const k=f.kids[i];
 f.alumni=[...(f.alumni||[]),{name:k.name,colour:k.colour,patch:k.patch,pattern:k.pattern,
   guardian:k.guardian||f.kids[k.parent]?.name||'Your cat',bond:k.bond,tricks:k.tricks,
   leftAt:Math.floor(time),job:((f.alumni?.at(-1)?.job??-1)+1)%3}].slice(-64);
 f.kids.splice(i,1);
 for(const sibling of f.kids){
   if(sibling.parent===i){sibling.guardian=k.name;sibling.parent=-1;}
   else if(sibling.parent>i)sibling.parent--;
 }
 if(f.active===i)f.active=-1;
 else if(f.active>i)f.active--;
}
// Same local frame for the entire group, including tight turns and teleports.
export function formation(pos,yaw,i,count){
 const side=i<0?-3.05:(i-(count-1)/2)*2.57,back=i<0?.78:4.45;
 return {x:pos.x+side*Math.cos(yaw)-back*Math.sin(yaw),z:pos.z-side*Math.sin(yaw)-back*Math.cos(yaw)};
}
