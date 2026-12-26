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
