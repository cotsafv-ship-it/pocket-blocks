import test from "node:test";
import assert from "node:assert/strict";
import {specs,spec,starter,decode} from "../src/model.ts";
import {matching,category,preferences,hint,modes} from "../src/palette.ts";

test("three views share the registry and intersect with native support",()=>{
  const first=matching("Starter",false),standard=matching("Standard",false);
  assert.ok(first.length===53);
  assert.ok(first.every(op=>standard.includes(op)));
  assert.ok(standard.length>first.length&&standard.length<matching("Advanced",false).length);
  assert.deepEqual(matching("Advanced",false),Object.keys(specs).filter(op=>!["compare","mouse","mx","my","drag","click","stageClick"].includes(op)));
  for(const mode of modes){
    const ops=matching(mode,false);
    assert.deepEqual(matching(mode,true),ops.filter(op=>spec(op)[4]));
    assert.ok(ops.every(op=>hint(op).includes(spec(op)[4]?"XIAO":"Simulator only")));
  }
  const groups=new Set(first.map(op=>category(spec(op)[0],"Starter")));
  for(const name of ["Events","Movement","Appearance","Sound","Control","Sensing","Variables"]) assert.ok(groups.has(name));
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

import {Machine} from "../src/engine.ts";
import {makeCompiler} from "../src/compiler.ts";
test("pose edits override only specified fields after the flag, survive restart and compile",()=>{
  const g=decode({...starter(true),starts:[{actor:"Star",x:80,visible:false},{actor:"Pilot",angle:-25,vy:-1}]});
  const m=new Machine(g);
  assert.deepEqual([m.star.x,m.star.y,m.star.visible,m.star.vy,m.pilot.angle],[80,12,false,1,-25]);
  m.step(new Set());
  assert.equal(m.pilot.y,53);
  assert.equal(new Machine(g).pilot.y,54);
  assert.match(makeCompiler()(g).events,/sprite\(0\)\.heading = -25/);
  for(const starts of [[{actor:"Star",x:Infinity}],[{actor:"Pilot",visible:1}],[{actor:"Pilot",vx:10}],
    [{actor:"Star",angle:200}],[{actor:"Sprite4"}],[{actor:"Pilot"},{actor:"Pilot"}],[{actor:"Star",code:"bad"}]]){
    assert.throws(()=>makeCompiler()({...g,starts}));
  }
});
test("invalid input guidance identifies the block and offers a repair",()=>{
  const invalid=line=>decode({...starter(false),stacks:[{x:0,y:0,code:[["start"],line]}]});
  assert.throws(()=>invalid(["steer","D-pad",10]),/move.*speed.*1 to 8/);
  assert.throws(()=>invalid(["repeat",2.4,[]]),/repeat.*whole steps.*2/);
});

test("Starter has whole-number maths, logic and text, with game state under Variables",()=>{
  const ops=matching("Starter",false);
  for(const op of ["plus","minus","times","divide","random","mod","round","math","gt","lt","eq","and","or","not","letter","length","join","contains"])
    assert.ok(ops.includes(op),op);
  for(const op of ["score","life","hud","end","read"]){
    assert.ok(ops.includes(op));
    assert.equal(spec(op)[0],"Variables");
  }
  assert.deepEqual(matching("Advanced",false,"mouse"),[]);
  assert.deepEqual(preferences('{"stars":["click","mx","drag","plus"]}').stars,["plus"]);
});
