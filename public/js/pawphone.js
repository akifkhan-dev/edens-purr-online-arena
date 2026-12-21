import {actionCode} from './preferences.js';
import {forecast,seasons,traits,habits,dominant,tracks} from './immersion-rules.js';
import {regions,dist} from './island-rules.js';
import {treasure} from './seasons.js';
import {lots,rent,workers,has} from './crossing-rules.js';

const el=id=>document.getElementById(id);
const apps=[
 ['PawChat','#15745c','M4 5h16v12H10l-5 4v-4H4z M8 10h8 M8 13h5'],
 ['PawMaps','#356cb0','M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15'],
 ['PawGram','#bd4369','M3 4h18v16H3z M3 16l6-6 6 6 3-3 3 3 M16 8h1'],
 ['PawMart','#be5828','M3 9l2-5h14l2 5q-2 5-6 1-3 4-6 0-4 4-6-1 M5 12v8h14v-8 M10 20v-5h4v5'],
 ['PawBank','#446459','M3 9l9-6 9 6z M6 12v6 M12 12v6 M18 12v6 M3 21h18'],
 ['PawTunes','#78459e','M9 17V6l10-3v12 M9 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M19 15a3 3 0 1 1-6 0 3 3 0 0 1 6 0'],
 ['PawWeather','#237e99','M7 19a4 4 0 0 1 0-8 6 6 0 0 1 12 1 3.5 3.5 0 0 1 0 7z M3 8l-1-1 M7 5V3 M11 5l1-2'],
 ['PawCam','#414057','M3 7h5l2-3h4l2 3h5v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],
 ['PawTube','#ab3847','M3 5h18v14H3z M10 9l5 3-5 3z'],
 ['PawMail','#375e83','M3 5h18v14H3z M3 5l9 8 9-8'],
 ['PawJobs','#786041','M3 8h18v12H3z M8 8V4h8v4 M3 12h18 M12 11v3'],
 ['PawEstate','#605396','M2 12l10-9 10 9 M5 10v11h14V10 M10 21v-7h4v7'],
 ['PawTaxi','#bd651a','M3 12l3-6h12l3 6v6H3z M3 12h18 M6 15h2 M16 15h2 M6 18v3 M18 18v3'],
 ['PawNews','#256760','M4 4h16v16H4z M8 8h8 M8 12h3v4H8z M14 12h2 M14 16h2']
];
const time=s=>[s.hour,s.minute%60].map(n=>String(n).padStart(2,'0')).join(':');
const clock=ms=>Math.floor(ms/60000)+'m '+Math.floor(ms/1000)%60+'s';
export function phone(ctx){
 const {explore,cat,socket,clear,announce,audio,learn}=ctx,w=explore.state,m=w.mind;
 const ui=el('pawphone'),body=ui.querySelector('section'),status=ui.querySelector('output'),title=ui.querySelector('h2');
 const pin=el('paw-pin'),toggle=el('phone-open'),inbox=[];
 let page=0,net,timer,waypoint,stopped=false,unread=0;
 audio.pawTrack=m.track;
 const now=()=>Math.floor(explore.serverTime);
 function add(text,fn,cls='',root=body){
   const node=document.createElement(fn?'button':'p');node.textContent=text;
   if(fn)node.onclick=fn;node.className=cls;root.append(node);return node;
 }
 function switchTo(fn){ui.close();clear();fn();}
 ui.onkeydown=e=>{
   if(actionCode(e)==='KeyP'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.target.matches('input,select,textarea')){
     e.preventDefault();e.stopPropagation();ui.close();
   }
 };
 const go=id=>()=>switchTo(()=>el(id).click());
 function screen(name){
   clearInterval(timer);body.replaceChildren();body.className='';status.textContent='';
   title.textContent=name;ui.scrollTop=0;ui.querySelector('header button').hidden=name==='PawPhone';
   return ++page;
 }
 function refresh(fn){fn();timer=setInterval(fn,1000);}
 function mark(name,spot){
   waypoint={...spot,name};ui.close();pin.hidden=false;
   announce('Tracking '+name+' · Tap the marker to clear');
 }
 pin.onclick=()=>{waypoint=null;pin.hidden=true;};
 function maps(){
   screen('PawMaps');
   add('Chimney Lane · Rooftop parkour',()=>switchTo(ctx.park),'primary');
   add('Open island map',go('atlas-open'));
   add('Set a walking waypoint');
   for(const r of [{name:'Cottage',x:0,z:4},{name:'Sunflower play garden',x:47,z:-68},...regions]){
     add(r.name+' · '+Math.round(dist(cat.position,r))+' m',()=>mark(r.name,r));
   }
 }
 function weather(){
   screen('PawWeather');
   const line=add('',null,'feature'),event=add(''),list=add('');
   const button=add('Track rainbow treasure',()=>mark('Rainbow treasure',treasure(forecast(now()).slot)),'primary');
   add('Find a storm shelter',()=>mark('Gazebo',{x:34,z:29}));
   refresh(()=>{
     const ms=now(),s=forecast(ms);
     line.textContent=seasons[s.season]+' · '+time(s)+'\n'+s.description+' · '+clock(s.until-ms)+' left';
     event.textContent=s.storm?'Wildlife is sheltering under the gazebos.':s.weather==='Rainbow'?(s.slot===m.cache?'You found this rainbow’s treasure.':'Look for a chest at the rainbow’s end.'):s.snow?'Snow cover · '+Math.round(s.snow*100)+'%':'Seasons change every three real days.';
     button.hidden=s.weather!=='Rainbow'||m.cache===s.slot;
     let next=s;list.textContent=Array.from({length:4},()=>{next=forecast(next.until);return 'In '+clock(next.until-ms)+'   ·   '+next.description;}).join('\n');
   });
 }
 function bank(){
   screen('PawBank');
   const s=w.crossing,n=s.hired.toString(2).replaceAll('0','').length;
   add(w.points.toLocaleString()+' house points',null,'feature');
   add(n+' workers · '+rent(s,now())+' pts ready\n2 pts per hour each · 8 hour cap');
   add('Collect income & manage lots',()=>switchTo(()=>ctx.trips.page(1)),'primary');
   add('Manage businesses',()=>switchTo(()=>ctx.trips.page(2)));
   lots.forEach(([name],i)=>{if(has(s.built,i))add(name+' · '+(has(s.hired,i)?workers[i]:'Unstaffed')+(i<7?'\n'+s.orders[i]+' orders served':''));});
 }
 function tunes(){
   screen('PawTunes');
   add(!audio.muted&&audio.masterVolume&&audio.musicEnabled&&audio.musicVolume?'Playing in Explore · Choose a track':'Music is muted in game settings.');
   tracks.forEach((track,i)=>add((m.track===i?'✓   ':'')+track,()=>{
     const old=m.track;m.track=i;
     if(!explore.commit()){m.track=old;status.textContent='Unable to save';return;}
     audio.pawTrack=i;audio.stepIndex=0;tunes();
   },i===m.track?'primary':''));
 }
 function personality(){
   screen('My personality');
   add((traits[dominant(m)]||'Still discovering')+' · '+m.roofs+' rooftop runs',null,'feature');
   add('Your actions shape these habits. Your chosen My cat trait stays in place.');
   traits.forEach((trait,i)=>{
     const row=add(trait+'   ·   '+m.scores[i]+'\n'+habits[i]);
     const meter=document.createElement('meter');meter.min=0;meter.max=Math.max(8,...m.scores);meter.value=m.scores[i];meter.setAttribute('aria-label',trait);row.append(meter);
   });
   add('My cat settings',go('my-cat'));
 }
 function remember(data){
   inbox.push(data);if(inbox.length>30)inbox.shift();
 }
 function receive(data){
   remember(data);toggle.dataset.unread=String(++unread);
   const msg=(data.photo?'Photo':'Message')+' from '+data.name+' · Open PawChat';
   if(ui.open)status.textContent=msg;else announce(msg);
 }
 function image(src){
   const img=document.createElement('img');img.src=src;img.alt='Adventure photo';body.append(img);
 }
 async function social(pic=null){
   const key=screen(pic?'Share photo':'PawChat');
   if(pic)image(pic);
   else{
     unread=0;delete toggle.dataset.unread;
     add('Friends & invitations',go('friends-open'));
     add('This session only · Last 30 messages');
   }
   const target=document.createElement('select');target.setAttribute('aria-label','Online friend');
   const input=document.createElement('input');input.placeholder='Message a friend';input.maxLength=160;input.setAttribute('aria-label','Message');
   body.append(target);if(!pic)body.append(input);
   const send=add(pic?'Send this photo':'Send message',async()=>{
     const code=target.value;if(!code||send.disabled)return;
     const text=input.value.trim();if(!pic&&!text)return;
     send.disabled=true;
     try{
       const photo=pic?await thumbnail(pic):undefined;
       if(key!==page||stopped||!ui.open)return;
       const res=await socket().timeout(4500).emitWithAck('paw:send',{code,text:pic?undefined:text,photo});
       if(res.error)throw Error(res.error);
       if(stopped)return;
       remember({name:'You → '+target.selectedOptions[0].textContent,text,photo});
       learn(4);
       if(key===page){social();status.textContent='Sent';}
     }catch(err){if(key===page)status.textContent=err.message||'Unable to send';}
     finally{send.disabled=false;}
   },'primary');
   send.disabled=true;
   if(!pic){
     add('Refresh inbox',()=>social());
     for(const msg of [...inbox].reverse()){add(msg.name+'\n'+(msg.text||'Photo'));if(msg.photo)image(msg.photo);}
   }
   try{
     if(!socket()?.connected)throw Error('Connect to a regional server to send to friends.');
     const data=await socket().timeout(4500).emitWithAck('circle',{op:'list'});
     if(key!==page||!ui.open)return;
     if(data.error)throw Error(data.error);
     for(const f of data.friends)if(f.online)target.add(new Option(f.name,f.code));
     if(!target.length)throw Error('No friends online in this region.');
     send.disabled=false;
   }catch(err){if(key===page)status.textContent=err.message;}
 }
 async function thumbnail(src){
   const img=new Image();img.src=src;await img.decode();
   const cv=document.createElement('canvas'),k=Math.min(1,180/Math.max(img.width,img.height));
   cv.width=Math.max(1,Math.round(img.width*k));cv.height=Math.max(1,Math.round(img.height*k));
   cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
   for(const q of [.72,.48,.29]){
     const url=cv.toDataURL('image/jpeg',q);if(url.length<12000)return url;
   }
   throw Error('Photo too large. Try another shot.');
 }
 function gram(){
   screen('PawGram');add('Your photos are private until you send one to an online friend.');
   add('Take a photo',go('photo-start'),'primary');add('Manage album',go('house-album'));
   for(const pic of [...w.story.pics].reverse()){image(pic);add('Choose friend',()=>social(pic));}
 }
 function mart(){
   screen('PawMart');add('Buy, sell & equip',()=>switchTo(ctx.borough.inventory),'primary');
   add('Trade with players',()=>switchTo(()=>ctx.skills.market()));
   add('Browse player shops',()=>switchTo(()=>ctx.trips.page(2)));
   add('Furnish your house',go('open-builder'));
 }
 let recorder,clip,clockId;
 function clips(){
   screen('PawTube');
   add('Record eight seconds of gameplay on this device. Clips omit menus, chat and sound. Download before leaving Explore.');
   if(!window.MediaRecorder||!ctx.renderer.domElement.captureStream){add('Recording is unavailable in this browser.');return;}
   if(recorder?.state==='recording')add('Stop recording',()=>{if(recorder?.state==='recording')recorder.stop();},'primary');
   else if(recorder)add('Preparing clip…');
   else add('Record clip',()=>{
     let stream;
     try{
       stream=ctx.renderer.domElement.captureStream(24);
       const parts=[],rec=new MediaRecorder(stream,{videoBitsPerSecond:2400000});recorder=rec;
       rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
       rec.onstop=()=>{
         recorder=null;clearTimeout(clockId);stream.getTracks().forEach(t=>t.stop());
         if(stopped||!parts.length)return;
         if(clip)URL.revokeObjectURL(clip.url);
         const blob=new Blob(parts,{type:rec.mimeType});
         clip={url:URL.createObjectURL(blob),ext:rec.mimeType.includes('mp4')?'mp4':'webm'};
         if(ui.open&&title.textContent==='PawTube')clips();else announce('Clip ready in PawTube');
       };
       rec.start();ui.close();clear();
       clockId=setTimeout(()=>{if(rec.state==='recording')rec.stop();},8000);
     }catch{recorder=null;stream?.getTracks().forEach(t=>t.stop());status.textContent='Could not record in this browser.';}
   },'primary');
   if(clip){
     const v=document.createElement('video');v.src=clip.url;v.controls=true;v.playsInline=true;body.append(v);
     add('Download clip',()=>{const a=document.createElement('a');a.href=clip.url;a.download='Eden-'+Date.now()+'.'+clip.ext;a.click();});
   }
 }
 function home(){
   screen('PawPhone');
   const banner=add('',weather,'feature');
   refresh(()=>{const s=forecast(now());banner.textContent=time(s)+'    ·    '+seasons[s.season]+'    /    '+s.description;});
   const grid=document.createElement('div');grid.className='apps';body.append(grid);
   apps.forEach(([name,color,path],i)=>{
     const b=add(name,[()=>social(),maps,gram,mart,bank,tunes,weather,go('photo-start'),clips,...['mail','jobs','property','taxi','news'].map(k=>()=>switchTo(ctx.apps[k]))][i],'',grid);
     b.style.setProperty('--app',color);
     b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>');
   });
   add('Island trails   ·   Travel & home',go('trail-open'));
   add('Beyond the island · Passport & friends',go('horizon-open'));
   add('My personality   ·   '+(traits[dominant(m)]||'Discover your habits'),personality);
   add('Chimney Lane   ·   Rooftop parkour',()=>switchTo(ctx.park),'primary');
   if(unread)status.textContent=unread+' new in PawChat';
 }
 toggle.onclick=()=>{
   if(ctx.current()||ctx.blocked()||explore.building||ctx.lens.active)return announce('Finish your current activity first.');
   clear();home();if(!ui.open)ui.showModal();
 };
 ui.querySelector('header button').onclick=home;
 ui.onclose=()=>{if(ui.open)return;clearInterval(timer);page++;body.replaceChildren();};
 return {personality,tick(){
   const s=socket();if(s!==net){net?.off('paw:message',receive);net=s;net?.on('paw:message',receive);}
   if(waypoint&&!ctx.current()){
     const dx=waypoint.x-cat.position.x,dz=waypoint.z-cat.position.z,d=Math.hypot(dx,dz);
     const dir=['N','NE','E','SE','S','SW','W','NW'][(Math.round(Math.atan2(dx,-dz)*4/Math.PI)+8)%8];
     const label=waypoint.name+' · '+Math.ceil(d)+' m '+dir+'  ×';
     if(pin.textContent!==label)pin.textContent=label;
     if(d<3.5){announce('Arrived · '+waypoint.name);pin.onclick();}
   }
 },stop(){
   stopped=true;clearTimeout(clockId);if(recorder?.state==="recording")recorder.stop();if(clip)URL.revokeObjectURL(clip.url);page++;net?.off('paw:message',receive);ui.close();clearInterval(timer);body.replaceChildren();ui.onkeydown=ui.onclose=null;toggle.onclick=pin.onclick=ui.querySelector('header button').onclick=null;pin.hidden=true;delete toggle.dataset.unread;audio.pawTrack=0;
 }};
}
