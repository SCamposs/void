import type { Ledge } from "./runtime.js";

export const surfaces = ".home-destination,.library-header,[data-hollow-panel]";
type Frame = {left:number;top:number;width:number;height:number;size:number};

// Only opt-in horizontal borders. Measure content, including wrapped type and icons.
export function dividers(root:Element, frame:Frame): Ledge[] {
  const result:Ledge[]=[];
  const {left,top,width,height,size}=frame;
  const main=root.querySelector(".void-main")!.getBoundingClientRect();
  for(const [index,el] of Array.from(root.querySelectorAll(surfaces)).entries()){
    const panel=el.hasAttribute("data-hollow-panel");
    const row=el.getBoundingClientRect();
    const y=Math.round(row.bottom-1);
    if(y-size<main.top+40 || y+size*.25>main.bottom-40 || y>top+height) continue;
    let start=Math.max(row.left,left),end=Math.min(row.right,left+width);
    if(panel){
      const controls=el.querySelectorAll("button");
      if(!controls.length) continue;
      for(const control of controls) start=Math.max(start,control.getBoundingClientRect().right);
    } else {
      const text=el.querySelector(":scope > span") ?? el.firstElementChild;
      const action=el.lastElementChild;
      if(!text || !action) continue;
      if(el.matches(".home-destination")){
        const range=document.createRange();
        for(const line of text.children){
          range.selectNodeContents(line);
          start=Math.max(start,range.getBoundingClientRect().right);
        }
      } else start=Math.max(start,text.getBoundingClientRect().right);
      end=Math.min(end,action.getBoundingClientRect().left);
    }
    const a=Math.ceil(start-left+size*.65), b=Math.floor(end-left-size*.65);
    if(b-a<size) continue;
    const id=panel ? "settings" : el.matches(".library-header") ? "library" : "home-"+index;
    result.push({id,left:a,right:Math.min(b,a+size*5),y:y-top});
  }
  return result;
}
