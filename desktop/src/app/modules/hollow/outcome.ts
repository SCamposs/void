import { Hollow } from "./runtime.js";

export type Outcome="record";

export function reportOutcome(result:Outcome){
  window.dispatchEvent(new CustomEvent("void:hollow-outcome",{detail:result}));
}

export function isRecord(wpm:number,best:number,priorRuns:number){
  return priorRuns>0 && wpm>best;
}

export function outcomePose(result:Outcome,time:number){
  const t=time/1.65;
  if(t>=1) return;
  const strength=Math.min(1,t*6,(1-t)*4);
  const pose=Hollow.motion(time,Hollow.blend(Hollow.weights("idle"),Hollow.weights("reply"),strength));
  const jump=Math.sin(Math.PI*Math.min(1,t/.57));
  pose.wake=jump;
  pose.angle-=.23*strength;
  pose.gesture=-2*strength;
  return {pose,hop:6*jump,state:result};
}
