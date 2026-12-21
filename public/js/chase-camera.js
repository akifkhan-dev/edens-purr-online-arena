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
    // Clear the camera corners in wide views as well as the centre ray.
    const pad=aspect>1.7?.18:.1;
    const sideX=Math.cos(yaw)*pad,sideZ=Math.sin(yaw)*pad;
    let fraction=limit(focus,end);
    if(fraction>.03)for(const sign of [-1,1]){
      fraction=Math.min(fraction,limit(focus,{x:end.x+sideX*sign,y:end.y,z:end.z+sideZ*sign}));
    }
    const safe=Math.max(0,fraction*arm-.04);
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
  const look=mouseLook(canvas,playable,rotate,paused=>{
    const hint=document.getElementById('look-hint');
    hint.hidden=paused===null;
    document.getElementById('look-label').textContent=paused?'Resume mouse look':'Use cursor';
  });
  return {
    zoom,get distance(){return +range.value/100;},get sensitivity(){return +sense.value/100;},
    start:look.start,sync:look.sync,toggle:look.toggle,suspend:look.suspend,
    get paused(){return look.paused;}
  };
}

// A menu temporarily releases the pointer. Tab is a separate player choice
// and remains in effect when that menu closes. Request capture only on entry
// or a gesture, never on every animation frame after a browser denial.
export function mouseLook(canvas,playable,rotate,hint){
  const doc=canvas.ownerDocument,win=doc.defaultView;
  let paused=false,active=false,pending=false,releasing=false;
  let firstDelta=false;
  let desktop=!win.matchMedia('(pointer: coarse)').matches;
  const locked=()=>doc.pointerLockElement===canvas;
  const allowed=()=>desktop&&!doc.hidden&&doc.hasFocus()&&playable();
  function capture(){
    if(paused||pending||releasing||doc.pointerLockElement||!canvas.requestPointerLock)return;
    pending=firstDelta=true;
    try{
      canvas.requestPointerLock()?.catch(()=>{pending=false;});
    }catch{pending=false;}
  }
  function release(){
    if(locked()&&!releasing){
      releasing=true;
      doc.exitPointerLock();
    }
  }
  function suspend(){
    active=false;
    hint(null);
    release();
  }
  function sync(){
    const next=allowed();
    if(active===next)return;
    if(!next)return suspend();
    active=true;
    hint(paused);
    capture();
  }
  function start(){
    paused=false;
    active=false;
    sync();
  }
  function toggle(){
    desktop=true;
    if(!allowed())return;
    active=true;
    paused=!paused;
    hint(paused);
    if(paused)release();else capture();
  }
  doc.addEventListener('pointerlockerror',()=>{pending=false;});
  doc.addEventListener('pointerlockchange',()=>{
    pending=false;
    if(locked()){
      if(!active||paused||!allowed())release();
    }else if(releasing){
      releasing=false;
      if(active&&!paused&&allowed())capture();
    }else if(active&&allowed()){
      // Escape or a browser-initiated exit must leave the cursor free.
      paused=true;
      hint(true);
    }
  });
  win.addEventListener('blur',suspend);
  doc.addEventListener('visibilitychange',sync);
  win.addEventListener('focus',sync);
  canvas.addEventListener('contextmenu',e=>{if(playable()&&!paused)e.preventDefault();});
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'||(e.button!==0&&e.button!==2))return;
    desktop=true;
    if(!active)sync();else if(allowed())capture();
  });
  doc.addEventListener('mousemove',e=>{
    const {movementX:dx,movementY:dy}=e;
    if((!dx&&!dy)||!active||paused||!allowed())return;
    // Chrome may report the jump from the menu cursor to (0,0) as a
    // relative move, either just before or just after pointerlockchange.
    if(firstDelta&&(locked()||pending)){
      firstDelta=false;
      if((e.clientX===0&&e.clientY===0&&Math.hypot(dx,dy)>80)||
         (e.clientX===-dx&&e.clientY===-dy))return;
    }
    // Some embedded browsers require another gesture. Allow free look within
    // the canvas while unlocked and leave button-down dragging to trackDrag.
    if(locked()||(!doc.pointerLockElement&&e.target===canvas&&!e.buttons))
      rotate(dx,dy);
  });
  return {sync,start,toggle,suspend,get paused(){return paused;}};
}
