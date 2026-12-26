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

// A module marks rendered geometry only. Read it lazily during a glance.
export function createTracker(){
  let field:Element|null=null;
  let point:ReturnType<typeof targetCenter>|undefined;
  const observer=new MutationObserver(()=>{point=undefined;});
  function measure(element:Element|null){
    point=undefined;
    if(field===element) return;
    observer.disconnect();
    field=element;
    if(field) observer.observe(field,{subtree:true,attributes:true,attributeFilter:["data-hollow-target"]});
  }
  function aim(stage:Box){
    return point??=targetCenter(stage,Array.from(field?.querySelectorAll("[data-hollow-target]")??[],el=>el.getBoundingClientRect()));
  }
  return {measure,aim,dispose:()=>observer.disconnect()};
}
