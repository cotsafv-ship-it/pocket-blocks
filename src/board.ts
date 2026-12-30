import { makeCompiler } from "./compiler.ts";
import { decode, profile as limits, type Game } from "./model.ts";
import { el } from "./ui.ts";

type Port = {
  open(options: {baudRate:number}): Promise<void>;
  close(): Promise<void>;
  readable: ReadableStream<Uint8Array>;
};
const serial = (navigator as Navigator & {serial?:{requestPort():Promise<Port>}}).serial;
const key = document.querySelector<HTMLMetaElement>('meta[name="pocket-helper"]')?.content;
const button = (name:string)=>el<HTMLButtonElement>(name);
const profile = el<HTMLSelectElement>("hardware");
const compile = makeCompiler();
let game: Game | undefined, sketch="", id="", revision=0, busy=false, ready=false;
const kit = () => profile.value==="kit";
function view(board:boolean) {
  el("simView").hidden=board;
  el("chipView").hidden=!board;
  el("simTab").setAttribute("aria-pressed",String(!board));
  el("chipTab").setAttribute("aria-pressed",String(board));
}
el("simTab").onclick=()=>view(false);
el("chipTab").onclick=()=>view(true);
el("run").addEventListener("click",()=>view(false));

function status(message:string, error=false,details="") {
  const log=el<HTMLDetailsElement>("diagnostic");
  log.hidden=!details;log.open=false;el("log").textContent=details.slice(0,16384);
  el("report").textContent=message;
  el("report").dataset.error=String(error);
}
function controls() {
  button("ino").disabled=!ready;
  button("compile").disabled=busy || !ready || !key;
  button("binary").disabled=busy || !id;
  button("flash").disabled=busy || !id || !serial;
  profile.disabled=busy;
}
export function updateBoard(input:Game) {
  el("boardExtras").textContent="";
  revision++;
  ready=false; id=""; game=undefined;
  el("ramUse").textContent=el("flashUse").textContent="—";
  el("profileHint").textContent=kit()
    ? "SSD1306 at 0x3C on D4/D5. Check the wiring guide before flashing."
    : "Uses the onboard RGB light. Choose New → Blink for a first lesson. Game graphics, buttons and sounds need the handheld.";
  try {
    game=decode(input);
    const result=compile(game,kit());
    el("boardExtras").textContent=(result.saving?"Uses eight shared saves in flash. Back up the board before upload. ":"")+
      (result.aux?"D9 is reserved for an extra button input. ":"")+result.work+" / "+limits.nativeWork+" operations (estimate).";
    sketch=result.sketch;
    el("cpp").textContent=result.events;
    ready=!result.loose && game.stacks.length>0;
    if(!ready) status("Snap all blocks under an event before building.",true);
    else if(result.work>=limits.nativeWork*0.8)status(result.work+" of "+limits.nativeWork+" board operations. Reduce repeats if you need more room.");
    else status(key ? "Ready to build. Usage is measured after linking."
      : "Sketch export works offline. For builds and USB upload, start npm run studio and open the local URL.");
  } catch(err) {
    const reason=(err as Error).message;
    el("cpp").textContent=reason;
    const first=reason.split("\n");
    status((first[0]==="Simulator only"?first[1]:first[0])+" You can keep editing and playing here.",true);
  }
  controls();
}
profile.onchange=()=>{ if(game) updateBoard(game); };
function download(data:Blob,name:string) {
  const link=document.createElement("a");
  link.href=URL.createObjectURL(data);
  link.download=name; link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}
button("ino").onclick=()=>download(new Blob([sketch]),"Pocket.ino");
async function request(path:string, body:unknown) {
  const response=await fetch("/"+path,{method:"POST",headers:{"Content-Type":"application/json",
    "X-Pocket":key!},body:JSON.stringify(body)});
  if(!response.ok) throw Error(await response.text() || "Restart the studio and reload this page.");
  return response;
}

async function identify(port:Port) {
  await port.open({baudRate:115200});
  const reader=port.readable.getReader(), decoder=new TextDecoder();
  let buffer="";
  const timer=setTimeout(()=>void reader.cancel().catch(()=>{}),3000);
  try {
    while(buffer.length<2048) {
      const {value,done}=await reader.read();
      if(done) break;
      buffer+=decoder.decode(value,{stream:true});
      if(/^PocketBlocks\/XIAO-RP2040\/1\r?\n/m.test(buffer)) return;
    }
    throw Error("No PocketBlocks response. Use the first upload instructions.");
  } finally {
    clearTimeout(timer);
    await reader.cancel().catch(()=>{});
    reader.releaseLock();
    await port.close();
  }
}
async function run(action:"compile"|"flash"|"binary") {
  if(busy || !game || !ready || !key) return;
  const rev=revision, token=id;
  const current=()=>{if(rev!==revision) throw Error("Project changed. Rebuild before uploading.");};
  busy=true;
  controls();
  try {
    if(action==="compile") {
      id="";
      el("ramUse").textContent=el("flashUse").textContent="—";
      status("Compiling for XIAO RP2040… The first build can take a few minutes.");
      const result=await (await request("build",{game,handheld:kit()})).json();
      current();
      id=result.id;
      const size=(bytes:number)=>(bytes/1024).toFixed(1)+" KiB";
      el("ramUse").textContent=size(result.ram);
      el("flashUse").textContent=size(result.flash);
      status(serial ? "Build checked. Download for first install or select a PocketBlocks port."
        : "Build checked. Download UF2 or use Chrome or Edge for Web Serial.");
    } else if(action==="binary") {
      const blob=await (await request("uf2",{id:token})).blob();
      current();
      download(blob,"Pocket.uf2");
    } else if(serial && token) {
      if(!confirm("Connect only the XIAO RP2040 you intend to update. This replaces its firmware and may erase saved data. Continue?")) return;
      const port=await serial.requestPort();
      status("Checking the PocketBlocks board…");
      await identify(port);
      current();
      await request("arm",{id:token});
      current();
      await port.open({baudRate:1200});
      await port.close().catch(()=>{ /* disconnect on reset */ });
      current();
      status("Waiting for the boot drive. Keep USB connected until the board restarts.");
      await request("flash",{id:token});
      status(rev===revision ? "UF2 copied. Check that your program starts on the board."
        : "Previous build copied. Rebuild for your latest edits.");
    }
  } catch(err) {
    const failure=action==="compile"?"The board build failed. Check that the local studio and Arduino tools are installed, then build again.":
      action==="binary"?"The UF2 download failed. Rebuild the project before downloading.":
      "Upload stopped. Check the selected XIAO and USB cable. See First upload or recovery below.";
    status(failure,true,(err as Error).message);
  } finally { busy=false; controls(); }
}
for(const name of ["compile","binary","flash"] as const)
  button(name).onclick=()=>void run(name);
