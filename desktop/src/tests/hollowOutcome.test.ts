import {Hollow} from "../app/modules/hollow/runtime.js";
import {expect,it} from "vitest";
import {outcomePose,watchDirection,watchPose} from "../app/modules/hollow/outcome";
import {isRecord,fastAndClean} from "../app/modules/typing/milestones";
import {stackerOutcome,scoringRun} from "../app/modules/stacker/milestones";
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

it("notices a sustained clean burst and rejects corrected or slow input",()=>{
  const words=Array.from({length:5},(_,i)=>({startedAtMs:i*700,submittedAtMs:i*700+700,correctCharacters:5,isCorrectWord:true,corrections:0}));
  expect(fastAndClean(words)).toBe(true);
  expect(fastAndClean(words.slice(1))).toBe(false);
  words[1].corrections=1;
  expect(fastAndClean(words)).toBe(false);
  words[1].corrections=0;
  words[4].submittedAtMs=5000;
  expect(fastAndClean(words)).toBe(false);
});

it("requires a chain and rate limits surprise",()=>{
  expect(scoringRun(1,2000)).toBe(false);
  expect(scoringRun(2,1200)).toBe(true);
  expect(scoringRun(4,700)).toBe(true);
  const s=createSpectator(()=>.99);
  s.notice(10);
  expect(s.impressed).toBe(true);
  s.tick(4000,4,"calm",true);
  s.notice(5000);
  expect(s.impressed).toBe(false);
});

it("allows another quiet look at Orbit after a minute",()=>{
  const s=createSpectator(()=>0);
  s.tick(0,4,"calm",true,false,true);
  expect(s.tick(30000,1,"calm",true,false,true)).toBe(0);
  expect(s.tick(61000,1,"calm",true,false,true)).toBe(1);
});

it("looks screen-right under all four gravities in either walking direction",()=>{
  for(const [turn,x,y] of [[0,1,0],[1,0,1],[2,-1,0],[3,0,-1]]){
    for(const mirror of [-1,1]){
      const d=watchDirection(100,0,-turn*Math.PI/2,mirror);
      expect(d.x*mirror).toBeCloseTo(x);
      expect(d.y).toBeCloseTo(y);
    }
  }
  const pose=outcomePose("record",0)!.pose;
  watchPose(pose,1,0,.4,false);
  expect(pose.watch!.x).toBeGreaterThan(pose.watch!.headX);
  expect(pose.watch!.headX).toBeGreaterThan(pose.watch!.lean);
});

it("keeps both eyes visible over the seated arm at 32px",()=>{
  for(const [x,y] of [[0,1],[0,-1],[1,0],[-1,0]]){
    const pixels=new Map<number,string>();
    const ctx={
      canvas:{width:0,height:0},fillStyle:"",
      clearRect(){pixels.clear();},
      fillRect(i:number,j:number){pixels.set(j*36+i,this.fillStyle);},
    };
    const pose=Hollow.motion(0,Hollow.weights("idle"),true);
    watchPose(pose,x,y,1,false);
    Hollow.draw(ctx as unknown as CanvasRenderingContext2D,32,pose,"mood");
    const eyes=[...pixels].filter(([pos,color])=>pos>=12*36 && color.toLowerCase()==="#f3f7fc");
    expect(eyes.length).toBeGreaterThanOrEqual(5);
  }
});
