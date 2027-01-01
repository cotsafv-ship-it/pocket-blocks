import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {classroom,profile} from "../src/model.ts";

export async function stressEditor(page){
  const $=s=>page.locator(s);
  const click=id=>$("#"+id).click();
  const send=(name,buffer)=>$("#import").setInputFiles({name,mimeType:"application/json",buffer});
  const named=name=>page.waitForFunction(n=>document.querySelector("#name").value===n,name);
  const saved=()=>page.waitForFunction(()=>document.querySelector("#status").textContent==="Saved locally");
  const fixture=Buffer.from(JSON.stringify({...classroom(false),name:"Second choice",
    variables:[" Speed "],lists:[" Kit "],version:2,ids:["Pilot","Star"],order:["Star","Pilot"],
    locals:[{actor:"Pilot",names:[" Fuel "]}]}));
  const original=await $("#name").inputValue();
  await click("files");
  for(const [bytes,reason] of [
    [Buffer.from("{"),"not a Pocket Blocks project"],
    [Buffer.alloc(profile.maxFileBytes+1,32),"2 MiB"],
    [Buffer.from(JSON.stringify({...classroom(false),stacks:[{x:1,y:1,code:[["start"],["add",1.25]]}]})),"whole number"]
  ]){
    await send("bad.pocket",bytes);
    await page.waitForFunction(message=>document.querySelector("#title").textContent.includes(message),reason);
    assert.equal(await $("#name").inputValue(),original);
  }

  // Deterministically resolve the earlier file after its replacement, with no clock race.
  await page.evaluate(()=>{
    const read=File.prototype.text;
    File.prototype.text=function(){
      if(this.name!=="slow.pocket")return read.call(this);
      return new Promise(resolve=>{window.finishSlow=resolve;});
    };
    window.restoreReads=()=>{File.prototype.text=read;};
  });
  const delayRead=async()=>{
    await page.evaluate(()=>delete window.finishSlow);
    await send("slow.pocket",Buffer.from("{}"));
    await page.waitForFunction(()=>typeof window.finishSlow==="function");
  };
  await delayRead();
  await send("limit.pocket",Buffer.concat([fixture,Buffer.alloc(profile.maxFileBytes-fixture.length,32)]));
  await named("Second choice");await saved();
  await page.evaluate(game=>window.finishSlow(JSON.stringify(game)),{...classroom(true),name:"Late file"});
  const afterRace=await $("#name").inputValue();
  await click("files");
  await delayRead();
  await click("close");
  await click("new");
  await page.evaluate(()=>{window.finishSlow("{");window.restoreReads();});
  const afterCancel=await $("#title").textContent();
  await click("close");
  assert.deepEqual([afterRace,afterCancel],["Second choice","New project"],"Stale file reads changed the editor");
  await page.reload();await saved();await named("Second choice");
  console.log("PASS: malformed, oversized, exactly 2 MiB, superseded and cancelled imports");

  await $("#levelMode").selectOption("Advanced");
  await $("#boardOnly").uncheck();
  for(const [group,button,name] of [["Variables","makeData","speed"],["Variables","makeLocal","fuel"],["Lists","makeData","kit"]]){
    await $('#categories [data-group="'+group+'"]').click();
    page.once("dialog",d=>d.accept(name));
    await click(button);
    assert.match(await $("#notice").textContent(),/already exists/);
  }
  await click("save");await saved();
  const download=page.waitForEvent("download");
  await click("export");
  const out=JSON.parse(await readFile(await (await download).path(),"utf8"));
  assert.deepEqual([out.variables,out.lists,out.locals[0].names],[[" Speed "],[" Kit "],[" Fuel "]]);
  console.log("PASS: names with spaces survive duplicate checks, save and export");

  await click("files");
  await send("star-catcher.pocket",await readFile("teaching/star-catcher/star-catcher.pocket"));
  await named("Star Catcher workshop");await saved();
  await click("run");
  await page.waitForFunction(()=>document.querySelector("#screen").dataset.score==="1");
  await click("stop");
  assert.equal(await $("#screen").getAttribute("data-score"),"0");
  await click("run");await page.keyboard.down("ArrowRight");
  await page.waitForFunction(()=>document.querySelector("#screen").dataset.pilot==="120,54");
  await page.keyboard.up("ArrowRight");
  await click("stop");
  console.log("PASS: instructor file import, hands-free catch, reset and right edge");
}
