import {test} from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {classroom,decode,starter,soundLesson} from "../src/model.ts";
import {Machine} from "../src/engine.ts";
import {makeCompiler} from "../src/compiler.ts";
import {addBehaviour} from "../src/behaviours.ts";

const expressions=[
  ["divide",7,2],["divide",-7,2],["mod",7,2],["mod",-7,2],
  ["times",["divide",7,2],2],["divide",2,0],["mod",2,0],
  ["math","sqrt",35],["math","abs",-7],["math","sign",-7],
  ["pow",2,9],["times",999999999,999999999],["plus",16777216,1],
  ["minus",-1000000000,100],["pow",2,-2],["round",4]
];
function lesson(){
  const g=classroom(false);
  g.stacks=[{x:0,y:0,code:[["start"],...expressions.map((e,i)=>["assign","n"+i,e]),
    ["point",30],["steps",10],["beep",330,1]]}];
  return decode(JSON.parse(JSON.stringify(g)));
}
test("whole-number projects retain exact integers and reject decimal inputs",()=>{
  const game=lesson(),m=new Machine(game);
  assert.equal(game.whole,true);
  assert.deepEqual([...m.vars.values()],[3,-3,1,1,6,0,0,5,7,-1,512,1000000000,16777217,-1000000000,0,4]);
  assert.deepEqual([m.pilot.x,m.pilot.y],[65,20]);
  for(const line of [["set",1.5],["set",["divide",1,0.5]],["set",["pi"]]])
    assert.throws(()=>decode({...game,stacks:[{x:0,y:0,code:[["start"],line]}]}),/whole/i);
  assert.throws(()=>decode({...game,starts:[{actor:"Pilot",x:0.5}]}),/whole/i);
  for(let i=0;i<8;i++)decode(addBehaviour(classroom(false),0,i,"Star"));
  assert.equal(decode(soundLesson()).whole,true);
});
test("Following enemy reaches diagonal targets at speed one and stops",()=>{
  for(const [x,y] of [[65,33],[55,23],[61,24],[56,29],[60,28]]){
    const g=classroom(false);
    g.stacks[0].code.push(["place","Star",x,y]);
    const m=new Machine(addBehaviour(g,0,5,"Star"));
    for(let i=0;i<10;i++)m.step(new Set());
    assert.deepEqual([m.pilot.x,m.pilot.y,m.pilot.vx,m.pilot.vy],[x,y,0,0]);
  }
});
function diagonal(){
  const g=classroom(false);
  g.stacks[0].code.push(["point",45],["steps",1],["point",135],["steps",-1]);
  return decode(g);
}
test("single forward and backward steps move on the integer grid",()=>{
  const m=new Machine(diagonal());
  assert.deepEqual([m.pilot.x,m.pilot.y],[60,26]);
});
test("switching projects cannot reuse incompatible cached arithmetic",()=>{
  const game=classroom(false),compile=makeCompiler();
  game.stacks[0].code.push(["set",["divide",7,2]]);
  const old={...starter(false),stacks:game.stacks};
  assert.equal(new Machine(old).counter,3.5);
  assert.equal(new Machine(game).counter,3);
  assert.match(compile(old).events,/double/);
  assert.doesNotMatch(compile(game).sketch,/\b(float|double)\b/);
  assert.match(compile(old).events,/double/);
});
test("generated integer C++ agrees with the simulator",t=>{
  try{execFileSync("g++",["--version"]);}catch{return t.skip("Host g++ unavailable");}
  for(const game of [lesson(),diagonal()])replay(game);
});
function replay(game){
  const m=new Machine(game),{sketch}=makeCompiler()(game,true);
  const core=sketch.slice(sketch.indexOf("struct Pocket {"),sketch.indexOf("#if PB_HANDHELD"));
  const source=`#include <cstdint>
#include <cstdio>
${core}
};
int main(){
  Pocket g; g.beginGame();
  for(auto v:g.vars)printf("%d ",int(v));
  printf("%d %d %d %u",int(g.pilot.x),int(g.pilot.y),g.cue,g.durationMs);
}`;
  const dir=mkdtempSync(join(tmpdir(),"pb-whole-")),exe=join(dir,process.platform==="win32"?"whole.exe":"whole");
  try{
    execFileSync("g++",["-std=c++17","-Wall","-Werror","-x","c++","-","-o",exe],{input:source});
    const actual=execFileSync(exe,{encoding:"utf8"}).trim().split(/\s+/).map(Number);
    assert.deepEqual(actual,[...m.vars.values(),...Array(16-m.vars.size).fill(0),m.pilot.x,m.pilot.y,m.audio[0]?.hz??0,m.audio.length?m.audio[0].duration*1000:100]);
  }finally{rmSync(dir,{recursive:true,force:true});}
}
