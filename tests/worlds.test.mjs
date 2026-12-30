import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Machine} from "../src/engine.ts";
import {starter,decode} from "../src/model.ts";
import {atlas,level} from "../src/maps.ts";
import {editable,removeSprite} from "../src/sprites.ts";
import {makeCompiler} from "../src/compiler.ts";
const stack=(...code)=>({x:0,y:0,code});
const game=(...cmd)=>({...editable(starter(false)),maps:atlas(),stacks:[stack(["start"],...cmd)]});
function tick(m,n=1,...keys){while(n--)m.step(new Set(keys));}
test("world import checks shapes, tile ids, sparse references and device support",()=>{
  const g=game();
  g.maps.levels[0].spawns.push({actor:"Star",x:2,y:3});
  assert.deepEqual(decode(JSON.parse(JSON.stringify(g))).maps,g.maps);
  assert.throws(()=>makeCompiler()(g),/Worlds/);
  assert.deepEqual(removeSprite(g,1).maps.levels[0].spawns,[]);
  for(const change of [m=>m.w=65,m=>m.layers[0][1]=99,m=>m.spawns[0].actor="bad",m=>m.layers.push([])]){
    const bad=structuredClone(g);change(bad.maps.levels[0]);assert.throws(()=>decode(bad),/Worlds/);
  }
  assert.throws(()=>decode({...starter(false),maps:g.maps}));
});
test("swept tile physics stops at a wall, supports a platform and preserves map data",()=>{
  const g=game(["toTile",1,1],["physics","automatic"],["maxSpeed",32],["speedX",32],["gravity",2],
    ["writeTile","base",4,1,1],["writeTile","base",3,3,2]);
  const m=new Machine(decode(g));tick(m,6);
  assert.equal(m.pilot.x,24);assert.equal(m.pilot.y,16);assert.equal(m.pilot.motion.grounded,true);
  assert.equal(m.value(["tileKind",3,3]),"platform");assert.equal(g.maps.levels[0].layers[0][51],0);
});
test("scene transitions reset local data, retain globals, cancel old waits and restore checkpoints",()=>{
  const g=game(["assign","coins",3],["sceneSet","a",1],["switchLevel",2,"cut"],["wait",0.1],["score",99]);
  g.maps.levels.push(level(2,32,16));
  g.stacks.push(stack(["levelEnd",1],["score",1]),stack(["levelStart",2],["toTile",30,9],["tracking","Pilot",1],["checkpoint","save"]),
    stack(["press","A"],["toTile",2,2],["checkpoint","restore"]),stack(["press","B"],["pauseLevel","pause"]),stack(["press","Menu"],["pauseLevel","resume"]));
  const m=new Machine(decode(g));tick(m,8);
  assert.equal(m.score,1);assert.equal(m.vars.get("coins"),3);assert.equal(m.value(["sceneValue","a"]),0);
  assert.equal(m.graphics.cameraX,128);assert.equal(m.value(["screenPos","x"]),112);
  tick(m,1,"A");assert.equal(m.pilot.x,16);tick(m);assert.equal(m.pilot.x,240);
  tick(m,1,"B");const frame=m.frame;tick(m,20);assert.equal(m.frame,frame);
  tick(m,1,"Menu");tick(m);assert.equal(m.frame,frame+1);
});
test("Keylight plays from title to both endings and restarts",()=>{
  const g=decode(JSON.parse(readFileSync("examples/keylight.pocket")));
  for(const win of [true,false]){
    const m=new Machine(g);tick(m,1,"A");tick(m);
    if(win)for(const n of [2,3]){
      assert.equal(m.world.scene,n);
      tick(m,16,"Right");tick(m,8,"Down");tick(m,16,"Right");tick(m,8,"Up");tick(m,n===2?20:52,"Right");
    }else{tick(m,4,"Right");tick(m,13,"Down");}
    assert.equal(m.world.scene,win?4:5);assert.equal(m.score,win?2:0);
    tick(m,1,"A");tick(m);assert.equal(m.world.scene,1);assert.equal(m.score,0);
  }
});

test("edge sensing follows the world, including a translated camera and the last cell",()=>{
  const g=game(["goXY",140,70],["tracking","Pilot",1]);
  g.maps.levels=[level(1,32,16)];
  const m=new Machine(decode(g));
  assert.equal(m.value(["screenPos","x"]),60);
  assert.equal(m.value(["screenPos","y"]),28);
  assert.equal(m.value(["touching","edge"]),false);
  m.pilot.x=248;tick(m);assert.equal(m.value(["touching","edge"]),true);
  assert.equal(m.value(["screenPos","x"]),120);
  m.pilot.x=220;m.pilot.y=120;tick(m);assert.equal(m.value(["touching","edge"]),true);
  m.pilot.y=110;tick(m);assert.equal(m.value(["touching","edge"]),false);
});
test("a visible spawn replaces a hidden actor at the correct position when entering a fresh room",()=>{
  const g=game(["hide"],["speedX",3],["switchLevel",2,"cut"]);
  const room=level(2,24,8);
  room.spawns.push({actor:"Pilot",x:20,y:2});
  g.maps.levels.push(room);
  g.stacks.push(stack(["levelStart",2],["tracking","Pilot",1]));
  const m=new Machine(decode(g));tick(m);
  assert.deepEqual([m.pilot.x,m.pilot.y,m.pilot.vx,m.pilot.visible],[160,16,0,true]);
  assert.equal(m.value(["screenPos","x"]),96);
  assert.equal(m.value(["touching","edge"]),false);
});
test("restoring a checkpoint resumes a following camera on the correct side of the map",()=>{
  const g=game(["goXY",200,16],["tracking","Pilot",1]);
  g.maps.levels=[level(1,32,8)];
  g.stacks.push(stack(["press","A"],["checkpoint","save"]),
    stack(["press","B"],["camera",0,0],["toTile",0,0],["checkpoint","restore"]));
  const m=new Machine(decode(g));tick(m,1,"A");tick(m,1,"B");tick(m);
  assert.equal(m.pilot.x,200);assert.equal(m.value(["screenPos","x"]),72);
  m.pilot.x=152;tick(m);
  assert.equal(m.value(["screenPos","x"]),60);
});
