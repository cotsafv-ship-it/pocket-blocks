import { profile } from "../src/model.ts";
// Loopback only. Serve a single bundled HTML file, accept cartridges only,
// and only copy the freshly built image to a newly mounted RP2040 ROM drive.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { readFile, realpath, writeFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { userInfo } from "node:os";
import { setTimeout as wait } from "node:timers/promises";
import { build } from "./build.mjs";

const host="127.0.0.1:8787", origin="http://"+host, key=randomUUID();
const html=(await readFile(new URL("../dist/PocketBlocks.html",import.meta.url),"utf8"))
  .replace("</head>",'<meta name="pocket-helper" content="'+key+'"></head>');
const user=userInfo().username;
const roots=process.platform==="win32"
  ? [..."DEFGHIJKLMNOPQRSTUVWXYZ"].map(letter=>letter+":/")
  : ["/Volumes/RPI-RP2","/media/"+user+"/RPI-RP2","/run/media/"+user+"/RPI-RP2"];
async function mounted() {
  const found=[];
  await Promise.all(roots.map(async root=>{
    const info=join(root,"INFO_UF2.TXT");
    try {
      if(await realpath(info)!==resolve(info) || (await stat(info)).size>4096) return;
      const text=await readFile(info,"utf8");
      if(/^Board-ID:\s*RPI-RP2\s*$/mi.test(text)) found.push(root);
    } catch { /* absent drive */ }
  }));
  return found;
}
let busy=false, image, armUntil=0;
async function endpoint(path,data) {
  if (path==="/build") {
    image=undefined; armUntil=0;
    const {uf2,ram,flash}=await build(data.game,data.handheld);
    image={uf2,id:randomUUID()};
    return {id:image.id,ram,flash};
  }
  if(!image || image.id!==data.id) throw Error("Build this project again.");
  if(path==="/uf2") return image.uf2;
  if(path==="/arm") {
    armUntil=0;
    if((await mounted()).length) throw Error("Disconnect other BOOT drives, then retry.");
    armUntil=Date.now()+15000;
    return {};
  }
  if(path==="/flash" && Date.now()<armUntil) {
    const deadline=armUntil;
    armUntil=0;
    while(Date.now()<deadline) {
      const disks=await mounted();
      if(disks.length>1) throw Error("Multiple boards detected. No write attempted.");
      if(disks.length===1) {
        // Exclusive creation. Never overwrite an existing file on a host volume.
        try { await writeFile(join(disks[0],"POCKET.UF2"),image.uf2,{flag:"wx"}); }
        catch { throw Error("Copy interrupted. Check the board before retrying with BOOT."); }
        return {};
      }
      await wait(300);
    }
    throw Error("RPI-RP2 did not mount. Use Download UF2 and the BOOT button.");
  }
  throw Error("Start a fresh upload.");
}

createServer(async (req,res)=>{
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Frame-Options","DENY");
  res.setHeader("Cross-Origin-Resource-Policy","same-origin");
  if(req.headers.host!==host) return res.writeHead(403).end();
  if(req.method==="GET" && req.url==="/")
    return res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"}).end(html);
  if(req.method!=="POST" || req.headers.origin!==origin || req.headers["x-pocket"]!==key)
    return res.writeHead(403).end();
  if(busy) return res.writeHead(409).end("Another build or upload is running.");
  busy=true;
  try {
    const chunks=[]; let size=0;
    for await (const chunk of req) {
      if((size+=chunk.length)>profile.maxFileBytes) throw Error("Project too large");
      chunks.push(chunk);
    }
    const result=await endpoint(req.url,JSON.parse(Buffer.concat(chunks).toString()));
    if(Buffer.isBuffer(result)) res.writeHead(200,{"Content-Type":"application/octet-stream"}).end(result);
    else res.writeHead(200,{"Content-Type":"application/json"}).end(JSON.stringify(result));
  } catch(err) { res.writeHead(400).end(err.message); }
  finally { busy=false; }
}).listen(8787,"127.0.0.1",()=>console.log("Open "+origin+" in Chrome or Edge."));
