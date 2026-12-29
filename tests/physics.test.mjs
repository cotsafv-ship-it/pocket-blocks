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
