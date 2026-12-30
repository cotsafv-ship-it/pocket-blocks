import assert from "node:assert/strict";
import {decode,walk,buttons,profile,event,nativeInfo} from "../src/model.ts";
import {Machine} from "../src/engine.ts";
import {makeCompiler} from "../src/compiler.ts";
import {describe,version} from "./registry.mjs";

const registry=describe().opcodes;
const nonempty=v=>typeof v==="string"&&!!v.trim();
function project(input){
  assert.ok(Buffer.byteLength(JSON.stringify(input))<=profile.maxFileBytes,"oversized project");
  const game=decode(input);
  assert.equal(game.whole,true,"new examples require whole numbers");
  assert.ok(game.stacks.length,"empty project");
  const ops=new Set();
  for(const stack of game.stacks){
    assert.ok(event(stack.code[0][0]),"loose stack");
    walk(stack.code,([op,...values])=>{
      const row=registry[op];
      assert.ok(row?.classroom,"import-only opcode "+op);
      row.args.forEach((slot,i)=>{
        if(slot.type==="enum")assert.ok(slot.values.includes(values[i]),"import-only option in "+op);
      });
      ops.add(op);
    });
  }
  return {game,ops:[...ops].sort()};
}

// Only expected native policy failures indicate simulator-only games.
function target(game){
  try{nativeInfo(game);}
  catch(error){
    if(/^(Simulator only|The board supports up to 16 named variables)/.test(error.message))return "simulator";
    throw error;
  }
  const result=makeCompiler()(game,true);
  assert.equal(result.loose,0);
  assert.ok(result.sketch.length);
  return "xiao";
}
function snapshot(m){
  return {x:m.pilot.x,y:m.pilot.y,vx:m.pilot.vx,vy:m.pilot.vy,starX:m.star.x,starY:m.star.y,
    counter:m.counter,score:m.score,lives:m.lives,led:m.led,scene:m.scene,over:m.over,
    hz:m.audio[0]?.hz??0,variables:Object.fromEntries(m.vars),lists:Object.fromEntries(m.lists)};
}
export function validate(example){
  const {id,request,description,difficulty,categories,tags,requiredOpcodes,initialProject,expectedProject,expectedBehaviour,hardware,languageVersion}=example;
  assert.ok(nonempty(id)&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id),"invalid id");
  assert.ok(nonempty(request)&&nonempty(description),"missing prompt or description");
  assert.ok(["beginner","intermediate","advanced"].includes(difficulty),"difficulty");
  assert.ok(Array.isArray(tags)&&tags.length&&tags.every(nonempty)&&new Set(tags).size===tags.length,"tags");
  assert.equal(languageVersion,version,"language version");
  if(initialProject!==null){
    const initial=project(initialProject).game;
    assert.notDeepEqual(initial,decode(expectedProject),"unchanged edit");
    const before=new Machine(initial);
    before.step(new Set());
    assert.deepEqual([...before.warnings],[]);
  }
  const {game,ops}=project(expectedProject);
  assert.deepEqual(requiredOpcodes,ops,"opcode metadata");
  assert.deepEqual(categories,[...new Set(ops.map(op=>registry[op].category))].sort(),"category metadata");
  assert.equal(hardware,target(game),"hardware claim");
  const m=new Machine(game);
  assert.ok(Array.isArray(expectedBehaviour)&&expectedBehaviour.length,"missing replay");
  let elapsed=0;
  for(const {ticks,buttons:keys,expect} of expectedBehaviour){
    assert.ok(Number.isInteger(ticks)&&ticks>=0&&(elapsed+=ticks)<=3600,"invalid replay duration");
    assert.ok(Array.isArray(keys)&&keys.every(k=>buttons.includes(k))&&(ticks||!keys.length),"invalid buttons");
    assert.ok(expect&&typeof expect==="object"&&Object.keys(expect).length,"missing observation");
    for(let i=0;i<ticks;i++)m.step(new Set(keys));
    const state=snapshot(m);
    for(const [key,value] of Object.entries(expect)){
      assert.ok(Object.hasOwn(state,key),"unknown observation "+key);
      assert.deepEqual(state[key],value,id+" tick "+elapsed+" "+key);
    }
    assert.deepEqual([...m.warnings],[],"simulation warnings");
  }
  if(!elapsed){m.step(new Set());assert.deepEqual([...m.warnings],[]);}
}
