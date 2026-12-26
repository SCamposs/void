import {expect,it} from "vitest";
import {createHabits} from "../app/modules/hollow/habits";
import {createSpectator} from "../app/modules/hollow/spectator";

it("combines short visits, ignores settings and persists aggregate preferences",()=>{
  let saved:unknown;
  const h=createHabits(null,data=>saved=structuredClone(data));
  h.spend("settings",900);
  h.spend("typing",15);
  expect(h.favorite()).toBeUndefined();
  h.spend("typing",15);
  expect(createHabits(saved,()=>{}).favorite()).toBe("typing");
  h.spend("stacker",90);
  expect(h.favorite()).toBe("stacker");
  expect(h.affinity("typing")).toBeLessThan(h.affinity("stacker"));
});

it("forgets old habits and filters malformed backups",()=>{
  const h=createHabits({usage:{typing:Infinity,orbit:-1,other:100}},()=>{});
  expect(h.favorite()).toBeUndefined();
  h.spend("typing",1600);
  h.spend("mind",900);
  expect(h.favorite()).toBe("mind");
});

it("makes watching more likely without forcing it",()=>{
  const look=(roll:number,affinity:number)=>createSpectator(()=>roll).tick(1,1.5,"calm",true,false,false,affinity);
  expect(look(.38,0)).toBe(0);
  expect(look(.38,1)).toBeGreaterThan(0);
  expect(look(.95,1)).toBe(0);
});
