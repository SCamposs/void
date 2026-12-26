import type {Familiarity} from "./bond";
import type {Mood} from "./mood";
import {Hollow} from "./runtime.js";

export const holdDelay=.55;
export const settleTime=.65;

// Project screen displacement onto the head's local horizontal axis.
export function stroke(dx:number,dy:number,angle:number,mirror:number,size:number){
  const along=(dx*Math.cos(angle)+dy*Math.sin(angle))*mirror;
  return Math.max(-1,Math.min(1,along/(size*.32)));
}

// Only quiet contact counts. A deliberate stroke wakes him again.
export function dozeAfter(level:Familiarity,mood:Mood){
  const delay={new:8,familiar:6,close:4}[level];
  return delay+(mood==="playful" ? 2 : mood==="sleepy" ? -1 : 0);
}

export function petPose(mood:Mood,time:number,release:number,reduced:boolean,lean=0,doze=0){
  const t=reduced ? 0 : time;
  const amount=reduced ? 1 : Math.min(1,time/.28)*release;
  const rest=Hollow.blend(Hollow.weights("drowsy"),Hollow.weights("sleep"),doze);
  const pose=Hollow.motion(t,Hollow.blend(Hollow.weights("idle"),rest,amount),reduced);
  pose.angle+=amount*(.16+.08*Math.sin(t*3)+(reduced ? 0 : lean*.38));
  pose.lift-=amount*(.7+.45*Math.sin(t*4));
  pose.blink=amount*.52;
  pose.curiosity=amount*(mood==="sleepy" ? .2 : .65);
  pose.swing=!reduced && mood==="playful" ? 2.4*Math.sin(t*7)*amount : 0;
  if(!reduced){
    pose.satellite+=lean*amount*.75;
    pose.arc+=Math.abs(lean)*amount*.28;
  }
  if(doze>0){
    pose.curiosity*=1-doze;
    pose.swing*=1-doze;
    pose.blink*=1-doze;
    pose.angle+=(.38-pose.angle)*doze*amount;
    pose.lift+=doze*amount*.5*Math.cos(t*2);
  }
  return pose;
}
