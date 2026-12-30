import {test} from "node:test";
import assert from "node:assert/strict";
import {starter} from "../src/model.ts";
import {expand,replaceLine} from "../src/debug.ts";
import {Machine} from "../src/engine.ts";
test("D-pad expansion matches all simultaneous button combinations, including edge clamping",()=>{
  for(const mode of ["D-pad","← →","↑ ↓"]){
    const line=["steer",mode,2.5],g=starter(false);
    g.stacks=[{x:0,y:0,code:[["tick"],line]}];
    const a=new Machine(g),b=new Machine(replaceLine(g,line,expand(line)));
    for(let i=0;i<512;i++){
      const keys=new Set(["Up","Down","Left","Right"].filter((_,bit)=>i&(1<<bit)));
      a.step(keys);b.step(keys);
      assert.deepEqual([a.pilot.x,a.pilot.y],[b.pilot.x,b.pilot.y]);
    }
    assert.equal(a.executed.has(line),true);assert.equal(a.events.length,32);
  }
  assert.equal(expand(["steer","D-pad",["random",1,5]]),undefined);
});
