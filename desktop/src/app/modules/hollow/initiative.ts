import { Hollow, type Pose } from "./runtime.js";
import type { Mood } from "./mood";

export const invitationLength=4.6;
const gesture:Record<Mood,Pose>={calm:"reply",curious:"think",playful:"listen",sleepy:"drowsy"};

export function invitePose(mood:Mood,time:number){
  const strength=Math.max(0,Math.min(1,time/.42,(invitationLength-time)/.68));
  const weights=Hollow.blend(Hollow.weights("idle"),Hollow.weights(gesture[mood]),strength);
  const pose=Hollow.motion(time,weights);
  const beat=Math.min(1,time/1.8);
  const bounce=Math.sin(beat*2*Math.PI)**2;
  switch(mood){
    case "calm":
      pose.gesture=-1.7*strength*bounce;
      pose.angle-=.14*strength;
      pose.curiosity=.22*strength;
      break;
    case "curious":
      pose.satellite=1.38-.94*Math.sin(Math.PI*beat);
      pose.angle+=.41*strength;
      pose.arc+=.28*strength;
      break;
    case "playful":
      pose.angle+=.32*strength*Math.sin(beat*Math.PI*4);
      pose.swing=3.1*strength*Math.sin(beat*Math.PI*4);
      pose.curiosity=.72*strength;
      break;
    case "sleepy":
      pose.angle+=.28*strength*Math.sin(beat*Math.PI);
      pose.blink=Math.max(0,1-Math.abs(time-1)*3);
      break;
  }
  return {pose,hop:mood==="playful" ? 5*bounce : 0};
}

export function createInitiative(random=Math.random){
  let remaining=18+random()*17;
  let active:{mood:Mood;time:number}|undefined;
  function stop(){
    if(active) remaining=90+random()*60;
    active=undefined;
  }
  function tick(dt:number,mood:Mood,available:boolean,grounded:boolean){
    if(!available){
      stop();
      return;
    }
    if(active){
      active.time+=dt;
      if(active.time>=invitationLength) stop();
    } else {
      remaining=Math.max(0,remaining-dt);
      if(!remaining && grounded) active={mood,time:0};
    }
    return active;
  }
  return {tick,stop,get active(){return active;}};
}
