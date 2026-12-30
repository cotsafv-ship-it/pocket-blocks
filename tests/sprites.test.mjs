import assert from "node:assert/strict";
import {test} from "node:test";
import {decode,starter,idsOf} from "../src/model.ts";
import {Machine} from "../src/engine.ts";
import {History} from "../src/history.ts";
import {editable,insertSprite,removeSprite,shiftLayer} from "../src/sprites.ts";
import {makeCompiler} from "../src/compiler.ts";

test("v1 migration, independent duplication, remapping, reorder and sparse deletion",()=>{
  const old=starter(false);
  old.stacks[1].code.push(["if",["touching","Pilot"],[["move","Pilot",1,0]]]);
  const history=new History(),g=insertSprite(old,"Gem",0);
  assert.equal(old.version,1);
  assert.deepEqual(g.stacks.at(-1).code[1],["if",["touching","Sprite3"],[["move","Sprite3",1,0]]]);
  g.art[2][0]=1;
  assert.notEqual(g.art[2][0],g.art[0][0]);
  const next=shiftLayer(g,2,-1);
  assert.deepEqual(next.order,["Star","Sprite3","Pilot"]);
  history.remember(next,1);
  const cut=removeSprite(next,1);
  assert.deepEqual(idsOf(decode(JSON.parse(JSON.stringify(cut)))),["Pilot","Sprite3"]);
  assert.equal(new Machine(cut).sprites[1].id,"Sprite3");
  assert.deepEqual(history.restore(cut,0,false).game,next);
  assert.equal(insertSprite(cut,"New").ids[2],"Star");
});
test("dead references block deletion, including legacy art and nested operands",()=>{
  for(const line of [["if",["touching","Star"],[]],["costume","Star art"],["clone","Star"]]){
    const game=starter(false);
    game.stacks[1].code.push(line);
    assert.throws(()=>removeSprite(game,1),/still uses/);
  }
  const g=removeSprite(starter(false),0);
  assert.throws(()=>removeSprite(g,0),/at least one/);
  assert.throws(()=>decode({...g,ids:["bad"]}));
  assert.throws(()=>decode({...g,order:["Pilot"]}));
  assert.throws(()=>decode({...g,stacks:[{x:0,y:0,code:[["start"]]}]}));
  const h=insertSprite(g,"Ball");
  assert.match(makeCompiler()(h).events,/place\(star,/);
  assert.equal(new Machine(h).sprites[1].visible,true);
});
test("local variables copy on clone and stay independent of other actors and globals",()=>{
  const game=editable(starter(false));
  game.locals=[{actor:"Pilot",names:["speed"]}];
  game.stacks=[
    {x:0,y:0,code:[["start"],["assign","speed",8],["setLocal","speed",4],["clone","myself"]]},
    {x:0,y:0,code:[["cloneStart"],["changeLocal","speed",3],["set",["times",["local","speed"],2]]]},
    {x:0,y:0,actor:"Star",code:[["start"],["setLocal","speed",9]]}
  ];
  const m=new Machine(decode(game));
  assert.deepEqual([m.counter,m.inspect(["local","speed"]),m.inspect(["local","speed"],"Star"),m.vars.get("speed")],[14,4,9,8]);
  assert.throws(()=>makeCompiler()(game),/Simulator only/);
});

import {sheetFor} from "../src/assets.ts";
test("the built-in Star costume survives deleting or duplicating the Star actor",()=>{
  const g=starter(false);
  g.stacks[0].code.push(["costume","Star"]);
  g.stacks.push({x:0,y:0,actor:"Star",code:[["start"],["costume","Star"],["move","Star",1,0]]});
  const copy=insertSprite(g,"Twin",1);
  assert.deepEqual(copy.stacks.at(-1).code.slice(1),[["costume","Star"],["move","Sprite3",1,0]]);
  const cut=removeSprite(copy,1);
  assert.equal(new Machine(decode(JSON.parse(JSON.stringify(cut)))).value(["costumeInfo","name"]),"Star");
});
test("my art restores the actor's costume after a library costume, including on clones",()=>{
  const g=starter(false);
  g.stacks[0].code.push(["costume","Cat"],["costume","my art"],["clone","myself"]);
  g.stacks.push({x:0,y:0,code:[["cloneStart"],["set",["costumeInfo","number"]]]});
  const m=new Machine(decode(g));
  assert.equal(m.value(["costumeInfo","name"]),"Sprite 1 art");
  assert.equal(m.value(["attribute","costume number","Pilot"]),7);
  assert.equal(m.counter,7);
});
test("attribute and costume number agree on an animated frame",()=>{
  const g=editable(starter(false)),sheet=sheetFor(g,"Pilot",0);
  const clip=sheet.clips[0];
  clip.frames.push({...clip.frames[0],id:"second",name:"Second"});
  g.sheets=[sheet];
  g.stacks[0].code.push(["wearFrame","second"]);
  const m=new Machine(decode(g));
  assert.equal(m.value(["costumeInfo","number"]),2);
  assert.equal(m.value(["attribute","costume number","Pilot"]),2);
});

test("random destinations use the entire resized stage without clipping",()=>{
  for(const block of [["scatter","Pilot","anywhere"],["go","random position"]]){
    const game=starter(false);
    game.stacks[0].code.push(["sizeTo",50]);
    game.stacks[1].code.push(block);
    const m=new Machine(decode(game));
    const xs=[],ys=[];
    for(let i=0;i<1000;i++){m.step(new Set());xs.push(m.pilot.x);ys.push(m.pilot.y);}
    assert.deepEqual([Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)],[-2,122,-2,58]);
  }
});
