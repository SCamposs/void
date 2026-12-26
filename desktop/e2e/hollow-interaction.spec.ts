import { expect, test, type Page } from "@playwright/test";

async function open(page:Page,reduced=false){
  await page.emulateMedia({reducedMotion:reduced ? "reduce" : "no-preference"});
  await page.goto("/");
  if(!reduced) await page.getByRole("button",{name:"Skip Intro"}).click();
  const hit=page.getByRole("button",{name:"Greet Hollow"});
  await expect(hit).toBeVisible();
  return {hit,canvas:page.locator(".void-hollow")};
}

test("Hollow waves on click and keyboard activation",async({page})=>{
  const {hit,canvas}=await open(page);
  await hit.click();
  await expect(canvas).toHaveAttribute("data-state","wave");
  await expect(canvas).toHaveAttribute("data-state","idle");
  await hit.press("Enter");
  await expect(canvas).toHaveAttribute("data-state","wave");
  await expect(page.locator(".module-home")).toBeVisible();
});

test("Hollow follows a drag over a module without opening it",async({page})=>{
  const {hit,canvas}=await open(page);
  const start=(await hit.boundingBox())!;
  await page.mouse.move(start.x+start.width/2,start.y+start.height/2);
  await page.mouse.down();
  const row=(await page.locator(".home-destination").first().boundingBox())!;
  const x=row.x+90,y=row.y+40;
  await page.mouse.move(x,y,{steps:8});
  await expect(canvas).toHaveAttribute("data-state","held");
  await expect.poll(async()=>Math.abs((await hit.boundingBox())!.x+start.width/2-x)).toBeLessThan(2);
  await page.mouse.up();
  await expect(canvas).not.toHaveAttribute("data-state","held");
  await expect(page.locator(".module-home")).toBeVisible();
  await expect(canvas).not.toHaveAttribute("data-state","wave");
});

test("Hollow settles on a divider, waves there and resumes walking",async({page})=>{
  const {hit,canvas}=await open(page);
  const start=(await hit.boundingBox())!;
  const row=(await page.locator(".home-destination").nth(3).boundingBox())!;
  await page.mouse.move(start.x+start.width/2,start.y+start.height/2);
  await page.mouse.down();
  await page.mouse.move(row.x+row.width-90,row.y+row.height-20,{steps:6});
  await page.mouse.up();
  await expect(canvas).toHaveAttribute("data-state","placed");
  await expect(canvas).toHaveAttribute("data-surface","home-3");
  await hit.click();
  await expect(canvas).toHaveAttribute("data-state","wave");
  await expect(canvas).toHaveAttribute("data-surface","home-3");
  await expect(canvas).toHaveAttribute("data-state","placed");
  await expect(canvas).toHaveAttribute("data-state","walk",{timeout:12500});
});

test("Hollow can be moved by keyboard and a drag can be cancelled",async({page})=>{
  const {hit,canvas}=await open(page);
  await hit.focus();
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(canvas).toHaveAttribute("data-state","held");
  await page.keyboard.press("Escape");
  await expect(canvas).toHaveAttribute("data-state","idle");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(canvas).toHaveAttribute("data-state","placed");
  const pos=(await hit.boundingBox())!;
  await page.mouse.move(pos.x+pos.width/2,pos.y+pos.height/2);
  await page.mouse.down();
  await page.mouse.move(330,225,{steps:4});
  await expect(canvas).toHaveAttribute("data-state","held");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(canvas).toHaveAttribute("data-state","idle");
  await expect(page.locator(".module-home")).toBeVisible();
});

test("Hollow uses a static greeting with reduced motion",async({page})=>{
  const {hit,canvas}=await open(page,true);
  await hit.click();
  await expect(canvas).toHaveAttribute("data-state","wave");
  await expect(canvas).toHaveAttribute("data-state","idle");
});

test("Hollow chooses safe points on all four edges and clamps a divider seat",async()=>{
  const {landing}=await import("../src/app/modules/hollow/landing");
  const frame={left:180,top:58,width:1100,height:732,size:36,dock:825};
  const ledges=[{id:"row",left:200,right:300,y:420}];
  const nearest=(x:number,y:number,fixed=false)=>landing({x,y,size:36,mirror:1,angle:0},frame,ledges,fixed);
  expect(nearest(200,400).id).toBe("left");
  expect(nearest(1260,400).id).toBe("right");
  expect(nearest(500,70).id).toBe("ceiling");
  expect(nearest(500,790).id).toBe("floor");
  expect(nearest(515,480)).toMatchObject({x:480,y:478,id:"row"});
  expect(nearest(200,400,true).id).toBe("dock");
});

test("Hollow remembers recent greetings across modules",async({page})=>{
  const {hit,canvas}=await open(page);
  for(const mood of ["calm","curious","playful"]){
    await hit.click();
    await expect(canvas).toHaveAttribute("data-state","wave");
    await expect(canvas).toHaveAttribute("data-mood",mood);
    await expect(canvas).toHaveAttribute("data-state","idle");
    if(mood==="calm"){
      await page.getByRole("navigation").getByRole("button",{name:"Settings"}).click();
      await expect(canvas).toHaveAttribute("data-surface","dock");
    }
  }
});
