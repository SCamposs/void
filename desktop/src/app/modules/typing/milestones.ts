import type { TypingWordTrace } from "./engine";

export function isRecord(wpm:number,best:number,priorRuns:number){
  return priorRuns>0 && wpm>best;
}

type Word=Pick<TypingWordTrace,"isCorrectWord"|"corrections"|"startedAtMs"|"submittedAtMs"|"correctCharacters">;
export function fastAndClean(traces:Word[]){
  const words=traces.slice(-5);
  if(words.length<5 || words.some(w=>!w.isCorrectWord || w.corrections>0)) return false;
  const ms=words[4].submittedAtMs-words[0].startedAtMs;
  const chars=words.reduce((n,w)=>n+w.correctCharacters+1,0);
  return ms>0 && chars>=20 && chars*12000/ms>=90;
}
