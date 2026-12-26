import { describe, expect, it } from "vitest";
import { createTemperament, carriedPose, settledPose, disposition, greetingDuration, greetingPose, type Mood } from "../app/modules/hollow/mood";

const moods:Mood[]=["calm","curious","playful","sleepy"];

describe("Hollow mood",()=>{
  it("uses curiosity, activity and fatigue, with sleep first",()=>{
    expect(disposition("idle",.95,0)).toBe("calm");
    expect(disposition("look",.3,0)).toBe("curious");
    expect(disposition("walk",.95,.1)).toBe("playful");
    expect(disposition("walk",.95,.9)).toBe("sleepy");
    expect(disposition("sleep",.95,0)).toBe("sleepy");
  });
  it("gives each greeting a different pose, even without motion",()=>{
    const poses=moods.map(mood=>{
      const a=greetingPose(mood,.1,true);
      expect(a).toEqual(greetingPose(mood,greetingDuration(mood),true));
      return [a.angle,a.swing,a.lift,a.gesture].join(",");
    });
    expect(new Set(poses).size).toBe(4);
  });
});

it("keeps gestures distinct in hand and still when reduced",()=>{
  const poses=moods.map(mood=>{
    expect(carriedPose(mood,0,.25,true)).toEqual(carriedPose(mood,3,-.25,true));
    expect(settledPose(mood,0,true)).toEqual(settledPose(mood,3,true));
    return carriedPose(mood,.5,0,false).walk?.gaze;
  });
  expect(new Set(poses).size).toBe(4);
  expect(settledPose("sleepy",4,false).curiosity).toBe(0);
});

it("builds interest, eases back to calm and prioritizes sleep",()=>{
  const memory=createTemperament();
  expect(memory.contact("calm")).toBe("calm");
  memory.tick(3);
  expect(memory.contact("calm")).toBe("curious");
  memory.tick(2);
  expect(memory.current("calm")).toBe("playful");
  memory.tick(9);
  expect(memory.current("calm")).toBe("curious");
  memory.tick(8);
  expect(memory.current("calm")).toBe("calm");
  memory.contact("calm");
  memory.contact("calm");
  expect(memory.contact("sleepy")).toBe("sleepy");
  expect(memory.current("calm")).toBe("curious");
  expect(createTemperament().current("calm")).toBe("calm");
});
