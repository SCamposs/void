export type Pose = "idle" | "listen" | "think" | "reply" | "sleep" | "drowsy";
type Motion = {
  watch?:{x:number;y:number;headX:number;headY:number;lean:number}; satellite:number; swing:number; lift:number; wake:number; gesture:number; angle:number; blink:number; arc:number; curiosity?:number;
  walk?:{stride:number; bob:number; air:number; turn:number; focus:number; seat:number; gaze:number; lean:number};
};
export const Hollow: {
  pointer(): {
    glance(pose: Motion, x: number, y: number, angle: number, mirror: number, size: number, dt: number): void;
    dispose(): void;
  };
  weights(name: Pose): number[];
  blend(from: number[], to: number[], t: number): number[];
  motion(time: number, weights: number[], still?: boolean, wake?: number): Motion;
  draw(context: CanvasRenderingContext2D, size: number, pose: Motion, tone?: "mood" | "violet"): number;
};
interface Network { readonly stops: number[] }
export type Ledge = { left: number; right: number; y: number; id: string; destination?:string; column?: number; launch?: boolean };
export function perimeter(width: number, height: number, dock: number, size: number, ledges?: Ledge[]): Network;
export const Wander: {
  create(random: () => number, network: Network, habits?:{weight(spot:string):number;rest(spot:string):void}): {
    listen(active:boolean):void;
    tick(dt: number): void;
    view(): {
      point: { x: number; y: number; angle: number; label: string; opacity?: number };
      pose: Motion;
      mirror: number;
      phase: string;
      curiosity: number;
      fatigue: number;
    };
  };
};
