import {expect,it} from "vitest";
import {watchDirection} from "../app/modules/hollow/outcome";
import {followTarget,targetCenter} from "../app/modules/hollow/tracking";

const stage={left:100,top:50,width:200,height:400};
const block=(left:number,top:number)=>({left,top,width:20,height:20});

it("tracks the visible mass of a falling piece including asymmetric rotations",()=>{
  const piece=[block(100,50),block(100,70),block(100,90),block(120,90)];
  expect(targetCenter(stage,piece)).toEqual({x:115,y:85});
  expect(targetCenter(stage,piece.map(p=>block(p.left+60,p.top+220)))).toEqual({x:175,y:305});
});

it("ignores hidden cells and returns to the stage when nothing is visible",()=>{
  expect(targetCenter(stage,[block(100,20),block(120,50)])).toEqual({x:130,y:60});
  expect(targetCenter(stage,[])).toEqual({x:200,y:250});
});

it("centers variable width words and follows a line wrap",()=>{
  const line={left:100,top:90,width:780,height:120};
  const word=(left:number,top:number,width:number)=>({left,top,width,height:30});
  expect(targetCenter(line,[word(650,90,130)])).toEqual({x:715,y:105});
  expect(targetCenter(line,[word(100,120,28)])).toEqual({x:114,y:135});
});

it("eyes lead the head without overshoot and the response is independent of frame rate",()=>{
  const a={x:850,y:310},b={x:250,y:355};
  const eyes=followTarget(a,b,.1,.055);
  const head=followTarget(a,b,.1,.15);
  expect(eyes.x).toBeLessThan(head.x);
  expect(eyes.x).toBeGreaterThan(b.x);
  expect(eyes.y).toBeGreaterThan(head.y);
  const half=followTarget(a,b,.05,.055);
  expect(followTarget(half,b,.05,.055).x).toBeCloseTo(eyes.x);
});

it("a falling piece moves down on screen on every wall and in either direction",()=>{
  for(const angle of [0,-Math.PI/2,-Math.PI,-3*Math.PI/2]){
    for(const mirror of [-1,1]){
      const screenY=(y:number)=>{
        const d=watchDirection(300,y,angle,mirror);
        return mirror*d.x*Math.sin(angle)+d.y*Math.cos(angle);
      };
      expect(screenY(140)).toBeGreaterThan(screenY(-180));
    }
  }
});
