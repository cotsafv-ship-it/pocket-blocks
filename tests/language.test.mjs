import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {specs} from "../src/model.ts";
import {describe} from "../ai/registry.mjs";
import {validate} from "../ai/validate.mjs";

const read=path=>JSON.parse(readFileSync(new URL("../ai/"+path,import.meta.url),"utf8"));
const example=id=>read("examples/"+id+".json");

test("published opcodes match the registry including import-only shapes",()=>{
  const current=describe();
  assert.deepEqual(read("language.json"),current);
  assert.deepEqual(Object.keys(current.opcodes),Object.keys(specs));
  for(const [op,row] of Object.entries(current.opcodes)){
    assert.equal(row.args.length,specs[op][2].length,op);
    assert.equal(row.native,specs[op][4],op);
    for(const arg of row.args)if(arg.type==="enum")assert.ok(!arg.values.includes("mouse-pointer"));
  }
  assert.equal(current.opcodes.mouse.classroom,false);
  assert.equal(current.opcodes.touching.args[0].default,"edge");
});
test("wrong behaviour, unsupported targets and malformed cartridges fail validation",()=>{
  const bad=example("dpad");
  bad.expectedBehaviour[1].expect.x++;
  assert.throws(()=>validate(bad),/tick 3 x/);
  const unsupported=example("inventory");
  unsupported.hardware="xiao";
  assert.throws(()=>validate(unsupported),/hardware claim/);
  const invalid=example("dash");
  invalid.initialProject.stacks[0].code.push(["unknown"]);
  assert.throws(()=>validate(invalid),/Unknown block/);
  const stale=example("combo");
  stale.requiredOpcodes.pop();
  assert.throws(()=>validate(stale),/opcode metadata/);
});
