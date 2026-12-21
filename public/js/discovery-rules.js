import {regions,dist} from './island-rules.js';

// Stable indices keep old journals readable when new entries are added.
export const eggs=[
  ['Fern',-91,-46,0x68f6ac,'Look west of the winding path, between the first trunks.'],
  ['Prism',6,-105,0xc79cff,'Search the right side of the chamber beyond the arch.'],
  ['Honey',101,-60,0xffcb37,'Follow the tall flowers towards the striped hives.'],
  ['Lotus',69,42,0xfa8bd6,'Look among the lily pads west of the pier.'],
  ['Frost',-6,82,0x87eaff,'Look northwest of the snowy clearing.'],
  ['Sunstone',-96,46,0xff8051,'Check the west side of the stepped temple.']
].map(([name,x,z,color,hint],i)=>({name,x,z,color,hint,y:0}));
export const trail=[[-80,-45],[-83,-74],[-110,-71],[-119,-38],[-103,-10]].map(([x,z])=>({x,z}));
export const doors=[[-83,-20],[-83,20],[94,-18],[83,20],[0,-68],[0,66]].map(([x,z],i)=>({x,z,index:i,route:[0,2,1,3,4,5][i],region:[0,5,2,3,1,4][i]}));
export const goods=[
  {id:'starwell',name:'Starlight fountain',cost:3},
  {id:'windbells',name:'Prism wind chimes',cost:2},
  {id:'nightbloom',name:'Midnight lilies',cost:2}
];
export const treasures=[...goods.map(g=>g.id),'nest'];
const stops=[{x:94,z:-40,region:2},{x:-72,z:59,region:5},{x:11,z:-84,region:1}];
export function merchantAt(ms){
  const visit=Math.floor(ms/180000),elapsed=ms%180000;
  return {...stops[visit%3],visit,open:elapsed<120000,remaining:Math.ceil(((elapsed<120000?120000:180000)-elapsed)/1000)};
}
export function starAt(ms){
  const stamp=Math.floor(ms/90000),region=stamp%6,r=regions[region];
  const [dx,dz]=[[-3,-5],[-6,4],[5,-8],[9,-1],[10,3],[-11,4]][region];
  return {x:r.x+dx,z:r.z+dz,stamp,region,age:ms%90000/1000};
}
export function book(w){
  return w.journal??{eggs:0,paths:0,cat:0,dust:0,stars:0,last:-1,met:false};
}
export function validBook(w){
  if(w.journal===undefined)return !w.owned.some(id=>treasures.includes(id));
  const j=w.journal;
  if(!j||j.errand!==undefined&&(typeof j.errand!=='boolean'||j.errand&&(!j.cat||j.cat>=trail.length))||typeof j.met!=='boolean'||![j.eggs,j.paths,j.cat,j.dust,j.stars,j.last].every(Number.isSafeInteger))return false;
  const count=eggs.filter((_,i)=>j.eggs&(1<<i)).length;
  const spent=goods.reduce((sum,g)=>sum+(w.owned.includes(g.id)?g.cost:0),0);
  const earned=count+j.stars+(j.cat===trail.length?2:0);
  return (j.met||!spent)&&j.dust===earned-spent&&(j.stars===0)===(j.last===-1)&&j.eggs>=0&&j.eggs<64&&j.paths>=0&&j.paths<64&&j.cat>=0&&j.cat<=trail.length&&
    j.dust>=0&&j.stars>=0&&j.last>=-1&&(j.eggs===63)===w.owned.includes('nest');
}
export function nearby(p,target,r=3){
  return dist(p,target)<=r&&Math.abs(p.y-(target.y||0))<2;
}
// Produce a new state so failed browser writes can roll back a trade or reward.
export function discover(w,p,ms,night,kind,i){
  const j={...book(w)},owned=w.owned.slice();
  let points=0,label;
  switch(kind){
    case 'egg':{
      if(!eggs[i]||!nearby(p,eggs[i])||j.eggs&(1<<i))return;
      j.eggs|=1<<i;j.dust++;points=40;label=eggs[i].name+' egg · +1 stardust';
      if(j.eggs===63){owned.push('nest');label='All six eggs! Hatchling nest unlocked';}
      break;
    }
    case 'errand':
      if(!j.errand||j.cat!==i||!trail[i]||!nearby(p,trail[i],8))return;
      j.errand=false;label='Trust earned · Return to the green eyes';break;
    case 'cat':
      if(j.errand||j.cat!==i||(!night&&!j.cat)||!trail[i]||!nearby(p,trail[i]))return;
      j.cat++;j.errand=j.cat<trail.length;
      label='Follow the black cat';
      if(j.cat===trail.length){label='Midnight trusts you · +2 stardust';points=100;j.dust+=2;}
      break;
    case 'star':{
      const s=starAt(ms);
      if(!night||s.stamp!==i||s.age<4||s.stamp<=j.last||!nearby(p,s))return;
      j.last=s.stamp;j.stars++;j.dust++;points=30;label='Fallen star · +1 stardust';break;
    }
    case 'door':{
      const d=doors[i];
      if(!d||!nearby(p,d,4))return;
      if(!(j.paths&(1<<d.route)))points=50;
      j.paths|=1<<d.route;label='Tunnel discovered';break;
    }
    case 'meet':
    case 'trade':{
      const stall=merchantAt(ms);
      if(!stall.open||!nearby(p,stall,4.5))return;
      if(kind==='meet'){j.met=true;label='Met Saffron';break;}
      const g=goods[i];
      if(!j.met||!g||j.dust<g.cost||owned.includes(g.id))return;
      j.dust-=g.cost;owned.push(g.id);label=g.name+' delivered';break;
    }
    default:return;
  }
  return {journal:j,owned,points,label};
}
