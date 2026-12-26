import {expect,test,type Page} from "@playwright/test";

const nav=(page:Page,name:string)=>page.getByRole("navigation").getByRole("button",{name,exact:true}).click();
const panel="[data-hollow-panel]";
const usage=(page:Page)=>page.evaluate(()=>JSON.parse(localStorage.getItem("void.hollow.habits.v1")??"{}").usage?.typing??0);

test("focused use survives reload, pause and selective deletion",async({page})=>{
  test.setTimeout(100000);
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/");
  await page.getByRole("button",{name:"Skip Intro"}).click();
  await nav(page,"Typing");
  await expect.poll(()=>usage(page),{timeout:55000}).toBeGreaterThanOrEqual(3);
  await nav(page,"Settings");
  await expect(page.locator(panel+" strong")).toHaveText("Typing");
  await page.getByLabel("Hollow place memory").click();
  await page.getByRole("option",{name:"Paused",exact:true}).click();
  const before=await usage(page);
  await page.reload();
  await page.getByRole("button",{name:"Skip Intro"}).click();
  await nav(page,"Typing");
  await expect(page.locator(".void-hollow")).toHaveAttribute("data-route","side");
  await page.waitForTimeout(12500);
  expect(await usage(page)).toBe(before);
  await nav(page,"Settings");
  await expect(page.getByLabel("Hollow place memory")).toContainText("Paused");
  await expect(page.locator(panel+" strong")).toHaveText("Typing");
  await page.getByRole("button",{name:"Forget places"}).click();
  await page.getByRole("button",{name:"Cancel",exact:true}).click();
  expect(await usage(page)).toBe(before);
  await page.getByRole("button",{name:"Forget places"}).click();
  await page.getByRole("button",{name:"Delete data",exact:true}).click();
  expect(await usage(page)).toBe(0);
  await expect(page.locator(panel+" strong")).toHaveText("No favorite yet");
  await expect(page.getByLabel("Hollow place memory")).toContainText("Paused");
});

test("a familiar module draws Hollow to its divider and a second rest earns a favorite",async({page})=>{
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.addInitScript(()=>{
    Math.random=()=>.5;
    localStorage.setItem("void.hollow.habits.v1",JSON.stringify({usage:{typing:15},seats:{home:{typing:1}}}));
  });
  await page.goto("/");
  await page.getByRole("button",{name:"Skip Intro"}).click();
  const canvas=page.locator(".void-hollow");
  await expect(canvas).toHaveAttribute("data-surface","home-2",{timeout:12000});
  await expect(canvas).toHaveAttribute("data-state","idle",{timeout:9000});
  await nav(page,"Settings");
  await expect(page.locator(panel+" dd")).toHaveText("Typing divider");
});
