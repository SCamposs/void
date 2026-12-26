import {expect,it} from "vitest";
import {createSpectator} from "../app/modules/hollow/spectator";

it("rolls only once and is less likely to watch when sleepy",()=>{
  const s=createSpectator(()=>.5);
  expect(s.tick(0,2,"sleepy",true)).toBe(0);
  expect(s.tick(3000,2,"curious",true)).toBe(0);
  s.reset();
  expect(s.tick(5000,2,"curious",true)).toBe(1);
  expect(s.tick(9000,4,"curious",true)).toBe(0);
  s.reset();
  expect(s.tick(10000,2,"curious",true)).toBe(0);
});

it("misses the moment in midair and never loops or replays a cancelled glance",()=>{
  const s=createSpectator(()=>0);
  expect(s.tick(0,1,"calm",false)).toBe(0);
  expect(s.tick(3000,2,"calm",true)).toBe(0);
  s.reset();
  expect(s.tick(62000,1,"calm",true)).toBe(1);
  s.cancel();
  expect(s.tick(63000,.1,"calm",true)).toBe(0);
});
