import {nature} from './horizon-rules.js';
import {tokenModel} from './world-models.js';
import {walkHeight} from './relief.js';
import {district} from './bellflower.js';
import {wallet,trade,stockFor,stores,jobs,spots,distance,growth,adulthood,countdown,graduate,formation,fashions,colours} from './town-rules.js';
import {goods} from './haven-rules.js';
import {studio} from './island-art.js';
import {landscape} from './valley.js';
const el=id=>document.getElementById(id);
const districts=['Bellflower Square','Drowned Quarter','Amethyst City'];
const tricks=['Leap','Twirl','Bow'];
export function town(ctx){
 const {T,cat,world,actors,kitten,explore,current,enter,leave,socket,clear,show,announce,low,lens}=ctx;
 const w=explore.state,f=w.family??={practice:wallet(),kids:[],active:-1},pos=cat.position,now=()=>explore.serverTime;
 const ui=el('borough'),body=ui.querySelector('section'),guide=el('town-guide'),movie=el('screening');
 const local=()=>({wallet:f.practice,weekly:stockFor(now())});
 let data=local(),busy=false,dead=false,online=false,trick=-1,age=0,route=null;
 const sceneID=()=>current()?.r.id??-1;
 const here=()=>({x:pos.x,z:pos.z,course:sceneID()});
 const save=fn=>{
   const before=JSON.stringify(f);fn();
   if(explore.commit())return true;
   delete f.alumni;Object.assign(f,JSON.parse(before));announce('Could not save. Check storage.');return false;
 };
 const land=landscape(ctx);
 function page(title){
   clearInterval(clockTimer);timers.length=0;clear();body.replaceChildren();ui.querySelector('h2').textContent=title;
   if(!ui.open)ui.showModal();ui.scrollTop=0;
 }
 function add(text,fn){
   const e=document.createElement(fn?'button':'p');e.textContent=text;
   if(fn)e.onclick=fn;body.append(e);return e;
 }
 function input(placeholder,maxLength){
   const e=document.createElement('input');e.maxLength=maxLength;e.placeholder=placeholder;e.setAttribute('aria-label',placeholder);body.append(e);return e;
 }
 function balance(){
   const a=data.wallet;
   add((online?'Regional wallet':'Offline practice · separate wallet')+'   ·   '+a.coins+' coins   ·   '+a.crystals+' moon crystals');
 }
 async function act(op,params={},next=menu){
   if(busy||dead)return;
   busy=true;
   const net=socket(),req={op,...params},wasOpen=ui.open;
   let r;
   try{
     if(net?.connected){
       r=await net.timeout(5500).emitWithAck('town:act',req);
       if(!r.error)online=true;
     }else if(online)r={error:'Reconnect to use your regional wallet.'};
     else{
       const a=structuredClone(f.practice),error=trade(a,req,here(),now());
       if(error)r={error};else if(op==='view'||save(()=>f.practice=a))r=local();
       else return;
     }
   }catch{r={error:'Connection interrupted. Refresh Town to check progress.'};}
   finally{busy=false;}
   if(dead)return;
   if(r.error){
     if(ui.open){page('Bellflower');add(r.error);add('Refresh',open);}
     else announce(r.error);
     return;
   }
   data=r;
   if(wasOpen&&!ui.open)return;
   next?.();
 }
 function open(){if(busy)return;page('Bellflower');add('Opening town…');act('view');}
 function destination(id){
   ui.close();
   route=null;
   if(id===sceneID())return;
   if(current())leave();
   const room=district(T,id,kitten,low,{x:pos.x,z:pos.z-5});
   const animate=room.move;
   room.move=(t,dt)=>{
     animate(t,pos);
     if(id===42){
       // A hop gives the bubble lift. Water slows the descent.
       if(cat.velocity.y<0)cat.velocity.y=Math.max(-2.6,cat.velocity.y);
       if(pos.y>6){pos.y=6;cat.velocity.y=Math.min(0,cat.velocity.y);}
     }
   };
   const mark=new T.Mesh(new T.TorusGeometry(1.8,.115,8,32),new T.MeshBasicMaterial({color:0xffd447}));
   mark.rotation.x=Math.PI/2;room.floor.add(mark);
   room.prompt=()=>prompt(id,mark);
   enter(null,room);
 }
 function menu(){
   page('Bellflower');balance();
   const task=data.wallet.task;
   if(task){
     const [title,route]=jobs[task.job], [i,label]=route[task.step];
     add(title+' · '+label+' at '+spots[i][0]);
     add('Continue in '+districts[(spots[i][3]??41)-41],()=>destination(spots[i][3]??41));
   }
   if(sceneID()!==41)add('Visit Bellflower Square',()=>destination(41));
   else{add('Shifts & careers',shifts);add('Town directory',directory);}
   add('Family tree · '+f.kids.length+'/4',family);
   add('Inventory & player shops',market);
   for(const id of [42,43])if(sceneID()!==id)add('Explore '+districts[id-41],()=>destination(id));
   if([41,42,43].includes(sceneID()))add('Take a photo',photo);
   add('Visit Bean at Little Paws to adopt. Find the square’s shops on both sides of the main street.');
 }
 function directory(){
   page('Town directory');
   for(const [j,[name,npc,x,z]] of stores.entries())add(name+' · '+npc+' · '+(x<0?'left':'right')+' '+(z<0?'north':z?'south':'centre'),()=>{
     route=j;ui.close();announce('Follow the gold ring to '+name);
   });
   add('Back',menu);
 }
 function shifts(){
   page('Shift board');balance();
   add('Visit each gold ring in order. Every third completed shift gives a moon crystal. Progress stays between visits.');
   const a=data.wallet;
   jobs.forEach(([name,steps],i)=>{
     add(name+' · '+a.done[i]+' completed · '+(15+5*steps.length)+' coins\n'+steps.map(([p])=>spots[p][0]).join(' → '),
       a.task?null:()=>act('start',{item:i},()=>{route=null;ui.close();announce(name+' shift started');}));
   });
   if(a.task)add('Cancel current shift',()=>act('quit',{},shifts));
   add('Back',menu);
 }
 function market(){
   page('Inventory & shops');balance();
   const a=data.wallet;
   fashions.forEach((name,item)=>{
     if(!(a.items&(1<<item)))return;
     add(([a.cape,a.chair].includes(item)?'Put away ':item<4?'Wear ':'Display at home · ')+name,()=>act('equip',{item},market));
     add('Resell '+name+' · '+(item<4?22:32)+' coins',()=>{if(confirm('Sell '+name+'?'))act('resell',{item},market);});
   });
   if(online){
     add('Your shop · List up to four trade crates or sell directly. Listed goods are reserved until sold or withdrawn.');
     const choice=document.createElement('select');choice.setAttribute('aria-label','Crate');body.append(choice);
     data.stock.forEach((n,i)=>{if(n)choice.add(new Option(goods[i]+' × '+n,String(i)));});
     if(choice.length){
       const price=input('Price in coins · 1–99',2);price.value='10';price.inputMode='numeric';
       add('List in my shop',()=>act('list',{item:+choice.value,price:+price.value},market));
       const sale=add('',()=>act('sell',{item:+choice.value},market));
       choice.onchange=()=>sale.textContent='Sell now · '+(4+Number(choice.value))+' coins';choice.onchange();
     }
     add('Regional marketplace');
     for(const s of data.stalls)add((s.mine?'Withdraw':s.name+' · Buy')+' '+goods[s.item]+' · '+s.price+' coins',()=>act(s.mine?'withdraw':'take',{id:s.id},market));
     add('Refresh listings',()=>act('view',{},market));
   }else add('Connect to the server for player shops and trade crates.');
   add('Back',menu);
 }
 let clockTimer;
 const timers=[];
 function clocks(){
   const time=now();
   for(const {k,line,care} of timers){
     const seconds=Math.ceil((k.next-time)/1000);
     line.textContent=k.name+' · '+(adulthood(k)<=time?'Grown up · Return to Explore to say goodbye':'Adulthood in '+countdown(k,time));
     if(care){
       care.disabled=seconds>0||adulthood(k)<=time;
       care.textContent=seconds>0?'Next care in '+seconds+'s':k.bond%2?'Brush fur':'Feed kitten';
     }
   }
 }
 function family(){
   page('Family tree');
   clockTimer=setInterval(clocks,500);
   add('Your cat · '+cat.coatName+'\nKittens walk together and leave for the wild after 48 hours. Care shortens their stay. Their names stay in your family tree.');
   if(f.kids.length){
     const summary=add('');
     summary.style.cssText='font-variant-numeric:tabular-nums;color:#594388;font-weight:800;line-height:1.85';
     for(const k of f.kids){
       const line=document.createElement('span');line.style.display='block';
       summary.append(line);timers.push({k,line});
     }
   }
   f.kids.forEach((k,i)=>{
     const n=growth(k,now());
     add((k.guardian||f.kids[k.parent]?.name||'Your cat')+' → '+k.name+' · '+(n===1?'Adult':n<.45?'Kitten':'Junior')+' · '+Math.floor(n*100)+'% · '+nature(k)+' · Bond '+k.bond+'/20');
     const timer=timers[i];
     if(n>=1)return;
     if(k.bond<20)for(const item of [0,1])if(data.wallet.snacks?.[item]){
       add('Share '+(item?'bun':'apple')+' · +'+(item+1)+' bond',()=>act('eat',{item},()=>{
         save(()=>k.bond=Math.min(20,k.bond+item+1));family();
       }));
     }
     if(k.bond<20)timer.care=add('Care',()=>{
       if(k.next>now()||adulthood(k)<=now())return family();
       save(()=>{k.bond++;k.next=now()+60000;});family();
     });
     tricks.forEach((name,j)=>{
       const learned=k.tricks&(1<<j);
       if(!learned&&k.bond<j*2+1)return add(name+' · Bond '+(j*2+1));
       add((learned?'Perform ':'Teach ')+name,()=>{
         if(save(()=>{f.active=i;k.tricks|=1<<j;})){trick=j;age=0;ui.close();}
       });
     });
   });
   clocks();
   if(f.alumni?.length)add('Visit grown kittens · '+f.alumni.length,()=>{ui.close();ctx.openFamily();});
   if(f.kids.length)add('Family portrait',()=>{if(sceneID()!==-1)leave();portrait=true;familyModels(0,0);photo();lens.portrait=true;});
   else add('Meet Bean at Little Paws in Bellflower Square.');
   add('Back',menu);
 }
 function adopt(){
   page('Little Paws · Bean');
   if(f.kids.length<4){
     add('Choose a name and a guardian. Each kitten inherits coat colours and markings from its guardian.');
     const name=input('Kitten name',18);
     for(const k of [null,...(f.alumni||[]).slice(-4)]){
       add('Adopt with '+(k?k.name:'your cat'),()=>{
         const p=k||cat.familyCoat,n=f.kids.length;
         const child={parent:-1,...(k?{guardian:k.name}:{}),name:name.value.trim()||['Peanut','Miso','Toffee','Poppy'][n],born:now(),bond:0,next:0,tricks:0,
           colour:n%2?p.patch:p.colour,patch:n%2?p.colour:p.patch,pattern:p.pattern};
         if(save(()=>{f.active=f.kids.length;f.kids.push(child);}))family();
       });
     }
   }
   add('Family tree',family);
 }
 function shop(i){
   route=null;
   if(i===4)return adopt();
   page(stores[i][0]+' · '+stores[i][1]);balance();
   if(i===0||i===1){
     const item=i===0?0:1,name=item?'Blueberry bun':'Orchard apple';
     add('Buy '+name+' · '+(item?6:3)+' coins',()=>act('snack',{item},()=>shop(i)));
     add('Pantry · '+(data.wallet.snacks?.[item]||0)+' × '+name+' · Use from Family tree');
   }
   if(i===0){add('Buy and sell trade crates',market);add('Take a farm or delivery shift',shifts);}
   if(i===1){add('Prepare a customer order',shifts);add('Share a snack with your kitten',family);}
   if(i===2||i===3){
     const item=data.weekly[i-2];
     add('Weekly collection · Changes Monday at 00:00 UTC. '+(i===2?'Carry your lantern on the island.':'A chaise for your garden.'));
     if(!(data.wallet.items&(1<<item)))add('Buy '+fashions[item]+(i===2?' · 45 coins':' · 65 coins + 1 moon crystal'),()=>act('buy',{item},market));
     add('My collection',market);
   }
   if(i===5)for(const [j,title] of ['The runaway star','A kitten at sea'].entries())add('Watch '+title,()=>screen(j));
   add('Town menu',menu);
 }
 function screen(j){
   ui.close();movie.showModal();
   const canvas=movie.querySelector('canvas'),c=canvas.getContext('2d'),start=performance.now();
   function draw(ms){
     if(!movie.open)return;
     const t=Math.min(1,(ms-start)/12000);
     c.fillStyle=j?'#235880':'#302950';c.fillRect(0,0,720,360);
     c.textAlign='center';c.font='32px sans-serif';c.fillStyle='#ffedb4';
     for(let i=0;i<18;i++)c.fillText('·',(i*127)%720,90+55*Math.sin(i+t*4));
     c.fillStyle=j?'#2da49c':'#766ba5';
     for(let i=0;i<72;i++)c.fillRect(i*10,238+8*Math.sin(t*24+i*.23),10,130);
     c.font='68px sans-serif';
     const x=60+570*t;
     c.fillText(j?'🐬':'⭐',Math.max(x,495-190*t),156+50*Math.sin(18*t));
     c.fillText('🐈',x,220-36*Math.abs(Math.sin(20*t)));
     if(j)c.fillText('⛵',x,242);
     c.font='bold 23px sans-serif';c.fillStyle='#fff0d4';
     c.fillText((j?['Pip set sail without a map.','A dolphin heard a tiny meow.','Together they found the shore.']:['A little star fell out of the sky.','Pip chased it past the hills.','Now every night they walk home together.'])[Math.min(2,Math.floor(t*3))],360,318);
     if(t<1)requestAnimationFrame(draw);
   }
   requestAnimationFrame(draw);
 }
 let portrait=false;
 function photo(){ui.close();el('photo-start').click();}
 function work(task){
   const next=()=>act('work',{item:task.job,step:task.step},()=>{
     if(!data.wallet.task)announce('Shift complete · +'+(15+5*jobs[task.job][1].length)+' coins');
     else announce(jobs[task.job][1][task.step+1][1]);
   });
   if(task.job===1&&task.step===1){
     page('Maple’s order');
     const recipe=['Flour','Milk','Honey'],mix=recipe.slice().sort(()=>Math.random()-.5);
     let index=0;
     const note=add('Add ingredients in order · '+recipe.join(' → '));
     for(const ingredient of mix)add(ingredient,()=>{
       if(ingredient!==recipe[index]){
         index=0;note.textContent='Try again · '+recipe.join(' → ');return;
       }
       if(++index===3){ui.close();next();}
       else note.textContent='Next · '+recipe.slice(index).join(' → ');
     });
     return;
   }
   if(task.job===5&&task.step===2){
     page('Restore the inscription');
     const code=['Moon','Paw','Star','Shell'],order=[...code].sort(()=>Math.random()-.5).slice(0,3);
     let index=0;
     const msg=add('Read the carvings from right to left · '+order.join('   '));
     for(const rune of code)add(rune,()=>{
       if(rune!==order[2-index]){index=0;msg.textContent='Start from the right · '+order.join('   ');return;}
       if(++index===3){ui.close();next();}
       else msg.textContent='Revealed '+index+'/3 · '+order.join('   ');
     });
     return;
   }
   if(task.job===3&&task.step<2){
     lens.onShot=()=>{if(distance(here(),spots[jobs[3][1][task.step][0]])<4.4)next();};
     photo();return;
   }
   next();
 }
 function prompt(id,mark){
   const task=data.wallet.task,point=here(),step=task&&jobs[task.job][1][task.step],index=route??step?.[0],spot=spots[index];
   mark.visible=!!spot&&(spot[3]??41)===id;
   if(mark.visible){
     mark.position.set(spot[1],.32,spot[2]);
     const d=distance(point,spot);
     if(route!=null&&d<=4.4)route=null;
     else if(d<=4.4){
       const wait=Math.ceil((task.ready-now())/1000);
       if(wait>0)return show(step[1]+' · '+wait+'s');
       if(task.job===4&&task.step===1&&(now()-task.ready)%3500>1500)return show('Watch the line…');
       return show(jobs[task.job][0]+' · '+spot[0],step[1],()=>work(task));
     }
   }
   const shopIndex=stores.findIndex((_,i)=>distance(point,spots[i])<=4.4);
   if(shopIndex>=0)return show(stores[shopIndex][1]+' · '+stores[shopIndex][0],'Visit',()=>shop(shopIndex));
   if(spot){
     if(!mark.visible)return show(spot[0]+' · next stop','Travel',()=>destination(spot[3]??41));
     const dx=spot[1]-pos.x,dz=spot[2]-pos.z;
     return show(spot[0]+' · '+Math.ceil(distance(point,spot))+' m '+(Math.abs(dx)>2?(dx>0?'east ':'west '):'')+(Math.abs(dz)>2?(dz>0?'south':'north'):''));
   }
   if(id===41)return show('Bellflower Square','Find work',shifts);
   if(id===42){
     const animal=current().wildlife.find(g=>Math.hypot(pos.x-g.position.x,pos.z-g.position.z)<4.6);
     if(animal)return show(animal.userData.kind,'Say hello',()=>{
       animal.userData.wave=2.7;announce(animal.userData.kind+' swims a loop for you!');
     });
   }
   const i=spots.findIndex((p,i)=>i>=10&&distance(point,p)<4);
   if(i>=0)return show(spots[i][0],'Inspect',()=>announce(['Seahorses hide among the pink fans.','The logbook points to a purple mine.','A seam of moonstone runs north.','The guardians carved a map into the altar.'][i-10]));
   show(id===42?'Find the coral and the captain’s cabin':'Follow the tracks to the ancient temple','Town',()=>destination(41));
 }
 const kids=[],cape=new T.Group(),chair=new T.Group();
 const bubble=new T.Mesh(new T.SphereGeometry(2.55,24,16),new T.MeshPhongMaterial({color:0x8aefff,transparent:true,opacity:.14,depthWrite:false,shininess:95}));
 actors.add(bubble,cape);world.add(chair);
 const lamp=tokenModel(T,cape,'glow-jar-lantern',-1.2,1.7,-.73,.92,0xf2b86a);
 const chaise=tokenModel(T,chair,'chesterfield-sofa',0,1.18,0,4.6,0xffffff);
 chair.position.set(-8,0,4);
 function tint(g,index){
   if(g.userData.dye===index)return;
   g.userData.dye=index;
   g.traverse(m=>{if(m.material)m.material.color.setHex(colours[index%4]).multiplyScalar(.7);});
 }
 const leaving=[];
 let retryGoodbye=0;
 function familyModels(t,dt){
   const id=sceneID(),active=id===-1||id>=41&&id<=43;
   const time=now(),yaw=cat.rotationY;
   while(kids.length<f.kids.length){
     const k=f.kids[kids.length],g=kitten(T,k.colour,k);
     g.name='Kitten · '+k.name;actors.add(g);kids.push(g);
   }
   age+=dt;
   kids.forEach((g,i)=>{
     const k=f.kids[i],p=g.position;
     g.visible=active;
     if(!active)return;
     const size=.56+growth(k,time)*.59;
     const gap=leaving[0]?.age<2.1?leaving[0]:null;
     const spot=formation(pos,yaw,i+(gap&&i>=gap.slot?1:0),kids.length+(gap?1:0));
     if(portrait){spot.x=pos.x+(i%2?1:-1)*(2.58+Math.floor(i/2)*2.41);spot.z=pos.z+.48;}
     if(!portrait){
       const type=nature(k);
       if(type==='Playful'){spot.x+=Math.sin(t*2.7+i)*.78;spot.z+=Math.cos(t*2.7+i)*.78;}
       if(type==='Bold'){spot.x+=Math.sin(yaw)*4;spot.z+=Math.cos(yaw)*4;}
       if(type==='Affectionate'){spot.x=(spot.x+pos.x)*.5;spot.z=(spot.z+pos.z)*.5;}
     }
     const dx=spot.x-p.x,dz=spot.z-p.z;
     const face=portrait?0:Math.hypot(dx,dz)>.01?Math.atan2(dx,dz):yaw;
     g.rotation.y+=Math.atan2(Math.sin(face-g.rotation.y),Math.cos(face-g.rotation.y))*(portrait?1:Math.min(1,dt*12));
     p.x=spot.x;p.z=spot.z;
     p.y=(id===-1&&cat.surface!==5?walkHeight(p.x,p.z,pos.y):cat.surface||0)+.045;
     g.scale.setScalar(size);
     if(i===f.active&&age<2&&!portrait){
       if(trick===0)p.y+=2*Math.abs(Math.sin(age*Math.PI));
       if(trick===1)g.rotation.y=yaw+age*Math.PI*2;
       if(trick===2)g.scale.y*=1-.45*Math.abs(Math.sin(age*Math.PI));
     }
   });
   // A saved departure is atomic. A full or stale slot must never lose a kitten.
   if(id!==-1||portrait)return accessories();
   const i=f.kids.findIndex(k=>time>=adulthood(k));
   if(i>=0&&t>=retryGoodbye&&!leaving.length&&!explore.browsing){
     const k=f.kids[i],g=kids[i];
     if(save(()=>graduate(f,i,time))){
       kids.splice(i,1);world.add(g);
       const angle=Math.atan2(g.position.x-pos.x,g.position.z-pos.z);
       leaving.push({g,angle,slot:i,age:0,base:g.position.y});
       announce(k.name+' is all grown up! Goodbye, little friend ♡');
       ctx.audio?.playBreedMeow(cat.breedKey);
     }else retryGoodbye=t+10;
   }
   for(const q of leaving){
     const a=q.age+=dt,g=q.g,p=g.position;
     if(a<1.45){
       g.rotation.y=q.angle+Math.PI+.32*Math.sin(a*5);
       p.y=q.base+.52*Math.abs(Math.sin(a*Math.PI/1.45*2));
     }else{
       g.rotation.y=q.angle+.23*Math.sin(a*3);
       p.x+=dt*7*Math.sin(g.rotation.y);p.z+=dt*7*Math.cos(g.rotation.y);
       p.y=walkHeight(p.x,p.z,p.y)+.04;
       g.scale.setScalar(1.15*Math.min(1,Math.max(0,5-a)));
     }
     if(a>=5){world.remove(g);ctx.dispose(g);leaving.shift();}
   }
   return accessories();
   function accessories(){
   const a=data.wallet;
   chair.visible=a.chair>=0;if(chair.visible)tint(chair,a.chair);
   cape.visible=active&&a.cape>=0;
   if(cape.visible){tint(cape,a.cape);cape.position.copy(pos);cape.rotation.y=yaw;cape.scale.setScalar(cat.breedScale||1);}
   bubble.visible=id===42;bubble.position.copy(pos);bubble.position.y+=1.58;
   }
 }
 function tick(t,dt,sky){
   const id=sceneID();
   if(id!==41)route=null;
   guide.hidden=![8,11,28,41,42,43].includes(id);
   guide.textContent=id===8?'Dive deeper':id===28?'Mine city':id===11?'Square':'Town';
   familyModels(t,dt);
   if(id===-1)land(t,sky);
   if(!online&&!busy&&socket()?.connected&&t>retry){
     retry=t+6;act('view',{},null);
   }
 }
 let retry=1;
 el('kittens-open').onclick=family;
 ui.onclose=()=>{clearInterval(clockTimer);timers.length=0;};
 el('town-open').onclick=open;
 guide.onclick=()=>[8,11,28].includes(sceneID())?destination(({8:42,11:41,28:43})[sceneID()]):open();
 lens.onClose=()=>{portrait=false;lens.portrait=false;};
 return {tick,screen,jobs(){destination(41);page("Shift board");act("view",{},shifts);},inventory(){page("Inventory");act("view",{},market);},reflect:land.reflect,stop(){dead=true;clearInterval(clockTimer);el('kittens-open').onclick=ui.onclose=null;land.dispose();ui.close();movie.close();guide.hidden=true;guide.onclick=el('town-open').onclick=null;}};
}
