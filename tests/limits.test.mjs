import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {classroom,decode,profile,blockCount,spriteIds,walk} from "../src/model.ts";
import {matching} from "../src/palette.ts";
import {insertSprite} from "../src/sprites.ts";
import {rename} from "../src/names.ts";
import {Machine} from "../src/engine.ts";
import {makeCompiler} from "../src/compiler.ts";

const stack=(...code)=>({x:40,y:40,code});
const tick=(m,n,...keys)=>{for(let i=0;i<n;i++)m.step(new Set(keys));};
const project=stacks=>decode({...classroom(false),stacks});
const start=["start"];

test("Star Catcher trainer checks match the Starter toolbox and both first outcomes",()=>{
  const game=decode(JSON.parse(readFileSync(new URL("../teaching/star-catcher/star-catcher.pocket",import.meta.url),"utf8")));
  const choices=matching("Starter",true);
  for(const s of game.stacks)walk(s.code,([op])=>assert.ok(choices.includes(op),op));
  assert.equal(makeCompiler()(game,true).loose,0);
  const m=new Machine(game);
  assert.deepEqual([m.pilot.x,m.pilot.y,m.star.x,m.star.y,m.lives],[60,54,60,12,3]);
  tick(m,34);
  assert.equal(m.score,0);
  tick(m,1);
  assert.deepEqual([m.score,m.lives,m.sound,m.star.y],[1,3,"ping",10]);
  tick(m,1);
  assert.equal(m.score,1);
  const miss=new Machine(game);
  tick(miss,45,"Right");
  assert.deepEqual([miss.score,miss.lives,miss.pilot.x],[0,2,120]);
  const dash=new Machine(game);
  tick(dash,3,"A");assert.equal(dash.pilot.x,50);
  tick(dash,1,"B");assert.equal(dash.pilot.x,60);
});

test("eight sprites and 512 nodes survive JSON and 10000 simulator frames",()=>{
  const game=classroom(false);
  const stacks=spriteIds.map((actor,i)=>({...stack(start,...Array.from({length:63},()=>["add",1])),actor,y:i*200}));
  const full=decode({...game,art:spriteIds.map(()=>game.art[0]),names:[...spriteIds],stacks});
  assert.equal(blockCount(full),profile.maxBlocks);
  const copy=decode(JSON.parse(JSON.stringify(full)));
  assert.deepEqual(copy,full);
  const m=new Machine(copy);tick(m,10000);
  assert.deepEqual([m.frame,m.counter,m.warnings.size],[10000,504,0]);
  assert.throws(()=>makeCompiler()(copy,true),/384/);
  assert.throws(()=>project([...stacks.map(({actor,...s})=>s),stack(start)]),/512/);
  assert.throws(()=>decode({...full,art:[...full.art,full.art[0]],names:undefined}));
});

test("depth 12 accepts the last socket, depth 13 fails before simulation",()=>{
  const nested=n=>n?["plus",1,nested(n-1)]:["number",1];
  assert.equal(new Machine(project([stack(start,["set",nested(11)])])).counter,12);
  assert.throws(()=>project([stack(start,["set",nested(12)])]),/12/);
});

test("busy scripts, clones and burst work stay bounded and recover",()=>{
  const busy=new Machine(project(Array.from({length:65},()=>stack(start,["wait",1],["add",1]))));
  assert.match([...busy.warnings].join(" "),/64 scripts/);
  tick(busy,31);assert.equal(busy.counter,64);
  const swarm=new Machine(project([stack(start,["repeat",16,[["clone","myself"]]],["clone","myself"])]));
  assert.equal(swarm.clones.length,16);
  assert.match([...swarm.warnings].join(" "),/16 clones/);
  const burst=new Machine(project([stack(start,["repeat",16,[["repeat",16,[["repeat",16,[["add",1]]]]]]])]));
  assert.ok(burst.counter<4096);
  tick(burst,5);assert.equal(burst.counter,4096);
  assert.match([...burst.warnings].join(" "),/continued/);
});

test("padded names in imported projects cannot create ambiguous edits",()=>{
  const game=decode({...classroom(false),names:[" Ship ","Star"],variables:[" Speed ","height"]});
  assert.throws(()=>insertSprite(game,"ship"),/different sprite name/);
  assert.throws(()=>rename(game,"Pilot","variables","height","speed"),/unique name/);
  assert.deepEqual(decode(game),game);
});
