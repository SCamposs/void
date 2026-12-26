import {expect,it} from "vitest";
import {petPose,stroke} from "../app/modules/hollow/pet";

it("follows the tangent along either wall and mirrors on the ceiling",()=>{
  expect(stroke(0,8,Math.PI/2,1,32)).toBeCloseTo(stroke(8,0,0,1,32));
  expect(stroke(0,8,-Math.PI/2,1,32)).toBeLessThan(0);
  expect(stroke(8,0,Math.PI,-1,32)).toBeGreaterThan(0);
  expect(stroke(500,0,0,1,32)).toBe(1);
});
it("keeps a single pose in reduced motion",()=>{
  expect(petPose("playful",1,1,true,-1)).toEqual(petPose("playful",4,.2,true,1));
});
