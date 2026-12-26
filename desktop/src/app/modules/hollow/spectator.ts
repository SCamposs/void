import type { Mood } from "./mood";

const interest:Record<Mood,number>={curious:.72,playful:.53,calm:.32,sleepy:.09};

// One decision per start, shared cooldown across modules.
export function createSpectator(random=Math.random){
  let closing=false, decided=false, next=0, elapsed=0, duration=0;
  function cancel(){duration=0;}
  function reset(){cancel();decided=closing=false;}
  function tick(now:number,dt:number,mood:Mood,ready:boolean,finalSeconds=false){
    if(finalSeconds && !closing){
      closing=true;
      // A last glance is possible even if the opening was missed.
      if(!duration && random()<interest[mood]){
        elapsed=-.25;
        duration=3.1;
        next=now+60000;
        decided=true;
      }
    }
    if(!decided){
      decided=true;
      if(now>=next && random()<interest[mood]){
        elapsed=-.4-random()*1.3;
        duration=2.1+random()*2.6;
        next=now+60000;
      }
    }
    if(!duration) return 0;
    elapsed+=dt;
    if(elapsed>=duration){cancel();return 0;}
    if(!ready || elapsed<=0) return 0;
    const t=Math.min(1,elapsed/.42,(duration-elapsed)/.55);
    return t*t*(3-2*t);
  }
  return {tick,reset,cancel};
}
