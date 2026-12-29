// Run on a clean runner with Arduino CLI installed. Never call the USB endpoints here.
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { lightLesson } from "../src/model.ts";

const origin="http://127.0.0.1:8787";
const server=spawn(process.execPath,["hardware/studio.mjs"],{stdio:["ignore","pipe","inherit"]});
try {
  await Promise.race([once(server.stdout,"data"),once(server,"exit").then(()=>{throw Error("Helper stopped")})]);
  const html=await (await fetch(origin)).text();
  const key=html.match(/name="pocket-helper" content="([^"]+)"/)?.[1];
  assert.ok(key);
  function post(path,data,source=origin) {
    return fetch(origin+path,{method:"POST",headers:{"X-Pocket":key,Origin:source,
      "Content-Type":"application/json"},body:JSON.stringify(data)});
  }
  const input={game:lightLesson(),handheld:false};
  assert.equal((await post("/build",input,"https://example.invalid")).status,403);
  assert.equal((await post("/build",{game:{},handheld:false})).status,400);
  const response=await post("/build",input);
  if(!response.ok) throw Error(await response.text());
  const {id,ram,flash}=await response.json();
  assert.ok(id && ram>0 && flash>0);
  assert.equal((await post("/uf2",{id:"old"})).status,400);
  const binary=await post("/uf2",{id});
  assert.equal(binary.status,200);
  assert.equal((await binary.arrayBuffer()).byteLength,flash*2);
  console.log("PASS: local origin, project validation, ARM build, stale token and UF2 download");
} finally { server.kill(); }
