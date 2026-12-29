import test from "node:test";
import assert from "node:assert/strict";
import {specs,spec,starter,decode} from "../src/model.ts";
import {matching,category,preferences,hint,modes} from "../src/palette.ts";

test("three views share the registry and intersect with native support",()=>{
  const first=matching("Starter",false),standard=matching("Standard",false);
  assert.ok(first.length>=25&&first.length<=35);
  assert.ok(first.every(op=>standard.includes(op)));
  assert.ok(standard.length>first.length&&standard.length<matching("Advanced",false).length);
  assert.deepEqual(matching("Advanced",false),Object.keys(specs).filter(op=>op!=="compare"));
  for(const mode of modes){
    const ops=matching(mode,false);
    assert.deepEqual(matching(mode,true),ops.filter(op=>spec(op)[4]));
    assert.ok(ops.every(op=>hint(op).includes(spec(op)[4]?"XIAO":"Simulator only")));
  }
  const groups=new Set(first.map(op=>category(spec(op)[0],"Starter")));
  for(const name of ["Events","Movement","Appearance","Sound","Control","Game","Sensing","Variables"]) assert.ok(groups.has(name));
});
test("search includes options and names, saved preferences tolerate damage",()=>{
  assert.deepEqual(matching("Starter",false,"D-PAD move"),["steer"]);
  assert.deepEqual(matching("Starter",false,"Rockets",["rockets"]),["variable"]);
  assert.deepEqual(matching("Advanced",true,"clone"),[]);
  for(const raw of ["{","null","false"])assert.equal(preferences(raw).mode,"Starter");
  assert.deepEqual(preferences('{"recent":["bad","tick","tick"]}').recent,["tick"]);
});
test("script notes persist as plain text and are bounded",()=>{
  const game=starter(false);
  game.stacks[0].note="<a>Game idea</a>";
  assert.deepEqual(decode(JSON.parse(JSON.stringify(game))),game);
  for(const bad of [123,"a".repeat(513),{}]){
    game.stacks[0].note=bad;
    assert.throws(()=>decode(game));
  }
});
