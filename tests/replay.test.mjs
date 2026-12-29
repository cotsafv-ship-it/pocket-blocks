import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { Machine } from "../src/engine.ts";
import { buttons, starter, lightLesson } from "../src/model.ts";
import { makeCompiler } from "../src/compiler.ts";

// Compile the actual generated game and events without Arduino I/O.
// Replay the same seven-button samples in both engines, including after game over.
test("native and simulator state match for 720 ticks", t => {
  try { execFileSync("g++",["--version"]); }
  catch { return t.skip("Host g++ unavailable"); }
  const dir=mkdtempSync(join(tmpdir(),"pb-replay-"));
  const exe=join(dir,process.platform==="win32"?"replay.exe":"replay");
  const compile=makeCompiler();
  const extra=starter(false);
  extra.stacks.push({x:0,y:0,code:[["held","Menu"],["repeat",3,[["add",-2]]],
    ["branch",["pressed","Up"],[["scatter","Pilot","anywhere"]],[["move","Pilot",1,-1]]]]});
  try {
    for(const game of [starter(true),lightLesson(),extra]) {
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
