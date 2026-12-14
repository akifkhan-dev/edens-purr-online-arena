import {randomUUID} from 'node:crypto';
import {wallet,trade,stockFor} from '../public/js/town-rules.js';
import {goods} from '../public/js/haven-rules.js';

export function townSale(book,user,name,req,pose,now){
 const {op,item,id,price}=req,cat=book.cats[user],a=cat.town??=wallet();
 const stalls=book.stalls??=[],own=s=>s.owner===user;
 if(op==='list'||op==='sell'){
   if(!goods[item]||!cat.stock[item])return {error:'That crate is unavailable.'};
   if(op==='list'){
     if(!Number.isInteger(price)||price<1||price>99||stalls.filter(own).length>=4)return {error:'Choose 1–99 coins. Four listings per shop.'};
     stalls.push({owner:user,name,id:randomUUID(),item,price});
   }else a.coins+=4+item;
   cat.stock[item]--;
 }else if(op==='take'||op==='withdraw'){
   const i=stalls.findIndex(s=>s.id===id),s=stalls[i];
   if(!s||own(s)!==(op==='withdraw'))return {error:'Offer unavailable.'};
   if(op==='take'){
     if(a.coins<s.price)return {error:'Earn more coins first.'};
     a.coins-=s.price;book.cats[s.owner].town.coins+=s.price;
   }
   cat.stock[s.item]++;stalls.splice(i,1);
 }else{
   const error=trade(a,req,pose,now);
   if(error)return {error};
 }
 return {wallet:a,stock:cat.stock,weekly:stockFor(now),stalls:[...stalls.filter(own),...stalls.filter(s=>!own(s)).slice(-80)]
    .map(({owner,...s})=>({...s,mine:owner===user}))};
}
