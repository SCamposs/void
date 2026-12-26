import type {Mood} from "./mood";
import {Hollow} from "./runtime.js";

export const holdDelay=.55;
export const settleTime=.65;

export function petPose(mood:Mood,time:number,release:number,reduced:boolean){
  const t=reduced ? 0 : time;
  const amount=reduced ? 1 : Math.min(1,time/.28)*release;
  const pose=Hollow.motion(t,Hollow.blend(Hollow.weights("idle"),Hollow.weights("drowsy"),amount),reduced);
  pose.angle+=amount*(.21+.08*Math.sin(t*3));
  pose.lift-=amount*(.7+.45*Math.sin(t*4));
  pose.blink=amount*.52;
  pose.curiosity=amount*(mood==="sleepy" ? .2 : .65);
  pose.swing=!reduced && mood==="playful" ? 2.4*Math.sin(t*7)*amount : 0;
  return pose;
}
