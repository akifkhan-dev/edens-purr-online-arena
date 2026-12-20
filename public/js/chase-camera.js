const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const damp=(x,y,k,dt)=>Math.abs(y-x)<.00001?y:y+(x-y)*Math.exp(-k*dt);
export function turn(from,to,k,dt){
  const delta=to-from;
  return from+Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-k*dt));
}

// Smooth the focus in world space, then orbit it. Never derive yaw from a
// collision-corrected cat or integrate previous corrections into a new cast.
export function chaseCamera(){
  let yaw,pitch,boom,run=0,phase=0,sway=0,arm,hold=0;
  const focus={x:0,y:0,z:0},end={x:0,y:0,z:0};
  const result={focus,end,close:false};
  return (dt,p,request,limit)=>{
    const {heading,tilt,zoom,reset,room,passage,deep,reduced,speed,sprint,aspect,grounded,offset}=request;
    const snap=reset||yaw===undefined||Math.hypot(p.x-focus.x,p.z-focus.z)>9;
    const angle=request.rest?clamp(tilt*.66,.055,.97):room||passage?clamp(tilt*.4,.035,.46):tilt;
    const target=p.y+(passage?1.95:room?1.85:1.82)+offset;
    if(snap){
      yaw=heading;pitch=angle;phase=run=sway=hold=0;
      focus.x=p.x;focus.y=target;focus.z=p.z;
    }
    yaw=turn(yaw,heading,request.rest?11:38,dt);
    pitch=damp(pitch,angle,30,dt);
    focus.x=damp(focus.x,p.x,21,dt);
    focus.z=damp(focus.z,p.z,21,dt);
    focus.y=damp(focus.y,target,grounded?17:10,dt);
    run=damp(run,sprint&&!reduced?1:0,7,dt);
    const pace=grounded&&!reduced?clamp((speed-.6)/10,0,1):0;
    sway=damp(sway,pace,10,dt);
    if(pace)phase+=dt*(5+pace*6);
    const goal=(request.rest==='bed'?6.85:request.rest?8.35:passage?4.3:room?6.8:deep?8.6:13.2)*zoom*(1+.135*run)*clamp(.84/aspect,1,1.55);
    arm=snap?goal:damp(arm,goal,9,dt);
    const side=.036*sway*Math.sin(phase),rise=.022*sway*Math.sin(phase*2);
    const dx=-Math.sin(yaw)*Math.cos(pitch)*arm+Math.cos(yaw)*side;
    const dz=Math.cos(yaw)*Math.cos(pitch)*arm+Math.sin(yaw)*side;
    const dy=Math.sin(pitch)*arm+rise;
    end.x=focus.x+dx;end.z=focus.z+dz;end.y=focus.y+dy;
    const safe=Math.max(0,limit(focus,end)*arm-.04);
    // Contract immediately, ease back out only after the silhouette clears.
    if(snap)boom=safe;
    else if(safe<boom){if(boom-safe>.08)hold=.065;boom=safe;}
    else if(hold>0)hold-=dt;
    else boom=damp(boom,safe,7.8,dt);
    const f=boom/arm;
    end.x=focus.x+dx*f;end.z=focus.z+dz*f;end.y=focus.y+dy*f;
    result.close=boom<(result.close?2.45:2.04);
    // Even with the lens flush against a wall keep the view direction defined.
    result.dx=-dx;result.dy=-dy;result.dz=-dz;
    return result;
  };
}

export function cameraSettings(canvas,playable,first,rotate){
  const range=document.getElementById('camera-zoom'),sense=document.getElementById('look-speed');
  const save=input=>{
    try{localStorage.setItem('eden-'+input.id,input.value);}catch{}
  };
  for(const input of [range,sense]){
    try{const n=Number(localStorage.getItem('eden-'+input.id));if(n)input.value=n;}catch{}
    input.oninput=()=>save(input);
  }
  function zoom(delta){
    if(first())return;
    range.value=clamp(+range.value+delta,45,165);save(range);
  }
  canvas.addEventListener('wheel',e=>{
    if(!playable()||first()||e.ctrlKey)return;
    e.preventDefault();zoom(Math.sign(e.deltaY)*6);
  },{passive:false});
  // A click captures continuous look. Drag remains usable in embeds and on touch.
  canvas.addEventListener('contextmenu',e=>{if(playable())e.preventDefault();});
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&(e.button===0||e.button===2)&&playable()&&
        !document.pointerLockElement&&canvas.requestPointerLock){
      try{canvas.requestPointerLock()?.catch(()=>{});}catch{}
    }
  });
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===canvas&&playable())rotate(e.movementX,e.movementY);
  });
  return {
    zoom,get distance(){return +range.value/100;},get sensitivity(){return +sense.value/100;},
    release(){if(document.pointerLockElement===canvas)document.exitPointerLock();}
  };
}
