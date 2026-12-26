import { expect, test } from "@playwright/test";

test("Hollow invites once, acknowledges a click and respects a saved opt-out",async({page})=>{
  test.setTimeout(90000);
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.addInitScript(()=>{
    Math.random=()=>0;
    if(!localStorage.getItem("void.hollow.v1"))
      localStorage.setItem("void.hollow.v1",JSON.stringify({scope:"fixed",tone:"mood"}));
  });
  await page.goto("/");
  await page.getByRole("button",{name:"Skip Intro"}).click();
  const canvas=page.locator(".void-hollow");
  await expect(canvas).toHaveAttribute("data-state","waiting",{timeout:55000});
  await page.getByRole("button",{name:"Greet Hollow"}).click();
  await expect(canvas).toHaveAttribute("data-state","answer");
  await expect(canvas).toHaveAttribute("data-state","idle");
  const settings=page.getByRole("navigation").getByRole("button",{name:"Settings"});
  await settings.click();
  await page.getByLabel("Hollow invitations").click();
  await page.getByRole("option",{name:"Off",exact:true}).click();
  await page.reload();
  await page.getByRole("button",{name:"Skip Intro"}).click();
  await settings.click();
  await expect(page.getByLabel("Hollow invitations")).toContainText("Off");
  await page.getByRole("button",{name:"Greet Hollow"}).click();
  await expect(canvas).toHaveAttribute("data-state","wave");
});
