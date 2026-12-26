import {welcomePose} from "../app/modules/hollow/welcome";
import {expect,it} from "vitest";
import {createBond} from "../app/modules/hollow/bond";

const now=1_800_000_000_000,minute=60000;

it("remembers shared greetings across restarts without rewarding repeated clicks",()=>{
  let saved:unknown;
  const b=createBond(null,value=>saved=value);
  b.greet(false,now);
  for(let i=0;i<20;i++) b.greet(true,now+minute);
  expect(b.familiarity()).toBe("new");
  const next=createBond(saved,()=>{});
  next.greet(true,now+4*minute);
  expect(next.familiarity()).toBe("new");
  next.greet(true,now+5*minute);
  expect(next.familiarity()).toBe("familiar");
  for(let i=2;i<=6;i++) next.greet(false,now+i*5*minute);
  expect(next.familiarity()).toBe("close");
});

it("does not trust invalid imported scores or retain arbitrary content",()=>{
  let saved:unknown;
  const b=createBond({warmth:"99",contact:Infinity,text:"ignored"},value=>saved=value);
  expect(b.familiarity()).toBe("new");
  b.greet(false,now);
  expect(saved).toMatchObject({warmth:1,contact:now/minute});
  expect(saved).not.toHaveProperty("text");
});

it("distinguishes short switches, longer returns and a fresh launch",()=>{
  let saved:unknown;
  const b=createBond(null,v=>saved=v);
  b.present(now);
  expect(b.take(now)).toBeUndefined();
  b.leave(now+minute);
  b.present(now+10*minute);
  expect(b.take(now+10*minute)).toBeUndefined();
  for(const [gap,expected] of [[10,"break"],[120,"hours"],[1440,"days"]] as const){
    const next=createBond(saved,()=>{});
    const time=now+(10+gap)*minute;
    next.present(time);
    next.present(time);
    expect(next.take(time)?.absence).toBe(expected);
    expect(next.take(time)).toBeUndefined();
  }
});

it("drops expired or interrupted greetings and handles clock rollback",()=>{
  const b=createBond({seen:now/minute},()=>{});
  b.present(now-minute);
  expect(b.take(now)).toBeUndefined();
  b.present(now+20*minute);
  expect(b.take(now+20*minute+16000)).toBeUndefined();
  b.present(now+60*minute);
  b.leave(now+60*minute);
  expect(b.take(now+60*minute)).toBeUndefined();
});

it("keeps a quiet first meeting and reserves double hops for close returns",()=>{
  const hops=(level:"new"|"close",absence:"break"|"hours"|"days")=>{
    const values=Array.from({length:321},(_,i)=>welcomePose({level,absence},i/100).hop);
    return values.filter((v,i)=>v>.1 && values[i-1]<=.1).length;
  };
  expect(hops("new","days")).toBe(0);
  expect(hops("close","break")).toBe(0);
  expect(hops("close","hours")).toBe(1);
  expect(hops("close","days")).toBe(2);
});

it("keeps familiarity through a pause but forgets all previous visits on reset",()=>{
  let saved:unknown;
  const b=createBond({warmth:8,seen:now/minute,contact:now/minute},value=>saved=value);
  b.present(now+30*minute);
  b.pause();
  b.present(now+1000*minute);
  expect(b.take(now+1000*minute)).toBeUndefined();
  expect(b.familiarity()).toBe("close");
  b.forget();
  expect(saved).toEqual({warmth:0,seen:0,contact:0});
  expect(b.familiarity()).toBe("new");
});
