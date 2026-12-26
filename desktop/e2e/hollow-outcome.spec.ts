import {expect,test,type Page} from "@playwright/test";

async function open(page:Page,name:string){
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.addInitScript(()=>{
    const random=Math.random;
    Math.random=()=>random()*.08;
    localStorage.setItem("void.typing.preferences.v1",JSON.stringify({duration:15}));
    localStorage.setItem("void.typing.sessions.v2",JSON.stringify([
      {timestamp:"2025-01-01",accuracy:95,wpm:1,durationSeconds:15,language:"pt-BR",mode:"word-flow-v2-common-15s"},
      {timestamp:"2025-01-02",accuracy:98,wpm:100,durationSeconds:60,language:"pt-BR",mode:"word-flow-v2-common-60s"},
    ]));
  });
  await page.goto("/");
  await page.getByRole("button",{name:"Skip Intro"}).click();
  await page.getByRole("navigation").getByRole("button",{name,exact:true}).click();
  return page.locator(".void-hollow");
}

test("a witnessed personal best earns a brief hop",async({page})=>{
  await page.clock.install();
  const canvas=await open(page,"Typing");
  const field=page.locator(".typing-module input.sr-only");
  const word=(await field.getAttribute("aria-label"))!.split(" ").pop()!;
  await field.pressSequentially(word);
  await field.press("Space");
  await expect(canvas).toHaveAttribute("data-state","watch");
  await expect(canvas).not.toHaveAttribute("data-state","watch",{timeout:7000});
  await page.clock.fastForward(9000);
  await expect(canvas).toHaveAttribute("data-state","watch");
  await expect(canvas).toHaveAttribute("data-state","record");
  await expect(canvas).not.toHaveAttribute("data-state","record");
});

test("a witnessed Stacker top-out gets a nod",async({page})=>{
  await page.clock.install();
  const canvas=await open(page,"Stacker");
  await page.locator(".stacker-shell").getByRole("button",{name:"Start",exact:true}).click();
  await expect(canvas).toHaveAttribute("data-state","watch",{timeout:10000});
  await page.clock.fastForward(2300);
  await page.evaluate(()=>{
    for(let i=0;i<20;i++)
      window.dispatchEvent(new KeyboardEvent("keydown",{code:"Space",key:" ",bubbles:true}));
  });
  await expect(page.locator(".stacker-state-overlay")).toContainText("Game over");
  await expect(canvas).toHaveAttribute("data-state","game-over");
  await expect(canvas).not.toHaveAttribute("data-state","game-over");
});
