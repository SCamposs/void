import { describe, expect, it } from "vitest";
import {createInitiative,invitePose,invitationLength} from "../app/modules/hollow/initiative";

describe("Hollow invitations",()=>{
  it("waits for safe footing and keeps the initial mood",()=>{
    const plan=createInitiative(()=>0);
    expect(plan.tick(20,"curious",true,false)).toBeUndefined();
    expect(plan.tick(.1,"curious",true,true)?.mood).toBe("curious");
    expect(plan.tick(.5,"calm",true,true)?.mood).toBe("curious");
    expect(plan.tick(invitationLength,"calm",true,true)).toBeUndefined();
  });
  it("uses distinct movements while preserving the resting anchor",()=>{
    const gestures=(["calm","curious","playful","sleepy"] as const).map(mood=>{
      expect(invitePose(mood,0).hop).toBe(0);
      expect(invitePose(mood,invitationLength).hop).toBeCloseTo(0);
      return invitePose(mood,.5).pose.angle;
    });
    expect(new Set(gestures).size).toBe(4);
  });
});

it("accepts the original mood once and never repeats a missed invitation immediately",()=>{
  const plan=createInitiative(()=>0);
  plan.tick(18,"playful",true,true);
  expect(plan.accept()).toBe("playful");
  expect(plan.accept()).toBeUndefined();
  expect(plan.tick(89,"sleepy",true,true)).toBeUndefined();
  expect(plan.tick(1,"sleepy",true,true)?.mood).toBe("sleepy");
  plan.tick(5,"calm",true,true);
  expect(plan.accept()).toBeUndefined();
  expect(plan.tick(30,"calm",true,true)).toBeUndefined();
});

it("pauses the countdown while busy and waits longer after a missed invitation",()=>{
  const plan=createInitiative(()=>0);
  plan.tick(600,"curious",false,true);
  expect(plan.tick(17,"curious",true,true)).toBeUndefined();
  expect(plan.tick(1,"curious",true,true)).toBeDefined();
  plan.tick(invitationLength,"curious",true,true);
  expect(plan.tick(179,"curious",true,true)).toBeUndefined();
  expect(plan.tick(1,"curious",true,true)).toBeDefined();
  expect(plan.tick(.01,"curious",false,true)).toBeUndefined();
  expect(plan.accept()).toBeUndefined();
});
