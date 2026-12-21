import {room} from './crossing-world.js';
import {label} from './willow-art.js';
import {block} from './trail-rides.js';
async function thumbnail(file){
 if(!file)return '';
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10000000)throw Error('Choose a JPEG, PNG or WebP up to 10 MB.');
 const image=await createImageBitmap(file);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=220;
 const size=Math.min(image.width,image.height);
 canvas.getContext('2d').drawImage(image,(image.width-size)/2,(image.height-size)/2,size,size,0,0,220,220);
 image.close();return canvas.toDataURL('image/jpeg',.76);
}
export function memorial(c){
 c.page('Rainbow Bridge');
 c.add('A quiet place for pets you remember. Names, notes and cropped photos stay in this save, including any cloud backup you choose to make.');
 c.add('Visit the garden',()=>c.startWorld(garden),'accent');
 const all=c.h().memorials;
 all.forEach((m,i)=>c.add('Remove · '+m.name,()=>{
   if(confirm('Remove the memorial for '+m.name+' from this slot?')&&c.save(h=>h.memorials.splice(i,1)))memorial(c);
 }));
 if(all.length>=6)return;
 function field(text,max){
   const v=document.createElement('input');v.setAttribute('aria-label',text);v.placeholder=text;
   if(max)v.maxLength=max;else{v.type='file';v.accept='image/jpeg,image/png,image/webp';}
   c.body.append(v);return v;
 }
 const name=field('Pet’s name',26),note=field('A few words to remember them by',110),file=field('Optional pet photo');
 const button=c.add('Plant a memorial',async()=>{
   if(!name.value.trim())return c.message('Enter a name.');
   button.disabled=true;
   try{
     const photo=await thumbnail(file.files[0]);
     if(!button.isConnected||!button.closest('dialog[open]'))return;
     const record={name:name.value.trim(),note:note.value.trim(),photo};
     if(c.save(h=>h.memorials.push(record)))memorial(c);else c.message('Unable to save this memorial. Check storage or try a smaller photo.');
   }catch(e){c.message(e.message);}finally{button.disabled=false;}
 });
}
function garden(c){
 const {T}=c,r=room(c,'Rainbow Bridge','Follow the paw prints to the bell',0,0xffd6c1);
 r.spawn={x:0,z:19};
 for(let i=0;i<14;i++)for(const side of [-1,1]){
   r.put(i%2?'lavender-bush':'daisy-patch',side*(4.2+.22*Math.sin(i)),i*1.3+3,.75);
   if(!(i%3))r.put('garden-lantern',side*3.45,i*1.3+3,1.25);
 }
 const colors=[0xfd8a92,0xffb07c,0xffdf85,0x8bd8b8,0x7acdec,0x9b9afe,0xd399fa];
 for(let i=0;i<7;i++)block(T,r.floor,(i-3)*.84,.06,10,.85,.12,22,colors[i]);
 for(let i=0;i<12;i++){
   const x=i%2?.49:-.49,z=i*1.64;
   for(const [u,v,size] of [[0,0,.3],[-.29,-.39,.12],[0,-.52,.14],[.29,-.39,.12]]){
     const paw=new T.Mesh(new T.CircleGeometry(size,12),new T.MeshBasicMaterial({color:0x634769}));
     paw.rotation.x=-Math.PI/2;paw.position.set(x+u,.14,z+v);r.floor.add(paw);
   }
 }
 for(const k of [-1,1]){
   r.put('sky-island-waterfall',k*21,-4,15);r.put('cherry-blossom-tree',k*12,-18,12);
   for(let i=0;i<5;i++)r.put('clouds',k*10,-20+i*10,[14,4,9],0,-1);
 }
 const portraits=[];
 c.h().memorials.forEach(({name,note,photo},i)=>{
   const x=i%2?7:-7,z=4-8*Math.floor(i/2);
   r.put('flower-planter',x,z,1);r.put('fairy-lantern-flower',x+1,z,2.3);
   const sign=label(T,r.floor,name,4.5);sign.position.set(x,1.55,z+.25);
   if(photo){
     const tex=new T.TextureLoader().load(photo);tex.encoding=T.sRGBEncoding;
     const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});mat.userData.ownsMap=true;
     const pic=new T.Mesh(new T.PlaneGeometry(3,3),mat);pic.position.set(x,3.8,z);r.floor.add(pic);portraits.push(pic);
   }
   r.action(x,z+2,name,'Remember',()=>{c.cat.showEmote('♡');c.announce(note||name+' · Always remembered');});
 });
 r.move=()=>portraits.forEach(g=>g.lookAt(c.camera.position));
 r.put('garden-arbor',0,-16,7);r.put('bell',0,-16,1.6,0,3);
 r.action(0,-13,'A moment of remembrance','Ring bell',()=>{c.audio.chirp(660,440,2,.05);c.cat.showEmote('♡');if(!(c.h().cleared&64))c.save(a=>a.cleared|=64);});
 return r;
}
