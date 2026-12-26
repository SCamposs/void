import {expect,test,type Page} from "@playwright/test";

async function open(page:Page,minutes:number,reduced=false){
  await page.emulateMedia({reducedMotion:reduced?"reduce":"no-preference"});
  await page.addInitScript(gap=>{
    if(localStorage.getItem("void.hollow.bond.v1")) return;
    const seen=Math.floor(Date.now()/60000)-gap;
    localStorage.setItem("void.hollow.bond.v1",JSON.stringify({seen,warmth:8,contact:seen}));
    localStorage.setItem("void.hollow.habits.v1",JSON.stringify({usage:{typing:20}}));
  },minutes);
  await page.goto("/");
  if(!reduced) await page.getByRole("button",{name:"Skip Intro"}).click();
  const canvas=page.locator(".void-hollow");
  await expect(canvas).toBeVisible();
  return canvas;
}

test("an overnight return accepts a greeting and never repeats on reload",async({page})=>{
  const canvas=await open(page,1500);
  await expect(canvas).toHaveAttribute("data-state","welcome");
  await page.getByRole("button",{name:"Greet Hollow"}).click();
  await expect(canvas).toHaveAttribute("data-state","answer");
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("void.hollow.bond.v1")!).warmth)).toBe(10);
  await page.reload();
  await page.getByRole("button",{name:"Skip Intro"}).click();
  await expect(canvas).toHaveAttribute("data-state","idle",{timeout:1500});
});

test("short switches are quiet and a long absence elicits just one greeting",async({page})=>{
  await page.clock.install();
  const canvas=await open(page,2);
  await expect(canvas).toHaveAttribute("data-state","idle",{timeout:1500});
  await page.clock.fastForward(7200000);
  await expect(canvas).toHaveAttribute("data-state","welcome");
  await page.keyboard.press("Shift");
  await expect(canvas).toHaveAttribute("data-state","idle",{timeout:1500});
});

test("reduced motion suppresses reunions but keeps direct greetings",async({page})=>{
  const canvas=await open(page,1500,true);
  await expect(canvas).toHaveAttribute("data-state","idle");
  await page.getByRole("button",{name:"Greet Hollow"}).click();
  await expect(canvas).toHaveAttribute("data-state","wave");
});

test("pause survives reload and deletion leaves places intact",async({page})=>{
  await open(page,1);
  const settings=async()=>{
    await page.getByRole("navigation").getByRole("button",{name:"Settings"}).click();
    await page.getByText("Hollow greetings",{exact:true}).click();
  };
  await settings();
  const control=page.getByLabel("Hollow greeting memory");
  await control.click();
  await page.getByRole("option",{name:"Paused",exact:true}).click();
  await page.reload();
  await page.getByRole("button",{name:"Skip Intro"}).click();
  await page.getByRole("button",{name:"Greet Hollow"}).click();
  await settings();
  await expect(control).toContainText("Paused");
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("void.hollow.bond.v1")!));
  expect(await read()).toMatchObject({seen:0,warmth:8});
  await page.getByRole("button",{name:"Forget greetings"}).click();
  await page.getByRole("button",{name:"Delete data"}).click();
  await expect(page.getByText("Greeting memory cleared.")).toBeVisible();
  expect(await read()).toEqual({seen:0,contact:0,warmth:0});
  await expect(page.locator("[data-hollow-panel] strong")).toHaveText("Typing");
});
