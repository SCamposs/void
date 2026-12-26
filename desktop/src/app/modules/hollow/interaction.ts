import { type createTemperament, carriedPose, settledPose, disposition, greetingDuration, greetingPose, type Mood } from "./mood";
import type {Familiarity} from "./bond";
import {dozeAfter,holdDelay,petPose,settleTime,stroke} from "./pet";
import { answerPose } from "./initiative";
import { Hollow } from "./runtime.js";
import type { Seat } from "./landing";
import { follow, type Position } from "./follow";

export function interaction(button:HTMLButtonElement,reduced:boolean,
  memory:ReturnType<typeof createTemperament>,onContact:(carrying:boolean)=>Mood|undefined,familiarity:()=>Familiarity) {
  let greeting=0, answering=false;
  let baseMood:Mood="calm", mood:Mood="calm", placedMood:Mood="calm";
  function contact(carrying=false){
    const invited=onContact(carrying);
    answering=invited!==undefined;
    const response=memory.contact(invited ?? baseMood);
    mood=invited ?? response;
  }
  function observe(phase:string,curiosity:number,fatigue:number){
    baseMood=disposition(phase,curiosity,fatigue);
    mood=memory.current(baseMood);
  }
  let pet:{time:number;release:number;lean:number;aim:number;quiet:number;doze:number;delay:number;lastStroke:number}|undefined;
  let pressingKey=false, pressTime=0;
  function releasePet(){
    if(pet) pet.release=settleTime;
  }
  let grip:{id:number;sx:number;sy:number;dx:number;dy:number;size:number}|undefined;
  let held:Position|undefined;
  let journey:ReturnType<typeof follow>|undefined;
  let seat:Seat|undefined;
  let keyboard=false, resting=0;
  let elapsed=0, swing=0, age=0, pickup=0;
  let visible:Position|undefined;
  const listeners=new AbortController();
  const {signal}=listeners;
  function greet(){
    contact();
    greeting=greetingDuration(mood);
  }
  function down(e:PointerEvent){
    if(!visible || pressingKey || keyboard || !e.isPrimary || e.button!==0 || grip) return;
    e.preventDefault();
    e.stopPropagation();
    const rect=button.getBoundingClientRect();
    pressTime=0;
    pet=undefined;
    grip={id:e.pointerId,sx:e.clientX,sy:e.clientY,size:visible.size,
      dx:rect.left+rect.width/2-e.clientX,dy:rect.top+rect.height/2-e.clientY};
    button.setPointerCapture(e.pointerId);
  }
  function move(e:PointerEvent){
    if(!grip || grip.id!==e.pointerId) return;
    const offsetX=e.clientX-grip.sx,offsetY=e.clientY-grip.sy;
    const distance=Math.hypot(offsetX,offsetY);
    if(pet && visible && distance<grip.size*.48){
      pet.aim=stroke(offsetX,offsetY,visible.angle,visible.mirror,grip.size);
      if(Math.abs(pet.aim-pet.lastStroke)>.3){
        pet.quiet=0;
        pet.lastStroke=pet.aim;
      }
      return;
    }
    if(!held && distance<5) return;
    const {size,dx,dy}=grip;
    carry(e.clientX+dx,e.clientY+dy+size*.41,size);
  }
  function carry(px:number,py:number,size:number){
    const x=Math.max(size/2,Math.min(innerWidth-size/2,px));
    const y=Math.max(size,Math.min(innerHeight-size*.18,py));
    swing=Math.min(.32,Math.max(-.32,(x-(held?.x ?? x))*.025+swing*.7));
    if(!held){
      if(!pet) contact(true);
      pet=undefined;
      pickup=age;
      placedMood=mood;
    }
    held={x,y,size,angle:0,mirror:1};
    greeting=0;
    seat=journey=undefined;
    button.dataset.held="true";
  }
  function cancel(){
    const id=grip?.id;
    pressingKey=keyboard=false;
    pet=undefined;
    grip=held=journey=seat=undefined;
    greeting=0;
    delete button.dataset.held;
    if(id!==undefined && button.hasPointerCapture(id)) button.releasePointerCapture(id);
  }
  function up(e:PointerEvent){
    if(!grip || grip.id!==e.pointerId) return;
    move(e);
    grip=undefined;
    delete button.dataset.held;
    if(pet) releasePet();
    else if(!held) greet();
  }
  button.addEventListener("pointerdown",down,{signal});
  button.addEventListener("pointermove",move,{signal});
  button.addEventListener("pointerup",up,{signal});
  button.addEventListener("pointercancel",cancel,{signal});
  button.addEventListener("lostpointercapture",()=>{if(grip) cancel();},{signal});
  button.addEventListener("click",e=>{
    e.stopPropagation();
    if(e.detail===0 && !pressingKey && !grip){pet=undefined;greet();}
  },{signal});
  window.addEventListener("blur",cancel,{signal});
  window.addEventListener("keydown",e=>{
    if(e.key==="Escape" && (grip || pressingKey || pet || keyboard || seat || journey)){
      e.preventDefault();e.stopPropagation();cancel();return;
    }
    if(e.target!==button || !visible || grip) return;
    if(e.code==="KeyP" && !keyboard && !e.ctrlKey && !e.altKey && !e.metaKey){
      e.preventDefault();e.stopPropagation();
      if(!e.repeat){pressingKey=true;pressTime=0;pet=undefined;}
      return;
    }
    if(pressingKey) return;
    const dir:Record<string,number[]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(Object.prototype.hasOwnProperty.call(dir,e.key)){
      e.preventDefault();e.stopPropagation();
      const [dx,dy]=dir[e.key], step=e.shiftKey?48:12;
      const p=held ?? visible;
      keyboard=true;
      carry(p.x+dx*step,p.y+dy*step,p.size);
    } else if(keyboard && (e.key==="Enter" || e.key===" ")){
      e.preventDefault();e.stopPropagation();
      keyboard=false;
      delete button.dataset.held;
    }
  },{capture:true,signal});

  window.addEventListener("keyup",e=>{
    if(e.code!=="KeyP" || !pressingKey) return;
    pressingKey=false;
    releasePet();
  },{signal});
  button.addEventListener("blur",()=>{if(keyboard || pressingKey) cancel();},{signal});
  function update(seconds:number){
    memory.tick(seconds);
    if((grip || pressingKey) && !held && !journey && !pet){
      pressTime+=seconds;
      if(pressTime>=holdDelay){
        contact();
        greeting=0;
        pet={time:0,release:Infinity,lean:0,aim:0,quiet:0,doze:0,delay:dozeAfter(familiarity(),mood),lastStroke:0};
      }
    }
    if(pet){
      pet.lean+=(pet.aim-pet.lean)*(1-Math.exp(-seconds/.095));
      pet.time+=seconds;
      if(!reduced && pet.release===Infinity){
        pet.quiet+=seconds;
        pet.doze=Math.max(0,Math.min(1,pet.doze+seconds*(pet.quiet>=pet.delay ? 1 : -3)));
      }
      pet.release-=seconds;
      if(pet.release<=0) pet=undefined;
    }
    greeting=Math.max(0,greeting-seconds);
    if(!pet && !greeting && !held && !journey) mood=seat ? placedMood : memory.current(baseMood);
    age+=seconds;
    swing*=Math.exp(-seconds*7);
    if(!grip && !pressingKey && !pet && !greeting){
      if(journey) elapsed+=seconds;
      else if(seat) resting-=seconds;
    }
    return !!(grip || pressingKey || pet || held || journey || seat || greeting>0);
  }
  function override(base:Position,nearest:(p:Position)=>Seat){
    if(held && !grip && !keyboard){
      seat=nearest(held);
      journey=follow(held,seat);
      resting=5;
      elapsed=0;
      held=undefined;
    }
    if(seat && resting<=0){
      journey=follow(seat,base);
      elapsed=0;
      seat=undefined;
    }
    if(journey && (reduced || elapsed>=journey.duration)) journey=undefined;
    if(held){
      const pose=carriedPose(mood,age-pickup,swing,reduced);
      if(answering && !reduced) pose.wake=Math.sin(Math.PI*Math.min(1,(age-pickup)*2));
      return {location:held,motion:pose,state:"held"};
    }
    if(journey){
      const location=journey.at(elapsed);
      const u=elapsed/journey.duration;
      location.angle+=(seat ?? base).angle*u*u*(3-2*u);
      return {location,motion:Hollow.motion(age,Hollow.weights("idle")),state:seat?"landing":"returning"};
    }
    if(pet){
      const release=Math.min(1,pet.release/settleTime);
      return {location:seat ?? base,surface:seat?.id,state:pet.doze>.5 && release>.5 ? "nestled" : "pet",
        motion:petPose(mood,pet.time,release,reduced,pet.lean,pet.doze)};
    }
    if(greeting){
      const reply=answering && !reduced;
      return {location:seat ?? base,surface:seat?.id,state:reply?"answer":"wave",
        motion:reply ? answerPose(mood,greeting) : greetingPose(mood,greeting,reduced)};
    }
    if(seat) return {location:seat,motion:settledPose(placedMood,5-resting,reduced),state:"placed",surface:seat.id};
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
  function layoutChanged(){
    if(!grip && !keyboard && (seat || journey)) cancel();
  }
  function dispose(){
    listeners.abort();
    cancel();
    button.hidden=true;
  }
  return {observe,get pressing(){return (!!grip || pressingKey) && !held;},get mood(){return mood;},update,override,position,cancel,layoutChanged,dispose};
}
