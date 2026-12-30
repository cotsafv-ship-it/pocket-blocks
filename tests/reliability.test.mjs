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

import {History,replaceStacks} from "../src/history.ts";
import {profile,blockCount} from "../src/model.ts";
import {makeCompiler} from "../src/compiler.ts";

test("512 nodes survive compact JSON. Board work is a separate budget",()=>{
  const project=n=>({...starter(false),stacks:[stack([["start"],...Array.from({length:n-1},()=>["add",1])])]});
  const big=decode(JSON.parse(JSON.stringify(project(512))));
  assert.equal(blockCount(big),512);
  assert.equal(new Machine(big).counter,511);
  assert.throws(()=>decode(project(513)),/512/);
  assert.equal(makeCompiler()(project(384)).work,profile.nativeWork);
  assert.throws(()=>makeCompiler()(big),/384/);
  const loops=decode({...starter(false),stacks:[stack([["start"],["repeat",16,[["repeat",16,[["add",1],["add",2]]]]]])]});
  assert.equal(new Machine(loops).counter,768);
  assert.throws(()=>makeCompiler()(loops),/384/);
});
test("nested hardware diagnostics include sprite, stack, block and a remedy",()=>{
  const game={...starter(false),stacks:[stack([["tick"],["if",["mouse"],[["soundFx","pan",1]]]],"Star")]};
  assert.throws(()=>makeCompiler()(game),/Sprite 2 · stack 1 · block 3.*mouse[\s\S]*Choose pitch/);
});
test("undo preserves interleaved dispatch order, art and declarations across sprite changes",()=>{
  const a=stack([["tick"],["set",2]]),b=stack([["tick"],["add",3]],"Star"),c=stack([["tick"],["add",5]]);
  const g={...starter(false),stacks:[a,b,c]},history=new History();
  history.remember(g,0);
  g.stacks=replaceStacks(g.stacks,"Pilot",[stack([["tick"],["set",4]]),c]);
  assert.equal(g.stacks[1],b);
  g.variables=["v"];g.art[0][0]=77;
  const old=history.restore(g,1,false);
  assert.equal(old.actor,0);
  assert.equal(old.game.variables,undefined);
  assert.notEqual(old.game.art[0][0],77);
  assert.equal(old.game.stacks[1].actor,"Star");
  assert.deepEqual(history.restore(old.game,0,true).game,decode(g));
});
test("large repeat chains yield, restart clears mutable state and missing calls warn",()=>{
  const g=decode({...starter(false),stacks:[stack([["start"],["callSimple","absent"],
    ["repeat",16,[["repeat",16,[["repeat",16,[["add",1]]]]]]]])]});
  const m=new Machine(g);
  assert.ok(m.counter<4096&&m.warnings.size>=2);
  frames(m,5);assert.equal(m.counter,4096);
  m.vars.set("v",4);
  assert.equal(new Machine(g).vars.size,0);
});

test("a contact handler cannot manufacture another contact during dispatch",()=>{
  const game=starter(false);
  game.art.push(game.art[0].slice());game.names.push("Third");
  game.stacks=[
    stack([["start"],["place","Star",60,28],["place","Sprite3",0,0]]),
    stack([["hit","Pilot","Star"],["place","Sprite3",60,28]]),
    stack([["hit","Pilot","Star"],["if",["touching","Sprite3"],[["score",1]]]])];
  const m=new Machine(decode(game));frames(m);
  assert.equal(m.score,0);
  assert.equal(m.value(["touching","Sprite3"]),true);
  frames(m);assert.equal(m.score,1);
});
test("touching and group reporters retain a contact after a clone deletes itself",()=>{
  const m=run(stack([["start"],["clone","Star"]]),
    stack([["cloneStart"],["reveal"],["group","coin"]],"Star"),
    stack([["hit","Star","Pilot"],["removeClone"]],"Star"),
    stack([["hit","Pilot","Star"],["if",["touching","Star"],[["score",1]]],
      ["if",["touchingGroup","coin"],[["add",1]]]]));
  frames(m);
  assert.deepEqual([m.score,m.counter,m.clones.length],[1,1,0]);
  assert.equal(m.value(["touchingGroup","coin"]),false);
});
test("click targets the last drawn clone on a tied layer, editing still selects the original",()=>{
  const m=run(stack([["start"],["clone","myself"]]),stack([["click"],["removeClone"]]));
  Object.assign(m.mouse,{x:62,y:30,click:true});
  assert.equal(m.underPointer(true),m.pilot);
  frames(m);
  assert.equal(m.clones.length,0);
});
