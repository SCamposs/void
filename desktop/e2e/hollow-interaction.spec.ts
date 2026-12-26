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
