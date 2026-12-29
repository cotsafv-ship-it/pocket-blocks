import { test } from "node:test";
import assert from "node:assert/strict";
import { makeCompiler } from "../src/compiler.ts";
import { lightLesson, starter, decode } from "../src/model.ts";
import { Machine } from "../src/engine.ts";
import { inspect } from "../hardware/check.mjs";

test("Blink changes every half second and round trips",()=>{
  const game=lightLesson();
  assert.deepEqual(decode(JSON.parse(JSON.stringify(game))),game);
  const m=new Machine(game);
  for(let frame=0;frame<120;frame++){
    assert.equal(m.led,frame%30<15?"red":"blue");
    m.step(new Set());
  }
  const compile=makeCompiler();
  const {events,sketch}=compile(game);
  assert.match(events,/if \(counter == 2\)/);
  assert.match(sketch,/#define PB_HANDHELD 0/);
  game.stacks[1].code[0][1]=10;
  assert.match(compile(game,true).events,/frame % 10/);
  assert.match(compile(game,true).sketch,/#define PB_HANDHELD 1/);
});
test("event ordering, nested controls, disconnected code and invalid input",()=>{
  const g=starter(false);
  g.stacks[1].code.push(["branch",["pressed","A"],[["repeat",3,[["score",1]]]],[]]);
  g.stacks.push({x:1,y:1,code:[["score",10]]});
  const m=new Machine(decode(g));
  m.step(new Set(["A"]));
  assert.equal(m.score,3);
  const compile=makeCompiler();
  assert.equal(compile(g).loose,1);
  assert.doesNotMatch(compile(g).events,/score \+ 10/);
  for(const bad of [
    ["led","red; exit();"],
    ["branch",["read","lives"],[],[]],
    ["branch",["pressed","A"],[["start"]],[]],
    ["compare","=",1,["counter"]],
    ["repeat",16,[["repeat",16,[["score",1],["score",1]]]]],
    ["repeat",0,[]],
    ["repeat",2,[["end"],["eval"]]],
  ]) {
    g.stacks[1].code[1]=bad;
    assert.throws(()=>compile(g));
  }
});
test("UF2 size uses payload, ELF counts BSS, wrong board and overflows are rejected",()=>{
  const f=new Uint8Array(512), e=new Uint8Array(132);
  const put=(arr,offset,value)=>new DataView(arr.buffer).setUint32(offset,value,true);
  [0x0a324655,0x9e5d5157,0x2000,0x10000000,256,0,1,0xe48bff56].forEach((v,i)=>put(f,i*4,v));
  put(f,508,0x0ab16f30);
  put(e,0,0x464c457f);put(e,4,257);put(e,18,40);put(e,32,52);put(e,46,40);put(e,48,2);
  put(e,60,2);put(e,64,0x10000000);put(e,72,256);
  put(e,96,8);put(e,100,2);put(e,104,0x20000000);put(e,112,1024);
  assert.deepEqual(inspect(f,e),{flash:256,ram:1024});
  for(const pos of [0,4,8,12,16,20,24,28,508]){
    const corrupt=f.slice(); corrupt[pos]^=1;
    assert.throws(()=>inspect(corrupt,e));
  }
  put(e,112,193*1024);
  assert.throws(()=>inspect(f,e));
  assert.throws(()=>inspect(f.slice(1),e));
});
