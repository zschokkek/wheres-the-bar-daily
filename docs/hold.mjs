export const HOLD_MS=650;

// Cancel on release or movement so a click places a pin and a drag only pans.
export function createHoldGesture({onStart=()=>{},onCancel=()=>{},onCommit,setTimer=setTimeout,clearTimer=clearTimeout}){
  let active=null,timer=null;
  function cancel(){
    if(timer!==null)clearTimer(timer);
    timer=null;
    if(active){active=null;onCancel();}
  }
  function start(point){
    cancel();
    if(point.button!==0||point.isPrimary===false)return;
    const press=active={...point};
    onStart(press);
    timer=setTimer(()=>{
      if(active!==press)return;
      active=null;timer=null;onCancel();onCommit(press);
    },HOLD_MS);
  }
  function move(point){
    if(active&&point.pointerId===active.pointerId&&(point.buttons===0||Math.hypot(point.x-active.x,point.y-active.y)>8))cancel();
  }
  function end(point){if(active&&point.pointerId===active.pointerId)cancel();}
  return {start,move,end,cancel,isActive:()=>active!==null};
}
