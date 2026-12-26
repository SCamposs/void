import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ModuleId } from "../../store/appStore";
import { useMindStore } from "../mind/store";
import { useHollow, type Tone } from "./preferences";
import { Hollow, Wander, perimeter, type Pose } from "./runtime.js";
import { dividers, surfaces } from "./dividers";
import { follow, type Position } from "./follow";
import { landing } from "./landing";
import { createTemperament } from "./mood";
import { createInitiative, invitePose } from "./initiative";
import { outcomePose, watchDirection, watchPose } from "./outcome";
import { observeSignals, spectatorModules, type Outcome } from "./signals";
import { welcomeDuration,welcomePose } from "./welcome";
import { bond,type Reunion } from "./bond";
import { habits } from "./habits";
import { createTracker } from "./tracking";
import { createSpectator } from "./spectator";
import { interaction } from "./interaction";
import "./hollow.css";

type Route = "main" | "mind" | "side" | "fixed";
type Activity = "idle" | "think" | "reply" | "stopped" | "error";
type Bounds = { left: number; top: number; width: number; height: number; dock: number; size: number };

function useMedia(query: string) {
  const [matches,set] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => set(media.matches);
    media.addEventListener("change",update);
    return () => media.removeEventListener("change",update);
  }, [query]);
  return matches;
}

export function HollowCompanion({page,covered}: {page: ModuleId; covered: boolean}) {
  const {scope,tone,invitations,bonding} = useHollow();
  const [initiative]=useState(createInitiative);
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const compact = useMedia("(max-width: 900px), (max-height: 660px)");
  const ready = useMindStore(s=>s.onboardingComplete);
  const activity = useMindStore((s): Activity => {
    if (page!=="mind") return "idle";
    if (s.generation) return s.runtimeState==="generating" ? "reply" : "think";
    return s.runtimeState==="error" || s.runtimeState==="stopped" ? s.runtimeState : "idle";
  });
  const remember=bonding && scope!=="off";
  useEffect(()=>{
    if(!remember){bond.pause();return;}
    let focused=false;
    function presence(){
      const visible=!document.hidden && document.hasFocus();
      if(visible) bond.present();
      else if(focused) bond.leave();
      focused=visible;
    }
    function away(){
      if(focused) bond.leave();
      focused=false;
    }
    presence();
    const timer=window.setInterval(presence,30000);
    window.addEventListener("focus",presence);
    window.addEventListener("blur",away);
    window.addEventListener("pagehide",away);
    document.addEventListener("visibilitychange",presence);
    return ()=>{
      window.clearInterval(timer);
      window.removeEventListener("focus",presence);
      window.removeEventListener("blur",away);
      window.removeEventListener("pagehide",away);
      document.removeEventListener("visibilitychange",presence);
    };
  },[remember]);
  if (scope==="off" || (scope==="mind" && page!=="mind")) return null;
  const composer = ready && page==="mind";
  const side = spectatorModules.has(page);
  const route: Route = reduced || scope==="fixed" ? "fixed" : compact ? (composer ? "fixed" : "side") :
    composer ? "mind" : side ? "side" : "main";
  return <Companion initiative={initiative} invitations={invitations} followEnabled={scope==="all" && !reduced} {...{page,route,composer,tone,covered,reduced,activity}} />;
}

// Use the actual edges of the shell. No collision or layout reads during ordinary animation.
function locate(root: Element, route: Route, composer: boolean, page:ModuleId): Bounds | null {
  const main = root.querySelector(".void-main")!;
  if (main.querySelector(".module-loading")) return null;
  const bar = root.querySelector(".titlebar-drag-space")!.getBoundingClientRect();
  const fallback = {left:bar.left,top:bar.top,width:bar.width,height:bar.height,dock:bar.width*.72,size:40};
  if (composer) {
    const box = main.querySelector(".mind-composer")?.getBoundingClientRect();
    const panel = main.querySelector(".mind-conversation")?.getBoundingClientRect();
    if (!box || !panel) return null;
    if (box.top-panel.top<48 || box.bottom>main.getBoundingClientRect().bottom+1) return fallback;
    return {left:panel.left+4,top:panel.top+2,width:panel.width-8,height:box.top-panel.top-2,
      dock:box.right-panel.left-76,size:48};
  }
  if (route==="main") {
    const area = main.getBoundingClientRect();
    return {left:area.left+2,top:area.top+2,width:area.width-4,height:area.height-12,
      dock:area.width*(page==="library" ? .43 : page==="settings" ? .60 : page==="mind" ? .68 : .75),size:36};
  }
  if (route==="side") {
    const nav = root.querySelector(".void-sidebar nav")!.getBoundingClientRect();
    const bottom = root.querySelector(".sidebar-search")!.getBoundingClientRect().top-11;
    if (bottom-nav.bottom>=116 && nav.width>=128)
      return {left:nav.left,top:nav.bottom+8,width:nav.width,height:bottom-nav.bottom-8,
        dock:nav.width*(page==="typing" ? .43 : page==="stacker" ? .69 : .56),size:32};
  }
  return fallback;
}

function Companion({initiative,invitations,followEnabled,page,route,composer,tone,covered,reduced,activity}: {
  initiative:ReturnType<typeof createInitiative>; invitations:boolean; followEnabled:boolean; page:ModuleId; route:Route; composer:boolean; tone:Tone; covered:boolean; reduced:boolean; activity:Activity;
}) {
  const ref=useRef<HTMLCanvasElement>(null);
  const learning=useHollow(s=>s.learning);
  const bonding=useHollow(s=>s.bonding);
  const [spectator]=useState(createSpectator);
  const [memory]=useState(createTemperament);
  const hit=useRef<HTMLButtonElement>(null);
  const lastDraw=useRef<(Position & {page:ModuleId; travelling:boolean}) | null>(null);
  const event=useRef(activity);
  useEffect(()=>{ event.current=activity; },[activity]);
  useLayoutEffect(()=>{
    const canvas=ref.current!;
    const ctx=canvas.getContext("2d");
    if (!ctx || covered) return;
    const target=hit.current!;

    const previousDraw=lastDraw.current;
    let departure=followEnabled && previousDraw && (previousDraw.page!==page || previousDraw.travelling) ? previousDraw : null;
    let started=0;
    let journey:ReturnType<typeof follow>|undefined;
    const pointer = route === "fixed" ? undefined : Hollow.pointer();
    const root=canvas.closest(".void-app")!;
    let bounds:Bounds|null=null, agent:ReturnType<typeof Wander.create>|undefined;
    let frame=0, last=0, clock=0, quiet=0, writing=0, reaction=0, previous=event.current;
    let silence=0, activeFor=90;
    const places=learning ? habits.places(page) : undefined;
    const preferences=places && {...places,rest:(spot:string)=>{
      if(activeFor>0) places.rest(spot);
    }};
    const tracker=createTracker();
    let stage:DOMRect|undefined, watching=false;
    let closing=false;
    let arriving:{reunion:Reunion;until:number}|undefined;
    let welcome:{reunion:Reunion;time:number}|undefined;
    let outcome:{result:Outcome;time:number}|undefined;
    function dismiss(){
      tracker.release();
      outcome=undefined;
      watching=false;
      spectator.cancel();
    }
    const actions=interaction(target,reduced,memory,carrying=>{
      dismiss();
      arriving=undefined;
      const invited=welcome ? "calm" : initiative.accept();
      welcome=undefined;
      if(bonding && (!carrying || invited)) bond.greet(!!invited);
      if(!roaming) quiet=0;
      if(agent && ["sleep","drowsy"].includes(agent.view().phase)){
        agent.listen(true);
        agent.listen(false);
      }
      return invited;
    },()=>bonding ? bond.familiarity() : "new");
    const attention=new AbortController();
    observeSignals(page,result=>{
      if(!stage || hidden || outcome || document.hidden || !document.hasFocus()) return;
      if(result==="impressed"){
        if(!departure && !actions.pressing) spectator.notice(performance.now());
      } else if(watching && (canvas.dataset.state==="watch" || canvas.dataset.state==="impressed")){
        outcome={result,time:0};
        spectator.cancel();
      }
    },attention.signal);
    function interrupt(e?:Event){
      if(e && e.type!=="scroll") activeFor=90;
      if(e?.target===target) return;
      if(e && e.type!=="scroll"){
        arriving=welcome=undefined;
        bond.take();
      }
      silence=0;
      initiative.stop();
    }
    for(const name of ["pointerdown","keydown","input","scroll","wheel"]){
      document.addEventListener(name,interrupt,{capture:true,passive:true,signal:attention.signal});
    }
    let dirty=true, roaming=false, recall=-1, returned=-1, hidden=false;
    let pose:Pose="idle", weights=Hollow.weights(pose), origin=weights, changed=0;
    const invalidate=()=>{dirty=true;};
    const resize=new ResizeObserver(invalidate);
    const observer=new MutationObserver(invalidate);
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["inert","open","data-hollow-watch"]});
    let ledges: ReturnType<typeof dividers> = [];
    let riding: {id:string;y:number}|undefined;
    function retire(){
      interrupt();
      if(roaming) returned=clock;
      riding=agent=undefined;
      roaming=false;
      recall=-1;
      quiet=0;
    }
    let observed:Element[]=[];
    function measure(){
      dirty=false;
      const items=Array.from(root.querySelectorAll(".home-destination span,.library-header > div,[data-hollow-panel] button,.void-main,.void-sidebar,.mind-composer,.mind-conversation,.titlebar-drag-space,.sidebar-search,"+surfaces));
      if(items.length!==observed.length || items.some((item,i)=>item!==observed[i])){
        resize.disconnect();
        items.forEach(el=>resize.observe(el));
        observed=items;
      }
      hidden=Boolean(document.querySelector('[role="dialog"],[role="alertdialog"],[role="listbox"],.void-dialog-backdrop,:fullscreen'));
      const box=locate(root,route,composer,page);
      const field=route==="side" && invitations && box?.size===32 ?
        root.querySelector("[data-hollow-watch]") : null;
      tracker.measure(field);
      stage=field?.getBoundingClientRect();
      closing=field?.getAttribute("data-hollow-watch")==="closing";
      if(!stage) spectator.reset();
      if(hidden || box?.size!==32 || (outcome && stage)) dismiss();
      const next = box && route==="main" ? dividers(root,box) : [];
      const changed = JSON.stringify(next)!==JSON.stringify(ledges);
      if(changed || box?.left!==bounds?.left || box?.top!==bounds?.top || box?.height!==bounds?.height || box?.width!==bounds?.width) actions.layoutChanged();
      if(!box || !bounds || box.width!==bounds.width || box.height!==bounds.height || box.dock!==bounds.dock){
        retire();
      } else if(changed){
        const current=agent?.view().point;
        const row=next.find(item=>item.id===current?.label);
        const prior=ledges.find(item=>item.id===row?.id);
        // Keep the current resting place attached to a scrolling divider.
        // Discard the old route before travelling beyond this surface.
        if(row && prior && prior.left===row.left && prior.right===row.right){
          riding={id:row.id,y:row.y};
        } else retire();
      }
      ledges=next;
      bounds=box;
    }
    function paint(now:number){
      frame=requestAnimationFrame(paint);
      const geometryChanged=dirty;
      if(!dirty && last && now-last<(reduced?100:32)) return;
      const elapsed=last ? Math.min(1,(now-last)/1000) : 0;
      const seconds=last ? Math.min(.1,(now-last)/1000) : 0;
      const interacting=actions.update(seconds);
      const dt=interacting || watching || welcome || initiative.active ? 0 : seconds;
      last=now;
      if(dirty) measure();
      // Keep the last painted frame during a lazy module load.
      canvas.hidden=hidden || (!bounds && !lastDraw.current);
      if(departure && !hidden) canvas.style.opacity="1";
      if(hidden || !bounds){arriving=welcome=undefined;bond.take();initiative.stop();actions.cancel();target.hidden=true;return;}
      if(learning && !departure && route!=="fixed" && activeFor>0){
        habits.spend(page,Math.min(activeFor,elapsed));
        activeFor-=elapsed;
      }
      clock+=dt;
      quiet+=dt;
      const signal=event.current;
      if(signal!==previous){
        previous=signal;
        quiet=writing=0;
        reaction=signal==="error" || signal==="stopped" ? 1.4 : 0;
      }
      writing=Math.max(0,writing-dt);
      reaction=Math.max(0,reaction-dt);
      const busy=signal==="think" || signal==="reply";
      if(busy) quiet=0;
      const {left,top,width,height,dock,size}=bounds;
      if(departure){
        const target={x:left+dock,y:top+height,size};
        if(!journey || target.x!==journey.to.x || target.y!==journey.to.y || size!==journey.to.size){
          journey=follow(lastDraw.current ?? departure,target);
          started=clock;
        }
        quiet=0;
      }
      let opacity=1, surface="dock", curiosity=0, fatigue=0;
      let x=dock,y=height,angle=0,mirror=1;
      let motion: ReturnType<typeof Hollow.motion>;
      const canWalk=route!=="fixed" && width>=size*4 && height>=size*3 &&
        dock>size+.24*(width-size*2) && dock<width-size;
      const explore=canWalk && quiet>=(composer?8:4);
      if(roaming && !explore && recall<0) recall=clock;
      const fading=recall>=0 && clock-recall<.13;
      if(explore || fading){
        agent??=Wander.create(Math.random,perimeter(width,height,dock,size,ledges),preferences);
        roaming=true;
        if(!fading) agent.tick(dt);
        const view=agent.view();
        ({x,y,angle}=view.point);
        opacity=view.point.opacity ?? 1;
        surface=view.point.label;
        if(riding){
          if(surface!==riding.id){
            retire();
            target.hidden=canvas.hidden=true;
            return;
          }
          y=riding.y;
        }
        mirror=view.mirror;
        motion=view.pose;
        curiosity=view.curiosity;
        fatigue=view.fatigue;
        motion.curiosity=view.curiosity*(view.phase==="look" ? .48 : .12);
        canvas.dataset.state=view.phase;
      } else {
        if(roaming){
          returned=clock;
          recall=-1;
          roaming=false;
          agent=undefined;
        }
        const next:Pose=busy ? signal : writing || reaction ? "listen" :
          quiet>=60 ? "sleep" : quiet>=40 ? "drowsy" : "idle";
        if(next!==pose){
          origin=weights;
          pose=next;
          changed=clock;
        }
        const state=reaction ? signal : pose;
        if(reduced && !interacting && !geometryChanged && canvas.dataset.state===state && canvas.dataset.mood===actions.mood) return;
        canvas.dataset.state=state;
        weights=Hollow.blend(origin,Hollow.weights(pose),reduced?1:(clock-changed)/.42);
        motion=Hollow.motion(clock,weights,reduced);
        if(reaction && signal==="error") motion.angle=.22;
      }
      let location:Position={x:left+x,y:top+y,angle,mirror,size};
      if(journey && clock-started<journey.duration){
        location=journey.at(clock-started);
        surface="following";
        const u=(clock-started)/journey.duration;
        const air=location.air ?? 0;
        const landing=Math.sin(Math.PI*Math.max(0,(u-.77)/.23));
        motion.walk={
          stride:.18+.47*u, air, seat:1-Math.min(1,air*2.8), focus:1-air,
          gaze:Math.sin(Math.PI*Math.min(1,u*2))*.6, lean:air*.67,
          bob:1.5*landing, turn:0,
        };
        motion.angle+=.17*air;
        motion.arc-=.35*air;
        motion.curiosity=.48*air;
      } else {
        departure=null;
        journey=undefined;
        pointer?.glance(motion,location.x,location.y,angle,mirror,size,dt);
      }
      if(surface==="following"){
        // Bound the head, not the feet, while gravity unwinds off a wall.
        const radius=location.size*.41;
        const dx=Math.sin(location.angle)*location.size*.54;
        const dy=-Math.cos(location.angle)*location.size*.54;
        location.x=Math.max(radius-dx,Math.min(window.innerWidth-radius-dx,location.x));
        location.y=Math.max(radius-dy,Math.min(window.innerHeight-radius-dy,location.y));
      }
      if(!interacting) actions.observe(canvas.dataset.state ?? "idle",curiosity,fatigue);
      canvas.dataset.mood=actions.mood;
      if(!interacting && !busy && !reaction){
        const light=actions.mood==="playful" ? .36 : actions.mood==="curious" ? .16 : 0;
        motion.curiosity=Math.max(light,motion.curiosity ?? 0);
      }
      const state=canvas.dataset.state;
      const free=invitations && !reduced && !busy && !reaction && !writing && !departure &&
        !spectatorModules.has(page);
      const grounded=state==="idle" || state==="look" || state==="drowsy" ||
        (state==="walk" && !motion.walk?.air && !motion.walk?.gaze && (motion.walk?.turn ?? 0)<.001 && opacity===1);
      const reunion=bonding && bond.take();
      if(reunion && free && !interacting){
        initiative.stop();
        arriving={reunion,until:now+3500};
        if(agent && (state==="sleep" || state==="drowsy")){
          agent.listen(true);
          agent.listen(false);
        }
        if(!agent) quiet=0;
      }
      if(!free || (interacting && !actions.pressing)) arriving=welcome=undefined;
      if(arriving && now>arriving.until) arriving=undefined;
      if(arriving && grounded && state!=="drowsy" && !fading){
        welcome={reunion:arriving.reunion,time:0};
        arriving=undefined;
      }
      if(welcome && welcome.time>=welcomeDuration) welcome=undefined;
      silence=free && !interacting && !welcome && !arriving ? silence+seconds : 0;
      const available=silence>=8 && quiet>=8;
      const invitation=free && actions.pressing && initiative.active ? initiative.active :
        initiative.tick(seconds,actions.mood,available,grounded);
      if(welcome){
        const {pose:gesture,hop}=welcomePose(welcome.reunion,welcome.time);
        welcome.time+=seconds;
        motion=gesture;
        if(route!=="fixed"){
          location.x+=Math.sin(angle)*hop*size/32;
          location.y-=Math.cos(angle)*hop*size/32;
        }
        canvas.dataset.state="welcome";
      } else if(invitation){
        const {pose:gesture,hop}=invitePose(invitation.mood,invitation.time);
        motion=gesture;
        location.x+=Math.sin(angle)*hop*size/32;
        location.y-=Math.cos(angle)*hop*size/32;
        canvas.dataset.mood=invitation.mood;
        canvas.dataset.state=invitation.time<1.8 ? "invite" : invitation.time<3.92 ? "waiting" : "withdraw";
      }
      watching=false;
      if(stage && !departure && !interacting){
        const strength=spectator.tick(now,seconds,actions.mood,grounded && state!=="drowsy",closing,!closing && page!=="typing",learning ? habits.affinity(page) : 0);
        if(strength){
          watching=true;
          const {eyes,head}=tracker.aim(stage,seconds);
          const gaze=watchDirection(eyes.x-location.x,eyes.y-location.y,angle,mirror);
          const turn=watchDirection(head.x-location.x,head.y-location.y,angle,mirror);
          const lift=watchPose(motion,turn.x,turn.y,strength,spectator.impressed,gaze);
          location.x+=Math.sin(angle)*lift;
          location.y-=Math.cos(angle)*lift;
          canvas.dataset.state=spectator.impressed ? "impressed" : "watch";
        }
      }
      if(!watching) tracker.release();
      if(outcome){
        outcome.time+=seconds;
        const moment=outcomePose(outcome.result,outcome.time);
        if(moment && !interacting){
          watching=true;
          motion=moment.pose;
          location.x+=Math.sin(angle)*moment.hop*size/32;
          location.y-=Math.cos(angle)*moment.hop*size/32;
          canvas.dataset.state=moment.state;
        } else outcome=undefined;
      }
      const override=actions.override(location,p=>landing(p,bounds!,ledges,route==="fixed"));
      if(override){
        location=override.location;
        motion=override.motion;
        if(bonding && override.state==="wave" && !reduced){
          const level=bond.familiarity();
          if(level!=="new") motion.curiosity=Math.max(motion.curiosity??0,level==="close" ? .78 : .4);
        }
        canvas.dataset.state=override.state;
        surface=override.surface ?? (override.state==="wave" ? surface : override.state);
      }
      lastDraw.current={...location,page,travelling:surface==="following"};
      const anchor=Hollow.draw(ctx!,location.size,motion,tone);
      canvas.dataset.surface=surface;
      canvas.style.opacity=String(opacity*(fading ? 1-(clock-recall)/.13 : Math.min(1,(clock-returned)/.16)));
      actions.position(location,anchor,Number(canvas.style.opacity)>.6);
      canvas.style.transform="translate("+Math.round(location.x)+"px,"+Math.round(location.y)+"px) rotate("+location.angle+"rad) scaleX("+location.mirror+") translate(-50%,-"+anchor+"px)";
    }
    function input(e:Event){
      if(e.target instanceof HTMLTextAreaElement && e.target.closest(".mind-composer")){
        actions.cancel();
        writing=3.2;
        quiet=reaction=0;
      }
    }
    function sync(){
      arriving=welcome=undefined;
      dismiss();
      interrupt();
      cancelAnimationFrame(frame);
      last=0;
      dirty=true;
      if(!document.hidden && document.hasFocus()) frame=requestAnimationFrame(paint);
    }
    document.addEventListener("focusin",invalidate);
    document.addEventListener("focusout",invalidate);
    document.fonts.addEventListener("loadingdone",invalidate);
    document.addEventListener("scroll",invalidate,true);
    document.addEventListener("input",input);
    document.addEventListener("visibilitychange",sync);
    window.addEventListener("focus",sync);
    window.addEventListener("blur",sync);
    window.addEventListener("resize",invalidate);
    sync();
    return ()=>{
      cancelAnimationFrame(frame);
      spectator.reset();
      attention.abort();
      initiative.stop();
      actions.dispose();
      pointer?.dispose();
      tracker.dispose();
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener("focusin",invalidate);
      document.removeEventListener("focusout",invalidate);
      document.fonts.removeEventListener("loadingdone",invalidate);
      document.removeEventListener("scroll",invalidate,true);
      document.removeEventListener("input",input);
      document.removeEventListener("visibilitychange",sync);
      window.removeEventListener("focus",sync);
      window.removeEventListener("blur",sync);
      window.removeEventListener("resize",invalidate);
    };
  },[bonding,learning,spectator,invitations,initiative,memory,followEnabled,page,route,composer,tone,covered,reduced]);
  return <>
    <canvas ref={ref} hidden={covered} className="void-hollow" data-route={route} data-tone={tone} aria-hidden="true"/>
    <button ref={hit} hidden type="button" className="hollow-touch" aria-label="Greet Hollow" aria-keyshortcuts="P" aria-description="Hold the pointer or P to pet. Drag to move, or use arrow keys then Enter to place. Escape cancels."/>
  </>;
}
