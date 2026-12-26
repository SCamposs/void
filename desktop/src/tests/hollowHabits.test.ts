import {expect,it} from "vitest";
import {createHabits} from "../app/modules/hollow/habits";
import {Wander,perimeter} from "../app/modules/hollow/runtime.js";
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

it("remembers completed rests separately and lets a new favorite emerge",()=>{
  let saved:unknown;
  const h=createHabits(null,data=>saved=structuredClone(data));
  const places=h.places("typing")!;
  places.rest("right");
  expect(h.preferredSeat("typing")).toBeUndefined();
  places.rest("right");
  expect(createHabits(saved,()=>{}).preferredSeat("typing")).toBe("right");
  expect(h.preferredSeat("orbit")).toBeUndefined();
  for(let i=0;i<3;i++) places.rest("left");
  expect(h.preferredSeat("typing")).toBe("left");
  expect(places.weight("left")).toBeGreaterThan(places.weight("right"));
});

it("favors the familiar divider but can still explore elsewhere",()=>{
  const h=createHabits(null,()=>{});
  const route=perimeter(800,500,600,36,[{id:"home-2",destination:"typing",left:260,right:400,y:300}]);
  function visit(roll:number){
    const agent=Wander.create(()=>roll,route,h.places("home"));
    for(let i=0;i<46;i++) agent.tick(.1);
    return agent.view();
  }
  expect(visit(.23).point.label).toBe("edge");
  h.spend("typing",90);
  expect(visit(.23).phase).toBe("idle");
  expect(visit(.23).point.label).toBe("home-2");
  expect(h.preferredSeat("home")).toBe("typing");
  expect(visit(.01).point.label).toBe("edge");
});

it("clears partial usage, saved seats and existing route weights",()=>{
  let saved:unknown;
  const h=createHabits(null,data=>saved=structuredClone(data));
  const places=h.places("home")!;
  h.spend("typing",39);
  places.rest("typing");
  places.rest("typing");
  expect(h.summary().corners).toEqual([{id:"home",spot:"typing"}]);
  h.clear();
  expect(places.weight("typing")).toBe(0);
  expect(createHabits(saved,()=>{}).summary().hasData).toBe(false);
  h.spend("typing",21);
  expect(h.favorite()).toBeUndefined();
});
