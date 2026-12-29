import {test} from "node:test";
import assert from "node:assert/strict";
import {catalogue} from "./catalogue.mjs";
import {execFileSync} from "node:child_process";
import {decode,soundLesson,starter,event,output} from "../src/model.ts";
import {Machine} from "../src/engine.ts";
import {makeCompiler} from "../src/compiler.ts";

function project(...commands) {
  return decode({...starter(false),stacks:[{x:1,y:2,code:[["start"],...commands]}]});
}
test("every catalogue entry validates, runs and declares board support",t=>{
  const compile=makeCompiler(), sources=[];
  for(const {op,block,native} of catalogue){
    let game;
    if(event(op))game=decode({...starter(false),stacks:[{x:1,y:1,code:[block]}]});
    else if(output(op)) {
      const m=new Machine(starter(false));
      assert.notEqual(m.value(block),undefined,op);
      game=project(output(op)==="Boolean"?["if",block,[]]:output(op)==="Number"?["set",block]:["say",block]);
    } else game=project(block);
    if(op.startsWith("call")){
      const def={call:"define",callBool:"defineBool",callSimple:"defineSimple"}[op];
      game.stacks.push({x:1,y:1,code:[[def,block[1]]]});
    }
    const m=new Machine(game);m.step(new Set());
    if(native){
      const {sketch}=compile(game);
      const core=sketch.slice(sketch.indexOf("struct Pocket {"),sketch.indexOf("#if PB_HANDHELD"));
      sources.push("namespace test_"+op+" {\n"+core+"\n};\n}");
    }
    else assert.throws(()=>compile(game),/Simulator only/,op);
  }
  t.diagnostic(catalogue.length+" entries, "+sources.length+" native programs");
  try {execFileSync("g++",["--version"]);}catch {return t.diagnostic("Host g++ unavailable");}
  execFileSync("g++",["-std=c++17","-x","c++","-fsyntax-only","-"],{
    input:"#include <cstdint>\n#include <math.h>\n"+sources.join("\n")
  });
});
test("floating point, operator domains, comparisons and typed sockets",()=>{
  const m=new Machine(project(["assign","x",["divide",["plus",1.5,2.25],2]],
    ["set",["times",["variable","x"],["minus",1,0.5]]],
    ["drift","Pilot",0.25,0.125]));
  assert.equal(m.counter,0.9375);
  m.step(new Set());assert.equal(m.pilot.x,60.25);
  for(const [expr,answer] of [
    [["mod",-5,3],1],[["mod",5,-3],-1],[["divide",1,0],0],[["mod",1,0],0],
    [["math","sqrt",-1],0],[["math","ln",0],0],[["math","sin",30],0.5],
    [["math","cos",60],0.5],[["math","atan",1],45],[["round",-1.5],-1],
    [["pow",2,-1],0.5],[["and",["lt",1,2],["not",["eq",1,2]]],true],
    [["join","test ",["plus",3,0.5]],"test 3.5"],[["letter",2,"boat"],"o"]
  ])assert.equal(m.value(expr),answer);
  for(const bad of [NaN,Infinity,["pressed","A"],["led","red"],["math","eval",1],"4"])
    assert.throws(()=>project(["set",bad]));
  assert.throws(()=>project(["if",["number",0.1],[]]));
  const compiled=makeCompiler()(project(["assign","x; /*",["plus",2,0.125]]));
  assert.ok(!compiled.sketch.includes("x; /*"));
});
test("sound cues carry pitch, duration and gain and stop cleanly",()=>{
  const m=new Machine(soundLesson());
  assert.equal(m.audio[0].hz,330);
  assert.equal(m.audio[0].duration,0.25);
  assert.equal(m.audio[0].volume,45);
  m.step(new Set(["B"]));assert.equal(m.audio[0].hz,165);
  const b=new Machine(project(["soundFx","pitch",120],["tone","ping"],["silence"]));
  assert.equal(b.audio[0].stop,true);
});
test("cooperative waits, messages, procedures, lists and clones",()=>{
  const game=project(["sendWait","go"],["call","record","ok"],["clone","myself"]);
  game.stacks.push({x:0,y:0,code:[["receive","go"],["wait",0.1],["add",1]]},
    {x:0,y:0,code:[["define","record"],["append",["argument"],"log"]]},
    {x:0,y:0,code:[["cloneStart"],["wait",0.1],["removeClone"]]});
  const m=new Machine(decode(game));
  assert.equal(m.counter,0);
  for(let i=0;i<5;i++)m.step(new Set());
  assert.equal(m.counter,1);assert.equal(m.clones.length,1);
  assert.equal(m.value(["item",1,"log"]),"ok");
  for(let i=0;i<5;i++)m.step(new Set());
  assert.equal(m.clones.length,0);
});
