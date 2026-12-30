import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { Machine } from "../src/engine.ts";
import { buttons, starter, lightLesson } from "../src/model.ts";
import { makeCompiler } from "../src/compiler.ts";

// Compile the actual generated game and events without Arduino I/O.
// Replay the same seven-button samples in both engines, including after game over.
test("native and simulator state match for 960 ticks", t => {
  try { execFileSync("g++",["--version"]); }
  catch { return t.skip("Host g++ unavailable"); }
  const dir=mkdtempSync(join(tmpdir(),"pb-replay-"));
  const exe=join(dir,process.platform==="win32"?"replay.exe":"replay");
  const compile=makeCompiler();
  const extra=starter(false);
  extra.version=2;extra.ids=["Pilot","Star"];extra.order=["Pilot","Star"];
  extra.starts=[{actor:"Pilot",x:43,y:26,vx:1,angle:-45},{actor:"Star",visible:true,y:10,vy:2}];
  extra.stacks.push({x:0,y:0,code:[["held","Menu"],["repeat",3,[["add",-2]]],
    ["branch",["pressed","Up"],[["scatter","Pilot","anywhere"]],[["move","Pilot",1,-1]]]]});
  // Two seeded draws in function arguments must be bound left to right
  // on both GCC and Clang. Swapping x and y must read the old pair.
  extra.stacks.push({x:90,y:20,code:[["every",5],
    ["place","Star",["random",0,120],["random",0,56]],
    ["goXY",["y"],["x"]],["move","Pilot",1,["x"]]]});
  const tag=JSON.parse(readFileSync(new URL("../examples/tag.pocket",import.meta.url)));
  tag.stacks.push(
    {x:10,y:10,actor:"Sprite3",code:[["define","bump"],["callBool","check",["gt",["argument"],1]]]},
    {x:10,y:10,actor:"Sprite3",code:[["defineBool","check"],["if",["argumentBool"],[["add",["x"]]]]]},
    {x:10,y:10,actor:"Sprite3",code:[["every",4],["call","bump",["variable","speed"]]]},
    {x:10,y:10,actor:"Star",code:[["tick"],["changey",1]]},
    {x:10,y:10,actor:"Star",code:[["miss","Star","bottom"],["sety",1],["add",1]]}
  );
  try {
    for(const game of [starter(true),lightLesson(),extra,tag]) {
      const {sketch}=compile(game);
      const core=sketch.slice(sketch.indexOf("struct Pocket {"),sketch.indexOf("#if PB_HANDHELD"));
      assert.ok(core.includes("void step("));
      const cpp=`#include <cstdint>
#include <cstdlib>
#include <math.h>
#include <cstdio>
${core}
};
int main() {
  Pocket g;
  g.beginGame();
  for(int i=0;i<240;i++) {
    g.step((i*11+3)&127);
    printf("%d %d %d %d %d %d %d %d %d %d %d %d %d %d %d\\n",
      int(g.pilot.x),int(g.pilot.y),int(g.star.x),int(g.star.y),g.score,g.lives,g.over,int(g.counter),
      g.light,g.star.visible,g.pilot.visible,int(g.frame),g.cue,g.scene,g.hud);
  }
}`;
      execFileSync("g++",["-std=c++17","-Wall","-Werror","-x","c++","-","-o",exe],{input:cpp});
      const actual=execFileSync(exe,{encoding:"utf8"}).trim().split(/\r?\n/);
      const m=new Machine(game);
      for(let i=0;i<240;i++){
        m.step(new Set(buttons.filter((_,j)=>((i*11+3)&(1<<j))!==0)));
        const expected=[m.pilot.x,m.pilot.y,m.star.x,m.star.y,m.score,m.lives,+m.over,m.counter,
          ["off","red","green","yellow","blue","purple","cyan","white"].indexOf(m.led),
          +m.star.visible,+m.pilot.visible,m.frame,{ping:880,bloop:220,chirp:600}[m.sound]??0,
          ["Plain","Orbit","Hills"].indexOf(m.scene),+m.hud];
        assert.equal(actual[i],expected.join(" "),"tick "+(i+1));
      }
    }
  } finally { rmSync(dir,{recursive:true,force:true}); }
});

test("native float expression tree and sound frequency match the simulator",t=>{
  try { execFileSync("g++",["--version"]); } catch {return t.skip("Host g++ unavailable");}
  const dir=mkdtempSync(join(tmpdir(),"pb-float-"));
  const exe=join(dir,process.platform==="win32"?"math.exe":"math");
  const program=starter(false);
  const values=[
    ["plus",["times",1.25,2.5],["divide",3,2]],["divide",8,0],["mod",-5,3],
    ["pow",2,-3],["math","sin",30],["math","sqrt",2],["math","atan",1],
    ["math","log",100],["math","sqrt",-1],["math","10 ^",2],["math","tan",90],
    ["minus",["random",1,10],["random",11,20]]
  ];
  program.stacks=[{x:0,y:0,code:[["start"],...values.map((v,i)=>["assign","v"+i,v]),
    ["setx",0.5],["changex",0.375],["beep",["times",220,1.5],0.25]]}];
  const {sketch}=makeCompiler()(program,true);
  const core=sketch.slice(sketch.indexOf("struct Pocket {"),sketch.indexOf("#if PB_HANDHELD"));
  const main=`#include <cmath>
#include <math.h>
#include <cstdio>
#include <cstdint>
${core}
};
int main() {
  Pocket g; g.beginGame();
  for(int i=0;i<${values.length};i++)printf("%.9g ",g.vars[i]);
  printf("%.9g %d %u",g.pilot.x,g.cue,g.durationMs);
}`;
  try{
    execFileSync("g++",["-std=c++17","-Wall","-Werror","-x","c++","-","-o",exe],{input:main});
    const actual=execFileSync(exe,{encoding:"utf8"}).trim().split(/\s+/).map(Number);
    const m=new Machine(program);
    const expected=[...m.vars.values(),m.pilot.x,m.audio[0].hz,m.audio[0].duration*1000];
    assert.equal(actual.length,expected.length);
    expected.forEach((v,i)=>assert.ok(Math.abs(actual[i]-v)<1e-5,JSON.stringify({v,i,actual})));
  } finally {rmSync(dir,{recursive:true,force:true});}
});
