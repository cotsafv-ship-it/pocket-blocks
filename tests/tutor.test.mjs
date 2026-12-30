import test from "node:test";
import assert from "node:assert/strict";
import {coach,proposals,parseReply,issue} from "../src/tutor.ts";
import {decode,starter} from "../src/model.ts";
import {Machine} from "../src/engine.ts";

test("tutor only previews whitelisted literal changes and keeps the source intact",()=>{
  const line=["steer","D-pad",2],g=decode({...starter(false),stacks:[{x:0,y:0,code:[["tick"],line]}]});
  const edits=proposals(g,line);
  assert.deepEqual(edits.map(o=>o.after),[1,3]);assert.equal(line[2],2);
  const m=new Machine(edits[1].game);m.step(new Set(["Right"]));assert.equal(m.pilot.x,63);
  assert.equal(proposals(g,line,true).length,0);
  assert.equal(proposals(g,["steer","D-pad",["variable","speed"]]).length,0);
  assert.equal(proposals(g,["saveSlot","level",1]).length,0);
});
test("local model gets block metadata without student text, releases resources and cannot execute output",async()=>{
  const signal=new AbortController().signal;
  let asked="",destroyed=false;
  const model={availability:async()=>"available",create:async()=>({
    prompt:async s=>{asked=s;return "0|Which block runs first?";},destroy(){destroyed=true;}
  })};
  const reply=await coach(model,["say","private name"],"bad personal data","debug",true,[{before:1,after:2}],signal);
  assert.equal(reply.ai,true);assert.ok(destroyed);assert.doesNotMatch(asked,/private name|personal data|Option 1/);
  for(const s of ["2|Apply","0|<script>","1|{}","execute me","1|https://example.test"])assert.throws(()=>parseReply(s,1));
  assert.match(issue("too many clones"),/delete/);
});
test("model absence, unavailable downloads and failed prompts fall back to local hints",async()=>{
  const signal=new AbortController().signal;
  let requests=0;
  const offline={availability:async()=>"downloadable",create:async()=>{requests++;}};
  const failed={availability:async()=>"available",create:async()=>{throw Error("unavailable");}};
  for(const model of [undefined,offline,failed]){
    const reply=await coach(model,["jump",3],"","explain",false,[],signal);
    assert.equal(reply.ai,false);assert.equal(reply.choice,0);
  }
  assert.equal(requests,0);
});
