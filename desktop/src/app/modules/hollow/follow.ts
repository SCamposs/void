// Global CSS coordinates keep the foot/seat anchor independent of the module.
export type Position = { x:number; y:number; size:number; angle:number; mirror:number };
export type Destination = Pick<Position,"x"|"y"|"size">;

export function follow(from:Position, to:Destination) {
  const dx=to.x-from.x, dy=to.y-from.y;
  const distance=Math.hypot(dx,dy);
  const duration=Math.min(1.12,.48+distance/1550);
  const lift=Math.min(86,18+distance*.09,Math.max(0,Math.min(from.y,to.y)-from.size));
  const rotation=Math.atan2(Math.sin(from.angle),Math.cos(from.angle));
  return {
    to, duration,
    at(elapsed:number):Position {
      const u=Math.min(1,elapsed/duration);
      const p=u*u*(3-2*u);
      return {
        x:from.x+dx*p,
        y:from.y+dy*p-lift*4*p*(1-p),
        size:Math.round(from.size+(to.size-from.size)*p),
        angle:rotation*(1-p),
        mirror:dx<0 ? -1 : 1,
      };
    },
  };
}
