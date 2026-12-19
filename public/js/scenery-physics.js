import {circle,box,sweep,clip,spatialGrid} from './solids.js';
// Decorations, pickups, foliage and animals have no hitbox. Only static
// scenery opts in, so a quest marker can never trap the player.
const hard=new Set(('kitchen-table-set potted-cactus plant-stand pumpkin-lantern cat-tree plant-pot tree-stump fallen-log moss-log-bench bench park-bench market-stall spring-flower-cart mine-cart-loaded ice-block snowman ship-anchor cat-house bonsai-tree table-lamp bookshelf fireplace upright-piano chesterfield-sofa sofa scratching-post porch-swing garden-lantern lantern-post fountain flower-planter bird-bath potting-bench garden-trellis picket-fence gazebo steam-train village-well station-clock crystal-cluster iceberg boulder-rock-set sunken-ruin-column broken-column-stump coral-reef-cluster shipwreck sunken-ship-bow pirate-sloop dome-tent snowy-cabin lighthouse-small windmill treehouse fishing-hut garden-shed watermill bakery tea-house flower-shop clock-tower stone-house timber-frame-house mansion haunted-dollhouse gingerbread-house ice-cream-parlor castle castle-tower dragon-statue ferris-wheel submarine candy-cane lollipop').split(' '));
const gates=new Set(['ruin-archway','sea-rock-arch','cemetery-gate','garden-arbor','mine-entrance-tunnel','village-gate','cave-entrance','magic-portal','pergola','covered-bridge']);
const tree=id=>id.endsWith('-tree')&&!['bonsai-tree','cat-tree'].includes(id)||id==='sakura-tree-large';
export const solidModel=id=>hard.has(id)||gates.has(id)||tree(id);
function model(add,id,[width,height,depth],m){
  const a=m.elements,x=a[12],y=a[13],z=a[14],yaw=Math.atan2(-a[2],a[0]);
  const w=width*Math.hypot(a[0],a[2]),d=depth*Math.hypot(a[8],a[10]),h=height*Math.abs(a[5]);
  if(h<.52)return;
  if(tree(id)){
    add(circle(x,z,Math.max(.28,Math.min(1.13,h*.068)),y,y+h*.8));
    const crown=box(x,z,w*.73,d*.73,y+h*.45,y+h,yaw);
    crown.cameraOnly=true;add(crown);
  }else if(gates.has(id)||id==='gazebo'){
    for(const sign of [-1,1]){
      const offset=sign*w*.42;
      add(box(x+Math.cos(yaw)*offset,z-Math.sin(yaw)*offset,w*.155,Math.min(d,1.8),y,y+h,yaw));
    }
    const lintel=box(x,z,w,d,y+h*.79,y+h,yaw);
    lintel.ceiling=lintel.bottom>=2.56;
    add(lintel);
  }else if(['station-clock','lantern-post','garden-lantern','windmill','lighthouse-small','fountain','village-well','iceberg','tree-stump','scratching-post','broken-column-stump','sunken-ruin-column','lollipop'].includes(id)){
    add(circle(x,z,Math.max(.16,Math.min(w,d)*(id==='windmill'?.31:.43)),y,y+h));
  }else{
    const k=id==='picket-fence'?1:id==='crystal-cluster'?.65:.9;
    add(box(x,z,w*k,d*k,y,y+h,yaw));
  }
}
export function scenery(T){
  let root,grid,moving=[];
  function refresh(scene){
    if(root===scene)return;
    root=scene;grid=spatialGrid();moving=[];
    scene.updateMatrixWorld(true);
    const mat=new T.Matrix4();
    scene.traverse(node=>{
      const data=node.userData,m=node.matrixWorld;
      if(data.dim&&solidModel(node.name)&&!data.passable){
        if(data.mobile)moving.push(node);
        else model(grid.add,node.name,data.dim,m);
      }
      if(data.solidCopies)for(const {id,dim,transform} of data.solidCopies)
        model(grid.add,id,dim,mat.multiplyMatrices(m,transform));
      if(data.barriers)for(const [x,z,w,d,y,h,yaw=0] of data.barriers){
        const a=m.elements,u=Math.hypot(a[0],a[2]),v=Math.hypot(a[8],a[10]);
        const panel=box(a[12]+a[0]*x+a[8]*z,a[14]+a[2]*x+a[10]*z,w*u,d*v,a[13]+y*a[5],a[13]+(y+h)*a[5],yaw+Math.atan2(-a[2],a[0]));
        panel.ceiling=y>3.3&&(h<=.6||d<=.42&&w>4&&h<2.05);
        grid.add(panel);
      }
      if(data.blocks)for(const b of data.blocks)if(!b.fallback)
        grid.add(circle(b.x,b.z,Math.max(.18,b.radius-.84),0,b.height||10));
    });
  }
  const live=[];
  function update(scene){
    refresh(scene);live.length=0;
    for(const node of moving){
      node.updateWorldMatrix(true,false);
      model(b=>live.push(b),node.name,node.userData.dim,node.matrixWorld);
    }
  }
  return {
    invalidate(){root=null;},
    move(scene,p,x,z,v,r){
      update(scene);
      sweep(p,x,z,v,live.length?(u,w)=>grid.at(u,w).concat(live):grid.at,r);
    },
    limit(scene,a,b){
      update(scene);
      let f=grid.fraction(a,b);
      for(const prop of live)f=Math.min(f,clip(a,b,prop));
      return f;
    }
  };
}
