import {validHouse} from '../public/js/trail-rules.js';
import {randomBytes,randomUUID} from 'node:crypto';
import {z} from 'zod';
import {safeRoute,clinic} from '../public/js/district-rules.js';
import {wallet} from '../public/js/town-rules.js';
import {goods} from '../public/js/haven-rules.js';

const code=z.string().regex(/^[A-F0-9]{8}$/),item=z.number().int().min(0).max(goods.length-1);
const simple=(op,fields={})=>z.object({op:z.literal(op),...fields}).strict();
export const commonsRequest=z.discriminatedUnion('op',[
 ...['view','found','leave','grow','gather','build','event','accept','deliver'].map(op=>simple(op)),
 simple('prepare',{item:z.number().int().min(0).max(1)}),simple('serve'),simple('share',{house:z.object({wall:z.number(),floor:z.number(),rooms:z.literal(1),items:z.array(z.array(z.number()).length(5)).max(40)}).strict().refine(validHouse)}),simple('unshare'),simple('join',{code}),simple('sell',{item}),simple('buy',{item}),simple('offer',{item}),
 simple('bid',{id:z.string().uuid(),price:z.number().int().min(1).max(999)}),
 simple('publish',{mode:z.number().int().min(0).max(2),route:z.custom(safeRoute)}),
 simple('read',{code})
]);
const freshCode=()=>randomBytes(4).toString('hex').toUpperCase();
const fail=error=>({error});
// Called only inside the same locked regional transaction as shops and shifts.
// Bids reserve coins. A previous high bidder is refunded before the next bid.
export function commons(book,user,name,req,pose,time){
 const {cats}=book,cat=cats[user],cash=cat.town??=wallet();
 const market=book.commons??={list:[],pool:goods.map(()=>6),groups:{},routes:{}};
 const {groups,pool,routes}=market,{op,price,item}=req;
 const charge=n=>{if(cash.coins<n)return false;cash.coins-=n;return true;};
 const priceOf=i=>Math.max(3,12+i-pool[i]);
 market.list=market.list.filter(o=>{
   if(time<o.until)return true;
   if(o.bidder){cats[o.bidder].stock[o.item]++;cats[o.owner].town.coins+=o.price;}
   else cats[o.owner].stock[o.item]++;
   return false;
 });
 let g=groups[cat.district];
 if(op==='found'||op==='join'){
   if(g)return fail('Leave your current neighbourhood first.');
   if(op==='found'){
     let key=freshCode();while(groups[key])key=freshCode();
     g=groups[key]={key,members:{},planted:0,progress:0,party:0};
   }else g=groups[req.code];
   if(!g||Object.keys(g.members).length>=12)return fail('Neighbourhood full or unavailable.');
   cat.district=g.key;g.members[user]=name;
 }
 if(op==='leave'&&g){
   delete g.members[user];delete g.homes?.[user];if(g.order?.chef===user)delete g.order;delete cat.district;
   if(!Object.keys(g.members).length)delete groups[g.key];g=null;
 }
 if(['grow','gather','build','event','share','unshare','prepare','serve'].includes(op)){
   if(!g)return fail('Join a neighbourhood first.');
   if(op==='share')(g.homes??={})[user]=req.house;
   if(op==='unshare')delete g.homes?.[user];
   if(op==='prepare'){
     if(g.progress<2||g.order?.until>time||!cat.stock[req.item])return fail('Build the gazebo, wait for the counter to clear and bring a crate.');
     cat.stock[req.item]--;g.order={chef:user,item:req.item,until:time+180000};
   }
   if(op==='serve'){
     const order=g.order;
     if(!order||order.until<=time||order.chef===user)return fail('A different neighbour must serve the waiting customer.');
     cats[order.chef].town.coins+=10;cash.coins+=6;delete g.order;
   }
   if(op==='grow'){
     if(g.planted||!charge(2))return fail('A garden needs an empty plot and two coins.');
     g.planted=time;
   }
   if(op==='gather'){
     if(!g.planted||time<g.planted+180000)return fail('The garden is still growing.');
     for(const id of Object.keys(g.members))cats[id].stock[0]++;
     g.planted=0;
   }
   if(op==='build'){
     if(g.progress>=6||!charge(4))return fail('Each building step costs four coins. Six steps complete the square.');
     g.progress++;
   }
   if(op==='event'){
     if(g.progress<2||g.party>time)return fail('Build the gazebo first and wait for any current party to finish.');
     g.party=time+600000;
   }
 }
 if(op==='sell'||op==='offer'){
   if(!cat.stock[item])return fail('That crate is unavailable.');
   if(op==='offer'){
     if(market.list.length>=60||market.list.filter(o=>o.owner===user).length>=3)return fail('Auction board full.');
     market.list.push({id:randomUUID(),owner:user,name,item,price:0,until:time+180000});
   }else{
     if(pool[item]>=30)return fail('The market has enough stock.');
     cash.coins+=priceOf(item);pool[item]++;
   }
   cat.stock[item]--;
 }
 if(op==='buy'){
   if(!pool[item]||!charge(priceOf(item)+3))return fail('Check the stock and your coins.');
   pool[item]--;cat.stock[item]++;
 }
 if(op==='bid'){
   const o=market.list.find(a=>a.id===req.id);
   if(!o||o.owner===user||o.bidder===user||price<=o.price||!charge(price))return fail('Bid unavailable. Refresh the board or check your balance.');
   if(o.bidder)cats[o.bidder].town.coins+=o.price;
   o.bidder=user;o.price=price;
 }
 if(cat.delivery?.due<=time)delete cat.delivery;
 if(op==='accept'){
   if(cat.delivery||cat.nextDelivery>time)return fail('Complete one route every five minutes.');
   cat.delivery={due:time+180000,item:Math.floor(time/300000)%4};
 }
 if(op==='deliver'){
   const d=cat.delivery;
   if(!d||!cat.stock[d.item]||d.due<=time||pose?.course!==clinic.course||!(Math.hypot(pose.x-clinic.x,pose.z-clinic.z)<=3.5))return fail('Bring the right crate to the vet clinic before time runs out.');
   cat.stock[d.item]--;cash.coins+=22;delete cat.delivery;cat.nextDelivery=time+300000;
 }
 if(op==='publish'){
   let key=cat.route;
   if(!key){do{key=freshCode();}while(routes[key]);cat.route=key;}
   routes[key]={name,mode:req.mode,route:req.route,key};
 }
 if(op==='read')return routes[req.code]||fail('Unknown course code.');
 return {time,coins:cash.coins,stock:cat.stock,prices:pool.map((n,i)=>[priceOf(i),n]),delivery:cat.delivery,route:routes[cat.route],
   auctions:market.list.map(({owner,bidder,...o})=>({...o,leading:bidder===user,mine:owner===user})),
   group:g&&{key:g.key,homes:Object.entries(g.homes||{}).map(([id,house])=>({name:g.members[id],house})),
     order:g.order?.until>time?{name:g.members[g.order.chef],item:g.order.item,until:g.order.until}:null,names:Object.values(g.members),planted:g.planted,progress:g.progress,party:g.party}};
}
