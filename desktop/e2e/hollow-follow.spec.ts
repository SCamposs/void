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

test("follow changes course in flight without restarting at the dock",async ({page})=>{
  const hollow=await open(page);
  await visit(page,"Typing");
  await expect(hollow).toHaveAttribute("data-surface","following");
  await expect.poll(async()=> (await hollow.boundingBox())!.x).toBeLessThan(740);
  await visit(page,"Settings");
  await expect(hollow).toHaveAttribute("data-surface","following");
  await visit(page,"Library");
  await expect(hollow).toHaveAttribute("data-surface","dock");
  const main=(await page.locator(".void-main").boundingBox())!;
  const rect=(await hollow.boundingBox())!;
  expect(Math.abs(rect.x+rect.width/2-(main.x+2+main.width*.43))).toBeLessThan(1);
});

test("follow preserves position and velocity on a reversal",async ()=>{
  const {follow}=await import("../src/app/modules/hollow/follow");
  const start={x:990,y:740,size:36,angle:0,mirror:1};
  const first=follow(start,{x:90,y:650,size:32});
  const middle=first.at(first.duration*.42);
  const reverse=follow(middle,start);
  const next=reverse.at(0);
  expect(next.x).toBeCloseTo(middle.x);
  expect(next.y).toBeCloseTo(middle.y);
  expect(next.vx).toBeCloseTo(middle.vx!);
  expect(next.vy).toBeCloseTo(middle.vy!);
  const end=reverse.at(reverse.duration);
  expect(end.x).toBeCloseTo(start.x);
  expect(end.y).toBeCloseTo(start.y);
  expect(end.vx).toBe(0);
  expect(end.vy).toBe(0);
});

test("follow holds the last frame while Library loads",async({page})=>{
  const hollow=await open(page);
  let release!:()=>void;
  const gate=new Promise<void>(resolve=>{release=resolve;});
  await page.route(/LibraryModule[^/]*\.(js|tsx)(\?.*)?$/,async route=>{
    await gate;
    await route.continue();
  });
  const before=await hollow.boundingBox();
  try{
    await visit(page,"Library");
    await expect(page.locator(".module-loading")).toBeVisible();
    await expect(hollow).toBeVisible();
    expect(await hollow.boundingBox()).toEqual(before);
  } finally {release();}
  await expect(hollow).toHaveAttribute("data-surface","following");
  await expect(hollow).toHaveAttribute("data-surface","dock");
});

test("follow respects reduced motion, compact layout and navigation overlays",async({page})=>{
  const hollow=await open(page);
  await visit(page,"Typing");
  await expect(hollow).toHaveAttribute("data-surface","following");
  await page.setViewportSize({width:780,height:600});
  await expect(hollow).toHaveAttribute("data-surface","dock");
  const box=(await hollow.boundingBox())!;
  expect(box.x+box.width).toBeLessThanOrEqual(780);
  expect(box.y).toBeGreaterThanOrEqual(0);
  await page.keyboard.press("Control+k");
  await expect(hollow).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(hollow).toBeVisible();
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(hollow).toHaveAttribute("data-route","fixed");
  await visit(page,"Settings");
  await expect(hollow).toHaveAttribute("data-surface","dock");
});

test("follow stays disabled in seated mode",async({page})=>{
  await page.addInitScript(()=>localStorage.setItem("void.hollow.v1",JSON.stringify({scope:"fixed",tone:"mood"})));
  const hollow=await open(page);
  const before=await hollow.boundingBox();
  await visit(page,"Settings");
  await expect(hollow).toHaveAttribute("data-route","fixed");
  expect(await hollow.boundingBox()).toEqual(before);
});
