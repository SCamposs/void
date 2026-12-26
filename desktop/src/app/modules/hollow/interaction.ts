import { Hollow } from "./runtime.js";
import { follow, type Position } from "./follow";

export function interaction(button:HTMLButtonElement,reduced:boolean) {
  let greeting=0;
  let grip:{id:number;sx:number;sy:number;dx:number;dy:number;size:number}|undefined;
  let held:Position|undefined;
  let returning:ReturnType<typeof follow>|undefined;
  let elapsed=0, swing=0, age=0;
  let visible:Position|undefined;
  const listeners=new AbortController();
  const {signal}=listeners;
  function greet(){
    greeting=1.3;
  }
  function down(e:PointerEvent){
    if(!visible || !e.isPrimary || e.button!==0 || grip) return;
    e.preventDefault();
    e.stopPropagation();
    const rect=button.getBoundingClientRect();
    grip={id:e.pointerId,sx:e.clientX,sy:e.clientY,size:visible.size,
      dx:rect.left+rect.width/2-e.clientX,dy:rect.top+rect.height/2-e.clientY};
    button.setPointerCapture(e.pointerId);
  }
  function move(e:PointerEvent){
    if(!grip || grip.id!==e.pointerId) return;
    if(!held && Math.hypot(e.clientX-grip.sx,e.clientY-grip.sy)<5) return;
    const {size,dx,dy}=grip;
    const x=Math.max(size/2,Math.min(innerWidth-size/2,e.clientX+dx));
    const y=Math.max(size,Math.min(innerHeight-size*.18,e.clientY+dy+size*.41));
    swing=Math.min(.32,Math.max(-.32,(x-(held?.x ?? x))*.025+swing*.7));
    held={x,y,size,angle:0,mirror:1};
    greeting=0;
    returning=undefined;
    button.dataset.held="true";
  }
  function cancel(){
    const id=grip?.id;
    grip=held=returning=undefined;
    delete button.dataset.held;
    if(id!==undefined && button.hasPointerCapture(id)) button.releasePointerCapture(id);
  }
  function up(e:PointerEvent){
    if(!grip || grip.id!==e.pointerId) return;
    move(e);
    grip=undefined;
    delete button.dataset.held;
    if(!held) greet();
  }
  button.addEventListener("pointerdown",down,{signal});
  button.addEventListener("pointermove",move,{signal});
  button.addEventListener("pointerup",up,{signal});
  button.addEventListener("pointercancel",cancel,{signal});
  button.addEventListener("lostpointercapture",()=>{if(grip) cancel();},{signal});
  button.addEventListener("click",e=>{
    e.stopPropagation();
    if(e.detail===0) greet();
  },{signal});
  window.addEventListener("blur",cancel,{signal});
  window.addEventListener("keydown",e=>{
    if(e.key==="Escape" && grip){e.preventDefault();e.stopPropagation();cancel();}
  },{capture:true,signal});

  function update(seconds:number){
    greeting=Math.max(0,greeting-seconds);
    age+=seconds;
    swing*=Math.exp(-seconds*7);
    if(returning) elapsed+=seconds;
    return !!(grip || held || returning || greeting>0);
  }
  function wave(){
    const t=1.3-greeting;
    const weights=Hollow.blend(Hollow.weights("idle"),Hollow.weights("reply"),
      reduced ? 1 : Math.min(t/.18,greeting/.28));
    const pose=Hollow.motion(t,weights,reduced);
    pose.curiosity=.5;
    if(!reduced){
      pose.gesture=Math.sin(t*13)*weights[4];
      pose.angle-=.14*Math.sin(t*Math.PI/1.3);
    }
    return pose;
  }
  function override(base:Position){
    if(held && !grip){
      returning=follow(held,base);
      elapsed=0;
      held=undefined;
    }
    if(returning && (reduced || elapsed>=returning.duration)) returning=undefined;
    if(held){
      const pose=Hollow.motion(age,Hollow.weights("listen"),reduced);
      pose.angle=reduced ? 0 : swing;
      pose.curiosity=.65;
      pose.walk={stride:.22+(reduced ? 0 : .11*Math.sin(age*6)),bob:0,air:.65,
        turn:0,seat:1,focus:.3,gaze:.18,lean:0};
      return {location:held,motion:pose,state:"held"};
    }
    if(returning) return {location:returning.at(elapsed),motion:Hollow.motion(age,Hollow.weights("idle")),state:"returning"};
    if(greeting) return {location:base,motion:wave(),state:"wave"};
  }
  // A small round target stays on the head, even on walls and the ceiling.
  function position(p:Position,anchor:number,enabled:boolean){
    visible=p;
    button.hidden=!enabled;
    const diameter=Math.max(24,Math.round(p.size*.76));
    const offset=anchor-Math.ceil(p.size/16)-p.size*14/32;
    const x=p.x+offset*Math.sin(p.angle);
    const y=p.y-offset*Math.cos(p.angle);
    button.style.width=button.style.height=diameter+"px";
    button.style.transform="translate("+Math.round(x-diameter/2)+"px,"+Math.round(y-diameter/2)+"px)";
  }
  function dispose(){
    listeners.abort();
    cancel();
    button.hidden=true;
  }
  return {update,override,position,cancel,dispose};
}
