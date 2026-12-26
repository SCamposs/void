import { Hollow } from "./runtime.js";

export type Outcome="record"|"clear"|"game-over";

export function stackerOutcome(mode:string,lines:number){
  return mode==="sprint" && lines>=40 ? "clear" : "game-over";
}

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
  if(result==="game-over"){
    const nod=Math.sin(Math.PI*t)**2;
    const quiet=Hollow.motion(time,Hollow.blend(Hollow.weights("idle"),Hollow.weights("drowsy"),nod*.8));
    quiet.angle+=.26*nod;
    quiet.lift-=2*nod;
    quiet.blink=Math.max(quiet.blink,Math.max(0,1-12*Math.abs(t-.48)));
    return {pose:quiet,hop:0,state:result};
  }
  if(result==="clear"){
    const beat=Math.sin(Math.PI*2*t)**2;
    pose.wake=beat;
    pose.gesture=-2.5*strength;
    pose.angle+=.3*Math.sin(2*Math.PI*t);
    pose.swing=2*strength;
    return {pose,hop:beat*(t<.5 ? 7 : 4),state:result};
  }
  const jump=Math.sin(Math.PI*Math.min(1,t/.57));
  pose.wake=jump;
  pose.angle-=.23*strength;
  pose.gesture=-2*strength;
  return {pose,hop:6*jump,state:result};
}
