import { describe, expect, it } from "vitest";
import { disposition, greetingDuration, greetingPose, type Mood } from "../app/modules/hollow/mood";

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
