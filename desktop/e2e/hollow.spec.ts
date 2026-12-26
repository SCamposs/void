import { test, expect } from "@playwright/test";
import { DEFAULT_MIND_STATE } from "../src/app/modules/mind/storage";

test("Hollow follows navigation, yields to dialogs and remembers appearance", async ({page}) => {
  await page.goto("/");
  const hollow = page.locator(".void-hollow");
  await expect(hollow).toBeVisible();
  await expect(hollow).toHaveCSS("pointer-events","none");
  await expect(hollow).toHaveAttribute("data-route","fixed");
  await page.keyboard.press("Control+k");
  await expect(hollow).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(hollow).toBeVisible();
  const nav = page.getByRole("navigation");
  for (const name of ["Typing","Stacker","Orbit","Library","Settings"]) {
    await nav.getByRole("button",{name,exact:true}).click();
    await expect(hollow).toBeVisible();
    await expect(hollow).toHaveCount(1);
  }
  const select = async (label:string,name:string) => {
    await page.getByLabel(label).click();
    await page.getByRole("option",{name}).click();
  };
  await select("Hollow palette","Original violet");
  await expect(hollow).toHaveAttribute("data-tone","violet");
  await select("Hollow presence","Mind only");
  await expect(hollow).toHaveCount(0);
  await nav.getByRole("button",{name:"Mind",exact:true}).click();
  await expect(hollow).toBeVisible();
  await nav.getByRole("button",{name:"Settings",exact:true}).click();
  await select("Hollow presence","Hidden");
  await page.reload();
  await expect(nav).toBeVisible();
  await expect(hollow).toHaveCount(0);
});

test("Hollow explores Home, docks on Mind and follows actual generation events", async ({page})=>{
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.addInitScript(state=>localStorage.setItem("void.mind.state.v1",JSON.stringify(state)),{
    ...DEFAULT_MIND_STATE,onboardingComplete:true,selectedModelId:"h06",
    models:[{id:"h06",serverModelId:"h06",displayName:"Fixture",version:"A0",importedAt:"2026-01-01",context:4096,languages:["en"]}]
  });
  await page.route("http://127.0.0.1:8080/**",async route=>{
    if(route.request().url().endsWith("completions")){
      await new Promise(resolve=>setTimeout(resolve,900));
      await route.fulfill({status:503,body:"Test interruption"});
    } else await route.fulfill({json:{data:[{id:"h06"}]}});
  });
  await page.goto("/");
  await page.getByRole("button",{name:"Skip Intro"}).click();
  const hollow=page.locator(".void-hollow");
  await expect(hollow).toHaveAttribute("data-state","walk",{timeout:8000});
  await page.getByRole("navigation").getByRole("button",{name:"Mind",exact:true}).click();
  const field=page.getByRole("textbox",{name:"Message",exact:true});
  await field.fill("Hello");
  await expect(hollow).toHaveAttribute("data-state","listen");
  await expect(hollow).toHaveAttribute("data-route","mind");
  await field.press("Enter");
  await expect(hollow).toHaveAttribute("data-state","think");
  await page.getByRole("button",{name:"Stop",exact:true}).click();
  await expect(hollow).toHaveAttribute("data-state","stopped");
  await field.fill("Again");
  await field.press("Enter");
  await expect(hollow).toHaveAttribute("data-state","error");
  await page.setViewportSize({width:720,height:560});
  await expect(hollow).toHaveAttribute("data-route","fixed");
  await expect(hollow).toBeVisible();
});

for (const direction of [1, -1]) {
  test("Hollow keeps the foot anchor when facing " + direction, async ({page}) => {
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.addInitScript(sign => { Math.random = () => sign === 1 ? .001 : .999; }, direction);
    await page.goto("/");
    await page.getByRole("button",{name:"Skip Intro"}).click();
    const canvas = page.locator(".void-hollow");
    // Measure on the first walking frame, before a remote polling round trip
    // can add several steps to the apparent shift.
    const offset = await canvas.evaluate(el => new Promise<number>(resolve=>{
      const observer=new MutationObserver(()=>{
        if(el.getAttribute("data-state")!=="walk") return;
        observer.disconnect();
        const box=el.getBoundingClientRect();
        const main=document.querySelector(".void-main")!.getBoundingClientRect();
        resolve(box.left+box.width/2-(main.left+2+main.width*.75));
      });
      observer.observe(el,{attributes:true,attributeFilter:["data-state"]});
    }));
    expect(Math.abs(offset)).toBeLessThan(7);
    if (direction === 1) {
      // At 90 degrees the feet touch the right edge and the head stays inside.
      await expect.poll(() => canvas.evaluate(el => {
        const box = el.getBoundingClientRect();
        const main = document.querySelector(".void-main")!.getBoundingClientRect();
        const m = new DOMMatrix(getComputedStyle(el).transform);
        return m.b < -.9999 && Math.abs(box.right - (main.right + 1)) < 1;
      }),{timeout:11000}).toBe(true);
    }
  });
}

for (const [name,selector,pattern] of [
  ["Home",".home-destination",/^home-/],
  ["Library",".library-header",/^library$/],
  ["Settings","[data-hollow-panel]",/^settings$/],
] as const) {
  test("Hollow walks and sits on a real divider in "+name, async ({page})=>{
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.addInitScript(()=>{Math.random=()=>.5;});
    await page.goto("/");
    await page.getByRole("button",{name:"Skip Intro"}).click();
    if(name!=="Home") await page.getByRole("navigation").getByRole("button",{name,exact:true}).click();
    const canvas=page.locator(".void-hollow");
    await expect(canvas).toHaveAttribute("data-surface",pattern,{timeout:11500});
    await expect(canvas).toHaveAttribute("data-state","walk");
    await expect(canvas).toHaveAttribute("data-state","idle",{timeout:8000});
    const id=await canvas.getAttribute("data-surface");
    const row=page.locator(selector).nth(name==="Home" ? Number(id!.split("-")[1]) : 0);
    const box=(await canvas.boundingBox())!, line=(await row.boundingBox())!;
    expect(Math.abs(box.y+33-(line.y+line.height-1))).toBeLessThan(.6);
    expect(box.x).toBeGreaterThan(line.x);
    expect(box.x+box.width).toBeLessThan(line.x+line.width);
  });
}

test("Hollow can jump from the floor to Orbit and on to Library",async ({page})=>{
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.addInitScript(()=>{Math.random=()=>.35;});
  await page.goto("/");
  await page.getByRole("button",{name:"Skip Intro"}).click();
  const canvas=page.locator(".void-hollow");
  await expect(canvas).toHaveAttribute("data-surface","jump",{timeout:8500});
  await expect(canvas).toHaveAttribute("data-surface","home-3");
  await expect(canvas).toHaveAttribute("data-state","idle");
  await expect(canvas).toHaveAttribute("data-surface","home-1",{timeout:10500});
});

test("Hollow rides a scrolling divider and gives keyboard focus space",async ({page})=>{
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.addInitScript(()=>{Math.random=()=>.5;});
  await page.goto("/");
  await page.getByRole("button",{name:"Skip Intro"}).click();
  await page.addStyleTag({content:".void-home {min-height:1200px}"});
  const canvas=page.locator(".void-hollow");
  await expect(canvas).toHaveAttribute("data-surface",/^home-/,{timeout:9500});
  await expect(canvas).toHaveAttribute("data-state","idle",{timeout:8500});
  const before=(await canvas.boundingBox())!;
  const id=await canvas.getAttribute("data-surface");
  await page.locator(".module-home .void-scroll-viewport").evaluate(el=>el.scrollTop=62);
  await expect.poll(async()=>Math.round((await canvas.boundingBox())!.y-before.y)).toBe(-62);
  await page.locator(".home-destination").nth(Number(id!.split("-")[1])).focus();
  await expect(canvas).toHaveAttribute("data-surface","dock");
  await page.setViewportSize({width:800,height:620});
  await expect(canvas).toHaveAttribute("data-route","side");
});
