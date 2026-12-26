import { Hollow, type Pose } from "./runtime.js";

export type Mood = "calm" | "curious" | "playful" | "sleepy";

export function disposition(phase:string, curiosity:number, fatigue:number):Mood {
  if(phase==="sleep" || phase==="drowsy" || fatigue>.8) return "sleepy";
  if(phase==="look" || phase==="listen") return "curious";
  if(phase==="walk" && curiosity>.82 && fatigue<.32) return "playful";
  return phase==="walk" && curiosity>.56 ? "curious" : "calm";
}

const gestures:Record<Mood,{pose:Pose;duration:number}> = {
  calm:{pose:"reply",duration:1.3},
  curious:{pose:"think",duration:1.65},
  playful:{pose:"reply",duration:1.5},
  sleepy:{pose:"drowsy",duration:2},
};

export const greetingDuration=(mood:Mood)=>gestures[mood].duration;

export function greetingPose(mood:Mood,remaining:number,reduced:boolean){
  const {pose,duration}=gestures[mood];
  const u=reduced ? .5 : Math.max(0,Math.min(1,1-remaining/duration));
  const pulse=Math.sin(Math.PI*u);
  const amount=reduced ? 1 : Math.min(1,u*6,(1-u)*5);
  const weights=Hollow.blend(Hollow.weights("idle"),Hollow.weights(pose),amount);
  const motion=Hollow.motion(u*duration,weights,reduced);
  switch(mood){
    case "calm":
      motion.gesture=reduced ? 0 : Math.sin(u*Math.PI*4)*amount;
      motion.angle-=.12*pulse;
      break;
    case "curious":
      motion.angle+=.48*pulse;
      motion.satellite=.65+1.45*u;
      break;
    case "playful":
      motion.angle+=.25*Math.sin(4*Math.PI*u)*pulse;
      motion.gesture=reduced ? -1 : 1.8*Math.sin(u*Math.PI*8)*amount;
      motion.swing=reduced ? 2.6 : 3.1*Math.sin(u*Math.PI*6)*pulse;
      motion.lift+=pulse*1.35;
      motion.curiosity=.62*pulse;
      break;
    case "sleepy":
      motion.angle+=.23*pulse;
      motion.blink=reduced ? .5 : Math.max(0,1-Math.abs(u-.32)*4);
      motion.wake=reduced ? 0 : Math.max(0,Math.sin((u-.45)*Math.PI*2));
      break;
  }
  return motion;
}
