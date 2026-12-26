type Box=Pick<DOMRect,"left"|"top"|"width"|"height">;

export function targetCenter(stage:Box,parts:Box[]){
  let x=0,y=0,count=0;
  for(const part of parts){
    if(!part.width || !part.height) continue;
    const cx=part.left+part.width/2,cy=part.top+part.height/2;
    if(cx<stage.left || cx>stage.left+stage.width || cy<stage.top || cy>stage.top+stage.height) continue;
    x+=cx;
    y+=cy;
    count++;
  }
  return count ? {x:x/count,y:y/count} : {x:stage.left+stage.width/2,y:stage.top+stage.height/2};
}

type Point={x:number;y:number};

export function followTarget(from:Point,to:Point,seconds:number,response:number){
  const t=1-Math.exp(-seconds/response);
  return {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t};
}

// A module marks rendered geometry only. Read it lazily during a glance.
export function createTracker(){
  let field:Element|null=null;
  let point:Point|undefined,eyes:Point|undefined,head:Point|undefined;
  function release(){eyes=head=undefined;}
  const observer=new MutationObserver(()=>{point=undefined;});
  function measure(element:Element|null){
    point=undefined;
    if(field===element) return;
    release();
    observer.disconnect();
    field=element;
    if(field) observer.observe(field,{subtree:true,attributes:true,attributeFilter:["data-hollow-target"]});
  }
  function aim(stage:Box,seconds:number){
    point??=targetCenter(stage,Array.from(field?.querySelectorAll("[data-hollow-target]")??[],el=>el.getBoundingClientRect()));
    eyes=followTarget(eyes??point,point,seconds,.055);
    head=followTarget(head??point,point,seconds,.15);
    return {eyes,head};
  }
  return {measure,aim,release,dispose:()=>observer.disconnect()};
}
