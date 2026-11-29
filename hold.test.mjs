import test from 'node:test';
import assert from 'node:assert/strict';
import {HOLD_MS,createHoldGesture} from './docs/hold.mjs';
function setup(){
  const callbacks=new Map(),commits=[];let id=0,visible=false;
  const gesture=createHoldGesture({onStart:()=>visible=true,onCancel:()=>visible=false,onCommit:p=>commits.push(p),setTimer:(fn,ms)=>{assert.equal(ms,HOLD_MS);callbacks.set(++id,fn);return id;},clearTimer:key=>callbacks.delete(key)});
  return {gesture,commits,visible:()=>visible,fire:()=>{for(const fn of [...callbacks.values()])fn();callbacks.clear();}};
}
const point={pointerId:1,button:0,isPrimary:true,x:100,y:100,location:{lat:40.7,lng:-74}};
test('a stationary hold commits exactly once at the held location',()=>{
 const h=setup();h.gesture.start(point);assert.equal(h.visible(),true);h.fire();h.fire();h.gesture.end(point);
 assert.equal(h.commits.length,1);assert.deepEqual(h.commits[0].location,point.location);assert.equal(h.visible(),false);
});
test('releasing early or dragging never submits a guess',()=>{
 for(const action of [h=>h.gesture.end(point),h=>h.gesture.move({...point,x:110,buttons:1}),h=>h.gesture.cancel(),h=>h.gesture.move({...point,buttons:0})]){
 const h=setup();h.gesture.start(point);action(h);h.fire();assert.equal(h.commits.length,0);assert.equal(h.visible(),false);
 }
});
test('small movement is tolerated; right click and extra fingers cannot submit',()=>{
 const h=setup();h.gesture.start(point);h.gesture.move({...point,x:103,y:102,buttons:1});h.fire();assert.equal(h.commits.length,1);
 for(const invalid of [{...point,button:2},{...point,isPrimary:false}]){const h=setup();h.gesture.start(invalid);h.fire();assert.equal(h.commits.length,0);}
});
