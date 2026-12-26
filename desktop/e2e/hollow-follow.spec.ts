import { expect, test, type Page } from "@playwright/test";

async function open(page:Page) {
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/");
  await page.getByRole("button",{name:"Skip Intro"}).click();
  const hollow=page.locator(".void-hollow");
  await expect(hollow).toHaveAttribute("data-surface","dock");
  return hollow;
}

function visit(page:Page,name:string) {
  return page.getByRole("navigation").getByRole("button",{name,exact:true}).click();
}

test("follow keeps the same visible companion on consecutive modules",async ({page})=>{
  const hollow=await open(page);
  const samples=await hollow.evaluateHandle(el=>{
    const data={visible:true,x:[] as number[],running:true};
    function sample(){
      if(!data.running) return;
      const rect=el.getBoundingClientRect();
      data.visible &&= el.isConnected && rect.width>0 && getComputedStyle(el).opacity==="1";
      data.x.push(rect.left+rect.width/2);
      requestAnimationFrame(sample);
    }
    sample();
    return data;
  });
  for(const name of ["Library","Settings","Typing","Home"]){
    await visit(page,name);
    await expect(hollow).toHaveAttribute("data-surface","following");
    await expect(hollow).toHaveAttribute("data-surface","dock");
  }
  const result=await samples.evaluate(data=>{data.running=false;return data;});
  expect(result.visible).toBe(true);
  expect(new Set(result.x).size).toBeGreaterThan(18);
  expect(Math.max(...result.x)-Math.min(...result.x)).toBeGreaterThan(750);
});
