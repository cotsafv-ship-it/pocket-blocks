import {test} from "node:test";
import assert from "node:assert/strict";
import {starter,decode} from "../src/model.ts";
import {record,matches,versionList} from "../src/versions.ts";
const p={...starter(false),id:"one",name:"Fleet",updated:1};
test("old records open, recovery skips corrupt data and preserves five recent copies",()=>{
  assert.deepEqual(record(p),p);
  assert.throws(()=>record({...p,name:0}));
  const older=Array.from({length:10},(_,i)=>({...p,updated:10-i}));
  assert.deepEqual(versionList({...p,art:[]},older).map(v=>v.updated),[10,9,8,7,6]);
  assert.equal(versionList(p,[])[0].id,p.id);
});
test("folders and template protections are local metadata, never imported as executable data",()=>{
  const t={...p,template:true,folder:"Class 1"};
  assert.ok(matches(t,"fleet","","Templates"));assert.ok(matches(t,"class","Class 1","All"));
  assert.ok(!matches({...t,trashed:true},"","","All"));assert.ok(matches({...t,trashed:true},"","","Trash"));
  assert.deepEqual(decode(t),starter(false));
});
