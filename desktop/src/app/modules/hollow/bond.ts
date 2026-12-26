import {readStoredJson,writeStoredJson} from "../../lib/persistence";

const key="void.hollow.bond.v1";
const minute=60000;
export type Familiarity="new"|"familiar"|"close";

export function createBond(raw:unknown,save:(data:unknown)=>void){
  const data=raw as {warmth?:number;contact?:number}|null;
  let warmth=Number.isSafeInteger(data?.warmth) ? Math.max(0,Math.min(12,data!.warmth!)) : 0;
  let contact=Number.isSafeInteger(data?.contact) ? Math.max(0,data!.contact!) : 0;
  function familiarity():Familiarity{
    return warmth>=8 ? "close" : warmth>=3 ? "familiar" : "new";
  }
  const persist=()=>save({warmth,contact});
  function greet(answered:boolean,now=Date.now()){
    const stamp=Math.floor(now/minute);
    if(contact && stamp>=contact && stamp-contact<5) return;
    contact=stamp;
    warmth=Math.min(12,warmth+(answered ? 2 : 1));
    persist();
  }
  return {greet,familiarity};
}

export const bond=createBond(readStoredJson(key,null),data=>writeStoredJson(key,data));
