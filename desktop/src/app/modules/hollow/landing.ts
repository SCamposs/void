import type { Position } from "./follow";
import type { Ledge } from "./runtime.js";

type Frame={left:number;top:number;width:number;height:number;size:number;dock:number};
export type Seat=Position & {id:string};
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));

export function landing(hand:Position,frame:Frame,ledges:Ledge[],fixed:boolean):Seat {
  const {left,top,width,height,dock,size}=frame;
  const origin={x:left+dock,y:top+height,size,angle:0,mirror:1,id:"dock"};
  if(fixed || width<size*3 || height<size*3) return origin;
  const x=clamp(hand.x-left,size,width-size), y=clamp(hand.y-top,size,height-size);
  const options:Seat[]=[
    {...origin,id:"floor",x:left+x},
    {...origin,id:"ceiling",x:left+x,y:top,angle:Math.PI},
    {...origin,id:"left",x:left,y:top+y,angle:Math.PI/2},
    {...origin,id:"right",x:left+width,y:top+y,angle:-Math.PI/2},
    ...ledges.map(row=>({...origin,id:row.id,y:top+row.y,x:left+clamp(x,row.left,row.right)})),
  ];
  // Compare head centers so turning onto a wall keeps the head near the hand.
  const offset=.41*size;
  const distance=(s:Seat)=>Math.hypot(s.x+offset*Math.sin(s.angle)-hand.x,
    s.y-offset*Math.cos(s.angle)-hand.y+offset);
  return options.reduce((a,b)=>distance(a)<=distance(b)?a:b);
}
