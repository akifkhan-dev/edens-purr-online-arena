import {tokenModel} from './world-models.js';
import {studio} from './island-art.js';
import {chapters,endings,finishChapter,phenomenon} from './guardian-rules.js';
import {dist} from './island-rules.js';
const gold=0xffbd52,ivory=0xffefc8,ink=0x32435b,green=0x42976d,rose=0xd55355;
function landmarks(T,world,s,kitten){
 const base=new T.Group();world.add(base);
 base.userData.barriers=[[-118,22,5.8,5.8,0,13]];
 const a=studio(T,base);
 for(let j=0;j<6;j++)a.disc(j%2?rose:ivory,-118,1+j*2,22,3.4-j*.29,2,3.4-j*.29);
 a.disc(ink,-118,12,22,3,.52,3);a.disc(gold,-118,13.5,22,1.6,2.65,1.6);
 for(let k=0;k<4;k++)a.disc(ink,-118,15+k*.48,22,2.6-k*.6,.5,2.6-k*.6);
 a.box(ink,-118,1.5,25.32,1.65,3,.35);
 a.finish();
 const beam=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshBasicMaterial({color:gold,transparent:true,opacity:.22,depthWrite:false}));
 beam.scale.set(1.8,.94,14);const axis=new T.Group();axis.add(beam);beam.position.z=13;axis.position.set(-118,13.5,22);base.add(axis);
 const patches=[];
 function update(){
   axis.visible=!!s.path.length;
   while(patches.length<s.path.length){
     const j=patches.length,wild=s.path[j],g=new T.Group(),k=studio(T,g);
     const [x,z]=chapters[j][3];g.position.set(x,0,z);world.add(g);patches.push(g);
     if(j===0||j===3){
       for(const side of [-1,1]){
         k.disc(wild?green:ink,side*5,2.5,0,.54,5,.54);
         k.ball(wild?0xff97af:gold,side*5,5,0,1,1.4,1);
       }
       k.box(wild?green:ink,0,5,0,11,.55,1);
       for(let i=-3;i<=3;i++)k.ball(wild?0xfaa8cf:gold,i,4.45-.55*Math.cos(i*.5),0,.26,.44,.26);
     }
     if(j===1||j===4){
       const forest=j===4?s.path.reduce((n,v)=>n+v,0)>=3:wild;
       for(let i=0;i<(j===4?14:6);i++){
         const angle=i*2.4,r=7+Math.floor(i/6)*6,u=Math.sin(angle)*r,v=Math.cos(angle)*r;
         if(forest){
           k.disc(ink,u,2,v,.51,4,.51);
           for(let l=0;l<3;l++)k.ball([0x28896b,0x6ec497,0xf59aba][l],u,4+l,v,2.5-l*.47,1.7,2.5-l*.47);
         }else{
           k.box(ivory,u,1.4,v,3.66,2.8,3.5);k.box(ink,u,.96,v+1.77,.93,1.92,.12);
           for(const side of [-1,1])k.box(i%2?rose:0x298899,u+side*1.02,3.22,v,2.64,.38,4,-side*.58);
         }
         k.ball(gold,u,1.85,v+1.88,.34,.48,.32);
       }
       const npc=kitten(T,forest?0xde935d:0xa59dc7);npc.position.z=3;g.add(npc);
     }
     if(j===2){
       k.disc(0x5bb7c4,0,.07,0,8,.11,8);
       for(let i=0;i<30;i++){
         const x=Math.sin(i*2.4)*(3+i%5),z=Math.cos(i*2.4)*(3+i%5);
         k.ball(wild?green:rose,x,wild?.21:.93,z,wild?.92:.27,wild?.12:1.33,.64,i*.04);
         k.ball(wild?0xffaec4:gold,x,wild?.4:1.92,z,.36,.4,.34);
       }
     }
     k.finish();
   }
 }
 update();
 return t=>{if(patches.length!==s.path.length)update();axis.rotation.y=t*.65;};
}
export function guardians({T,world,cat,explore,kitten,audio,show,jump,page,add,close,announce,low}){
 const w=explore.state,s=w.legend??={path:[],step:0,tracking:false,star:-1,pitch:0,voice:true},pos=cat.position;
 const animate=landmarks(T,world,s,kitten);
 const note=document.getElementById('sky-note'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let event,focusStar=false,previous='',lastVoice=-30,oldRest,oldWins=w.wins||0,oldPoints=w.points;
 function commit(change,reward=0){
   const old=JSON.stringify(s);change();
   if(explore.commit(reward))return true;
   Object.assign(s,JSON.parse(old));announce('Progress could not be saved. Check your save slot.');return false;
 }
 function voice(type){
   if(!s.voice)return;
   const pitch=2**((s.pitch+((cat.breedKey||'').split('').reduce((v,c)=>v+c.charCodeAt(0),0)%9-4))/12);
   const trill=(f,to,d,v,at)=>audio.chirp(f*pitch,to*pitch,d,v,at);
   if(type==='Purr'){for(let i=0;i<18;i++)trill(96,66,.095,.038,i*.068);}
   else if(type==='Chirp'){for(let i=0;i<3;i++)trill(730+i*40,1100,.09,.033,i*.135);}
   else if(type==='Sleepy'){trill(372,149,.7,.046,0);trill(132,94,.33,.03,.62);}
   else{trill(330,645,.17,.055,0);trill(645,266,.39,.05,.155);if(type==='Excited')trill(501,881,.16,.051,.59);}
 }
 function voices(){
   page('Cat voice');add('Your breed and personality shape the sounds. Audio follows the game sound settings.');
   add(s.voice?'Mute reactions':'Enable reactions',()=>{commit(()=>s.voice=!s.voice);voices();});
   add('Pitch · '+(s.pitch>0?'+':'')+s.pitch+' semitones',null);
   for(const n of [-1,1])add(n<0?'Lower pitch':'Higher pitch',()=>{commit(()=>s.pitch=Math.min(3,Math.max(-3,s.pitch+n)));voices();voice('Happy');});
   for(const type of ['Happy','Excited','Sleepy','Chirp','Purr'])add(type,()=>voice(type));
 }
 const goal=()=>chapters[s.path.length]?.[2+s.step];
 function book(){
   const i=s.path.length,q=chapters[i];page('The Guardians of Eden');
   s.path.forEach((v,j)=>add('✓ '+chapters[j][0]+' · '+chapters[j][5+v]));
   if(!q){
     const forest=s.path.reduce((n,v)=>n+v,0)>=3;
     add(endings[+forest]+' · '+(forest?'The wild guardians grew a refuge beneath the flowering canopy.':'The tide guardians built a harbour to guide lost cats home.'));
     return add('Visit the northern sanctuary',()=>{close();jump({x:33,z:101,heading:Math.PI,yaw:0,pitch:.32});});
   }
   add('Chapter '+(i+1)+' · '+q[0]+'\n'+q[1]);
   add(goal()[2]+' · '+Math.ceil(Math.hypot(pos.x-goal()[0],pos.z-goal()[1]))+' m');
   add(s.tracking?'Stop tracking':'Follow the golden trail',()=>{commit(()=>s.tracking=!s.tracking);focusStar=false;close();});
   add('Travel near the clue',()=>{if(!commit(()=>s.tracking=true))return;focusStar=false;close();jump({x:goal()[0],z:goal()[1]+9,heading:Math.PI,yaw:0,pitch:.39});});
 }
 function decide(){
   const i=s.path.length,q=chapters[i];page(q[0]);add(q[4]);add('This choice stays in this save.');
   for(const v of [0,1])add(q[5+v],()=>{
     if(i!==s.path.length||s.step!==1)return;
     if(commit(()=>finishChapter(s,i,v),125)){voice('Excited');book();}
   });
 }
 const marker=new T.Group(),m=studio(T,marker);world.add(marker);
 const fallen=tokenModel(T,marker,'star-pickup',0,0,0,2.24,0xffb526);
 const quest=tokenModel(T,marker,'quest-marker-diamond',0,0,0,2.24);
 if(!fallen||!quest){
 for(let i=0;i<5;i++)m.ball(gold,.52*Math.sin(i*1.257),.52*Math.cos(i*1.257),0,.32,.55,.24,-i*1.257);
 m.ball(ivory,0,0,0,.56,.56,.48);m.finish();}
 const path=new T.Group(),p=studio(T,path);world.add(path);
 for(let i=0;i<8;i++)p.ball(gold,(i%2-.5)*.48,.23,i+1,.17,.11,.24);p.finish();
 const sky=new T.Group();world.add(sky);
 function shape(geo,color,opacity=1){
   const g=new T.Mesh(geo,new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false}));
   sky.add(g);return g;
 }
 const sun=shape(new T.CircleGeometry(5,40),0xffc667),shadow=shape(new T.CircleGeometry(4.88,40),0x352749);
 const halo=shape(new T.RingGeometry(4.97,5.24,48),0xffeda9,.88);
 // A continuous translucent ribbon, brightest at the lower edge.
 const curtain=new T.ShaderMaterial({
   uniforms:{time:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   vertexShader:`varying vec2 v; uniform float time;
     void main(){
       v=uv;vec3 p=position;
       p.y+=2.6*sin(uv.x*31.416+time*.52)+1.3*cos(uv.x*62.832-time*.42);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
   fragmentShader:`varying vec2 v;uniform float time;
     void main(){
       float u=6.28318*v.x;
       float glow=smoothstep(.06,.24,v.y)*(1.-smoothstep(.23,.95,v.y));
       float ribs=.76+.13*sin(113.*u+time)+.11*sin(67.*u-time);
       gl_FragColor=vec4(mix(vec3(.08,.87,.58),vec3(.42,.24,.83),v.y),glow*ribs*.46);
     }`
 });
 const lights=new T.Mesh(new T.CylinderGeometry(70,70,24,low?64:128,1,true),curtain);
 lights.position.y=16;sky.add(lights);
 const streaks=Array.from({length:low?5:13},()=>shape(new T.PlaneGeometry(.19,9),0xffebab));
 const bolt=new T.Group();sky.add(bolt);
 const spark=studio(T,bolt);
 for(let i=0;i<7;i++)spark.box(0xf9eaff,i%2?2:0,19-i*3,0,.54,3.97,.47,i%2?.59:-.59);
 spark.finish();
 function skyPage(){
   page('Sky watch');add(event.name+' · '+event.left+'s left');
   if(event.chase&&event.round>s.star)add('Track the fallen star · 45 points',()=>{focusStar=true;close();});
   else add(event.chase?'Star collected this cycle.':'Look north above the horizon. The sky changes with island time.');
   add('Guardians journal',book);
 }
 note.onclick=skyPage;
 function tick(t,weather,rest,id,idle){
   const ms=explore.serverTime;
   if((oldWins<(w.wins||0)||w.points-oldPoints>=75)&&t-lastVoice>1){voice('Excited');lastVoice=t;}
   else if(rest&&!oldRest)voice(rest.id==='bed'?'Sleepy':'Purr');
   else if(t-lastVoice>22&&(id===2||!id&&idle>6||id===-1&&(idle>7||Math.hypot(pos.x-6,pos.z-26)<5))){
     const mood=['Chirp','Happy','Sleepy','Purr','Chirp','Purr'][w.haven?.trait||0];
     voice(id===2||Math.hypot(pos.x-6,pos.z-26)<5?'Chirp':mood);lastVoice=t;
   }
   oldRest=rest;oldWins=w.wins||0;oldPoints=w.points;
   if(id!==-1)return;
   const d=Math.hypot(pos.x+118,pos.z-22);
   if(d<4.1){const a=Math.atan2(pos.z-22,pos.x+118);pos.x=-118+4.1*Math.cos(a);pos.z=22+4.1*Math.sin(a);cat.root.position.copy(pos);}
   animate(t);
   event=phenomenon(ms,weather.night,weather.weather);
   const n=event.name;
   if(n!==previous){previous=n;focusStar=false;}
   note.hidden=!n;
   const txt=n+' · '+event.left+'s';
   if(note.textContent!==txt)note.textContent=txt;
   sky.position.copy(pos);sky.visible=!!n;
   const eclipse=n.includes('eclipse');
   sun.visible=shadow.visible=halo.visible=eclipse;
   if(eclipse){
     sun.material.color.setHex(weather.night?0xd66655:0xffd268);
     sun.position.set(0,11,-48);halo.position.copy(sun.position);shadow.position.set((event.age/110000-.5)*13,11,-47.85);
   }
   lights.visible=n==='Northern lights';curtain.uniforms.time.value=reduced?0:t;
   streaks.forEach((g,j)=>{
     g.visible=n==='Meteor shower'||(!j&&n==='Shooting star');if(!g.visible)return;
     const a=(ms/4000+j*.618)%1;
     g.position.set(35*Math.sin(j*4)-a*22,28-a*26,-38+j);g.rotation.z=-.7;
     g.material.opacity=Math.sin(a*Math.PI);
   });
   const pulse=(ms%9000)/9000;
   bolt.visible=n==='Starstorm'&&(reduced||pulse<.18);
   bolt.position.set(22*Math.sin(Math.floor(ms/9000)*7),0,-39);
   bolt.scale.y=reduced?.9:.8+.24*Math.sin(pulse*17);
   if(bolt.visible&&!reduced&&t-lastVoice>8){audio.chirp(115,32,1.4,.085);lastVoice=t;}
   const chasing=event.chase&&event.round>s.star&&(focusStar||!s.tracking||!goal());
   const dest=chasing?[event.x,event.z]:s.tracking&&goal();
   marker.visible=!!dest;
   path.visible=!!dest&&!cat.homePose;
   if(fallen&&quest){fallen.visible=!!chasing;quest.visible=!chasing;}
   if(!dest)return;
   marker.position.set(dest[0],2+.27*Math.sin(t*2),dest[1]);marker.rotation.y=t;
   path.position.copy(pos);path.rotation.y=Math.atan2(dest[0]-pos.x,dest[1]-pos.z);
   path.scale.z=Math.min(1.6,dist(pos,marker.position)/8);
 }
 function interact(){
   if(!marker.visible||dist(pos,marker.position)>4.8)return false;
   if(event.chase&&marker.position.x===event.x&&marker.position.z===event.z){
     const id=event.round;
     show('A fallen star','Collect star',()=>{
       const ms=explore.serverTime;
       if(dist(pos,marker.position)>4.8||s.star>=id||Math.floor(ms/300000)!==id||ms%300000>=110000)return;
       if(commit(()=>s.star=id,45)){focusStar=false;announce('Stardust · +45 points');}
     });
   }else{
     const q=chapters[s.path.length],step=s.step;
     show(q[0],goal()[2],()=>{
       if(step!==s.step||q!==chapters[s.path.length])return;
       if(step)decide();else if(commit(()=>s.step=1))announce(goal()[2]+' · Follow the trail');
     });
   }
   return true;
 }
 return {tick,interact,book,voices,voice};
}
