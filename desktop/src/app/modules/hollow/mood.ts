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

const carrying={
  calm:    {pose:"idle",   angle:.04, gaze:.16, kick:.09, rate:5,  light:.18, rest:"idle"},
  curious: {pose:"listen", angle:-.28,gaze:.82, kick:.05, rate:4,  light:.35, rest:"think"},
  playful: {pose:"reply",  angle:.14, gaze:.4,  kick:.24, rate:11, light:.62, rest:"reply"},
  sleepy:  {pose:"drowsy", angle:.26, gaze:0,   kick:.02, rate:2,  light:0,   rest:"sleep"},
} as const;

export function carriedPose(mood:Mood,time:number,swing:number,reduced:boolean){
  const style=carrying[mood];
  const t=reduced ? 0 : time;
  const pose=Hollow.motion(t,Hollow.weights(style.pose),reduced);
  pose.angle=style.angle+(reduced ? 0 : swing*.65);
  pose.curiosity=style.light;
  pose.walk={stride:.22+style.kick*Math.sin(t*style.rate),bob:0,air:mood==="playful" ? 1 : .5,
    turn:0,seat:1,focus:mood==="sleepy" ? .85 : .25,gaze:style.gaze,lean:mood==="curious" ? .45 : 0};
  return pose;
}

export function settledPose(mood:Mood,elapsed:number,reduced:boolean){
  const style=carrying[mood];
  const t=reduced ? 0 : elapsed;
  const weight=reduced ? 1 : Math.max(0,Math.min(1,t/.25,(2.4-t)/.55));
  const pose=Hollow.motion(t,Hollow.blend(Hollow.weights("idle"),Hollow.weights(style.rest),weight),reduced);
  if(mood==="playful"){
    pose.swing=reduced ? 2 : 3*Math.sin(t*10)*weight;
    pose.lift+=1.45*Math.abs(Math.sin(t*6))*Math.exp(-t*1.9);
  }
  if(mood==="calm" && !reduced) pose.angle+=.15*Math.sin(t*5)*Math.exp(-t*2);
  pose.curiosity=style.light*weight;
  return pose;
}


// Only two countdowns survive navigation. No pointer history or message content.
export function createTemperament(){
  let interest=0, play=0;
  function tick(seconds:number){
    interest=Math.max(0,interest-seconds);
    play=Math.max(0,play-seconds);
  }
  function current(base:Mood):Mood{
    if(base==="sleepy") return base;
    if(play>0 || base==="playful") return "playful";
    return interest>0 ? "curious" : base;
  }
  function contact(base:Mood){
    const response=current(base);
    if(response==="sleepy"){
      play=0;
      interest=8;
    } else {
      if(interest>0) play=10;
      interest=18;
    }
    return response;
  }
  return {tick,current,contact};
}
