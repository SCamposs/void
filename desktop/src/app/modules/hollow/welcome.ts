import type {Reunion} from "./bond";
import {Hollow} from "./runtime.js";

export const welcomeDuration=3.2;

export function welcomePose({level,absence}:Reunion,time:number){
  const t=Math.max(0,Math.min(1,time/welcomeDuration));
  const strength=Math.min(1,t*6,(1-t)*5);
  const familiar=level!=="new";
  const excited=level==="close" && absence!=="break";
  const wave=familiar || absence!=="break";
  const look=Hollow.blend(Hollow.weights("idle"),Hollow.weights("listen"),strength);
  const weights=Hollow.blend(look,Hollow.weights("reply"),wave ? Math.min(1,Math.max(0,(t-.17)*6))*strength : 0);
  const pose=Hollow.motion(time,weights);
  const beat=Math.min(1,Math.max(0,(t-.22)/.5));
  const pulse=Math.sin(Math.PI*beat);
  const jumps=absence==="days" ? 2 : 1;
  const hop=excited ? Math.sin(Math.PI*beat*jumps)**2*(beat>.5 && jumps===2 ? 3 : 5) : 0;
  pose.angle+=strength*(.3*Math.cos(Math.PI*t)-.14*pulse);
  pose.gesture=wave ? -1.8*Math.sin(beat*Math.PI*4)*pulse : 0;
  pose.curiosity=strength*(familiar ? .8 : .32);
  pose.wake=pulse*(excited ? 1 : familiar ? .7 : .36);
  pose.arc+=strength*.45;
  pose.lift+=strength*(familiar ? 1.2 : .5);
  return {pose,hop};
}
