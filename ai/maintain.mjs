import assert from "node:assert/strict";
import {readFileSync,readdirSync,writeFileSync} from "node:fs";
import {describe,exampleIndex,languageJSON} from "./registry.mjs";
import {validate} from "./validate.mjs";

const mode=process.argv[2];
assert.ok(["generate","validate","check"].includes(mode));
const file=name=>new URL(name,import.meta.url);
const read=name=>readFileSync(file(name),"utf8");
const json=name=>JSON.parse(read(name));
const spec=describe();
const examples=[],ids=new Set(),covered=new Set();
for(const name of readdirSync(file("examples/")).sort()){
  assert.ok(name.endsWith(".json"),"Unexpected file in examples: "+name);
  const item=json("examples/"+name);
  assert.equal(name,item.id+".json","example filename");
  assert.ok(!ids.has(item.id),"duplicate id");
  ids.add(item.id);
  try{validate(item);}catch(error){throw Error(name+": "+error.message,{cause:error});}
  examples.push(item);
  for(const op of item.requiredOpcodes)covered.add(op);
}
assert.ok(examples.length>=20,"keep at least 20 learning examples");
const exemptions=new Set(json("legacy-coverage.json"));
for(const [op,row] of Object.entries(spec.opcodes)){
  assert.ok(row.label.trim()&&row.category&&typeof row.native==="boolean","undocumented "+op);
  assert.ok(covered.has(op)||exemptions.has(op),"add a replay for new opcode "+op);
}
for(const op of exemptions)assert.ok(Object.hasOwn(spec.opcodes,op),"remove obsolete exemption "+op);

const artifacts={
  "language.json":languageJSON(spec),
  "index.json":JSON.stringify(exampleIndex(examples),null,2)+"\n"
};
for(const [name,expected] of Object.entries(artifacts)){
  if(mode==="generate")writeFileSync(file(name),expected);
  if(mode==="check"&&read(name).replaceAll("\r\n","\n")!==expected)
    throw Error("Stale ai/"+name+". Run npm run generate:language and commit the result.");
}
console.log(examples.length+" validated games, "+covered.size+" opcodes exercised, "+Object.keys(spec.opcodes).length+" documented");
