import {expect,it} from "vitest";
import {isRecord,outcomePose,stackerOutcome} from "../app/modules/hollow/outcome";
import {createSpectator} from "../app/modules/hollow/spectator";

it("requires a previous comparable result and a strict improvement",()=>{
  expect(isRecord(20,0,0)).toBe(false);
  expect(isRecord(20,20,1)).toBe(false);
  expect(isRecord(19,20,1)).toBe(false);
  expect(isRecord(21,20,1)).toBe(true);
  expect(outcomePose("record",.45)?.hop).toBeGreaterThan(5);
  expect(outcomePose("record",2)).toBeUndefined();
});

it("can notice the last seconds and never rerolls each frame",()=>{
  const s=createSpectator(()=>0);
  s.tick(0,6,"calm",true);
  expect(s.tick(13000,1,"calm",true,true)).toBe(1);
  s.cancel();
  expect(s.tick(14000,1,"calm",true,true)).toBe(0);
});

it("distinguishes sprint victory from topping out even at 40 endless lines",()=>{
  expect(stackerOutcome("sprint",39)).toBe("game-over");
  expect(stackerOutcome("endless",40)).toBe("game-over");
  expect(stackerOutcome("sprint",41)).toBe("clear");
  expect(outcomePose("clear",.41)?.hop).toBeGreaterThan(6);
  expect(outcomePose("clear",1.24)?.hop).toBeGreaterThan(3);
  expect(outcomePose("game-over",.8)?.hop).toBe(0);
  expect(outcomePose("game-over",.8)?.pose.lift).toBeLessThan(0);
});
