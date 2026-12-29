import {test} from "node:test";
import assert from "node:assert/strict";
import {decode,starter} from "../src/model.ts";
import {editable,insertSprite,removeSprite} from "../src/sprites.ts";
import {advance,checkSheets,pixel,drawTool,stamp,sheetFor,resize,transform,rotateSheet} from "../src/assets.ts";
import {Machine,extent} from "../src/engine.ts";
import {makeCompiler} from "../src/compiler.ts";
import {draw} from "../src/render.ts";

function fixture(){
  const game=editable(starter(false)),s=sheetFor(game,"Pilot",0);
  resize(s,16,10);
  const c=s.clips[0];
  c.frames[0].ticks=2;c.loop=false;
  c.frames.push({id:"next",name:"Wings",ticks:3,rows:Array(10).fill(65535)});
  game.sheets=[s];
  game.stacks=[{x:0,y:0,code:[["start"],["animate","clip"]]},
    {x:0,y:100,code:[["animationEnd"],["score",1],["wait",0.1],["set",99]]}];
  return game;
}
function step(m,n){while(n--)m.step(new Set());}
test("frame timing, stop, pause, resume, play once, event context and restart",()=>{
  const g=fixture();g.stacks.push({x:5,y:5,code:[["press","A"],["playback","pause"]]},
    {x:5,y:6,code:[["press","B"],["playback","resume"]]},
    {x:5,y:7,code:[["press","Menu"],["playback","stop"]]});
  const m=new Machine(decode(g));
  m.step(new Set(["A"]));step(m,9);
  assert.equal(m.value(["frameIndex"]),1);
  m.step(new Set(["B"]));step(m,1);
  assert.equal(m.value(["frameIndex"]),2);
  assert.equal(m.value(["costumeInfo","name"]),"Wings");
  step(m,3);assert.equal(m.value(["animationDone"]),true);assert.equal(m.score,1);
  step(m,2);assert.equal(m.counter,0);
  step(m,10);assert.equal(m.counter,99);assert.equal(m.score,1);
  m.step(new Set(["Menu"]));assert.equal(m.pilot.playing,false);
  assert.equal(new Machine(g).pilot.playing,true);
  const c=g.sheets[0].clips[0];c.loop=true;c.speed=400;
  assert.deepEqual(advance(c,0,0),{index:1,elapsed:200,finished:false});
  assert.deepEqual(advance(c,1,200),{index:1,elapsed:100,finished:false});
});
test("rectangular frame pixels, custom hitbox, edge clamping and tiled overlap",()=>{
  const g=fixture();g.sheets[0].box={x:2,y:3,w:4,h:6};
  const m=new Machine(decode(g));step(m,2);
  assert.deepEqual(extent(m.pilot),{left:62,top:31,right:66,bottom:37});
  m.star.visible=true;m.star.x=68;m.star.y=31;
  assert.equal(m.value(["touching","Star"]),false);
  m.star.x=65;assert.equal(m.value(["touching","Star"]),true);
  m.star.visible=false;
  const points=new Set();
  draw({save(){},restore(){},fillRect(x,y,w,h){if(w===1&&h===1)points.add(x+","+y);}},m,g.art);
  assert.equal(points.size,160);
  m.pilot.x=123;m.pilot.y=63;step(m,1);
  assert.deepEqual([m.pilot.x,m.pilot.y],[112,54]);
  m.pilot.tile="left";assert.equal(extent(m.pilot).left,0);
  assert.throws(()=>makeCompiler()(g),/custom artwork/);
});
test("costume IDs survive reordering and reject deletion and malformed sheets",()=>{
  const g=fixture();
  g.stacks[0].code.push(["wearFrame","next"]);
  g.sheets[0].clips[0].frames.reverse();
  assert.equal(new Machine(decode(g)).value(["costumeInfo","name"]),"Wings");
  const h=insertSprite(g,"Copy",0);
  assert.equal(h.sheets[1].actor,"Sprite3");
  assert.equal(removeSprite(h,0).sheets.length,1);
  for(const change of [s=>s.clips[0].frames.shift(),s=>s.width=33,s=>s.box={x:-1,y:0,w:1,h:1},
    s=>s.clips[0].frames[0].rows[0]=65536,s=>s.clips[0].speed=0,s=>s.clips[0].frames[0].ticks=0]){
    const bad=structuredClone(g);change(bad.sheets[0]);assert.throws(()=>decode(bad));
  }
});
test("32-bit art, clipped selection, fill, line, circle, mirrors and rotation",()=>{
  const g=fixture(),s=g.sheets[0];resize(s,32,32);
  const f=s.clips[0].frames[0];f.rows.fill(0);
  drawTool(f.rows,32,"rectangle",0,0,31,31);
  assert.equal(f.rows[0],4294967295);
  drawTool(f.rows,32,"fill",5,5,0,0);
  assert.deepEqual(stamp(f.rows,32,{x:29,y:29,w:3,h:3}),[7,7,7]);
  drawTool(f.rows,32,"erase",0,0,31,31);transform(s,f,"flipX");
  assert.equal(pixel(f.rows,32,31,0),false);
  transform(s,f,"flipY");transform(s,f,"rotate");
  f.rows.fill(0);drawTool(f.rows,32,"circle",10,10,15,10);
  assert.ok(pixel(f.rows,32,10,5)&&pixel(f.rows,32,5,10));
  drawTool(f.rows,32,"line",0,0,31,0);checkSheets([s],g.ids);
  resize(s,16,8);s.box={x:1,y:2,w:4,h:6};rotateSheet(s);
  assert.deepEqual([s.width,s.height,s.box],[8,16,{x:0,y:1,w:6,h:4}]);
  assert.ok(pixel(f.rows,8,7,15));
});

import {readFileSync} from "node:fs";
test("Night Bloom can be won through button inputs and restarted",()=>{
  const game=decode(JSON.parse(readFileSync("examples/bloom.pocket","utf8")));
  const m=new Machine(game);
  for(let i=0;i<650&&!m.over;i++){
    const keys=new Set();
    if(!m.star.playing){
      if(m.value(["touching","Star"]))keys.add("A");
      else{
        if(Math.abs(m.pilot.x-m.star.x)>1)keys.add(m.pilot.x<m.star.x?"Right":"Left");
        if(Math.abs(m.pilot.y-m.star.y)>1)keys.add(m.pilot.y<m.star.y?"Down":"Up");
      }
    }
    m.step(keys);
  }
  assert.equal(m.score,5);assert.ok(m.over);
  assert.equal(new Machine(game).score,0);
});
