import {readStoredJson,writeStoredJson} from "../../lib/persistence";

const key="void.hollow.bond.v1";
const minute=60000;
export type Familiarity="new"|"familiar"|"close";

export type Reunion={level:Familiarity;absence:"break"|"hours"|"days"};
export function createBond(raw:unknown,save:(data:unknown)=>void){
  const data=raw as {warmth?:number;contact?:number;seen?:number}|null;
  let warmth=Number.isSafeInteger(data?.warmth) ? Math.max(0,Math.min(12,data!.warmth!)) : 0;
  let contact=Number.isSafeInteger(data?.contact) ? Math.max(0,data!.contact!) : 0;
  function familiarity():Familiarity{
    return warmth>=8 ? "close" : warmth>=3 ? "familiar" : "new";
  }
  let seen=Number.isSafeInteger(data?.seen) ? Math.max(0,data!.seen!) : 0;
  let pending:{until:number;reunion:Reunion}|undefined;
  const persist=()=>save({warmth,contact,seen});
  function present(now=Date.now()){
    const stamp=Math.floor(now/minute);
    if(stamp===seen) return;
    const gap=stamp-seen;
    if(seen && gap>=10){
      const absence=gap>=1440 ? "days" : gap>=120 ? "hours" : "break";
      pending={until:now+15000,reunion:{level:familiarity(),absence}};
    }
    seen=stamp;
    persist();
  }
  function take(now=Date.now()){
    const event=pending;
    pending=undefined;
    if(event && now<=event.until) return event.reunion;
  }
  function leave(now=Date.now()){
    pending=undefined;
    const stamp=Math.floor(now/minute);
    if(seen && stamp!==seen){seen=stamp;persist();}
  }
  function greet(answered:boolean,now=Date.now()){
    const stamp=Math.floor(now/minute);
    if(contact && stamp>=contact && stamp-contact<5) return;
    contact=stamp;
    warmth=Math.min(12,warmth+(answered ? 2 : 1));
    persist();
  }
  function pause(){
    pending=undefined;
    if(seen){seen=0;persist();}
  }
  function forget(){
    pending=undefined;
    warmth=contact=seen=0;
    persist();
  }
  return {greet,familiarity,present,leave,take,pause,forget};

}

export const bond=createBond(readStoredJson(key,null),data=>writeStoredJson(key,data));
