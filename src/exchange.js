import {commons} from './commons.js';
import {townSale} from './town.js';
import {friendship} from './friends.js';
import {randomUUID} from 'node:crypto';
import {goods,recipes,notes,burrows} from '../public/js/haven-rules.js';

export function transact(book,user,name,req,pose,host,now=Date.now()){
  const {kind,item,want,id}=req;
  const cat=book.cats[user]??={stock:[1,1,1,1,0,0,0,0,2,0,0,0],times:{},notes:[]};
  if(kind==='commons')return commons(book,user,name,req,pose,now);
  if(kind==='town')return townSale(book,user,name,req,pose,now);
  if(kind==='friends')return friendship(book,user,name,req,pose,now);
  const own=o=>o.seller===user;
  const error=message=>({error:message});
  if(kind==='order'){
    if(!cat.stock[item]||!goods[want]||item===want)return error('Choose two different goods you can trade.');
    if(book.offers.filter(own).length>=4)return error('Four offers per shop.');
    cat.stock[item]--;
    book.offers.unshift({id:randomUUID(),seller:user,name,item,want});
  }else if(kind==='swap'||kind==='cancel'){
    const i=book.offers.findIndex(o=>o.id===id),o=book.offers[i];
    if(!o)return error('That offer has closed.');
    if(kind==='cancel'){
      if(!own(o))return error('Only the shopkeeper can cancel.');
    }else{
      if(own(o)||!cat.stock[o.want])return error('You need one '+goods[o.want]+'.');
      cat.stock[o.want]--;book.cats[o.seller].stock[o.want]++;
    }
    cat.stock[o.item]++;book.offers.splice(i,1);
  }else if(kind==='craft'){
    const recipe=recipes.find(r=>r[0]===item);
    if(!recipe||!cat.stock[recipe[1]]||!cat.stock[recipe[2]])return error('Gather both ingredients first.');
    cat.stock[recipe[1]]--;cat.stock[recipe[2]]--;cat.stock[item]++;
  }else if(kind==='bonus'){
    const course=pose?.course,near=(x,z)=>pose&&Math.hypot(pose.x-x,pose.z-z)<6;
    const farm=item<5&&course===-1&&near(8,-14);
    const cave=course===28&&item===7;
    const source=farm?'farm':cave?'cave':item===5&&course===3?'pond':item===6&&course===2?'field':item===8&&course===-1&&burrows.some(p=>near(p.x,p.z))?'wood':null;
    if(!source||now<(cat.times[source]||0))return error('No trade bonus available.');
    cat.times[source]=now+45000;cat.stock[item]++;
  }else if(kind==='note'){
    if(!host||user===host||!notes[item])return error('Choose a neighbour and message.');
    const target=book.cats[host]??={stock:[1,1,1,1,0,0,0,0,2,0,0,0],times:{},notes:[]};
    target.notes=[{name,item,visitor:user},...target.notes.filter(n=>n.visitor!==user)].slice(0,24);
  }
  const offers=book.offers.filter(o=>host?o.seller===host:!own(o)).slice(0,60);
  return {stock:cat.stock,notes:cat.notes.map(({name,item})=>({name,item})),
    offers:[...book.offers.filter(own),...offers].map(({seller,...o})=>({...o,mine:seller===user}))};
}
