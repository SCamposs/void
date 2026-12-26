import {readStoredJson,writeStoredJson} from "../../lib/persistence";
import type {ModuleId} from "../../store/appStore";

export const modules=["mind","library","typing","stacker","orbit","home"] as const;
export const spots=["dock","right","upperRight","upperLeft","left","lowerLeft",...modules] as const;
const key="void.hollow.habits.v1";
type Scores=Record<string,number>;
function score(raw:unknown,limit:number){
  return typeof raw==="number" && Number.isFinite(raw) ? Math.min(limit,Math.max(0,raw)) : 0;
}

export function createHabits(raw:unknown,save:(data:unknown)=>void){
  const data=raw as {usage?:Scores;seats?:Record<string,Scores>}|null;
  const usage:Scores={},pending:Scores={};
  for(const id of modules) usage[id]=score(data?.usage?.[id],120);
  const seats:Record<string,Scores>={};
  for(const id of modules){
    seats[id]={};
    for(const spot of spots){
      const n=score(data?.seats?.[id]?.[spot],6);
      if(n) seats[id][spot]=n;
    }
  }
  const persist=()=>save({usage,seats});
  function spend(page:ModuleId,seconds:number){
    if(page==="settings" || !Number.isFinite(seconds) || seconds<=0) return;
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
  function preferredSeat(page:ModuleId){
    const row=seats[page];
    if(!row) return;
    const best=spots.reduce((a,b)=>(row[b]??0)>(row[a]??0)?b:a);
    if(row[best]>=1.5) return best;
  }
  function places(page:ModuleId){
    const row=seats[page];
    if(!row) return;
    return {
      weight(spot:string){
        const local=Math.min(1,(row[spot]??0)/4);
        const familiar=page==="home" && spot===favorite() ? .8 : 0;
        return Math.min(1,familiar+local*(.7+.3*affinity(page)));
      },
      rest(spot:string){
        if(!spots.some(s=>s===spot)) return;
        for(const other of Object.keys(row)){
          row[other]*=.86;
          if(row[other]<.05) delete row[other];
        }
        row[spot]=Math.min(6,(row[spot]??0)+1);
        persist();
      },
    };
  }
  function clear(){
    for(const id of modules){
      usage[id]=pending[id]=0;
      for(const spot of Object.keys(seats[id])) delete seats[id][spot];
    }
    persist();
  }
  function summary(){
    const corners=modules.flatMap(id=>{
      const spot=preferredSeat(id);
      return spot ? [{id,spot}] : [];
    });
    return {favorite:favorite(),corners,hasData:modules.some(id=>usage[id] || pending[id] || Object.keys(seats[id]).length)};
  }
  return {spend,favorite,affinity,preferredSeat,places,clear,summary};
}

export const habits=createHabits(readStoredJson(key,null),data=>writeStoredJson(key,data));
