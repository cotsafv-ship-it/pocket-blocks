import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {decode,spec} from "../src/model.ts";
import {Machine} from "../src/engine.ts";
import {lessons} from "../src/lessons.ts";
test("every lesson has a supported target and a behaviour goal",()=>{
  assert.equal(lessons.length,16);
  for(const l of lessons){
    assert.ok(spec(l.op));assert.ok(l.example&&l.goal&&l.concept&&l.challenge&&l.hint);
    assert.equal(typeof l.check,"function");
  }
});
test("Lantern Maze connects all rooms on each regeneration and has a playable route",()=>{
  const m=new Machine(decode(JSON.parse(readFileSync("examples/maze.pocket"))));
  const layouts=new Set();
  for(let round=0;round<20;round++){
    const cells=m.world.map.layers[0];
    layouts.add(cells.join(""));
    const seen=new Map([[17,[]]]);
    for(const [i,path] of seen){
      for(const [d,key] of [[1,"Left"],[-1,"Right"],[16,"Up"],[-16,"Down"]]){
        if(cells[i+d]===0&&!seen.has(i+d))seen.set(i+d,[key,...path]);
      }
    }
    assert.equal(seen.size,41);
    if(round===19){
      for(const k of seen.get(93))for(let i=0;i<8;i++)m.step(new Set([k]));
      m.step(new Set());assert.equal(lessons[13].check(m),true);
    }else{
      m.step(new Set(["B"]));m.step(new Set());m.step(new Set());
    }
  }
  assert.ok(layouts.size>12);
});
