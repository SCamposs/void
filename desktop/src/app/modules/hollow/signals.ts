import type { ModuleId } from "../../store/appStore";

export const spectatorModules:ReadonlySet<ModuleId>=new Set<ModuleId>(["typing","stacker","orbit"]);
export type Outcome="record"|"clear"|"game-over";
export type Signal=Outcome|"impressed";
export const hollowSignal="void:hollow-signal";

export function reportSignal(source:ModuleId,signal:Signal){
  window.dispatchEvent(new CustomEvent(hollowSignal,{detail:{source,signal}}));
}

export function observeSignals(page:ModuleId,handle:(signal:Signal)=>void,signal:AbortSignal){
  window.addEventListener(hollowSignal,e=>{
    const detail=(e as CustomEvent<{source:ModuleId;signal:Signal}>).detail;
    if(detail?.source===page) handle(detail.signal);
  },{signal});
}
