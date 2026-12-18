// Explore surface heights in metres. Keep village plots, tunnels and race gates level.
export const crossing={x:61,z:-103,half:10,width:2.55};
export const hills=[[-57,-103,24,8],[-92,-90,12,3.6],[-53,108,22,6.8],[87,95,19,6.2],[64,108,13,3.7],[14,-130,10,3]];
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
export function elevation(x,z){
 if(Math.abs(z)<76)return 0;
 let h=0;
 const u=Math.abs(x-crossing.x),v=Math.abs(z-crossing.z);
 if(u<29&&v<17)h=6*smooth((u-2)/8)*smooth((29-u)/15)*smooth((17-v)/14);
 for(const [a,b,r,y] of hills){
   const d=(x-a)**2+(z-b)**2;
   if(d<r*r)h=Math.max(h,y*smooth(1-Math.sqrt(d)/r));
 }
 return h;
}
export const deck=(x,z)=>Math.abs(x-crossing.x)<=crossing.half+.55&&Math.abs(z-crossing.z)<=crossing.width?
 5.16+.009*(x-crossing.x)**2:0;
export const rocks=Array.from({length:6},(_,j)=>({x:111,z:80-j*2.3,h:.55+.56*j}));
export function walkHeight(x,z,y=0){
 if(Math.abs(x-111)<1.66)for(let j=rocks.length-1;j>=0;j--){
   const r=rocks[j];
   if((x-r.x)**2+(z-r.z)**2<1.65**2 && y>=r.h-.64)return r.h;
 }
 const ground=elevation(x,z),bridge=deck(x,z);
 return bridge&&y>=bridge-.66?Math.max(ground,bridge):ground;
}
export function terrainStep(cat){
 const p=cat.position,landing=cat.velocity.y<=0;
 // Push out of vertical faces when approaching a high step from the side.
 if(Math.abs(p.x-111)<2)for(const r of rocks){
   const dx=p.x-r.x,dz=p.z-r.z,d=Math.hypot(dx,dz);
   if(p.y<r.h-.64&&d<1.66){
     p.x=r.x+1.66*(d?dx/d:1);p.z=r.z+1.66*(d?dz/d:0);
   }
 }
 const h=walkHeight(p.x,p.z,p.y);
 if(landing&&(p.y<h||Math.abs(p.y-h)<.62&&Math.abs(p.y-(cat.surface||0))<.32)){
   p.y=h;cat.velocity.y=0;
 }
 return h;
}
// Align the body to the tangent plane. Apply the small remaining difference at each hip.
export function fitPaws(cat){
 const p=cat.position,v=cat.visualGroup;
 if(Math.abs(p.x-111)<3||Math.abs(p.z)<75||p.y>cat.surface+.12||cat.surface>10||cat.velocity.y>0)return;
 const shadow=cat.shadowPatch;
 if(shadow){
   const h=(x,z)=>walkHeight(x,z,p.y);
   shadow.position.y=cat.surface-p.y+.095;
   shadow.rotation.set(-Math.PI/2-Math.atan(h(p.x,p.z+.5)-h(p.x,p.z-.5)),0,Math.atan(h(p.x+.5,p.z)-h(p.x-.5,p.z)),'ZXY');
 }
 const sn=Math.sin(cat.rotationY),cs=Math.cos(cat.rotationY);
 const at=(x,z)=>walkHeight(p.x+cs*x+sn*z,p.z-sn*x+cs*z,p.y);
 const dx=(at(.66,0)-at(-.66,0))/1.32,dz=(at(0,.66)-at(0,-.66))/1.32;
 if(Math.abs(dx)+Math.abs(dz)<.001)return;
 const clamp=(n,r)=>Math.max(-r,Math.min(r,n));
 const pitch=clamp(-Math.atan(dz),.48),bank=clamp(Math.atan(dx),.39);
 v.rotation.order='YXZ';v.rotation.x+=pitch;v.rotation.z+=bank;
 for(const hip of cat.paws){
   const x=hip.position.x*v.scale.x,z=hip.position.z*v.scale.z;
   hip.position.y+=clamp((at(x,z)-p.y-x*Math.sin(bank)+z*Math.sin(pitch))/v.scale.y,.24);
 }
}
