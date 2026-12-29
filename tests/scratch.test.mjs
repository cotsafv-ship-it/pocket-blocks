import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {decode,starter,artLibrary} from "../src/model.ts";
import {Machine} from "../src/engine.ts";
import {makeCompiler} from "../src/compiler.ts";

const stack=(code,actor)=>({x:24,y:24,code,...(actor?{actor}:{})});
const project=(...stacks)=>decode({...starter(false),stacks});
const tick=m=>m.step(new Set());

test("variables nest in arithmetic, comparisons, functions, conditions and list inputs",()=>{
  const game=project(
    stack([["start"],["assign","speed",3],["assign","ok",["gt",["variable","speed"],1]],
      ["call","double",["plus",["variable","speed"],2]],["callBool","record",["variable","ok"]],
      ["assign","label",["join","speed ",["item",1,"log"]]],
      ["if",["eq",["variable","label"],["text","SPEED 10"]],[["score",1]]]]),
    stack([["define","double"],["set",["times",["argument"],2]]]),
    stack([["defineBool","record"],["if",["argumentBool"],[["append",["read","counter"],"log"]]]]));
  const m=new Machine(decode(JSON.parse(JSON.stringify(game))));
  assert.equal(m.counter,10);
  assert.equal(m.vars.get("label"),"speed 10");
  assert.equal(m.score,1);
  assert.throws(()=>makeCompiler()(game),/Simulator only/);
  assert.throws(()=>project(stack([["start"],["set",["score",1]]])));
});

test("legacy events migrate without changing their source or losing catch priority",()=>{
  const g=starter(true);
  g.stacks[2].code[0]=["hit"];
  g.stacks[3].code[0]=["miss"];
  const next=decode(g);
  assert.deepEqual(next.stacks[2].code[0],["hit","Pilot","Star"]);
  assert.deepEqual(next.stacks[3].code[0],["miss","Star","bottom","unless touching"]);
  assert.deepEqual(g.stacks[2].code[0],["hit"]);
  const m=new Machine(next);
  m.star.x=m.pilot.x;m.star.y=56;
  tick(m);
  assert.deepEqual([m.score,m.lives],[1,3]);
});

test("independent sprite scripts, renamed targets and all screen boundaries",()=>{
  for(const [edge,x,y,dx,dy] of [["top",5,0,0,-1],["left",0,5,-1,0],["right",120,5,1,0],["bottom",5,56,0,1]]){
    const g=decode({...starter(false),names:["Ball","Bat","Obstacle"],art:[...starter(false).art,artLibrary.Bot],
      stacks:[stack([["start"],["place","Sprite3",x,y],["drift","Sprite3",dx,dy]]),
        stack([["miss","Sprite3",edge],["assign","edge",["x"]]],"Sprite3"),
        stack([["miss","Sprite3","any"],["score",2]]),
        stack([["miss","Pilot",edge],["end"]])]});
    const m=new Machine(g);tick(m);
    assert.equal(m.score,2);
    assert.equal(m.vars.get("edge"),x);
    assert.equal(m.over,false);
    assert.ok(!makeCompiler()(g).sketch.includes("Obstacle"));
    assert.throws(()=>decode({...g,art:g.art.slice(0,2),names:undefined}));
  }
  assert.throws(()=>project(stack([["hit","Pilot","Sprite3"]])));
  assert.throws(()=>project(stack([["miss","Star","diagonal"]])));
  assert.throws(()=>project(stack([["start"]],"Sprite8")));
  assert.throws(()=>decode({...starter(false),names:["Hero","hero"]}));
});

test("a variable can supply a broadcast name and each sprite gets its own function",()=>{
  const game=project(
    stack([["start"],["assign","msg",["text","go"]],["sendWait",["variable","msg"]]]),
    stack([["receive","go"],["call","move",["variable","speed"]]],"Star"),
    stack([["define","move"],["end"]]),
    stack([["define","move"],["setx",["plus",["argument"],4]],["reveal"]],"Star"));
  const m=new Machine(game);
  assert.equal(m.star.x,4);
  assert.equal(m.star.visible,true);
  assert.equal(m.pilot.x,60);
  assert.equal(m.over,false);
});

test("click dispatch distinguishes stage and topmost visible sprite",()=>{
  const m=new Machine(project(stack([["stageClick"],["score",10]]),stack([["click"],["score",1]])));
  Object.assign(m.mouse,{x:61,y:29,click:true});tick(m);
  assert.equal(m.score,1);
  Object.assign(m.mouse,{x:4,y:4,click:true});tick(m);
  assert.equal(m.score,11);
});

test("example catches only the chosen pair",()=>{
  const game=decode(JSON.parse(readFileSync(new URL("../examples/tag.pocket",import.meta.url))));
  const m=new Machine(game);tick(m);
  assert.equal(m.score,0);
  for(let i=0;i<12;i++)tick(m);
  assert.equal(m.score,1);
  assert.equal(m.sprites[2].visible,false);
});

test("bounded custom blocks on the board cannot inject code or amplify work unchecked",()=>{
  const compile=makeCompiler();
  const name='jump"}; anything();';
  const call=["call",name,["variable","speed"]];
  const def=stack([["define",name],["set",["math","abs",["argument"]]]]);
  const start=stack([["start"],["assign","speed",-2],call]);
  const g=project(start,def);
  assert.equal(new Machine(g).counter,2);
  assert.match(compile(g).events,/custom0\(vars\[0\]\)/);
  assert.ok(!compile(g).sketch.includes(name));
  assert.throws(()=>compile(project(start)),/Define custom block/);
  assert.throws(()=>compile(project(start,def,def)),/Duplicate/);
  assert.throws(()=>compile(project(start,stack([["define",name],call]))),/recursive/);
  assert.throws(()=>compile(project(stack([["start"],["repeat",16,[call]]]),
    stack([["define",name],["repeat",16,[["add",1],["add",1]]]]))),/oversized/);
});
