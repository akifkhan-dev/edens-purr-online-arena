export const crops=['Strawberry','Pumpkin','Sunflower','Catnip','Moon orchid'];
export const prices=[16,29,13,18,68];
export const goods=[...crops,'Silver minnow','Monarch','Moonstone','Cedar','Velvet stool','Sun lantern','Fossil'];
export const recipes=[[9,8,3],[10,2,7],[11,7,8]];
export const notes=['Your garden made me smile!','Such a cosy place to nap.','I love how you decorated!','Thanks for having me, neighbour!','Let’s visit Willow together!'];
export const traits=['Curious','Playful','Lazy','Shy','Mischievous','Affectionate'];
export const skills=[
 [5,'Long dash','Dash travels 25% farther.'],[10,'Double jump','Hop again in midair.'],
 [15,'Treasure scent','Follow golden sparks to the nearest pickup.'],[20,'Wall climb','Hop beside your cottage walls to scale them.'],
 [25,'Night vision','A soft light follows you after dark.'],[30,'Swimming','Paddle faster in Moonlight Lake.'],
 [40,'Gliding','Spread your wings while falling.'],[50,'Teleport','Return to any discovered landmark.'],
 [75,'Spirit form','Swift travel with a ghostly glow.'],[100,'Celestial flight','Hop to rise and drift above the island.']
];
export const burrows=[
 {x:-113,z:-47,name:'Spore hollow',rule:'Always open'},
 {x:107,z:56,name:'Rainfall grotto',rule:'Rain or mist'},
 {x:33,z:-119,name:'Last station',rule:'Snow or breeze'}
];
export const opens=(i,weather)=>i===0||(i===1?['Rain','Mist']:['Snow','Breeze']).includes(weather);
export function freshHaven(){
  return {trait:Math.floor(Math.random()*6),seeds:[3,2,3,2,0],basket:[0,0,0,0,0],
    beds:[null,null,null,null],bonds:Array(6).fill(0),meals:Array(5).fill(0),rests:[0,0,0],
    relics:0,visits:0,picked:0,disabled:0};
}
const count=n=>Number.isSafeInteger(n)&&n>=0;
const row=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(count);
export function validHaven(h){
  return h===undefined||!!h&&count(h.trait)&&h.trait<6&&row(h.seeds,5)&&row(h.basket,5)&&row(h.bonds,6)&&
    row(h.meals,5)&&row(h.rests,3)&&count(h.relics)&&h.relics<=31&&count(h.visits)&&h.visits<=7&&
    count(h.picked)&&count(h.disabled)&&h.disabled<1024&&Array.isArray(h.beds)&&h.beds.length===4&&
    h.beds.every(b=>b===null||count(b.crop)&&b.crop<5&&count(b.ready)&&count(b.planted));
}
export function tend(h,plot,seed,now,glass){
  const bed=h.beds[plot];
  if(bed===null){
    if(!h.seeds[seed])return;
    h.seeds[seed]--;h.beds[plot]={crop:seed,ready:0,planted:now};return 'Planted';
  }
  if(!bed)return;
  if(!bed.ready){
    bed.ready=now+([90,150,70,100,240][bed.crop]*(glass?650:1000));return 'Watered';
  }
  if(now<bed.ready)return;
  h.basket[bed.crop]+=glass?3:2;
  h.beds[plot]=null;
  return 'Harvested';
}
