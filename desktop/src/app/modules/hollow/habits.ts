import {readStoredJson,writeStoredJson} from "../../lib/persistence";
import type {ModuleId} from "../../store/appStore";

export const modules=["mind","library","typing","stacker","orbit","home"] as const;
const key="void.hollow.habits.v1";
type Scores=Record<string,number>;
function score(raw:unknown,limit:number){
  return typeof raw==="number" && Number.isFinite(raw) ? Math.min(limit,Math.max(0,raw)) : 0;
}

export function createHabits(raw:unknown,save:(data:unknown)=>void){
  const data=raw as {usage?:Scores}|null;
  const usage:Scores={},pending:Scores={};
  for(const id of modules) usage[id]=score(data?.usage?.[id],120);
  const persist=()=>save({usage});
  function spend(page:ModuleId,seconds:number){
    if(page==="settings" || !(seconds>0)) return;
    pending[page]=(pending[page]??0)+seconds;
    if(pending[page]<10) return;
    while(pending[page]>=10){
      pending[page]-=10;
      for(const id of modules) usage[id]=id===page ? Math.min(120,usage[id]+1) : usage[id]*.99;
    }
    persist();
  }
  function favorite(){
    const best=modules.reduce((a,b)=>usage[b]>usage[a]?b:a);
    return usage[best]>=3 && modules.every(id=>id===best || usage[id]<usage[best]) ? best : undefined;
  }
  function affinity(page:ModuleId){
    if(page==="settings" || usage[page]<3) return 0;
    return usage[page]/Math.max(9,...Object.values(usage));
  }
  return {spend,favorite,affinity};
}

export const habits=createHabits(readStoredJson(key,null),data=>writeStoredJson(key,data));
