// The podium borrows the cats' geometry and materials for one celebration.
export function createPodium(T, ranked, getCat, labels) {
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-6,6,4,-4,.1,70);
  scene.background=new T.Color(0xffe6dd);
  scene.add(new T.HemisphereLight(0xfffafa,0xffd4da,1.06));
  const light=new T.DirectionalLight(0xfff6dd,.83);
  light.position.set(-4,8,6);
  scene.add(light);
  const resources=[], entries=[], temporary=[];
  function plinth(x,y,r,h,color) {
    const geo=new T.CylinderGeometry(r,r+.04,h,48);
    const mat=new T.MeshStandardMaterial({color,roughness:.44,metalness:.13});
    resources.push(geo,mat);
    const mesh=new T.Mesh(geo,mat);
    mesh.position.set(x,y,0);
    scene.add(mesh);
  }
  labels.hidden=false;
  for (const [i,player] of ranked.slice(0,3).entries()) {
    const x=[0,-3.45,3.45][i], h=[2.65,1.95,1.5][i];
    const cat=getCat(player.id);
    if (cat.podiumOnly) temporary.push(cat);
    const model=cat.visualGroup.clone(true);
    // Three's recursive clone shares the original skeleton. Bind the podium
    // copy to its own bones so it can move independently of the arena.
    const copies=new Map();
    function index(original,copy){
      copies.set(original,copy);
      original.children.forEach((child,i)=>index(child,copy.children[i]));
    }
    index(cat.visualGroup,model);
    for(const [original,copy] of copies){
      if(!original.isSkinnedMesh) continue;
      const rig=original.skeleton;
      const skeleton=new T.Skeleton(rig.bones.map(b=>copies.get(b)),rig.boneInverses);
      copy.bind(skeleton,original.bindMatrix);
      resources.push(skeleton);
    }
    model.position.set(x,h,0);
    model.rotation.set(0,-x*.055,0);
    model.scale.setScalar(Math.min(1.04,cat.breedScale||1));
    scene.add(model);
    plinth(x,h/2-1.1,1.53,h+1.99,[0xffb532,0xadc4de,0xd58052][i]);
    plinth(x,h-.10,1.59,.20,[0xffe69e,0xe7f6ff,0xffc5a5][i]);
    const rank=1+ranked.filter(other=>other.score>player.score).length;
    const label=document.createElement('div'), name=document.createElement('strong'), score=document.createElement('span');
    name.textContent=player.name;
    score.textContent='#'+rank+' · '+player.score+' pts';
    label.append(name,score);
    labels.append(label);
    entries.push({model,h,label,anchor:new T.Vector3(x,h-1.13,1.54)});
  }
  camera.position.set(0,5,22);
  camera.lookAt(0,2.92,0);
  camera.updateMatrixWorld();
  let time=0, aspect=0;
  return {
    render(renderer,dt,ratio) {
      time+=dt;
      if (ratio!==aspect) {
        aspect=ratio;
        camera.top=Math.max(5.75,5.75/aspect);
        camera.bottom=-camera.top;
        camera.right=camera.top*aspect;
        camera.left=-camera.right;
        camera.updateProjectionMatrix();
        for (const {label,anchor} of entries) {
          const pos=anchor.clone().project(camera);
          label.style.left=(1+pos.x)*50+'%';
          label.style.top=(1-pos.y)*50+'%';
        }
      }
      entries.forEach(({model,h},i)=>{
        model.position.y=h+Math.abs(Math.sin(time*3+i))*(i ? .13 : .33);
        model.rotation.z=Math.sin(time*3+i)*.055;
      });
      renderer.render(scene,camera);
    },
    dispose() {
      labels.replaceChildren();
      for (const cat of temporary) cat.destroy();
      labels.hidden=true;
      for (const resource of resources) resource.dispose();
    }
  };
}
