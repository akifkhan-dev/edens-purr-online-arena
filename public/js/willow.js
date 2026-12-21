import {dominant,greetings} from './immersion-rules.js';
import {recordVisit} from './crossing-rules.js';
import {place,tokenModel} from './world-models.js';
import {formation} from './town-rules.js';
import {walkHeight} from './relief.js';
import {friends,shards,bit,count,freshLife} from './life-rules.js';
import {studio} from './island-art.js';
import {HOME_SCALE,edgeDistance,regions,dist,pack,pose} from './island-rules.js';
import {visibleLayout} from './explore.js';
import {buddy,station,gate,town,seventh,gathering,archive,label} from './willow-art.js';
const el=id=>document.getElementById(id);

// Keep Nyx at a landmark. Only the paw prints follow the player.
const stops=shards.map(a=>{
  // Wait west of the arch to keep the Candyland key accessible.
  if(a.i===1)return {x:a.x-5,z:a.z+5,target:a};
  const r=regions[a.i],k=5.6/dist(a,r);
  return {x:a.x+k*(r.x-a.x),z:a.z+k*(r.z-a.z),target:a};
});
const crossingStop={x:gate.x-5,z:gate.z-3,target:gate};
export function nyxStop(pos,fragments,active){
  return stops.find(({target:a})=>!bit(fragments,a.i)&&dist(pos,a)<(active===2?45:15))
    ??(fragments===63||active===5?crossingStop:null);
}
export function willow({learn,fair,T,world,actors,cat,explore,enter,leave,current,clear,show,kitten,socket,announce,renderer,camera,scene,travel,up,soak}){
  const w=explore.state,pos=cat.position,s=w.life??=freshLife();
  const ui=el('life-dialog'),body=el('life-content'),has=id=>w.owned.includes(id)&&!w.hidden.includes(id);
  function page(title){
    clear();body.replaceChildren();el('life-title').textContent=title;
    if(!ui.open)ui.showModal();
  }
  function add(text,fn){
    const e=document.createElement(fn?'button':'p');e.textContent=text;
    if(fn)e.onclick=fn;body.append(e);return e;
  }
  function change(patch,points=0,rebuild=false){
    if(points<0&&w.points< -points){add('You need '+(-points)+' house points.');return false;}
    const before={...s},hatch=explore.state.wild;
    const active=hatch?.pet;
    if(hatch&&patch.active>=0)hatch.pet=-1;
    Object.assign(s,patch);
    if(explore.commit(points,rebuild))return true;
    if(hatch)hatch.pet=active;
    Object.assign(s,before);announce('Unable to save. Check this slot.');return false;
  }
  function done(text){ui.close();announce(text);}
  function visit(){
    el('atlas').close();ui.close();
    enter(null,town(T,kitten,()=>explore.serverTime,pos,show,talk));
  }
  function talk(p){
    page(p.name+' · '+p.shop);
    const greeting=greetings[dominant(w.mind)];
    if(greeting)add(greeting);
    const history=w.crossing;
    if(history){
      const old=history.seen[p.i];
      if(recordVisit(history,p.i,Math.floor(explore.serverTime))&&!explore.commit()){
        history.seen[p.i]=old;history.visits[p.i]--;
      }
      if(old!==history.seen[p.i])learn(4);
      const level=history.visits[p.i];
      add('♥'.repeat(level)+'♡'.repeat(5-level)+(level===5?'  ·  Best friends':level>=3?'  ·  Friends':'  ·  Getting acquainted'));
      if(level>=3)add(['I saved a warm biscuit for you.','The fish are biting by the moonlit pier.','Your favourite colour is back in stock.','You always have a seat at my workbench.','There’s a new exhibit I think you’ll love.','Two cups as usual?','I’ll leave the light on at Platform 12.'][p.i]);
    }
    add(p.line);
    const i=p.i,met=bit(s.quests,i);
    if(!met){
      const ready=[s.herbs,s.fish,s.adopted,has('deck'),s.fragments,s.meals,w.voyages?.some(Boolean)][i];
      add(p.task);
      if(ready)add('Complete errand · +60 pts',()=>{
        if(!bit(s.quests,i)&&change({quests:s.quests|(1<<i),herbs:s.herbs-(i===0?1:0)},60))talk(p);
      });
    }else add('You helped '+p.name+' · 60 points earned');
    if(i===0)add('Sell garden produce',()=>{ui.close();ui.dispatchEvent(new Event('produce'));});
    if(i===0)add('Buy a bundle of herbs · 5 pts',()=>{if(s.herbs<99&&change({herbs:s.herbs+1},-5))done('Wild herbs · '+s.herbs);});
    if(i===1&&!s.bait)add('Buy a patient float · 30 pts',()=>{if(change({bait:1},-30))done('You now have an extra second to reel in.');});
    if(i===2&&s.adopted)add(s.ribbon?'Remove companion ribbon':'Tie a rose ribbon',()=>{if(change({ribbon:1-s.ribbon}))done('Companion style saved');});
    if(i===3)add('Visit the workshop',()=>{ui.close();leave();el('open-builder').click();});
    if(i===4){
      add('Visit collection gallery',fair.museum);
      add('Inspect the six empty sockets',story);
      if(s.fragments||companion()===5)add('Open the museum trapdoor',()=>{
        ui.close();leave();enter(null,archive(T,kitten,pos,show,()=>{
          page('Torn diary · The last tide');
          add('“The sea took our streets before midnight. I entrusted a black kitten with the crossing. Her paw prints will glow when a stone is near.”');
          add('A faded sketch shows a ring directly south of the cottage.');
          add('Climb back to Willow',()=>{ui.close();leave();visit();});
        },()=>explore.serverTime));
      });
    }
    if(i===5)add('Share tea with Chai',()=>{
      add('“The inscriptions are older than Willow. The stone cats below the museum turn at midnight.”');
    });
    if(i===6){
      add('Available rail routes');
      for(const r of regions)add(r.name,()=>{ui.close();leave();travel(r);});
    }
  }
  function story(){
    page(s.fragments?'The Secret of the Seventh Island':'Oona’s missing stones');
    add(count(s.fragments)+'/6 fragments · Look for a gold stone suspended over a blue plinth.');
    for(const a of shards)add(regions[a.i].name+' · '+(bit(s.fragments,a.i)?'“'+a.page+'”':a.hint));
    if(s.fragments===63)add('Seek Nyx at the stone ring south of Cottage Green.');
    if(s.fragments)add('Oona has something to show you under the museum.');
    if(s.chapter===2)add(s.halo?'Put away the starlight mantle':'Wear the starlight mantle',()=>{if(change({halo:1-s.halo}))done('Appearance saved');});
  }
  function ending(){
    page('Nyx · The last passenger');
    add('“You found my family. They never vanished. They sailed to the six shores, built Willow and forgot the way back. I stayed behind to keep the crossing open.”');
    if(s.chapter===1)add('Ring the seventh bell · +300 pts',()=>{
      if(change({chapter:2,halo:1},300))done('Starlight mantle unlocked · +300 pts');
    });
    else add('The crossing is open. Willow remembers.');
  }
  let field,unavailable=0,pending=false;
  const denied=i=>i>=0&&bit(unavailable,i);
  const companion=()=>denied(s.active)?-1:s.active;
  function restore(){
    if(field?.connected&&!pending)field.emit('friends:reserve',{mask:s.adopted,need:0},()=>{});
  }
  function receive(mask){
    const freed=unavailable&~mask&s.adopted;
    unavailable=mask;
    if(freed)restore();
    if(ui.open&&el('life-title').textContent==='Trail companions')pets();
  }
  function bind(next){
    field?.off('friends:busy',receive);field?.off('friends:ready',restore);
    field=next;unavailable=0;
    field?.on('friends:busy',receive);field?.on('friends:ready',restore);
    restore();
  }
  async function revise(drop,take){
    if(pending||stopped)return;
    const need=take<0?0:1<<take;
    const mask=(s.adopted&~(drop<0?0:1<<drop))|need;
    const active=take>=0?take:s.active===drop?-1:s.active;
    const net=field;
    if((net||typeof window.io==='function')&&!net?.connected)return announce('Reconnect to change companions');
    pending=true;
    let saved=false;
    try{
      if(net&&!await net.timeout(3500).emitWithAck('friends:reserve',{mask,need})){
        announce('Companion unavailable · Choose another');return;
      }
      if(stopped||net!==field)return;
      saved=change({metFriends:(s.metFriends||0)|s.adopted|mask,adopted:mask,active});
      if(saved){
        if(ui.open)ui.close();
        announce(take<0?friends[drop].name+' returned to the wild':friends[take].name+' · '+friends[take].gift);
      }
    }catch{announce('Could not reach the village · Try again');}
    finally{pending=false;if(!saved&&!stopped)restore();}
  }
  function pets(){
    page('Trail companions');
    add('Release a friend back into the wild or swap your travelling friend. Online, companions are shared while players are on this server.');
    for(const f of friends){
      const found=bit(s.adopted,f.i);
      add(f.name+' · '+f.type+' · '+(denied(f.i)?'With another explorer':found?f.gift:f.clue));
      if(found)add('Release '+f.name+' into the wild',()=>{
        if(confirm('Return '+f.name+' to the wild? Your achievements stay.'))revise(f.i,-1);
      });
      if(denied(f.i))continue;
      if(!found&&s.active>=0)add('Swap '+friends[s.active].name+' for '+f.name,()=>{
        if(confirm('Return '+friends[s.active].name+' to the wild and travel with '+f.name+'?'))revise(s.active,f.i);
      });
      if(found)add(f.i===s.active?'Let '+f.name+' rest at home':'Travel with '+f.name,()=>{
        if(!pending&&change({active:f.i===s.active?-1:f.i}))done(s.active===-1?'Resting at home':f.name+' joined you');
      });
    }
  }
  function home(){
    page('Life at home');
    add('Herbs '+s.herbs+' · Suppers '+s.meals+' · Fish '+count(s.fish)+'/3 · Butterflies '+count(s.wings)+'/5');
    add('Find herbs by the village station or ask Maple. Build a kitchen to cook. Place a tank or butterfly garden to see your catches.');
    if(has('frame')){
      add('Take a cottage snapshot',()=>{
        ui.close();renderer.render(scene,camera);
        const c=document.createElement('canvas');c.width=384;c.height=232;
        const source=renderer.domElement,scale=Math.max(c.width/source.width,c.height/source.height);
        const x=source.width*scale,y=source.height*scale;
        c.getContext('2d').drawImage(source,(384-x)/2,(232-y)/2,x,y);
        const photo=c.toDataURL('image/jpeg',.76);
        if(photo.length<=80000&&change({photo},0,true))announce('Picture hung · Private to this device');
        else announce('Could not save this photo');
      });
      if(s.photo){const img=document.createElement('img');img.src=s.photo;img.alt='Framed snapshot';body.append(img);}
    }
    if(has('tv'))add('TV · '+['Off','Reef live','Moonrise'][s.tv]+' · Switch channel',()=>{
      if(change({tv:(s.tv+1)%3},0,true))home();
    });
    if(has('hearth'))add(s.fire?'Put out fire':'Light fire',()=>{if(change({fire:1-s.fire},0,true))home();});
    add('Use Neighbors to turn public house sharing on or off. A housewarming shares the placed furniture with code holders until the host leaves.');
    add('Housewarming',()=>invite());
  }
  let channel,busy=false,stopped=false;
  function closed(){
    if(current()?.r.id===13){leave();announce('Housewarming ended');}
  }
  function disconnect(){
    channel?.off('tea:end',closed);channel?.off('disconnect',closed);
    channel?.emit('tea:leave');channel=null;
  }
  function invite(friend,joinCode){
    page('Housewarming');
    if(!socket()?.connected)return add('Connect to the same server as your friends first.');
    const input=document.createElement('input');input.maxLength=6;input.placeholder='Six-character invitation code';
    async function request(data){
      if(busy)return;
      busy=true;
      const net=socket();
      try{
        const result=await net.timeout(5000).emitWithAck('tea:enter',data);
        if(result.error)return add(result.error);
        if(stopped||!ui.open||(!joinCode&&!body.contains(input))||current()){net.emit('tea:leave');return;}
        channel=net;net.on('tea:end',closed);net.on('disconnect',closed);
        ui.close();enter(null,gathering(T,result.items,result.code));
      }catch{net?.emit('tea:leave');add('Could not connect. Try again.');}
      finally{busy=false;}
    }
    if(joinCode){request({code:joinCode});return;}
    if(has('deck'))add(friend?'Invite friend now':'Host at my cottage',()=>request({items:pack(w,visibleLayout({...w,shared:true})),invite:friend}));
    else add('Build a floor before hosting.');
    body.append(input);add('Join a friend',()=>request({code:input.value.trim().toUpperCase()}));
  }
  function menu(){
    page('Willow Village');
    add('Take the train north of your cottage or visit from here. Shopkeepers have errands, stories and clues.');
    add('Visit Willow Village',visit);add('Companions · '+count(s.adopted)+'/6',pets);
    add('Stone journal · '+count(s.fragments)+'/6',story);add('Life at home',home);
  }
  el('pets-open').onclick=pets;el('life-open').onclick=menu;el('visit-willow').onclick=visit;
  const wild=friends.map(f=>{
    const g=buddy(T,f.i);world.add(g);g.position.set(f.x,0,f.z);return g;
  });
  const team=friends.map(f=>{const g=buddy(T,f.i);actors.add(g);return g;});
  const ribbon=new T.Group(),light=new T.PointLight(0xffec88,1.6,15);
  const tie=studio(T,ribbon);for(const x of [-.17,.17])tie.ball(0xff3763,x,1.76,.68,.19,.15,.13);tie.finish();
  actors.add(ribbon,light);
  const mantle=new T.Group(),m=studio(T,mantle);actors.add(mantle);
  for(let i=0;i<9;i++)m.box(i%2?0x79fff9:0xffd356,Math.sin(i*.698)*2.1,.3+i*.29,Math.cos(i*.698)*2.1,.2,.2,.2,.78);
  m.finish();
  const stones=shards.map(a=>{
    const g=new T.Group(),k=studio(T,g);world.add(g);g.position.set(a.x,0,a.z);
    k.disc(0x27607e,0,.54,0,.94,1.08,.94);k.disc(0x85f4e8,0,1.12,0,1,.16,1);
    if(!tokenModel(T,g,'fantasy-diamond',0,2.49,0,1.8,0xffca40))
      k.box(0xffc140,0,2.49,0,1.27,1.27,.8,.785);
    k.finish();return g;
  });
  for(const side of [-1,1])(world.userData.barriers??=[]).push([2.5*side,station.z,.42,.42,0,4]);
  const props=studio(T,world);
  for(const x of [-2.5,2.5])props.box(0x854833,x,2,station.z,.42,4,.42);
  props.box(0x287169,0,4,station.z,6.25,.52,3);
  for(const x of [-1,0,1])props.ball(0xffce59,x,3.26,station.z,.42,.56,.42);
  props.ring(0x534280,0,3,gate.z,3.5,3.5,1);
  const herbs={x:6,z:-42};
  for(let i=0;i<7;i++)props.ball(0x459544,6+Math.sin(i),.59,-42+Math.cos(i),.39,.81,.29);
  props.finish();
  const nyx=kitten(T,0x271e33);world.add(nyx);
  nyx.name='Nyx';
  label(T,nyx,'Nyx',2.7).position.set(0,2.42,0);
  let stop;
  const trail=Array.from({length:8},()=>{const g=new T.Group(),k=studio(T,g);world.add(g);
    k.ball(0x89ffed,0,0,0,.29,.05,.26);for(const x of [-.25,0,.25])k.ball(0x89ffed,x,.01,.36,.1,.06,.12);k.finish();return g;});
  let walk=0,herbAt=0;
  const last=pos.clone();
  function tick(t,dt,stage){
    if(field!==socket())bind(socket());
    const d=last.distanceTo(pos);last.copy(pos);
    if(!stage&&companion()===0&&d<1&&s.herbs<99){
      walk+=d;
      if(walk>=140){walk=0;if(change({herbs:s.herbs+1}))announce('Pip found a wild herb');}
    }
    wild.forEach((g,i)=>{
      const adopted=bit(s.adopted,i);
      g.visible=!stage&&!denied(i)&&(!adopted||s.active!==i);
      if(!g.visible)return;
      if(adopted){
        const awake=t%32>21;
        g.position.set((i%2?1:-1)*(9+Math.sin(i)*1.65),.13,3+Math.floor(i/2)*1.9);
        g.scale.y=awake?1:.55+.03*Math.sin(t*2+i);
        if(awake){
          const a=(t%32-21)*Math.PI*2/11;
          g.position.x+=Math.sin(a+i)*1.34;g.position.z+=Math.cos(a+i);
          g.rotation.y=a+i+Math.PI/2;
        }
      }else{g.position.x=friends[i].x;g.position.z=friends[i].z;g.scale.y=1;g.position.y=[0,2,4].includes(i)?.03:.67+.13*Math.sin(t*2+i);g.rotation.y=Math.atan2(pos.x-g.position.x,pos.z-g.position.z);}
      g.visible=dist(g.position,pos)<46;
    });
    stones.forEach((g,i)=>{g.visible=!stage&&!bit(s.fragments,i)&&dist(g.position,pos)<(companion()===2?64:22);g.rotation.y=t;});
    const active=companion();
    team.forEach((g,i)=>g.visible=i===active);
    ribbon.visible=active>=0&&!!s.ribbon;light.visible=active===3;
    if(active>=0){
      const g=team[active],{x,z}=formation(pos,cat.rotationY,-1,0);
      const dx=x-g.position.x,dz=z-g.position.z;
      const ground=stage||cat.surface===5?cat.surface:walkHeight(x,z,pos.y);
      g.position.set(x,ground+([1,3,5].includes(active)?.84+.18*Math.sin(4*t):.03),z);
      const face=Math.hypot(dx,dz)>.01?Math.atan2(dx,dz):cat.rotationY;
      g.rotation.y+=Math.atan2(Math.sin(face-g.rotation.y),Math.cos(face-g.rotation.y))*Math.min(1,dt*12);
      ribbon.scale.setScalar([.48,.44,.47,.28,.47,.32][active]);
      ribbon.position.copy(g.position);ribbon.rotation.y=g.rotation.y;
      light.position.copy(g.position);light.position.y+=2;
    }
    mantle.visible=!!s.halo;mantle.position.copy(pos);mantle.rotation.y=t;
    if(stage)return;
    stop=nyxStop(pos,s.fragments,active);
    nyx.visible=!!stop&&dist(pos,stop)<48;
    if(nyx.visible){
      nyx.position.set(stop.x,walkHeight(stop.x,stop.z)+.03,stop.z);
      const angle=Math.atan2(pos.x-stop.x,pos.z-stop.z)-nyx.rotation.y;
      nyx.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*6);
    }
    const target=stop?.target;
    const len=target?dist(pos,target):0;
    trail.forEach((g,i)=>{
      g.visible=len>4;
      if(!g.visible)return;
      const k=(i+1)*.11,x=pos.x+(target.x-pos.x)*k,z=pos.z+(target.z-pos.z)*k;
      g.position.set(x,walkHeight(x,z,pos.y)+.14+.04*Math.sin(t*5-i),z);
      g.rotation.y=Math.atan2(target.x-pos.x,target.z-pos.z);
    });
  }
  function interact(t){
    const f=friends.find(f=>!denied(f.i)&&!bit(s.adopted,f.i)&&dist(pos,f)<3.5);
    if(f){
      show(f.name+' · '+f.type,'Adopt',()=>{
        revise(-1,f.i);
      });return true;
    }
    const a=shards.find(a=>!bit(s.fragments,a.i)&&dist(pos,a)<3.2);
    if(a){
      show('Ancient inscription','Read',()=>{
        if(!bit(s.fragments,a.i)&&change({fragments:s.fragments|(1<<a.i)},45)){
          page('Fragment '+count(s.fragments)+' of 6');add(a.page);
          add(s.fragments===63?'Nyx is waiting at the stone ring south of home.':'Read the stone journal',story);
        }
      });return true;
    }
    if(dist(pos,station)<4){show('Willow station','Ride',visit);return true;}
    if(dist(pos,herbs)<3&&t>=herbAt&&s.herbs<99){
      show('Wild herb','Pick',()=>{if(change({herbs:s.herbs+1})){herbAt=t+180;announce('Wild herb collected');}});return true;
    }
    if(dist(pos,gate)<4){
      show('Lost crossing · '+count(s.fragments)+'/6',s.fragments===63?'Cross':'Inspect',()=>{
        if(s.fragments!==63)return story();
        if(!s.chapter&&!change({chapter:1}))return;
        enter(null,seventh(T,kitten,pos,show,ending));
      });return true;
    }
    if(nyx.visible&&stop&&dist(pos,stop)<3.6){
      show('Nyx · Keeper of the crossing','Talk',()=>{
        page('Nyx · Keeper of the crossing');
        if(stop.target!==gate)add('“See the gold stone over the blue pedestal? Follow my glowing paw prints and read its inscription.”');
        else if(s.fragments===63)add('“You found all six fragments. Step inside the stone ring to cross to the Seventh Island.”');
        else add('“Wisp found the crossing. The ring will open when you’ve read all six inscriptions.”');
        add('Stone journal · '+count(s.fragments)+'/6',story);
      });return true;
    }
    if(has('pool')&&dist(pos,{x:-10*HOME_SCALE,z:-7})<4.5){
      show('Indoor spa','Soak',soak);
      return true;
    }
    const options=[
      ['kitchen',s.herbs?'Cook herb supper':'Recipes',()=>{
        if(!s.herbs)return home();
        if(change({herbs:s.herbs-1,meals:Math.min(s.meals+1,999)},5,true))announce('Supper served · +5 pts');
      }],
      ['tv','Switch channel',()=>change({tv:(s.tv+1)%3},0,true)],
      ['hearth',s.fire?'Put out fire':'Light fire',()=>change({fire:1-s.fire},0,true)]
    ];
    for(const [id,label,action] of options)if(has(id)){
      const [x,z,r,floor]=pose(w,id);
      const d=edgeDistance(pos,id,x,z-7,r);
      if(floor===Number(up())&&d<1.55){
        const closer=['sofa','pole','bed','mat','bowls'].some(other=>{
          if(!has(other))return false;
          const [a,b,angle,h]=pose(w,other);
          return h===floor&&edgeDistance(pos,other,a,b-7,angle)<=d;
        });
        if(closer)continue;
        show('At home',label,action);return true;
      }
    }
    return false;
  }
  return {tick,interact,disconnect,companion,invite,stop(){
    stopped=true;bind(null);disconnect();ui.close();body.replaceChildren();
    el('pets-open').onclick=el('life-open').onclick=el('visit-willow').onclick=null;
  }};
}
