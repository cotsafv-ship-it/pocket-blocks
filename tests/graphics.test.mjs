import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Machine} from "../src/engine.ts";
import {starter,decode} from "../src/model.ts";
import {draw} from "../src/render.ts";
const run=(...ops)=>new Machine(decode({...starter(false),stacks:[{x:0,y:0,code:[["start"],...ops]}]}));
function raster(m){
  const pixels=new Uint8Array(8192);
  const ctx={save(){},restore(){},fillRect(x,y,w,h){
    for(let i=Math.max(0,x);i<Math.min(128,x+w);i++)
      for(let j=Math.max(0,y);j<Math.min(64,y+h);j++)
        pixels[128*j+i]=Number(this.fillStyle==="#182641");
  }};
  draw(ctx,m,[]);
  return (x,y)=>pixels[128*y+x];
}
test("clip shapes at four edges, isolate rows and consume all six sockets",()=>{
  const m=run(["hide"],["segment",-100000,0,100000,0],["segment",127,-20,127,9000],
    ["rectangle","filled",-3,62,5,30],["circle","filled",64,63,2],["triangle",1,1,6,1,1,6]);
  const p=raster(m);
  for(const [x,y] of [[0,0],[127,0],[127,63],[1,63],[1,62],[64,61],[6,1],[1,6]])assert.equal(p(x,y),1);
  for(const [x,y] of [[2,63],[64,60],[0,1],[2,2]])assert.equal(p(x,y),0);
  assert.equal(m.value(["pixelAt",128,0]),false);
  assert.equal(m.value(["pixelAt",["plus",63,1],61]),true);
});
test("drawing behind a transformed clone, paper over it, transparent erasure and HUD precedence",()=>{
  const m=run(["place","Pilot",20,20],["sizeTo",200],["clone","myself"],["hide"],
    ["plane","back"],["dot",0,0],["plane","front"],["pen","paper"],["dot",23,16],["dot",24,16],
    ["pen","transparent"],["dot",24,16],["dot",5,1],["hud","on"]);
  const p=raster(m);
  assert.equal(p(0,0),1);assert.equal(p(23,16),0);assert.equal(p(24,16),1);assert.equal(p(5,1),1);
});
test("ink, masks, text and stamps have predictable coverage and reset cleanly",()=>{
  const m=run(["stamp","Pilot",0,0],["printText","A",10,5],["printNumber",9,30,0],["meter","health",1,1,12,32,20],
    ["dither","checker"],["rectangle","filled",50,50,10,10],["dither","solid"],["pen","invert"],["dot",3,0]);
  for(const [x,y] of [[4,0],[11,5],[30,0],[13,34],[50,50]])assert.equal(m.value(["pixelAt",x,y]),true);
  for(const [x,y] of [[3,0],[17,34],[51,50]])assert.equal(m.value(["pixelAt",x,y]),false);
  const g=run(["dot",1,1],["erase","display"],["sparks",999,10,12],["screenFx","wipe in",16]).graphics;
  assert.equal(g.front.some(Boolean),false);assert.equal(g.particles.length,64);
  for(let i=0;i<16;i++)g.tick();
  assert.equal(g.remaining,0);assert.equal(g.particles.length,0);
});
test("Pulse Check distinguishes a false start and reports a measured response",()=>{
  const game=decode(JSON.parse(readFileSync("examples/pulse.pocket")));
  const a=new Machine(game),b=new Machine(game);
  a.step(new Set(["A"]));
  for(let n=0;n<100;n++)a.step(new Set());
  assert.equal(a.score,0);assert.equal(a.vars.has("ready"),false);
  for(let i=0;i<100&&!b.vars.has("ready");i++)b.step(new Set());
  for(let i=0;i<5;i++)b.step(new Set());
  b.step(new Set(["A"]));assert.equal(b.vars.get("ms"),200);assert.equal(b.score,1);
});
