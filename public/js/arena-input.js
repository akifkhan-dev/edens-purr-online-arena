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
  if (d <= .13) return {x:0,y:0};
  const scale = (Math.min(d,1)-.13)/(.87*d);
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
