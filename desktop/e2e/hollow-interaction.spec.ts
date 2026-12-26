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
