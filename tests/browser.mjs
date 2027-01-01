import {stressEditor} from "./limits-browser.mjs";
import {starter} from "../src/model.ts";
import {catalogue} from "./catalogue.mjs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
  headless: true,
});
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 820 },
    acceptDownloads: true, hasTouch:true,
  });
  page.on("requestfailed", (r) => console.error(r.url().slice(0, 200)));
  page.setDefaultTimeout(4000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  // Route only local build files. No network or persistent Chrome profile required.
  if (process.argv[2] === "bundle") {
    await page.route("https://studio.test/**", (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path !== "/" && !/^\/assets\/[\w.-]+$/.test(path))
        return route.abort();
      return route.fulfill({
        path: resolve("dist", path === "/" ? "index.html" : path.slice(1)),
      });
    });
  }
  if(process.argv[2]==="bundle")await page.addInitScript(fixture=>{
    if(sessionStorage.getItem("migration"))return;
    sessionStorage.setItem("migration","1");
    const req=indexedDB.open("pocket-blocks",1);
    req.onupgradeneeded=()=>req.result.createObjectStore("games",{keyPath:"id"}).put(fixture);
    req.onsuccess=()=>req.result.close();
  },{...starter(true),id:"legacy-example",name:"Star Catcher",updated:1});
  await page.addInitScript(()=>{
    window.played=[];
    const start=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(...args){
      window.played.push(this.frequency.value);
      return start.apply(this,args);
    };
  });
  await page.goto(
    process.argv[2] === "bundle"
      ? "https://studio.test/"
      : process.argv[2] ||
          pathToFileURL(resolve("dist/PocketBlocks.html")).href,
  );
  const $ = (selector) => page.locator(selector);
  const click = (id) => $("#" + id).click();
  const pilot = async () =>
    (await $("#screen").getAttribute("data-pilot")).split(",").map(Number);
  const saved = () =>
    page.waitForFunction(
      () => document.querySelector("#status")?.textContent === "Saved locally",
    );
  await saved();
  assert.equal(await $("#name").inputValue(), "Star Catcher");
  if(process.argv[2]==="bundle"){
    const migrated=await page.evaluate(()=>new Promise(resolve=>{
      const req=indexedDB.open("pocket-blocks");
      req.onsuccess=()=>{
        const db=req.result,get=db.transaction("games").objectStore("games").get("legacy-example");
        get.onsuccess=()=>{resolve([db.version,get.result?.name]);db.close();};
      };
    }));
    assert.deepEqual(migrated,[2,"Star Catcher"]);
  }
  assert.equal(await $("#levelMode").inputValue(),"Starter");
  const screenshot=async name=>{
    await page.setViewportSize({width:1610,height:1050});
    await $("#simTab").scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.screenshot({path:"dist/"+name+".png"});
    await page.setViewportSize({width:1366,height:820});
    await page.waitForTimeout(200);
  };
  await screenshot("Starter");
  const display=await $("#screen").boundingBox();
  const touchAt=async(x,y)=>page.touchscreen.tap(display.x+x*display.width/128,display.y+y*display.height/64);
  await touchAt(38,16);
  assert.equal(await $("#actor").inputValue(),"1");
  await touchAt(64,58);
  assert.equal(await $("#actor").inputValue(),"0");
  const pixel=(x,y)=>[display.x+x*display.width/128,display.y+y*display.height/64];
  await page.mouse.move(...pixel(64,58));
  await page.mouse.down();
  await page.mouse.move(...pixel(74,40),{steps:8});
  await page.mouse.up();
  const moved=await pilot();
  assert.ok(Math.abs(moved[0]-70)<=1&&Math.abs(moved[1]-36)<=1);
  await $("#pose summary").click();
  await $("#pose-vx").fill("1.5");
  assert.equal(await $("#pose-vx").evaluate(input=>input.validity.stepMismatch),process.argv[2]!=="bundle");
  await $("#pose-vx").fill("2");
  await click("poseApply");
  await saved();
  await screenshot("Stage");
  await page.reload();
  await saved();
  assert.deepEqual(await pilot(),moved);
  await $("#pose summary").click();
  assert.equal(await $("#pose-vx").inputValue(),"2");
  await click("poseClear");
  assert.deepEqual(await pilot(),[60,54]);
  await click("undo");
  assert.deepEqual(await pilot(),moved);
  await click("redo");
  assert.deepEqual(await pilot(),[60,54]);
  await $("#pose summary").click();
  await click("fullScreen");
  await page.waitForSelector("#simView.enlarged");
  await click("fullScreen");
  await page.waitForSelector("#simView:not(.enlarged)");
  console.log("PASS: touch selection, drag, pose, reload, clear, undo, redo, fullscreen");
  await click("run");
  await page.keyboard.down("ArrowLeft");
  await page.waitForFunction(
    () => parseInt(document.querySelector("#screen").dataset.pilot) < 60,
  );
  await page.keyboard.up("ArrowLeft");
  await click("pause");
  const frozen = await pilot();
  await page.waitForTimeout(120);
  assert.deepEqual(await pilot(), frozen);
  await click("stop");
  await click("palette");
  await click("palette");
  await click("new");
  await page.getByText("Blank project", { exact: false }).click();
  await $("#name").fill("Test flight");
  await click("sprites");
  await page.getByRole("button", { name: "Cat", exact: true }).click();
  await $("#grid").click({ position: { x: 60, y: 10 } });
  await click("undo");
  await click("redo");
  await click("blocks");
  const top = $(".blocklyWorkspace > .blocklyBlockCanvas > .blocklyDraggable");
  const every = top.filter({ hasText: /every.frame/i }).first();
  assert.equal(await $("#categories [data-group=Start], #categories [data-group=Game]").count(),0);
  await $("#categories [data-group=Variables]").click();
  assert.match(await $(".blocklyFlyout").first().textContent(),/score/);
  await $("#categories [data-group=Operators]").click();
  assert.match(await $(".blocklyFlyout").first().textContent(),/mod/);
  await $("#categories [data-group=Sensing]").click();
  assert.doesNotMatch(await $(".blocklyFlyout").first().textContent(),/mouse/i);
  await $("#categories [data-group=Motion]").click();
  const source = $(".blocklyFlyout .blocklyDraggable")
    .filter({ hasText: "D-pad" })
    .first();
  // Let the flyout settle after switching back from the sprite editor.
  await page.waitForFunction(()=>!document.querySelector(".blocklyDragging"));
  await page.waitForTimeout(350);
  const s = await source.boundingBox(),
    t = await every.boundingBox();
  assert.ok(s && t);
  await page.mouse.move(s.x + 18, s.y + 15);
  await page.mouse.down();
  await page.mouse.move(s.x + 32, s.y + 15, {steps:4});
  await page.waitForTimeout(100);
  await page.mouse.move(t.x + 18, t.y + t.height + 25, { steps: 25 });
  await page.mouse.move(t.x + 18, t.y + t.height + 10, { steps: 8 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await page.waitForTimeout(200);
  assert.match(await every.textContent(), /D-pad/);
  await every.locator("text").filter({hasText:/every/i}).first().click();
  await click("starBlock");
  await $("#categories [data-group=Favourites]").click();
  assert.match(await $(".blocklyFlyout").first().textContent(),/every.frame/i);
  await $("#categories [data-group=Recent]").click();
  assert.match(await $(".blocklyFlyout").first().textContent(),/D-pad/);
  await $("#categories [data-group=Motion]").click();
  const action=async(id)=>{await $("#organise summary").click();await click(id);};
  page.once("dialog",d=>d.accept("Move with arrows"));
  await action("noteStack");
  assert.match(await $("#blockTip").textContent(),/Move with arrows/);
  const count=await top.count();
  await action("copyStack");
  await action("pasteStack");
  await page.waitForTimeout(250);
  assert.equal(await top.count(),count+1);
  await click("undo");
  assert.equal(await top.count(),count);
  console.log("PASS: favourites, recent, comment, script copy, paste and undo");
  await click("run");
  await $("[data-key=Right]").click();
  await page.waitForFunction(
    () => parseInt(document.querySelector("#screen").dataset.pilot) > 60,
  );
  await click("stop");
  await $("#debugger summary").click();
  await click("boundsView");await click("gridView");
  await click("stepFrame");
  assert.match(await $("#inspection").textContent(),/Frame 1 /);
  assert.equal(await $("#state").textContent(),"Paused");
  await screenshot("Debug");
  await $("#debugger summary").click();await click("stop");
  await every.locator("text").filter({hasText:/^move$/}).first().click();
  await action("explainBlock");
  await $("#content button").filter({hasText:"Expand into button checks"}).click();
  assert.doesNotMatch(await every.textContent(),/D-pad/);
  await click("undo");assert.match(await every.textContent(),/D-pad/);
  console.log("PASS: step, grid, hitboxes, editable movement expansion and undo");
  await every.locator("text").filter({hasText:/^move$/}).first().click();
  await action("tutorButton");
  if(process.argv[2]==="bundle"){
    await page.evaluate(()=>Object.defineProperty(window,"LanguageModel",{configurable:true,value:{
      availability:async()=>"available",
      create:async()=>({prompt:async()=>"2|What changes when the sprite takes a bigger step?",destroy(){}})
    }}));
    await click("askTutor");await $("#applyTutor").waitFor();
    assert.match(await $("#tutorReply").textContent(),/AI hint/);
    await page.evaluate(()=>delete window.LanguageModel);
  }else await $("#tryChanges button").last().click();
  assert.match(await $("#tutorPreview").textContent(),/from 2 to 3/);
  assert.match(await every.textContent(),/2/);
  await screenshot("Tutor");
  await click("applyTutor");await saved();assert.match(await every.textContent(),/3/);
  await click("undo");assert.match(await every.textContent(),/2/);
  console.log("PASS: tutor preview, apply and undo, with a simulated provider in bundle mode");
  const speed = every.locator("text").filter({ hasText: /^2$/ }).first();
  await speed.click();
  await $(".blocklyHtmlInput").fill("4.8");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(250);
  assert.match(await every.textContent(), /5/);
  await click("run");
  await page.keyboard.press("ArrowUp");
  await page.waitForFunction(
    () => document.querySelector("#screen").dataset.pilot.split(",")[1] < 28,
  );
  assert.equal((28 - (await pilot())[1]) % 5, 0);
  await click("save");
  await saved();
  await page.reload();
  await saved();
  assert.equal(await $("#name").inputValue(), "Test flight");
  assert.match(await every.textContent(), /5/);
  const download = page.waitForEvent("download");
  await click("export");
  const file = await (await download).path();
  const data = JSON.parse(await readFile(file, "utf8"));
  assert.equal(data.art[0][0], 193);
  assert.equal(data.stacks[1].note,"Move with arrows");
  assert.deepEqual(data.stacks[1].code, [["tick"], ["steer", "D-pad", 5]]);
  await click("files");
  await page.getByText("Star Catcher", { exact: false }).last().click();
  assert.equal(await $("#name").inputValue(), "Star Catcher");
  await click("files");
  await $("#import").setInputFiles(file);
  await page.waitForFunction(
    () => document.querySelector("#name").value === "Test flight",
  );
  await click("new");
  await page.locator("#content button").filter({hasText:"Blink"}).click();
  await saved();
  assert.match(await $("#rgb").getAttribute("title"),/red/);
  await click("run");
  await page.waitForFunction(()=>document.querySelector("#rgb").title.includes("blue"));
  await click("stop");
  await click("chipTab");
  assert.match(await $("#cpp").textContent(), /counter == 2/);
  const exported = page.waitForEvent("download");
  await click("ino");
  const sketch = await readFile(await (await exported).path(), "utf8");
  assert.match(sketch,/void onStart/);
  assert.match(sketch,/#define PB_HANDHELD 0/);
  await page.reload();
  await saved();
  await click("chipTab");
  assert.match(await $("#cpp").textContent(),/frame % 15/);
  await click("simTab");
  const beforeFilter=await $(".blocklyWorkspace > .blocklyBlockCanvas").first().textContent();
  await $("#levelMode").selectOption("Standard");
  await $("#findBlock").fill("wait seconds");
  assert.ok(await $(".blocklyFlyout .blocklyDraggable").count()>0);
  await $("#boardOnly").check();
  assert.equal(await $(".blocklyFlyout .blocklyDraggable").count(),0);
  await $("#levelMode").selectOption("Advanced");
  await $("#boardOnly").uncheck();
  await $("#findBlock").fill("");
  assert.equal(await $(".blocklyWorkspace > .blocklyBlockCanvas").first().textContent(),beforeFilter);
  for(const category of ["Motion","Looks","Events","Sound","Control","Variables","Lists","My Blocks","Sensing","Board","Operators"]){
    await page.locator("#categories button").filter({hasText:category}).click();
    assert.ok(await page.locator(".blocklyFlyout .blocklyDraggable").count()>0);
  }
  assert.ok(await page.locator(".blocklyFlyout .blocklyDraggable").count()>=20);
  await click("new");
  await page.locator("#content button").filter({hasText:"Sound lab"}).click();
  await saved();
  await click("run");
  await page.waitForFunction(()=>window.played.includes(330));
  await page.keyboard.press("KeyX");
  await page.waitForFunction(()=>window.played.includes(165));
  await click("chipTab");
  assert.match(await $("#cpp").textContent(), /int64_t\(110\)/);
  assert.match(await $("#cpp").textContent(), /play\(vars\[0\]/);
  await click("stop");
  await click("new");
  await page.locator("#content button").filter({hasText:"Blink"}).click();
  await saved();
  // A fake serial port and drive exercise the upload UI without USB hardware.
  if (process.argv[2] === "bundle") {
    await page.addInitScript(() => {
      window.rates = [];
      Object.defineProperty(navigator,"serial",{value:{requestPort:async()=>({
        open:async options=>{window.rates.push(options.baudRate);},
        readable:new ReadableStream({
          start(c) {
            c.enqueue(new TextEncoder().encode("PocketBlocks/XIAO-"));
            c.enqueue(new TextEncoder().encode("RP2040/1\r\n"));
          }
        }),
        close:async()=>{}
      })}});
    });
    const html = (await readFile("dist/index.html","utf8")).replace("</head>",
      '<meta name="pocket-helper" content="test"></head>');
    await page.route("https://studio.test/",r=>r.fulfill({contentType:"text/html",body:html}));
    const calls=[];
    for(const path of ["build","arm","flash"]) await page.route("https://studio.test/"+path,r=>{
      calls.push([path,r.request().headers()["x-pocket"]]);
      return r.fulfill({json:{id:"mock",ram:1024,flash:8192}});
    });
    await page.reload();
    await saved();
    await click("chipTab");
    await click("compile");
    await page.waitForSelector("#flash:enabled");
    page.once("dialog",d=>d.accept());
    await click("flash");
    await page.waitForSelector("#flash:enabled");
    assert.match(await $("#report").textContent(),/UF2 copied/);
    assert.deepEqual(await page.evaluate(()=>window.rates),[115200,1200]);
    assert.deepEqual(calls,[["build","test"],["arm","test"],["flash","test"]]);
    await $("#hardware").selectOption("kit");
    assert.equal(await $("#flash").isDisabled(),true);
  }
  // Exercise real Zelos connections and the exported AST, not just the engine.
  await click("simTab");
  await click("files");
  const fixture={...data,name:"Socket test",stacks:[
    {x:40,y:40,code:[["start"],["assign","speed",6],["set",["plus",31,1]],["call","jump",42]]},
    {x:40,y:400,code:[["define","jump"],["score",["argument"]]]}
  ]};
  await $("#import").setInputFiles({name:"socket.pocket",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))});
  await page.waitForFunction(()=>document.querySelector("#name").value==="Socket test");
  const category=name=>page.locator("#categories button").filter({hasText:name}).click();
  await category("Variables");
  page.once("dialog",d=>d.accept("height"));
  await click("makeData");
  await category("Operators");
  await category("Variables");
  const names=$(".blocklyFlyout .blocklyDraggable");
  assert.ok(await names.filter({hasText:"height"}).count());
  const dragVariable=async number=>{
    const src=names.filter({hasText:/^speed$/}).first();
    const shadow=top.locator("text").filter({hasText:new RegExp("^"+number+"$")}).first();
    await src.waitFor({state:"visible"});
    await shadow.waitFor({state:"visible"});
    await page.waitForTimeout(250);
    const from=await src.boundingBox(), to=await shadow.boundingBox();
    const x=from.x+from.width/2,y=from.y+from.height/2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+22,y,{steps:5});
    await page.waitForTimeout(100);
    await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:35});
    await page.waitForTimeout(160);
    await page.mouse.up();
    await page.waitForTimeout(250);
    if(await shadow.count())console.error("Missed socket", {from,to},await top.evaluateAll(nodes=>nodes.map(n=>[n.textContent,n.getBoundingClientRect().toJSON()])));
    await shadow.waitFor({state:"detached"});
  };
  await dragVariable(31);
  await dragVariable(42);
  await click("save");
  await saved();
  await page.reload();
  await saved();
  assert.match(await $("#rgb").getAttribute("title"),/Counter 7/);
  assert.equal(await $("#screen").getAttribute("data-score"),"6");
  await category("Variables");
  assert.ok(await names.filter({hasText:"height"}).count());
  await click("sprites");
  page.once("dialog",d=>d.accept("Gem"));
  await click("addSprite");
  assert.equal(await $("#actor").inputValue(),"2");
  await click("blocks");
  await category("Events");
  await $("#actor").selectOption("0");
  const saveSocket=page.waitForEvent("download");
  await click("export");
  const result=JSON.parse(await readFile(await (await saveSocket).path(),"utf8"));
  assert.deepEqual(result.stacks[0].code.slice(2),[["set",["plus",["variable","speed"],1]],["call","jump",["variable","speed"]]]);
  assert.equal(result.names[2],"Gem");
  assert.equal(result.stacks[2].actor,"Sprite3");
  await click("new");
  await page.locator("#content button").filter({hasText:"Firefly Pass"}).click();
  await saved();
  assert.equal(await $("#name").inputValue(),"Firefly Pass");
  assert.deepEqual(await pilot(),[24,28]);
  await click("run");
  await page.waitForTimeout(300);
  assert.deepEqual(await pilot(),[24,28]);
  await page.keyboard.press("KeyZ");
  await page.waitForFunction(()=>Number(document.querySelector("#screen").dataset.pilot.split(",")[1])<28);
  await page.waitForFunction(()=>document.querySelector("#state").textContent==="Game over");
  await $("[data-key=Menu]").click();
  await page.waitForFunction(()=>document.querySelector("#state").textContent==="Running");
  await $("[data-key=A]").click();
  await page.waitForFunction(()=>Number(document.querySelector("#screen").dataset.pilot.split(",")[1])<28);
  await click("stop");
  await click("chipTab");
  assert.match(await $("#cpp").textContent(),/star\.tile = 0/);
  await click("simTab");
  await category("Motion");
  const downloadProject=async()=>{
    const event=page.waitForEvent("download");
    await click("export");
    return JSON.parse(await readFile(await (await event).path(),"utf8"));
  };
  const program=g=>g.stacks.map(s=>JSON.stringify(s.code)).sort();
  const firefly=JSON.parse(await readFile("examples/firefly.pocket","utf8"));
  assert.deepEqual(program(await downloadProject()),program(firefly));
  // Edit a sentinel to force a fresh read of every loaded Blockly stack.
  // Each batch stays below the cartridge's block limit.
  for(let i=0;i<catalogue.length;i+=48){
    const name="Round trip "+i;
    const stacks=catalogue.slice(i,i+48).map(({block},n)=>({x:42,y:210+n*185,code:[block]}));
    stacks.unshift({x:42,y:40,code:[["start"],["set",761]]});
    await click("files");
    await $("#import").setInputFiles({name:"catalogue.pocket",mimeType:"application/json",
      buffer:Buffer.from(JSON.stringify({...data,whole:undefined,name,stacks}))});
    await page.waitForFunction(n=>document.querySelector("#name").value===n,name);
    await top.locator("text").filter({hasText:/^761$/}).first().click();
    await $(".blocklyHtmlInput").fill("762");
    await page.keyboard.press("Enter");
    await page.waitForFunction(()=>document.querySelector("#rgb").title.includes("Counter 762"));
    await saved();
    stacks[0].code[1][1]=762;
    assert.deepEqual(program(await downloadProject()),program({stacks}));
  }
  // With no Star actor, the Star library costume must still be selectable.
  // Change another field so a bad Blockly dropdown cannot hide in cached JSON.
  const single={version:2,profile:"mono128",name:"Single actor",art:[data.art[0]],
    ids:["Pilot"],order:["Pilot"],names:["Player"],
    stacks:[{x:42,y:40,code:[["start"],["costume","Star"],["set",713]]}]};
  await click("files");
  await $("#import").setInputFiles({name:"single.pocket",mimeType:"application/json",
    buffer:Buffer.from(JSON.stringify(single))});
  await page.waitForFunction(()=>document.querySelector("#name").value==="Single actor");
  await top.locator("text").filter({hasText:/^713$/}).first().click();
  await $(".blocklyHtmlInput").fill("714");
  await page.keyboard.press("Enter");
  await page.waitForFunction(()=>document.querySelector("#rgb").title.includes("Counter 714"));
  assert.deepEqual((await downloadProject()).stacks[0].code,[["start"],["costume","Star"],["set",714]]);
  console.log("PASS: Star costume round trip without the Star actor");
  // Build a custom two-frame animation and inspect the portable project.
  await click("new");
  await page.getByText("Blank project",{exact:false}).click();
  await saved();
  await category("Variables");
  page.once("dialog",d=>d.accept("lift"));
  await click("makeLocal");
  assert.ok(await names.filter({hasText:"lift"}).count());
  await click("sprites");
  await $("#preset").selectOption("16");
  await page.once("dialog",d=>d.accept("Flutter"));
  await click("addClip");
  await click("copyFrame");
  await click("onion");
  await click("line");
  const drawLine=async()=>{
    await $("#grid").scrollIntoViewIfNeeded();
    const r=await $("#grid").boundingBox();
    await page.mouse.move(r.x+r.width*0.15,r.y+r.height*0.2);
    await page.mouse.down();
    await page.mouse.move(r.x+r.width*0.7,r.y+r.height*0.8,{steps:9});
    await page.mouse.up();
  };
  await drawLine();
  await click("prevFrame");
  await click("nextFrame");
  await click("boxTool");await drawLine();
  await click("loopClip");await click("startClip");
  await $("#frameTicks").fill("12");await $("#frameTicks").press("Tab");
  await click("playClip");
  await page.waitForFunction(()=>document.querySelector("#playClip").textContent==="Play");
  await screenshot("SpriteStudio");
  const picture=await $("#animPreview").screenshot();
  await click("clear");
  await $("#picture").setInputFiles({name:"art.png",mimeType:"image/png",buffer:picture});
  await page.waitForFunction(()=>{
    const ctx=document.querySelector("#animPreview").getContext("2d");
    return ctx.getImageData(0,0,104,104).data.some((v,i)=>i%4===0&&v===24);
  });
  page.once("dialog",d=>d.accept("Twin"));
  await click("duplicateSprite");
  assert.equal(await $("#actor").inputValue(),"2");
  await click("lowerSprite");
  await click("raiseSprite");
  page.once("dialog",d=>d.accept());
  await click("deleteSprite");await click("undo");
  assert.equal(await $("#characters button").count(),3);
  await click("redo");
  await click("save");await saved();
  await page.reload();await saved();
  const animated=await downloadProject(),sheet=animated.sheets[0];
  assert.equal(animated.version,2);
  assert.equal(sheet.clips[1].name,"Flutter");
  assert.equal(sheet.initial,sheet.clips[1].id);
  assert.equal(sheet.clips[1].frames[1].ticks,12);
  assert.notDeepEqual(sheet.clips[1].frames[0].rows,sheet.clips[1].frames[1].rows);
  assert.ok(sheet.box.w>1&&sheet.box.w<16);
  assert.deepEqual(animated.locals[0].names,["lift"]);
  await click("chipTab");
  assert.match(await $("#cpp").textContent(),/custom artwork/);
  await click("simTab");
  await click("files");await $("#import").setInputFiles({name:"animated.pocket",mimeType:"application/json",
    buffer:Buffer.from(JSON.stringify({...animated,name:"Costume test"}))});
  await page.waitForFunction(()=>document.querySelector("#name").value==="Costume test");
  assert.deepEqual((await downloadProject()).sheets,animated.sheets);
  console.log("PASS: sprite lifecycle, local declaration, drawing, animation, hitbox, undo and import");
  await click("new");
  await $("#content button").filter({hasText:"Night Bloom"}).click();
  await click("run");
  await page.keyboard.down("ArrowRight");
  await page.waitForFunction(()=>parseInt(document.querySelector("#screen").dataset.pilot)>=64);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.press("KeyZ");
  await page.waitForFunction(()=>document.querySelector("#screen").dataset.score==="1");
  await click("stop");
  assert.equal(await $("#screen").getAttribute("data-score"),"0");
  console.log("PASS: PNG import and animated collection through the public editor");
  await click("new");
  await page.getByText("Blank project",{exact:false}).click();
  await saved();
  await click("sprites");
  await $("#behaviours summary").click();
  await $("#behaviour").selectOption("2");
  await click("applyBehaviour");
  assert.ok((await downloadProject()).stacks.some(s=>s.code.some(line=>line[0]==="gravity")));
  await click("undo");assert.equal((await downloadProject()).stacks.length,2);
  await click("redo");
  await click("run");
  await page.waitForFunction(()=>Number(document.querySelector("#screen").dataset.pilot.split(",")[1])===56);
  await page.keyboard.press("KeyZ");
  await page.waitForFunction(()=>Number(document.querySelector("#screen").dataset.pilot.split(",")[1])<55);
  await click("stop");
  await category("Physics");
  assert.ok(await names.filter({hasText:/gravity/}).count());
  for(const [name,path] of [["Rooftop Relay","rooftop"],["Prism Rally","prism"]]){
    await click("new");await $("#content button").filter({hasText:name}).click();
    await saved();
    const game=await downloadProject();
    assert.deepEqual(program(game),program(JSON.parse(await readFile("examples/"+path+".pocket","utf8"))));
    if(path==="rooftop"){
      await screenshot("Physics");
      await click("run");await page.keyboard.press("KeyZ");
      await page.waitForFunction(()=>Number(document.querySelector("#screen").dataset.pilot.split(",")[1])<44);
      await page.waitForFunction(()=>document.querySelector("#state").textContent==="Game over",{},{timeout:6500});
      await $("[data-key=Menu]").click();
      await page.waitForFunction(()=>document.querySelector("#state").textContent==="Running");
    }else{
      await click("run");await page.keyboard.press("KeyZ");
      await page.keyboard.down("ArrowRight");
      await page.waitForFunction(()=>parseInt(document.querySelector("#screen").dataset.pilot)>=104);
      await page.keyboard.up("ArrowRight");
      await page.waitForFunction(()=>document.querySelector("#screen").dataset.score==="1");
    }
    await click("stop");
  }
  console.log("PASS: editable flying scripts, one-step undo, rooftop jump and retry, paddle return and exports");
  await click("new");await $("#content button").filter({hasText:"Pulse Check"}).click();
  await saved();
  await category("Drawing");
  assert.ok(await names.filter({hasText:"rectangle"}).count());
  assert.deepEqual(program(await downloadProject()),program(JSON.parse(await readFile("examples/pulse.pocket","utf8"))));
  await click("run");
  await page.waitForFunction(()=>document.querySelector("#screen").getContext("2d").getImageData(64,20,1,1).data[0]===24);
  await screenshot("Drawing");
  await page.keyboard.press("KeyZ");
  await page.waitForFunction(()=>document.querySelector("#screen").dataset.score==="1");
  await click("stop");
  console.log("PASS: clipped drawing, reaction game and graphics export");
  await click("worlds");
  await $("#mapBoard").click({position:{x:10,y:12}});
  await click("mapUndo");await click("mapRedo");await click("addMap");
  await $("#mapName").fill("Castle");await $("#mapName").press("Tab");
  await $("#mapTool").selectOption("Place spawn");
  await $("#mapBoard").click({position:{x:39,y:80}});
  await screenshot("Worlds");
  await click("mapSave");await saved();
  const atlas=(await downloadProject()).maps;
  assert.equal(atlas.levels[0].layers[0][0],1);
  assert.equal(atlas.levels[1].name,"Castle");
  assert.equal(atlas.levels[1].spawns[0].x,1);
  await click("undo");await saved();assert.equal((await downloadProject()).maps,undefined);
  await click("redo");await saved();assert.deepEqual((await downloadProject()).maps,atlas);
  console.log("PASS: map painting, spawn placement, scene rename, project undo and export");
  await click("new");await $("#content button").filter({hasText:"Keylight"}).click();
  await click("run");await page.keyboard.press("KeyZ");
  await page.waitForFunction(()=>document.querySelector("#screen").dataset.pilot==="8,16");
  await page.keyboard.down("ArrowRight");
  await page.waitForFunction(()=>document.querySelector("#screen").dataset.score==="1");
  await page.keyboard.up("ArrowRight");await click("stop");
  await action("manageData");
  await $("#content input[aria-label='Rename key']").fill("token");
  await $("#content button").filter({hasText:"Rename"}).first().click();await saved();
  assert.ok(JSON.stringify((await downloadProject()).stacks).includes('"token"'));
  await click("undo");await saved();
  for(const [name,file] of [["Ribbon Run","trail"],["Beacon Guard","beacon"]]){
    await click("new");await $("#content button").filter({hasText:name}).click();
    await saved();await click("run");
    if(file==="beacon")await page.keyboard.down("KeyZ");
    await page.waitForFunction(()=>Number(document.querySelector("#screen").dataset.score)>0);
    await page.keyboard.up("KeyZ");await click("stop");
    assert.deepEqual(program(await downloadProject()),program(JSON.parse(await readFile("examples/"+file+".pocket","utf8"))));
  }
  console.log("PASS: scoped name changes, growing trail and function-based clone waves");
  await click("learn");assert.equal(await $("#content button").count(),16);
  await $("#content button").filter({hasText:"Move on purpose"}).click();
  await $("#content button").filter({hasText:"Open example"}).click();
  await click("hintLesson");await click("findLesson");assert.equal(await $("#findBlock").inputValue(),"steer");
  await click("run");await page.keyboard.down("ArrowRight");
  await page.waitForFunction(()=>document.querySelector("#challenge").textContent.includes("Goal reached"));
  await page.keyboard.up("ArrowRight");await click("stop");await screenshot("Learn");
  await click("learn");await $("#content button").filter({hasText:"Move on purpose"}).click();
  await $("#content button").filter({hasText:"Resume lesson"}).click();
  await page.waitForFunction(()=>!document.querySelector("#dialog").open);
  assert.match(await $("#challenge").textContent(),/Goal reached/);
  await click("skipLesson");await $("#findBlock").fill("");
  console.log("PASS: Learn movement, behaviour goal and local resume");
  await action("openSound");
  await $("#noteGrid [aria-label='C step 2']").click();await $("#bpm").fill("100");
  await click("hearSteps");await screenshot("Sound");await click("applySteps");await saved();
  assert.ok((await downloadProject()).stacks.some(s=>s.code[1]?.[0]==="sequence"&&s.code[1][1]==="AA......"&&s.code[1][2]===100));
  await click("undo");await saved();assert.ok(!(await downloadProject()).stacks.some(s=>s.code[1]?.[0]==="sequence"));
  console.log("PASS: note grid, sound preview, sequence export and undo");
  await click("new");await $("#content button").filter({hasText:"Save Check"}).click();
  await click("run");await page.keyboard.press("KeyZ");
  await page.waitForFunction(()=>document.querySelector("#screen").dataset.score==="1");
  await click("stop");assert.equal(await $("#screen").getAttribute("data-score"),"1");
  await click("chipTab");assert.match(await $("#boardExtras").textContent(),/D9/);
  await click("simTab");
  console.log("PASS: save slot round trip, native board profile and extension warning");
  await click("files");
  await $("#projectSearch").fill("Save Check");
  const card=$("#cards article").first();
  await card.locator("button").filter({hasText:"Rename"}).waitFor();
  page.once("dialog",d=>d.accept("My saves"));await card.getByText("Rename").click();
  await page.waitForFunction(()=>document.querySelector("#name").value==="My saves");
  await $("#projectSearch").fill("My saves");
  page.once("dialog",d=>d.accept("Workshop"));await card.getByText("Move",{exact:true}).click();
  await page.waitForFunction(()=>document.querySelector("#folder").options.length>1);
  await $("#folder").selectOption("Workshop");await screenshot("Projects");
  await card.getByText("Earlier versions").click();await $(".earlier button").first().waitFor();
  await card.getByText("Trash",{exact:true}).click();await page.waitForFunction(()=>!document.querySelector("#dialog").open);
  await saved();await click("files");await $("#libraryView").selectOption("Trash");
  await $("#cards button").filter({hasText:"Restore"}).first().click();
  await page.waitForFunction(()=>document.querySelector("#libraryNote").textContent.includes("Restored"));
  await $("#libraryView").selectOption("All");await $("#projectSearch").fill("My saves");
  await $(".projectCard").first().click();await saved();assert.equal(await $("#name").inputValue(),"My saves");
  await click("files");
  const templatePrompt=async d=>{await d.accept(d.message().startsWith("Template")?"Workshop kit":"Reach the flag.");};
  page.on("dialog",templatePrompt);await click("saveTemplate");
  await page.waitForFunction(()=>document.querySelector("#libraryNote").textContent.includes("editable copy"));
  page.off("dialog",templatePrompt);
  await $(".projectCard").filter({hasText:"Workshop kit"}).first().click();await saved();
  assert.equal(await $("#name").inputValue(),"Workshop kit");
  assert.equal(await $("#hint").textContent(),"Reach the flag.");
  console.log("PASS: folder, search, rename, template remix, version history, trash and restore");
  const scrolling=JSON.parse(await readFile("examples/keylight.pocket","utf8"));
  scrolling.name="Camera check";
  scrolling.maps.levels=[scrolling.maps.levels[2]];
  scrolling.maps.levels[0].spawns[0].x=20;
  scrolling.stacks=[
    {x:16,y:20,code:[["start"],["tracking","Pilot",1]]},
    {x:16,y:180,code:[["tick"],["if",["touching","edge"],[["score",1]]]]},
    {x:480,y:20,code:[["press","A"],["checkpoint","save"],["camera",0,0],["goXY",0,0],["checkpoint","restore"]]},
    {x:480,y:380,code:[["press","B"],["score",["screenPos","x"]]]}
  ];
  await click("files");
  await $("#import").setInputFiles({name:"camera.pocket",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(scrolling))});
  await page.waitForFunction(()=>document.querySelector("#name").value==="Camera check");await saved();
  await click("run");await page.keyboard.press("KeyZ");await page.waitForTimeout(220);
  assert.equal(await $("#screen").getAttribute("data-pilot"),"160,16");
  assert.equal(await $("#screen").getAttribute("data-score"),"0");
  await page.keyboard.press("KeyX");
  await page.waitForFunction(()=>document.querySelector("#screen").dataset.score==="96");
  await click("stop");console.log("PASS: restored camera and world edge sensor after import");
  // A second student path uses Chromium's touch input to build from blank.
  await click("new");
  await page.getByText("Blank project",{exact:false}).click();
  await $("#levelMode").selectOption("Starter");
  await $("#categories [data-group=Motion]").tap();
  await page.waitForTimeout(300);
  const touch=await page.context().newCDPSession(page);
  const sendTouch=(type,x,y)=>touch.send("Input.dispatchTouchEvent",{
    type,touchPoints:type==="touchEnd"?[]:[{x,y,id:1}]});
  const startTouch=await source.boundingBox(),endTouch=await every.boundingBox();
  const fromX=startTouch.x+18,fromY=startTouch.y+15;
  const toX=endTouch.x+18,toY=endTouch.y+endTouch.height+10;
  await sendTouch("touchStart",fromX,fromY);
  for(let i=1;i<=30;i++){
    await sendTouch("touchMove",fromX+(toX-fromX)*i/30,fromY+(toY-fromY)*i/30);
    await page.waitForTimeout(12);
  }
  await page.waitForTimeout(150);
  await sendTouch("touchEnd");
  await touch.detach();
  await page.waitForTimeout(250);
  assert.match(await every.textContent(),/D-pad/);
  await $("#run").tap();
  await $("[data-key=Right]").tap();
  await page.waitForFunction(()=>parseInt(document.querySelector("#screen").dataset.pilot)>60);
  await click("stop");
  assert.deepEqual(await pilot(),[60,28]);
  await $("#organise summary").click();
  await $("#snapGrid").check();
  await click("tidy");
  await page.waitForTimeout(250);
  const tidyGame=await downloadProject();
  assert.deepEqual(tidyGame.stacks.map(item=>item.code),[[["start"],["place","Pilot",60,28]],[["tick"],["steer","D-pad",2]]]);
  await action("resetZoom");
  await $("#levelMode").selectOption("Advanced");
  console.log("PASS: built movement by touch, ran with virtual keys, tidied and exported");
  // Import a project above the old limit, edit it, switch sprites, undo and
  // redo, then overflow the document by one definition and recover.
  const limitStacks=Array.from({length:8},(_,i)=>({
    x:38+i*350,y:35,code:[["start"],...Array.from({length:63},()=>["add",1])]
  }));
  limitStacks[0].code[1]=["add",711];
  await click("files");
  await $("#import").setInputFiles({name:"limit.pocket",mimeType:"application/json",
    buffer:Buffer.from(JSON.stringify({...data,name:"Limit",stacks:limitStacks}))});
  await page.waitForFunction(()=>document.querySelector("#name").value==="Limit",null,{timeout:15000});
  await saved();
  assert.match(await $("#resources").textContent(),/512 \/ 512/);
  await top.locator("text").filter({hasText:/^711$/}).first().click();
  await $(".blocklyHtmlInput").fill("712");
  await page.keyboard.press("Enter");
  await page.waitForFunction(()=>document.querySelector("#rgb").title.includes("Counter 1215"));
  await $("#actor").selectOption("1");
  await click("undo");
  assert.equal(await $("#actor").inputValue(),"0");
  assert.match(await $("#rgb").getAttribute("title"),/Counter 1214/);
  await click("redo");
  assert.match(await $("#rgb").getAttribute("title"),/Counter 1215/);
  await category("My Blocks");
  page.once("dialog",d=>d.accept("one too many"));
  await click("makeData");
  await page.waitForFunction(()=>document.querySelector("#notice").textContent.includes("exceeds 512"));
  await click("sprites");
  assert.ok(await $("#coding").isVisible());
  assert.ok(await $("#art").isHidden());
  assert.match(await $("#notice").textContent(),/exceeds 512/);
  await click("undo");
  await click("save");
  await saved();
  await page.reload();
  await saved();
  assert.match(await $("#rgb").getAttribute("title"),/Counter 1215/);
  assert.equal((await downloadProject()).stacks.length,8);
  console.log("PASS: 512 blocks, overflow recovery, undo across sprite switches and IndexedDB reload");
  console.log("PASS: Firefly controls, retry, export and "+catalogue.length+" Blockly round trips");
  await stressEditor(page);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: demo, pause, new project, art, Blockly drag and edit, virtual and keyboard input, IndexedDB reload, export, project switching, import",
  );
} catch (e) {
  console.error(errors);
  throw e;
} finally {
  await browser.close();
}
