import test from "node:test";
import assert from "node:assert/strict";
import {readdirSync,readFileSync} from "node:fs";
import {Machine} from "../src/engine.ts";
import {decode,starter,profile} from "../src/model.ts";
import {makeCompiler} from "../src/compiler.ts";
import {History} from "../src/history.ts";
const files=readdirSync("examples").filter(name=>name.endsWith(".pocket"));
test("every example survives save, undo, restart, seeded play and a clean re-import",()=>{
  const compile=makeCompiler();
  for(const file of [...files,"starter"]){
    const original=file==="starter"?starter(true):decode(JSON.parse(readFileSync("examples/"+file)));
    const source=JSON.stringify(original);
    assert.ok(Buffer.byteLength(source)<=profile.maxFileBytes);
    const history=new History();history.remember(original,0);
    const restored=history.restore(starter(false),0,false).game;
    assert.deepEqual(restored,original);
    const native=["firefly.pocket","tag.pocket","boardcheck.pocket","savecheck.pocket","starter"].includes(file);
    if(native)assert.equal(compile(restored,true).loose,0);
    else assert.throws(()=>compile(restored,true),/Simulator only/);
    const fresh=()=>new Machine(decode(JSON.parse(source)));
    let a=new Machine(original),b=fresh();
    for(let i=0;i<3600;i++){
      const input=new Set([i%160<80?"Right":"Left"]);
      if(!(i%17))input.add("A");
      if(!(i%211))input.add("B");
      a.step(input);b.step(input);
      if(i%30===0){
        for(const m of [a,b]){
          assert.ok(m.clones.length<=16&&m.events.length<=32&&m.audio.length<=32);
          assert.equal(m.warnings.size,0,file+" "+[...m.warnings]);
          for(const s of m.drawOrder())assert.ok(Number.isFinite(s.x+s.y+s.vx+s.vy));
        }
        assert.deepEqual([a.score,a.lives,a.over,a.pilot.x,a.pilot.y,a.frame],
          [b.score,b.lives,b.over,b.pilot.x,b.pilot.y,b.frame],file);
      }
      if(a.over||i%600===599){a=new Machine(original);b=fresh();}
    }
    assert.equal(JSON.stringify(original),source,file);
  }
});
