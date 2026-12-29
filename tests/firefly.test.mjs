import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Machine } from "../src/engine.ts";
import { decode, starter, walk } from "../src/model.ts";
import { makeCompiler } from "../src/compiler.ts";
import { draw } from "../src/render.ts";

const game=decode(JSON.parse(readFileSync(new URL("../examples/firefly.pocket",import.meta.url))));
const fly=(m,tap=false)=>m.step(new Set(tap?["A"]:[]));
const decide=m=>!m.vars.get("flying") ||
  (m.pilot.y>=m.star.y+22 && m.vars.get("fall speed")>0);

test("Firefly fits a beginner project, waits for a tap, and holding A cannot auto-fly",()=>{
  let blocks=0;
  for(const s of game.stacks)walk(s.code,()=>blocks++);
  assert.equal(blocks,44);
  assert.equal(makeCompiler()(game,true).loose,0);
  const m=new Machine(game);
  for(let i=0;i<120;i++)fly(m);
  assert.deepEqual([m.pilot.y,m.star.x,m.score,m.over],[28,120,0,false]);
  fly(m,true);
  assert.ok(m.pilot.y<28);
  for(let i=0;i<45;i++)fly(m,true);
  assert.ok(m.over);
  assert.equal(m.pilot.y,56);
  assert.equal(m.score,0);
  const frame=m.frame;
  fly(m);
  assert.equal(m.frame,frame);
  const ceiling=new Machine(game);
  for(let i=0;i<30;i++)fly(ceiling,i%3===0);
  assert.ok(ceiling.over);
  assert.equal(ceiling.pilot.y,0);
});

test("both gate strips kill on contact and the visible opening is safe",()=>{
  for(const y of [0,10,17,18,28,38,39,46,56]){
    const m=new Machine(game);
    m.pilot.y=y;
    m.star.x=m.sprites[2].x=24;
    fly(m);
    assert.equal(m.over,y<18||y>38,"height "+y);
  }
});

test("tile modes draw, click, sense and collide from the anchor to each edge",()=>{
  for(const [mode,x,y] of [["top",60,0],["bottom",60,56],["right",120,28],["left",0,28]]){
    const g=decode({...starter(false),art:[Array(8).fill(0),Array(8).fill(255)],stacks:[
      {x:0,y:0,code:[["start"],["place","Star",60,28],["tile","Star",mode],["place","Pilot",x,y]]},
      {x:0,y:0,code:[["hit","Pilot","Star"],["score",1]]},
      {x:0,y:0,code:[["press","A"],["tile","Star","off"]]}
    ]});
    const m=new Machine(g);
    const painted=new Set();
    const canvas={save(){},restore(){},fillRect(x,y,w,h){if(w===1&&h===1)painted.add(x+","+y);}};
    fly(m);draw(canvas,m,g.art);
    assert.equal(m.score,1);
    assert.ok(painted.has(x+","+y));
    assert.ok(m.value(["touching","Star"]));
    m.pilot.visible=false;
    Object.assign(m.mouse,{x,y});
    assert.equal(m.underPointer(),m.star);
    m.pilot.visible=true;
    fly(m,true);painted.clear();draw(canvas,m,g.art);
    assert.equal(m.score,1);
    assert.ok(!painted.has(x+","+y));
    assert.ok(!m.value(["touching","Star"]));
  }
});

test("one minute of taps clears 34 gates and matches generated C++ through the final crash",t=>{
  const m=new Machine(game), samples=[], expected=[], gaps=new Set();
  for(let i=0;i<1860;i++){
    const tap=i<1800&&decide(m);
    samples.push(tap?16:0);
    const oldScore=m.score;
    fly(m,tap);
    if(i<1800)assert.ok(!m.over,"unexpected crash at "+i);
    if(m.score!==oldScore){
      assert.equal(m.score,oldScore+1);
      assert.equal(m.star.x,120);
      gaps.add(m.star.y);
    }
    assert.equal(m.star.x,m.sprites[2].x);
    assert.equal(m.sprites[2].y-m.star.y,36);
    expected.push([m.pilot.y,m.star.x,m.star.y,m.sprites[2].y,m.score,+m.over].join(" "));
  }
  assert.ok(gaps.size>=10);
  assert.equal(m.score,34);
  assert.equal(m.vars.get("scroll"),-2.5);
  assert.ok(m.over);
  try{execFileSync("g++",["--version"]);}catch{return t.skip("Host g++ unavailable");}
  const dir=mkdtempSync(join(tmpdir(),"pb-firefly-"));
  try{
    const {sketch}=makeCompiler()(game,true);
    const core=sketch.slice(sketch.indexOf("struct Pocket {"),sketch.indexOf("#if PB_HANDHELD"));
    const src=`#include <cstdint>
#include <math.h>
#include <cstdio>
${core}
};
int main(){
  Pocket p; p.beginGame();
  const uint8_t keys[]={${samples.join(",")}};
  for(auto k:keys){
    p.step(k);
    printf("%.9g %.9g %.9g %.9g %d %d\\n",p.pilot.y,p.star.x,p.star.y,p.sprite(2).y,p.score,p.over);
  }
}`;
    const exe=join(dir,"replay");
    execFileSync("g++",["-std=c++17","-Wall","-Werror","-x","c++","-","-o",exe],{input:src});
    const actual=execFileSync(exe,{encoding:"utf8"}).trim().split(/\r?\n/);
    assert.equal(actual.length,expected.length);
    expected.forEach((row,i)=>assert.equal(actual[i],row,"frame "+i));
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test("the default course tolerates 0–2 frames of input delay over 50 flights",()=>{
  for(let trial=1;trial<=50;trial++){
    const m=new Machine(game);
    let delay=-1,seed=trial;
    for(let i=0;i<1800;i++){
      if(delay<0 && m.pilot.y>=m.star.y+21 && m.vars.get("fall speed")>0){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        delay=(seed>>>8)%3;
      }
      fly(m,i===0||delay===0);
      if(delay>=0)delay--;
    }
    assert.equal(m.over,false,"flight "+trial);
    assert.equal(m.score,34);
  }
});
