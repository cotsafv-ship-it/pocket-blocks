import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { classroom, starter, lightLesson, soundLesson } from "../src/model.ts";
import { makeCompiler } from "../src/compiler.ts";
import { inspect } from "./check.mjs";

const board = "rp2040:rp2040:seeed_xiao_rp2040";
const compile = makeCompiler();
export async function build(game, handheld) {
  if(typeof handheld !== "boolean") throw Error("Choose a hardware profile");
  const { sketch, loose }=compile(game,handheld);
  if(loose || !game.stacks.length) throw Error("Connect blocks to events before uploading");
  const dir=await mkdtemp(join(tmpdir(),"pocket-"));
  try {
    const src=join(dir,"Pocket"), dest=join(dir,"out");
    await mkdir(src);
    await writeFile(join(src,"Pocket.ino"),sketch);
    try {
      await promisify(execFile)("arduino-cli",["compile","--fqbn",board,
        "--output-dir",dest,src],{timeout:180000, maxBuffer:4*1024*1024});
    } catch (err) {
      console.error(err.stderr || err.message);
      throw Error(err.code==="ENOENT" ? "Install Arduino CLI and the RP2040 core first."
        : "Arduino build failed. Check the terminal and installed board core.");
    }
    const uf2=await readFile(join(dest,"Pocket.ino.uf2"));
    const elf=await readFile(join(dest,"Pocket.ino.elf"));
    return {uf2, ...inspect(uf2,elf)};
  } finally {
    await rm(dir,{recursive:true,force:true});
  }
}

if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  await mkdir("dist",{recursive:true});
  const boardCheck=JSON.parse(await readFile(new URL("../examples/boardcheck.pocket",import.meta.url),"utf8"));
  const saveCheck=JSON.parse(await readFile(new URL("../examples/savecheck.pocket",import.meta.url),"utf8"));
  const firefly=JSON.parse(await readFile(new URL("../examples/firefly.pocket",import.meta.url),"utf8"));
  const pose={...starter(false),version:2,ids:["Pilot","Sprite3"],order:["Sprite3","Pilot"],starts:[{actor:"Pilot",x:12,y:24,angle:45,vx:1,vy:-0.5,visible:true}]};
  pose.stacks[1].code.push(["bounce"]);
  for (const [name,game,handheld] of [["Blink",lightLesson(),false],["SoundLab",soundLesson(),true],["StarCatcher",classroom(true),true],["FireflyPass",firefly,true],["StartingPose",pose,true],["BoardCheck",boardCheck,true],["SaveCheck",saveCheck,true]]) {
    const {uf2,...usage}=await build(game,handheld);
    console.log(name,usage);
    await writeFile("dist/"+name+".uf2",uf2);
  }
}
