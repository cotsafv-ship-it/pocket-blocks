import {test} from "node:test";
import assert from "node:assert/strict";
import {starter,decode} from "../src/model.ts";
import {Machine} from "../src/engine.ts";

const stack=(code,actor)=>({x:0,y:0,code,actor});
const run=(...stacks)=>new Machine(decode({...starter(false),stacks}));
const frames=(m,n=1)=>{while(n--)m.step(new Set());};

test("hit hats and touching agree for a clone, in either operand order",()=>{
  for(const pair of [["Pilot","Star"],["Star","Pilot"]]){
    const m=run(
      stack([["start"],["place","Star",0,0],["clone","Star"]]),
      stack([["cloneStart"],["goXY",60,28]],"Star"),
      stack([["hit",...pair],["score",1]]),
      stack([["hit",...pair],["set",["x"]],["removeClone"]],"Star"));
    assert.equal(m.value(["touching","Star"]),true);
    frames(m);
    assert.deepEqual([m.score,m.counter,m.clones.length,m.star.x],[1,60,0,0]);
    frames(m);assert.equal(m.score,1);
  }
});
test("contact snapshot fires once per participant even when a handler deletes its clone",()=>{
  const m=run(stack([["start"],["clone","Star"],["clone","Star"]]),
    stack([["cloneStart"],["reveal"]],"Star"),
    stack([["hit","Star","Pilot"],["add",1],["removeClone"]],"Star"),
    stack([["hit","Star","Pilot"],["score",1]]));
  frames(m);assert.deepEqual([m.counter,m.score,m.clones.length],[2,1,0]);
});
test("clone exits use the clone's own position and cancel sleeping handlers",()=>{
  const m=run(stack([["start"],["clone","myself"]]),
    stack([["cloneStart"],["setx",0],["drift","Pilot",-2,0],["wait",0.1],["score",9]]),
    stack([["miss","Pilot","left","always"],["add",1],["removeClone"]]));
  frames(m,10);assert.deepEqual([m.counter,m.score,m.clones.length,m.pilot.x],[1,0,0,60]);
});
test("resized bounds, tiled edge sensing and bounce follow rendered size",()=>{
  const m=run(stack([["start"],["sizeTo",200],["goXY",4,52],["drift","Pilot",-1,1]]),
    stack([["miss","Pilot","any","always"],["add",1],["bounce"]]));
  assert.equal(m.value(["touching","edge"]),true);
  frames(m);assert.deepEqual([m.pilot.x,m.pilot.y,m.pilot.vx,m.pilot.vy,m.counter],[4,52,1,-1,1]);
  const t=run(stack([["start"],["tile","Pilot","right"]]));
  assert.equal(t.value(["touching","edge"]),true);
});
test("broadcast and wait joins an already running receiver without starting it twice",()=>{
  const m=run(stack([["start"],["broadcast","go"],["sendWait","go"],["score",1]]),
    stack([["receive","go"],["wait",0.1],["add",1]]));
  assert.equal(m.score,0);frames(m,5);assert.deepEqual([m.score,m.counter],[1,1]);
});
test("move reads both inputs before committing the new coordinates",()=>{
  const m=run(stack([["start"],["place","Pilot",10,10],["move","Pilot",1,["x"]]]));
  assert.equal(m.pilot.y,20);
});
test("a clone can release a question when another handler deletes it",()=>{
  const m=run(stack([["start"],["clone","myself"]]),
    stack([["cloneStart"],["setx",0],["drift","Pilot",-2,0],["ask","hello"]]),
    stack([["miss","Pilot","left","always"],["removeClone"]]));
  assert.equal(m.question,"hello");frames(m);assert.equal(m.question,null);
});
test("an observer receives one pair event, unrelated clones do not inherit it",()=>{
  const g={...starter(false),art:[...starter(false).art,Array(8).fill(255)],names:["A","B","C"],stacks:[
    stack([["start"],["clone","Sprite3"],["clone","Star"],["clone","Star"]]),
    stack([["cloneStart"],["reveal"]],"Star"),
    stack([["hit","Pilot","Star"],["score",1]],"Sprite3")]};
  const m=new Machine(decode(g));frames(m);assert.equal(m.score,1);
});
