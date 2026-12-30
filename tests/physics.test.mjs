import {test} from "node:test";
import assert from "node:assert/strict";
import {starter,decode} from "../src/model.ts";
import {editable} from "../src/sprites.ts";
import {sheetFor} from "../src/assets.ts";
import {Machine} from "../src/engine.ts";
import {makeCompiler} from "../src/compiler.ts";

const stack=(actor,...code)=>({actor,x:0,y:0,code});
function scene(x,y,wallX,wallY,surface="solid",motion=[],extra=[]){
  const game=editable(starter(false));
  game.stacks=[stack("Pilot",["start"],["place","Pilot",x,y],["physics","automatic"],...motion),
    stack("Star",["start"],["place","Star",wallX,wallY],["surface",surface]),...extra];
  return game;
}
const run=g=>new Machine(decode(g));
const tick=(m,n=1,...buttons)=>{while(n--)m.step(new Set(buttons));};
test("32-pixel movement cannot cross a single pixel solid or a sensor",()=>{
  for(const surface of ["solid","sensor"]){
    const g=scene(2,18,20,18,surface,[["maxSpeed",32],["speedX",32]],[
      stack("Pilot",["enter","Pilot","Star"],["score",1]),
      stack("Pilot",["hit","Pilot","Star"],["add",1]),
      stack("Pilot",["leave","Pilot","Star"],["score",10])]);
    const sheet=sheetFor(g,"Star",1);
    sheet.box={x:1,y:0,w:1,h:8};g.sheets=[sheet];
    const m=run(g);tick(m);
    assert.equal(m.pilot.x,surface==="solid"?13:34);
    assert.equal(m.score,1);
    assert.equal(m.value(["blocked","right"]),surface==="solid");
    tick(m,3);
    assert.equal(m.score,surface==="solid"?1:11);
    assert.equal(m.counter,surface==="solid"?4:1);
    if(surface==="solid"){
      assert.ok(m.value(["touching","Star"]));
      m.pilot.vx=-2;tick(m,2);
      assert.equal(m.score,11);
    }
    assert.throws(()=>makeCompiler()(g),/Simulator only/);
  }
});
test("one-way platforms pass rising actors and catch their descent, jump is grounded only",()=>{
  const g=scene(20,45,20,35,"platform",[["gravity",0.5],["speedY",-6]],[
    stack("Pilot",["press","A"],["jump",4])]);
  const m=run(g);
  tick(m,8);assert.ok(m.pilot.y<20);
  tick(m,22);assert.equal(m.pilot.y,27);assert.ok(m.value(["grounded"]));
  tick(m,1,"A");assert.equal(m.pilot.vy,-3.5);
  tick(m);tick(m,1,"A");assert.equal(m.pilot.vy,-2.5);
  assert.equal(m.value(["grounded"]),false);
});
test("ceiling, screen bounce, manual positioning, wrap, acceleration and friction",()=>{
  const m=run(scene(25,32,25,18,"solid",[["speedY",-12],["rebound",50]]));
  tick(m);assert.equal(m.pilot.y,26);assert.equal(m.pilot.vy,6);assert.ok(m.value(["blocked","ceiling"]));
  const b=run(scene(119,40,10,10,"sensor",[["edgeMode","bounce"],["speedX",3]]));
  tick(b);assert.equal(b.pilot.vx,-3);tick(b);assert.equal(b.pilot.x,117);
  const w=run(scene(120,40,10,10,"sensor",[["edgeMode","wrap"],["speedX",1]]));
  tick(w);assert.equal(w.pilot.x,0);
  const c=run(scene(5,5,80,40,"sensor",[["accel",4,1],["gravity",1],["friction",50],["maxSpeed",3]]));
  tick(c,2);assert.deepEqual([c.pilot.x,c.pilot.y,c.value(["vx"]),c.value(["vy"])],[10,10,3,3]);
  const manual=run(scene(12,10,0,0,"solid",[["physics","manual"],["speedY",6],["changex",2]]));
  tick(manual,10);assert.deepEqual([manual.pilot.x,manual.pilot.y],[14,10]);
});
test("masks must agree in both directions, pixel mode respects empty pixels",()=>{
  const g=scene(5,5,5,5,"sensor",[["collisionLayer",1,2],["pixelTest","pixels"]]);
  g.stacks[1].code.push(["collisionLayer",2,1],["group","enemy"]);
  g.art[0]=[128,0,0,0,0,0,0,0];g.art[1]=[1,0,0,0,0,0,0,0];
  const m=run(g);tick(m);
  assert.equal(m.value(["touching","Star"]),false);
  m.star.x=-2;assert.equal(m.value(["touching","Star"]),true);
  assert.equal(m.value(["touchingGroup","enemy"]),true);
  m.star.motion.mask=2;assert.equal(m.value(["touching","Star"]),false);
  m.star.motion.mask=1;m.pilot.motion.mask=0;assert.equal(m.value(["touching","Star"]),false);
});
test("projectile clones own their velocities, group and cleanup, follow stops on target",()=>{
  const g=scene(100,10,0,0,"sensor",[],[
    stack("Star",["start"],["hide"],["group","spark"]),
    stack("Pilot",["press","A"],["shoot","Star",10,0]),
    stack("Star",["miss","Star","any","always"],["removeClone"])]);
  const m=run(g);tick(m,1,"A");
  assert.equal(m.value(["countGroup","spark"]),1);
  assert.deepEqual([m.clones[0].x,m.star.vx],[110,0]);
  tick(m,2);assert.equal(m.clones.length,0);
  const chase=run(scene(10,10,18,10,"sensor",[],[stack("Pilot",["tick"],["follow","Star",3])]));
  tick(chase,6);assert.equal(chase.pilot.x,18);
});

import {addBehaviour,behaviours} from "../src/behaviours.ts";
import {History} from "../src/history.ts";
test("all eight behaviours expand into editable, undoable cartridge scripts",()=>{
  assert.equal(behaviours.length,8);
  for(let kind=0;kind<behaviours.length;kind++){
    const original=starter(false),history=new History();
    const index=kind===6||kind===7?1:0;
    history.remember(original,index);
    const game=addBehaviour(original,index,kind,index?"Pilot":"Star");
    assert.ok(game.stacks.length>original.stacks.length);
    assert.deepEqual(history.restore(game,index,false).game,original);
    const m=run(JSON.parse(JSON.stringify(game)));
    tick(m,50);
    if(kind===0){assert.ok(m.pilot.motion.grounded);tick(m,1,"A");assert.ok(m.pilot.vy<0);}
    if(kind===1){tick(m,1,"Right","Up");assert.equal(m.pilot.x,62);}
    if(kind===2){tick(m,1,"A");assert.ok(m.pilot.vy<0);}
    if(kind===3||kind===4)assert.notEqual(m.pilot.x,60);
    if(kind===6){tick(m,1,"B");assert.equal(m.clones.length,1);tick(m,15);assert.equal(m.clones.length,0);}
    if(kind===7){assert.equal(m.score,1);assert.equal(m.star.visible,false);}
  }
});

test("relative block movement sweeps and an absolute placement can teleport",()=>{
  const m=run(scene(0,0,16,0,"solid",[["maxSpeed",32]],[stack("Pilot",["tick"],["changex",30]),
    stack("Pilot",["press","B"],["goXY",33,0])]));
  tick(m);assert.equal(m.pilot.x,8);
  tick(m,1,"B");assert.equal(m.pilot.x,33);
});
test("a small sprite can be placed at the bottom row while v1 keeps its bounds",()=>{
  const game=scene(0,0,10,58);
  const sheet=sheetFor(game,"Star",1);sheet.height=6;sheet.clips[0].frames[0].rows.length=6;
  game.sheets=[sheet];assert.equal(run(game).star.y,58);
  delete game.sheets;assert.throws(()=>run(game));
});

import {readFileSync} from "node:fs";
for(const name of ["rooftop","prism"]){
  test(name+" reaches victory, loses and restarts through ordinary block projects",()=>{
    const game=decode(JSON.parse(readFileSync("examples/"+name+".pocket","utf8")));
    assert.deepEqual(decode(JSON.parse(JSON.stringify(game))),game);
    const rooftop=name==="rooftop",m=run(game),loss=run(game);
    let onBridge=false;
    for(let i=0;i<1100&&!m.over;i++){
      const a=m.pilot,b=m.star,dx=b.x-a.x-9.5;
      const key=rooftop?(i===0||a.motion.grounded&&b.x<47&&b.x>30?"A":""):
        !m.vars.get("served")?"A":dx>1.5?"Right":dx< -1.5?"Left":"";
      m.step(new Set(key?[key]:[]));
      if(a.motion.grounded&&a.y===30)onBridge=true;
    }
    if(rooftop)assert.ok(onBridge);
    assert.ok(m.over);assert.equal(m.score,rooftop?5:8);assert.equal(m.warnings.size,0);
    for(let i=0;i<450&&!loss.over;i++){
      const serve=rooftop?i===0:!loss.vars.get("served");
      loss.step(new Set(serve?["A"]:[]));
    }
    assert.ok(loss.over);assert.equal(loss.score,0);
    assert.equal(run(game).score,0);assert.equal(run(game).over,false);
    assert.throws(()=>makeCompiler()(game),/Simulator only/);
  });
}

test("an off-screen teleport with inward velocity reports the crossed edges",()=>{
  const m=run(scene(22,18,80,40,"sensor",[["speedX",1],["speedY",-1]],[
    stack("Pilot",["tick"],["goXY",-10,70]),
    stack("Pilot",["miss","Pilot","left","always"],["score",1]),
    stack("Pilot",["miss","Pilot","bottom","always"],["add",1])]));
  tick(m);
  assert.deepEqual([m.pilot.x,m.pilot.y,m.score,m.counter],[0,56,1,1]);
  assert.ok(m.value(["blocked","left"]));
  assert.ok(m.value(["blocked","floor"]));
});
test("resting support is sampled after a moving platform leaves",()=>{
  const g=scene(20,30,20,38,"platform",[],[stack("Pilot",["press","A"],["jump",4])]);
  g.stacks[1].code.push(["drift","Star",8,0]);
  const m=run(g);
  assert.ok(m.value(["grounded"]));
  tick(m);
  assert.equal(m.value(["touching","Star"]),false);
  assert.equal(m.value(["grounded"]),false);
  tick(m,1,"A");assert.equal(m.pilot.vy,0);
});
test("a fractional ceiling stays in contact across float32 rounding",()=>{
  const m=run(scene(20,24,20,10.7,"solid",[["speedY",-8]]));
  tick(m,2);
  assert.ok(m.value(["blocked","ceiling"]));
  assert.ok(m.value(["touching","Star"]));
});

test("gravity cannot grant an extra jump after a platform moves out from under you",()=>{
  const g=scene(20,30,20,38,"platform",[["gravity",0.25]],[stack("Pilot",["press","A"],["jump",4])]);
  g.stacks[1].code.push(["drift","Star",8,0]);
  const m=run(g);tick(m);
  assert.equal(m.value(["grounded"]),false);
  tick(m,1,"A");assert.equal(m.pilot.vy,0.25);
});
test("only the nearest solid face fires a hit, regardless of storage order",()=>{
  for(const first of [18.75,18.25]){
    const g=scene(10,15,first,15,"solid",[["speedX",1]]);
    g.ids.push("Sprite3");g.order.push("Sprite3");g.art.push(g.art[0].slice());g.names.push("Wall");
    g.stacks.push(stack("Sprite3",["start"],["place","Sprite3",37-first,15],["surface","solid"]),
      stack("Pilot",["hit","Pilot","Star"],["score",1]),
      stack("Pilot",["hit","Pilot","Sprite3"],["score",2]));
    const m=run(g);tick(m);
    assert.equal(m.pilot.x,10.25);
    assert.equal(m.score,first===18.25?1:2);
  }
});
test("zero-speed teleports and inward motion respect the chosen edge mode",()=>{
  for(const mode of ["wrap","bounce","stop"]){
    const m=run(scene(22,18,80,40,"sensor",[["edgeMode",mode],["speedX",-1]],[
      stack("Pilot",["tick"],["goXY",140,-2])]));
    tick(m);
    assert.deepEqual([m.pilot.x,m.pilot.y],mode==="wrap"?[0,56]:[120,0]);
    assert.equal(m.pilot.vx,-1);
  }
});

test("scaled pixel sensing tests the same columns the renderer paints at the left edge",()=>{
  const game=scene(0,10,0,10,"sensor",[["sizeTo",50],["goXY",-1.5,10],["pixelTest","pixels"]]);
  // The rightmost source pixel is drawn at trunc(-1.5) + 2 + 3 = 4.
  game.art[0]=Array(8).fill(1);
  for(const [bit,expected] of [[128,false],[8,true]]){
    game.art[1]=Array(8).fill(bit);
    const m=run(game);tick(m);
    assert.equal(m.value(["touching","Star"]),expected);
  }
});
test("sixteen enlarged empty tiled clones never make pixel contacts",()=>{
  const g=starter(false);g.art[0].fill(0);
  g.stacks=[stack("Pilot",["start"],["physics","automatic"],["tile","Pilot","right"],
    ["pixelTest","pixels"],["sizeTo",500],["maxSpeed",32],["speedY",32],["edgeMode","bounce"],
    ["repeat",16,[["clone","myself"]]]),stack("Pilot",["hit","Pilot","Pilot"],["score",1])];
  const m=run(g);tick(m,5);assert.equal(m.score,0);assert.equal(m.clones.length,16);
});
