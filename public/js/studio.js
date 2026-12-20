const el=id=>document.getElementById(id);
export function photos({explore,renderer,camera,cat,scene,current,clear,announce}){
  const bar=el('lens'),album=el('memories'),body=album.querySelector('section'),w=explore.state;
  let first=false,pose=0,open=false,base,eye;
  const range=id=>Number(el(id).value);
  function restore(){
    if(!base)return;
    cat.visualGroup.position.copy(base.p);cat.visualGroup.scale.copy(base.s);
    cat.headGroup.rotation.copy(base.h);cat.eyeGroup.scale.copy(base.e);cat.visualGroup.rotation.copy(base.r);
  }
  function close(){
    if(!open)return;
    open=false;api.onShot=null;api.onClose?.();restore();base=null;bar.hidden=true;
    document.body.classList.remove('taking-photo');
    camera.fov=eye.fov;camera.near=eye.near;camera.updateProjectionMatrix();cat.root.visible=true;
  }
  function start(){
    clear();open=true;bar.hidden=false;first=false;pose=0;
    el('photo-yaw').value='0';el('photo-pitch').value='16';el('photo-zoom').value='45';
    el('photo-view').textContent='Cat eyes';el('photo-pose').textContent='Pose · Natural';
    el('photo-status').textContent=api.onShot?'Save or download your assignment':'';
    eye={fov:camera.fov,near:camera.near};
    const v=cat.visualGroup;
    base={p:v.position.clone(),r:v.rotation.clone(),s:v.scale.clone(),h:cat.headGroup.rotation.clone(),e:cat.eyeGroup.scale.clone()};
    document.body.classList.add('taking-photo');
  }
  function frame(){
    if(!open)return;
    restore();const p=cat.position,v=cat.visualGroup;
    const yaw=range('photo-yaw')*Math.PI/180,pitch=range('photo-pitch')*Math.PI/180;
    camera.fov=range('photo-zoom');camera.near=.12;camera.updateProjectionMatrix();
    cat.root.visible=!first;
    if(first){
      camera.position.set(p.x,p.y+2.32,p.z);
      camera.lookAt(p.x+Math.sin(yaw),p.y+2.32-Math.tan(pitch),p.z-Math.cos(yaw));
    }else{
      const d=11*Math.cos(pitch);
      camera.position.set(p.x+d*Math.sin(yaw),p.y+1.8+11*Math.sin(pitch),p.z+d*Math.cos(yaw));
      camera.lookAt(p.x,p.y+1.8,p.z);
      if(pose||api.portrait)v.rotation.y=yaw;
      if(pose===1)cat.headGroup.rotation.z=.35;
      if(pose===2){v.scale.y*=.68;cat.eyeGroup.scale.y=.08;}
      if(pose===3){v.position.y+=1;cat.headGroup.rotation.x=-.3;}
    }
    camera.updateMatrixWorld();
  }
  function download(url){
    const link=document.createElement('a');link.href=url;link.download='Eden-'+Date.now()+'.jpg';link.click();
  }
  function capture(full){
    frame();renderer.render(current()?.scene||scene,camera);
    const source=renderer.domElement;
    if(full){download(source.toDataURL('image/jpeg',.95));shot();return;}
    if(w.story.pics.length>=6){el('photo-status').textContent='Album full · Remove a photo first';return;}
    const c=document.createElement('canvas');
    const scale=Math.min(1,360/Math.max(source.width,source.height));
    c.width=Math.round(source.width*scale);c.height=Math.round(source.height*scale);
    c.getContext('2d').drawImage(source,0,0,c.width,c.height);
    const pic=c.toDataURL('image/jpeg',.7);
    if(pic.length>80000){el('photo-status').textContent='Photo too large · Try Download';return;}
    w.story.pics.push(pic);
    if(!explore.commit(0,w.owned.includes('frame')&&!w.life.photo)){w.story.pics.pop();el('photo-status').textContent='Storage full';return;}
    shot();
    el('photo-status').textContent='Saved · '+w.story.pics.length+'/6';
  }
  function gallery(){
    close();clear();body.replaceChildren();if(!album.open)album.showModal();
    const title=document.createElement('p');title.textContent='Private album · '+w.story.pics.length+'/6 · Build a Snapshot frame to display a favourite at home.';body.append(title);
    if(w.owned.includes('frame')&&w.life.photo){
      const cycle=document.createElement('button');cycle.textContent='Rotate saved photos at home';
      cycle.onclick=()=>{const old=w.life.photo;w.life.photo='';if(!explore.commit(0,true))w.life.photo=old;gallery();};
      body.append(cycle);
    }
    w.story.pics.forEach((pic,i)=>{
      const img=document.createElement('img');img.src=pic;img.alt='Memory '+(i+1);body.append(img);
      const button=(text,fn)=>{const b=document.createElement('button');b.textContent=text;b.onclick=fn;body.append(b);};
      button('Download',()=>download(pic));
      if(w.owned.includes('frame'))button('Frame at home',()=>{
        const old=w.life.photo;w.life.photo=pic;if(!explore.commit(0,true))w.life.photo=old;
        else{album.close();announce('Framed at home');}
      });
      button('Delete',()=>{if(confirm('Delete this album photo?')){
        const old=w.life.photo;if(old===pic)w.life.photo='';
        w.story.pics.splice(i,1);if(!explore.commit(0,w.owned.includes('frame'))){w.life.photo=old;w.story.pics.splice(i,0,pic);}gallery();
      }});
    });
  }
  const handlers={'photo-start':start,'photo-exit':close,'photo-view':()=>{first=!first;el('photo-view').textContent=first?'Orbit':'Cat eyes';},
    'photo-pose':()=>{pose=(pose+1)%4;el('photo-pose').textContent='Pose · '+['Natural','Curious','Sleepy','Leap'][pose];},
    'photo-save':()=>capture(false),'photo-download':()=>capture(true),'photo-album':gallery,'house-album':gallery};
  for(const [id,fn] of Object.entries(handlers))el(id).onclick=fn;
  function shot(){const cb=api.onShot;api.onShot=null;cb?.();}
  const api={frame,get active(){return open;},stop(){close();album.close();body.replaceChildren();for(const id in handlers)el(id).onclick=null;}};
  return api;
}
