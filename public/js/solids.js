// Horizontal collision cells. Every entry is a vertical cylinder or a box in
// its own yaw frame. Feet, overhead clearance and the camera use the same data.
const cell=9, key=(i,j)=>i*4096+j;
export function box(x,z,w,d,bottom,top,yaw=0,round=false){
  return {x,z,w:w/2,d:d/2,bottom,top,c:Math.cos(yaw),s:Math.sin(yaw),round};
}
export function circle(x,z,r,bottom,top){return box(x,z,2*r,2*r,bottom,top,0,true);}
function push(p,b,r,v){
  const dx=p.x-b.x,dz=p.z-b.z;
  let u=b.c*dx-b.s*dz,w=b.s*dx+b.c*dz;
  if(b.round)r+=b.w;
  else{
    if(Math.abs(u)>b.w+r||Math.abs(w)>b.d+r)return;
    if(Math.abs(u)<=b.w&&Math.abs(w)<=b.d){
      // A house may have been built on the player since the last save.
      if(b.w-Math.abs(u)<b.d-Math.abs(w)){r+=b.w-Math.abs(u);u=u<0?-1:1;w=0;}
      else{r+=b.d-Math.abs(w);w=w<0?-1:1;u=0;}
      r++;
    }else{
      u-=Math.max(-b.w,Math.min(b.w,u));
      w-=Math.max(-b.d,Math.min(b.d,w));
    }
  }
  const length=Math.hypot(u,w);
  if(length>=r)return;
  const nx=length?(b.c*u+b.s*w)/length:1,nz=length?(b.c*w-b.s*u)/length:0;
  p.x+=nx*(r-length);p.z+=nz*(r-length);
  const speed=nx*v.x+nz*v.z;
  if(speed<0){v.x-=nx*speed;v.z-=nz*speed;}
}
export function sweep(p,oldX,oldZ,v,nearby,r=.84,height=2.56){
  const dx=p.x-oldX,dz=p.z-oldZ;
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.32));
  p.x=oldX;p.z=oldZ;
  for(let i=0;i<steps;i++){
    p.x+=dx/steps;p.z+=dz/steps;
    const list=typeof nearby==='function'?nearby(p.x,p.z):nearby;
    for(let pass=0;pass<2;pass++)for(const b of list){
      if(b.cameraOnly||p.y+.08>=b.top||p.y+height<=b.bottom)continue;
      if(b.ceiling && p.y<b.bottom){
        const x=p.x-b.x,z=p.z-b.z;
        if(Math.abs(b.c*x-b.s*z)<b.w+r && Math.abs(b.s*x+b.c*z)<b.d+r){
          p.y=b.bottom-height;
          v.y=Math.min(0,v.y);
        }
        continue;
      }
      push(p,b,r,v);
    }
  }
}
// Slab test on an expanded oriented box. A finite lens radius protects the
// corners of the near plane. The input endpoint is always the full boom.
export function clip(a,end,b,r=.32){
  const ax=a.x-b.x,az=a.z-b.z,dx=end.x-a.x,dz=end.z-a.z;
  let lo=0,hi=1;
  function slab(o,d,h){
    if(Math.abs(d)<1e-8)return Math.abs(o)<=h;
    let t=(-h-o)/d,u=(h-o)/d;
    if(u<t)[u,t]=[t,u];
    lo=Math.max(lo,t);hi=Math.min(hi,u);
    return lo<=hi;
  }
  if(!slab(a.y-(b.top+b.bottom)/2,end.y-a.y,(b.top-b.bottom)/2+r))return 1;
  if(b.round){
    const speed=dx*dx+dz*dz,radius=b.w+r;
    if(!speed)return ax*ax+az*az<=radius*radius?lo:1;
    const dot=dx*ax+dz*az,disc=dot*dot-speed*(ax*ax+az*az-radius*radius);
    if(disc<0)return 1;
    const enter=Math.max(lo,(-dot-Math.sqrt(disc))/speed);
    return enter<=Math.min(hi,(-dot+Math.sqrt(disc))/speed)?enter:1;
  }
  if(!slab(b.c*ax-b.s*az,b.c*dx-b.s*dz,b.w+r))return 1;
  if(!slab(b.s*ax+b.c*az,b.s*dx+b.c*dz,b.d+r))return 1;
  return lo;
}
const empty=[];
export function spatialGrid(){
  const cells=new Map();
  let serial=0;
  function each(x,z,u,w,r,visit){
    for(let i=Math.floor((Math.min(x,u)-r)/cell);i<=Math.floor((Math.max(x,u)+r)/cell);i++)
      for(let j=Math.floor((Math.min(z,w)-r)/cell);j<=Math.floor((Math.max(z,w)+r)/cell);j++)visit(key(i,j));
  }
  return {
    add(b){
      const x=b.x,z=b.z;
      each(x,z,x,z,Math.hypot(b.w,b.d)+1.65,k=>{
        if(!cells.has(k))cells.set(k,[]);
        cells.get(k).push(b);
      });
    },
    at:(x,z)=>cells.get(key(Math.floor(x/cell),Math.floor(z/cell)))||empty,
    fraction(a,end){
      let limit=1;serial++;
      each(a.x,a.z,end.x,end.z,0,k=>{
        for(const b of cells.get(k)||empty){
          if(b.visit===serial)continue;
          b.visit=serial;
          limit=Math.min(limit,clip(a,end,b));
        }
      });
      return limit;
    }
  };
}
