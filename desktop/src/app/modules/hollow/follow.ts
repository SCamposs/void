// Global CSS coordinates keep the foot/seat anchor independent of the module.
export type Position = { x:number; y:number; size:number; angle:number; mirror:number; vx?:number; vy?:number; air?:number };
export type Destination = Pick<Position,"x"|"y"|"size">;

export function follow(from:Position, to:Destination) {
  const dx=to.x-from.x, dy=to.y-from.y;
  const distance=Math.hypot(dx,dy);
  const duration=Math.min(1.24,.58+distance/1440);
  const vx=from.vx ?? 0, vy=from.vy ?? 0;
  const lift=Math.min(86,18+distance*.09,Math.max(0,Math.min(from.y,to.y)-from.size));
  const rotation=Math.atan2(Math.sin(from.angle),Math.cos(from.angle));
  return {
    to, duration,
    at(elapsed:number):Position {
      const u=Math.min(1,elapsed/duration);
      const p=u*u*(3-2*u);
      // Carry incoming momentum briefly. Both the offset and its derivative
      // vanish on arrival, including when navigation changes again in flight.
      const drift=elapsed*(1-u)**6, decay=(1-u)**5*(1-7*u);
      const rate=6*u*(1-u)/duration;
      const airborne=Math.sin(Math.PI*u);
      return {
        x:from.x+dx*p+vx*drift,
        y:from.y+dy*p-lift*4*p*(1-p)+vy*drift,
        vx:dx*rate+vx*decay,
        vy:(dy-4*lift*(1-2*p))*rate+vy*decay,
        air:Math.min(1,airborne+(from.air ?? 0)*(1-u)**5),
        size:Math.round(from.size+(to.size-from.size)*p),
        angle:rotation*(1-p),
        mirror:Math.abs(vx*decay)>Math.abs(dx*rate) ? from.mirror : dx<0 ? -1 : 1,
      };
    },
  };
}
