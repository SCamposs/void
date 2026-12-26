import {expect,test} from "@playwright/test";

for(const name of ["Typing","Stacker","Orbit"]){
  test("Hollow briefly watches "+name+" from the sidebar",async({page})=>{
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.addInitScript(()=>{
      const random=Math.random;
      Math.random=()=>random()*.08;
    });
    await page.goto("/");
    await page.getByRole("button",{name:"Skip Intro"}).click();
    const canvas=page.locator(".void-hollow");
    await expect(canvas).toBeVisible();
    await page.getByRole("navigation").getByRole("button",{name,exact:true}).click();
    const field=page.locator(".typing-module input.sr-only");
    if(name==="Typing") await field.press("a");
    if(name==="Stacker") await page.locator(".stacker-shell").getByRole("button",{name:"Start",exact:true}).click();
    await expect(canvas).toHaveAttribute("data-state","watch",{timeout:12000});
    const hit=await page.locator(".hollow-touch").boundingBox();
    const main=await page.locator(".void-main").boundingBox();
    expect(hit!.x+hit!.width).toBeLessThanOrEqual(main!.x);
    if(name==="Typing"){
      await expect(field).toBeFocused();
      await page.keyboard.press("b");
      await expect(field).toHaveValue("ab");
    }
    await expect(canvas).not.toHaveAttribute("data-state","watch",{timeout:8000});
  });
}
