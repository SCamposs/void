export function stackerOutcome(mode:string,lines:number){
  return mode==="sprint" && lines>=40 ? "clear" : "game-over";
}

export function scoringRun(combo:number,points:number){
  return combo>=4 || (combo>=2 && points>=1200);
}
