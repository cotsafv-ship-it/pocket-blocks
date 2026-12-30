import {test} from "node:test";
import assert from "node:assert/strict";
import {decode,starter} from "../src/model.ts";
import {Machine} from "../src/engine.ts";
const run=(...ops)=>new Machine(decode({...starter(false),stacks:[
  {x:0,y:0,code:[["start"],...ops]},{x:0,y:400,code:[["soundEnd"],["score",1]]}]}));
const step=(m,n)=>{for(let i=0;i<n;i++)m.step(new Set());};
test("sound steps accumulate fractional beat timing without drift, finish once and reject bad patterns",()=>{
  const m=run(["sequence",".A",120,"once"]);
  assert.equal(m.audio.length,0);step(m,8);assert.equal(m.audio.length,1);
  step(m,6);assert.equal(m.score,0);step(m,1);assert.equal(m.score,1);step(m,45);assert.equal(m.score,1);
  assert.throws(()=>run(["sequence","?",300,"loop"]),/Sound studio/);
});
test("loop cancellation, tempo, pitch, concurrent beat rests and completion",()=>{
  const m=run(["sequence","A",100,"loop"],["restBeat",1],["silence"]);
  step(m,9);assert.equal(m.audio.length,1);
  step(m,9);assert.equal(m.audio[0].stop,true);step(m,40);assert.equal(m.score,0);
  const b=run(["tempoTo",60],["noteBeat",69,1],["add",1]);
  assert.equal(b.audio[0].hz,440);assert.equal(b.counter,1);step(b,30);assert.equal(b.score,1);
});
