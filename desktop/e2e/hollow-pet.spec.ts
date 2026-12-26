import {expect,test,type Page} from "@playwright/test";

async function open(page:Page,reduced=false){
  await page.emulateMedia({reducedMotion:reduced?"reduce":"no-preference"});
  await page.goto("/");
  if(!reduced) await page.getByRole("button",{name:"Skip Intro"}).click();
  const hit=page.getByRole("button",{name:"Greet Hollow"});
  await expect(hit).toBeVisible();
  const head=(await hit.boundingBox())!;
  return {hit,canvas:page.locator(".void-hollow"),x:head.x+head.width/2,y:head.y+head.height/2};
}

test("a long press settles without waving or swallowing the next click",async({page})=>{
  const {canvas,hit,x,y}=await open(page);
  await page.mouse.move(x,y);
  await page.mouse.down();
  await expect(canvas).toHaveAttribute("data-state","pet");
  await page.mouse.up();
  await expect(canvas).toHaveAttribute("data-state","idle");
  await hit.click();
  await expect(canvas).toHaveAttribute("data-state","wave");
});

test("keyboard petting respects reduced motion and Escape",async({page})=>{
  const {canvas,hit}=await open(page,true);
  await hit.focus();
  await page.keyboard.down("p");
  await expect(canvas).toHaveAttribute("data-state","pet");
  await page.keyboard.press("Escape");
  await page.keyboard.up("p");
  await expect(canvas).toHaveAttribute("data-state","idle");
});
