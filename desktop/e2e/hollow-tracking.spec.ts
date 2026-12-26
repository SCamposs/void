import {expect,test,type Page} from "@playwright/test";

async function open(page:Page,name:string){
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.addInitScript(()=>{
    const random=Math.random;
    Math.random=()=>random()*.07;
    localStorage.setItem("void.typing.preferences.v1",JSON.stringify({vocabulary:"varied"}));
  });
  await page.goto("/");
  await page.getByRole("button",{name:"Skip Intro"}).click();
  await page.getByRole("navigation").getByRole("button",{name,exact:true}).click();
}

test("only the visible moving piece attracts attention, never its ghost",async({page})=>{
  await open(page,"Stacker");
  await page.locator(".stacker-shell").getByRole("button",{name:"Start",exact:true}).click();
  await expect(page.locator('.void-hollow[data-state="watch"]')).toBeVisible({timeout:9000});
  const cells=page.locator(".stacker-board [data-hollow-target]");
  await expect(cells.first()).toBeVisible();
  await expect(page.locator('[data-hollow-target]:not([data-cell="active"])')).toHaveCount(0);
  const start=await cells.first().boundingBox();
  await page.keyboard.down("ArrowDown");
  try{
    await expect.poll(async()=> (await cells.first().boundingBox())?.y??0).toBeGreaterThan(start!.y);
  }finally{await page.keyboard.up("ArrowDown");}
  await page.keyboard.press("p");
  await expect(page.locator("[data-hollow-watch]")).toHaveCount(0);
  await expect(page.locator(".void-hollow")).not.toHaveAttribute("data-state","watch");
});

test("the current word is the only target and typing retains focus",async({page})=>{
  await open(page,"Typing");
  const input=page.locator(".typing-module input.sr-only");
  const word=page.locator("[data-hollow-watch] [data-hollow-target]");
  await input.press("a");
  await expect(page.locator('.void-hollow[data-state="watch"]')).toBeVisible({timeout:9000});
  await expect(word).toHaveAttribute("data-word","0");
  await input.press("Space");
  await expect(word).toHaveAttribute("data-word","1");
  await expect(input).toBeFocused();
  await input.press("Control+Enter");
  await expect(word).toHaveCount(0);
});
