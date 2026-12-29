import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {supportMatrix} from "./support.mjs";
test("published support matrix matches the block registry",()=>{
  assert.equal(readFileSync(new URL("../BLOCK_SUPPORT.md",import.meta.url),"utf8"),supportMatrix());
});
