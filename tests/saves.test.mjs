import {test} from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFileSync,mkdtempSync,rmSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {Machine} from "../src/engine.ts";
import {decode,buttons,starter} from "../src/model.ts";
import {makeCompiler} from "../src/compiler.ts";
const fixture=name=>decode(JSON.parse(readFileSync("examples/"+name+".pocket")));
test("board check covers seven controls, two buzzer pitches and colour changes",()=>{
  const g=fixture("boardcheck"),m=new Machine(g);
  const lights=new Set(),tones=new Set();
  for(const key of buttons){
    m.step(new Set([key]));lights.add(m.led);
    for(const cue of m.audio)tones.add(cue.hz);
  }
  assert.equal(lights.size,7);assert.equal(tones.size,2);
  const {sketch}=makeCompiler()(g,true);
  assert.ok(!sketch.includes("#define PB_SAVES")&&!sketch.includes("#define PB_AUX"));
});
test("persistent slots saturate, skip identical changes and isolate D9",()=>{
  const g=fixture("savecheck"),m=new Machine(g,{username:"",loudness:0,saved:[0,0,0,0,0,0,0,6],auxButton:true});
  assert.equal(m.score,6);m.step(new Set(["A"]));assert.equal(m.led,"green");assert.equal(m.saved[7],7);
  const input=starter(false);
  input.stacks=[{x:0,y:0,code:[["start"],["saveSlot","level",999999],["saveSlot","setting",-1]]}];
  const b=new Machine(decode(input));assert.equal(b.saved[1],65535);assert.equal(b.saved[2],0);
  const c=new Machine(decode(input),{username:"",loudness:0,saved:[...b.saved]});assert.equal(c.dirty,false);
  input.stacks[0].code.push(["if",["auxButton","D4"],[]]);assert.throws(()=>decode(input));
});
test("generated flash guard refuses occupied storage and limits writes across restarts",t=>{
  try{execFileSync("g++",["--version"]);}catch{return t.skip("No host compiler");}
  const dir=mkdtempSync(join(tmpdir(),"slots-"));
  try{
    const {sketch}=makeCompiler()(fixture("savecheck"),true);
    const core=sketch.slice(sketch.indexOf("struct Pocket {"),sketch.indexOf("#if PB_HANDHELD"));
    const flash=sketch.slice(sketch.indexOf("  bool writable="),sketch.indexOf("#endif\n  void begin()"));
    const source=`#include <stdint.h>
#include <math.h>
#include <cassert>
#include <cstring>
uint32_t now=0;
uint32_t millis(){return now;}
struct Store {
 uint8_t bytes[4096]; int writes=0;
 void begin(int n){assert(n==4096);}
 uint8_t read(int i){assert(i>=0&&i<4096);return bytes[i];}
 void write(int i,uint8_t v){assert(i>=0&&i<24);bytes[i]=v;}
 bool commit(){writes++;return true;}
} EEPROM;
${core}
${flash}
};
int main(){
  memset(EEPROM.bytes,255,4096);
  EEPROM.bytes[123]=1;
  Pocket busy;busy.openSlots();assert(!busy.writable);
  EEPROM.bytes[123]=255;
  Pocket a;a.openSlots();a.beginGame();a.step(16);a.flushSlots();
  assert(a.saved[7]==1 && !EEPROM.writes);
  now=2000;a.flushSlots();assert(EEPROM.writes==1);
  Pocket b;b.openSlots();b.beginGame();assert(b.score==1);
  b.remember(7,2);b.flushSlots();now=12000;b.flushSlots();assert(EEPROM.writes==1);
  for(int i=2;i<12;i++){b.remember(7,i);b.flushSlots();now+=61000;b.flushSlots();}
  assert(EEPROM.writes==4);
  EEPROM.bytes[5]^=1;
  Pocket damaged;damaged.openSlots();assert(!damaged.writable);
}`;
    const exe=join(dir,"save");
    execFileSync("g++",["-std=c++17","-x","c++","-","-o",exe],{input:source});execFileSync(exe);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
