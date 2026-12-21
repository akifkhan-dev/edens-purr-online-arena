// Keyboard and analog input use the same basis as the orbit camera.
export function movement(keys, stick, yaw) {
  let x = stick.x, z = stick.y;
  if (keys.KeyW || keys.ArrowUp) z--;
  if (keys.KeyS || keys.ArrowDown) z++;
  if (keys.KeyA || keys.ArrowLeft) x--;
  if (keys.KeyD || keys.ArrowRight) x++;
  const length = Math.hypot(x,z);
  if (!length) return {x:0,z:0,amount:0};
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return {x:(x*c-z*s)/length, z:(x*s+z*c)/length, amount:Math.min(1,length)};
}

export function analog(x,y) {
  const d = Math.hypot(x,y);
  if (!Number.isFinite(d) || d <= .11) return {x:0,y:0};
  const scale = Math.min(1,(d-.11)/.81)/d;
  return {x:x*scale,y:y*scale};
}

// Only the initiating pointer can move or release each control.
export function trackDrag(element, enabled, move, release) {
  let pointer = null;
  function reset(event) {
    if (event && event.pointerId !== pointer) return;
    const id = pointer;
    pointer = null;
    if (id != null && element.hasPointerCapture(id)) element.releasePointerCapture(id);
    release();
  }
  element.addEventListener('pointerdown', e => {
    if (!enabled() || e.button !== 0 || pointer !== null) return;
    pointer = e.pointerId;
    element.setPointerCapture(pointer);
    move(e,true);
  });
  element.addEventListener('pointermove', e => {
    if (pointer === e.pointerId && enabled()) move(e,false);
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    element.addEventListener(type, reset);
  }
  return () => reset();
}

// Test the segment from the followed cat to the lens against a vertical prop.
export function blocksView(cat,lens,prop,radius,height) {
  const dx=lens.x-cat.x,dz=lens.z-cat.z;
  const x=prop.x-cat.x,z=prop.z-cat.z;
  const t=Math.min(1,(x*dx+z*dz)/Math.max(.001,dx*dx+dz*dz));
  if(t<=0 || (x-t*dx)**2+(z-t*dz)**2>radius**2)return false;
  return cat.y+1+(lens.y-cat.y-1)*t < (prop.y||0)+height+.45;
}

export function graphicsOptions(mode,ratio,small) {
  const caps={cinema:2,low:.85,medium:1.25,high:2,auto:small?1.1:1.75};
  if(!Object.hasOwn(caps,mode))mode='auto';
  return {mode,ratio:Math.min(ratio||1,caps[mode]),shadows:mode!=='low'&&!(small&&mode==='auto'),
    size:mode==='cinema'?3072:mode==='high'||(mode==='auto'&&!small)?2048:1024};
}
