import {test} from "node:test";
import assert from "node:assert/strict";
import {Machine} from "../src/engine.ts";
import {decode,starter} from "../src/model.ts";
import {names,rename} from "../src/names.ts";
const game=(...stacks)=>decode({...starter(false),stacks:stacks.map(code=>({x:0,y:0,code}))});
const A=["parameter","A"],B=["parameter","B"],C=["parameter","C"];
test("a variable inside an operator inside a nested numeric and Boolean function",()=>{
  const g=game([["start"],["assign","x",4],["if",["test3","large",["result3","scale",["plus",["variable","x"],2],3,1],10,0],[["score",1]]]],
    [["function3","number","scale"],["letTemp","n",["times",A,B]],["giveBack",["plus",["temp","n"],C]]],
    [["function3","condition","large"],["if",["gt",A,B],[["giveTruth",["truth","true"]]]],["giveTruth",["truth","false"]]]);
  const m=new Machine(decode(JSON.parse(JSON.stringify(g))));
  assert.equal(m.score,1);assert.equal(m.value(["temp","n"]),0);
  assert.equal(m.inspect(["test3","large",2,3,0]),false);
  const renamed=rename(g,"Pilot","variables","x","speed");
  assert.deepEqual(names(renamed,"Pilot","variables"),["speed"]);
  assert.equal(new Machine(renamed).score,1);assert.throws(()=>rename(g,"Pilot","variables","x"),/Remove/);
  assert.deepEqual(rename({...g,variables:["unused"]},"Pilot","variables","unused").variables,[]);
});
test("loops restore scope, take a list snapshot, continue or break and return early from a command",()=>{
  const i=["loopValue","i"];
  const m=new Machine(game([["start"],["freeze","n",5],["freeze","n",9],
    ["rangeLoop","i",["constant","n"],1,-1,[["if",["eq",i,3],[["loopExit","continue"]]],["append",i,"v"]]],
    ["eachItem","i","v",[["delete",1,"v"],["if",["eq",i,2],[["loopExit","break"]]],["add",i]]],
    ["callSimple","early"],["score",1]],
    [["defineSimple","early"],["repeat",3,[["finishCall"]]],["score",9]]));
  assert.equal(m.counter,9);assert.equal(m.score,1);assert.deepEqual(m.lists.get("v"),["1"]);assert.equal(m.value(i),0);
});
test("recursive reporters, empty ranges and true while loops cannot monopolise a frame",()=>{
  const m=new Machine(game([["start"],["set",["result3","r",1,2,3]],["rangeLoop","i",1,1000000000,1,[]]],
    [["function3","number","r"],["giveBack",["result3","r",A,B,C]]]));
  m.step(new Set());assert.equal(m.frame,1);assert.ok([...m.warnings].some(s=>s.includes("limit")));
  const w=new Machine(game([["start"],["whileTrue",["truth","true"],[["score",1]]]]));
  w.step(new Set());assert.equal(w.score,2);
});
import {readFileSync} from "node:fs";
const play=file=>new Machine(decode(JSON.parse(readFileSync("examples/"+file+".pocket"))));
test("Ribbon Run wraps, grows and ends on a reversal",()=>{
  const a=play("trail"),b=play("trail");
  for(let i=0;i<200;i++){a.step(new Set());b.step(new Set(i===6?["Left"]:[]));}
  assert.equal(a.score,24);assert.equal(a.lists.get("trail").length,10);assert.ok(b.over);
});
test("Beacon Guard spawns four different waves and ends on a miss",()=>{
  const a=play("beacon"),b=play("beacon");
  for(let i=0;i<400;i++){
    const x=[60,92,28,60][a.score]??60;
    const dx=x-a.pilot.x;
    a.step(new Set(["A",...(dx?[dx<0?"Left":"Right"]:[])]));b.step(new Set());
  }
  assert.equal(a.score,4);assert.ok(!a.over);assert.ok(b.over);
});
