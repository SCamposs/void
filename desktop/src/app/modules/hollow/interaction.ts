import { Hollow } from "./runtime.js";
import type { Position } from "./follow";

export function interaction(button:HTMLButtonElement,reduced:boolean) {
  let greeting=0;
  function greet(){
    greeting=1.3;
  }
  button.addEventListener("click",greet);

  function update(seconds:number){
    greeting=Math.max(0,greeting-seconds);
    return greeting>0;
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
  // A small round target stays on the head, even on walls and the ceiling.
  function position(p:Position,anchor:number,visible:boolean){
    button.hidden=!visible;
    const diameter=Math.max(24,Math.round(p.size*.76));
    const offset=anchor-Math.ceil(p.size/16)-p.size*14/32;
    const x=p.x+offset*Math.sin(p.angle);
    const y=p.y-offset*Math.cos(p.angle);
    button.style.width=button.style.height=diameter+"px";
    button.style.transform="translate("+Math.round(x-diameter/2)+"px,"+Math.round(y-diameter/2)+"px)";
  }
  function dispose(){
    button.removeEventListener("click",greet);
    button.hidden=true;
  }
  return {update,wave,position,dispose};
}
