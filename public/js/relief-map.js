import {regions} from './island-rules.js';

// Project a small terrain mesh into the atlas without allocating another GL context.
export function reliefMap(root,cat){
 const plate=document.createElement('div'),canvas=document.createElement('canvas');
 plate.id='world-chart';canvas.width=840;canvas.height=580;
 plate.append(canvas);root.before(plate);root.hidden=true;
 const g=canvas.getContext('2d'),hubs=[...regions,{x:0,z:0}];
 const labels=['Woods','Caves','Fields','Lake','Snowpaw','Ruins','Home'].map((title,i)=>{
   const b=document.createElement('button');b.textContent=title;
   b.onclick=()=>{if(i===6){document.getElementById('atlas').close();document.getElementById('go-home').click();}
     else document.getElementById('region-list').children[i].click();};
   plate.append(b);return b;
 });
 let yaw=.14,last;
 const grid=[];
 for(let i=-16;i<=16;i++)for(let j=-16;j<=16;j++){
   const x=i*9,z=j*9,d=Math.hypot(x,z);
   if(d>139+6*Math.sin(i*.6)*Math.cos(j*.7))continue;
   const near=hubs.findIndex(p=>Math.hypot(x-p.x,z-p.z)<32);
   const h=near===4?55-Math.hypot(x,z-94)*1.2:near===3?5:14+3*Math.cos(i)*Math.sin(j);
   grid.push({x,z,h,col:d>128?'#f8d698':['#378972','#978bd8','#f7c359','#52d4e2','#edfbff','#c29575','#ff9c79'][near]||'#98c985'});
 }
 function draw(){
   const a=Math.cos(yaw),b=Math.sin(yaw);
   const depth=(x,z)=>b*x+a*z;
   const xy=(x,z,y)=>[420+2.67*(x*a-z*b),320+1.72*depth(x,z)-y*2.1];
   g.clearRect(0,0,840,580);
   for(const r of [145,153,170]){g.beginPath();g.ellipse(420,323,2.67*r,1.72*r,0,0,Math.PI*2);g.strokeStyle='#c2ffff50';g.lineWidth=2;g.stroke();}
   grid.sort((u,v)=>depth(u.x,u.z)-depth(v.x,v.z));
   for(const {x,z,h,col} of grid){
     const corners=[[-4.7,-4.7],[4.7,-4.7],[4.7,4.7],[-4.7,4.7]].map(([u,v])=>xy(x+u,z+v,h));
     const face=(v,color)=>{g.beginPath();v.forEach(p=>g.lineTo(...p));g.closePath();g.fillStyle=color;g.fill();};
     corners.forEach(([u,v],i)=>{const [l,m]=corners[(i+1)%4];if(l<u)face([[u,v],[l,m],[l,m+h*2.1],[u,v+h*2.1]],i%2?'#826654':'#987b60');});
     face(corners,col);
   }
   g.lineCap='round';g.lineWidth=4;g.strokeStyle='#fff6cda6';g.setLineDash([5,9]);
   for(const {x,z} of regions){g.beginPath();g.moveTo(...xy(0,0,18));g.lineTo(...xy(x,z,18));g.stroke();}
   g.setLineDash([]);
   function pine(x,z,h){
     const [u,v]=xy(x,z,16);
     g.fillStyle='#845d36';g.fillRect(u-2,v-h/2,4,h/2);
     for(let i=0;i<2;i++){
       g.fillStyle=i?'#398379':'#236157';g.beginPath();g.moveTo(u-h*.38,v-h*(.12+i*.3));g.lineTo(u,v-h*(.82+i*.3));g.lineTo(u+h*.38,v-h*(.12+i*.3));g.fill();
     }
   }
   for(let i=0;i<48;i++){
     const x=Math.sin(i*4.4)*116,z=Math.cos(i*2.4)*114;
     if(Math.hypot(x,z)<120&&Math.hypot(x-83,z-49)>38&&z<76)pine(x,z,14+(i%4)*4);
   }
   for(const [x,z] of [[-106,-48],[-104,-40],[-94,-52],[-71,-64]])pine(x,z,37);
   for(const [x,z] of [[18,12],[24,4],[-19,0]]){
     const [u,v]=xy(x,z,16);g.fillStyle='#ffefcf';g.fillRect(u-9,v-18,18,18);
     g.fillStyle='#af493f';g.beginPath();g.moveTo(u-13,v-16);g.lineTo(u,v-29);g.lineTo(u+13,v-16);g.fill();
   }
   hubs.forEach(({x,z},i)=>{
     const [u,v]=xy(x,z,i===4?44:22);
     labels[i].style.left=u/8.4+'%';labels[i].style.top=v/5.8+'%';
   });
   const [u,v]=xy(cat.position.x,cat.position.z,17);
   g.beginPath();g.arc(u,v,10,0,Math.PI*2);g.fillStyle='#e32c60';g.fill();g.strokeStyle='white';g.lineWidth=4;g.stroke();
 }
 canvas.onpointerdown=e=>{last=e.clientX;canvas.setPointerCapture(e.pointerId);};
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){yaw+=(e.clientX-last)*.01;last=e.clientX;draw();}};
 canvas.tabIndex=0;canvas.setAttribute('aria-label','Island relief map. Drag or use arrow keys to rotate.');
 canvas.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){yaw+=e.key==='ArrowRight'?.18:-.18;draw();e.preventDefault();}};
 return {draw,remove:()=>plate.remove()};
}
