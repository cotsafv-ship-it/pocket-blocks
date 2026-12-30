import {overlay} from "./debug.ts";
import {trace,matchesBreakpoint} from "./blocks.ts";
import {stageState,grab,move,drop} from "./stage.ts";
import { spriteLimits, Machine, type Cue } from "./engine.ts";
import { draw } from "./render.ts";
import { el, icon } from "./ui.ts";
import { profile, type Game, type Instruction, type Button } from "./model.ts";
const ctx = el<HTMLCanvasElement>("screen").getContext("2d")!;
const held = new Map<string, Button>(),
  taps = new Set<Button>();
const mapping: Record<string, Button> = {
  ArrowLeft: "Left",
  ArrowRight: "Right",
  ArrowUp: "Up",
  ArrowDown: "Down",
  KeyZ: "A",
  KeyX: "B",
  Enter: "Menu",
};
let game: Game,
  machine: Machine,
  state = "Ready",
  audio: AudioContext | undefined,
  sound = true;
const voices=new Set<OscillatorNode>();
const answer=el<HTMLInputElement>("reply");
el("askForm").onsubmit=e=>{
  e.preventDefault();
  machine.answer=answer.value;machine.question=null;answer.value="";refresh();
};
const panel=el<HTMLDetailsElement>("debugger");
let watching:{line:Instruction;actor?:string}|undefined;
const checked=(id:string)=>el<HTMLInputElement>(id).checked;
function inspectFrame(){
  if(!panel.open)return;
  overlay(ctx,machine,checked("gridView"),checked("boundsView"),checked("arrowsView"));
  trace(machine.executed);
  const label=(id:string)=>game.names?.[machine.sprites.findIndex(a=>a.id===id)]??id;
  const g=machine.graphics;
  const rows=["Frame "+machine.frame+" · Camera "+g.cameraX+", "+g.cameraY,
    "Score "+machine.score+" · Lives "+machine.lives+" · Scene "+machine.world.scene];
  if(watching)rows.push(watching.line[0]+" = "+machine.inspect(watching.line,watching.actor));
  for(const a of machine.drawOrder()){
    rows.push(label(a.id)+(machine.clones.includes(a)?" copy":"")+" ("+a.x.toFixed(1)+", "+a.y.toFixed(1)+") v "+a.vx.toFixed(1)+", "+a.vy.toFixed(1));
    for(const [name,value] of a.locals)rows.push("  "+name+" = "+value);
  }
  for(const values of [machine.vars,machine.constants,machine.world.values,machine.lists])
    for(const [k,v] of values)rows.push(k+" = "+String(v).slice(0,180));
  rows.push("Recent events",...machine.events.slice(-6).map(s=>s.replace(/ · (\w+) · /,(_,id)=>" · "+label(id)+" · ")));
  el("inspection").textContent=rows.join("\n");
}
panel.ontoggle=()=>{if(machine){if(!panel.open)trace(new Set());refresh();}};
panel.onchange=()=>{if(machine)refresh();};
el("clearWatch").onclick=()=>{watching=undefined;refresh();};
el("stepFrame").onclick=()=>{
  if(!machine||machine.over)return;
  if(state!=="Paused"){stopVoices();change("Paused");}
  machine.step(new Set([...held.values(),...taps]));taps.clear();machine.audio=[];
  if(machine.over)change("Game over");refresh();
};
let observe:((m:Machine,playing:boolean)=>void)|undefined;
export function observeGame(fn?:typeof observe){observe=fn;}
export function inspectValue(line:Instruction,actor?:string) {
  if(!machine)return;
  watching={line,actor};inspectFrame();
  const toast=el("result");
  toast.textContent="= "+String(machine.inspect(line,actor));
  toast.hidden=false;
  clearTimeout(resultTimer);
  resultTimer=window.setTimeout(()=>toast.hidden=true,3500);
}
let resultTimer=0,allowSaves=false;
function saveKey(){return "pocket.saves."+("id" in game?game.id:"preview");}
function loadSlots(){
  try{
    const values=JSON.parse(localStorage.getItem(saveKey())??"null");
    if(Array.isArray(values)&&values.length===8&&values.every(n=>Number.isInteger(n)&&n>=0&&n<=65535))return values;
  }catch{/* No storage permission. */}
}
function sensors() {
  machine.auxButton=checked("auxButton");
  machine.username=el<HTMLInputElement>("nickname").value||"Student";
  machine.loudness=Number(el<HTMLInputElement>("level").value);
}
el("auxButton").onchange=el("level").oninput=el("nickname").oninput=()=>{if(machine)sensors();};
let last = 0,
  elapsed = 0,
  sample = 0,
  frames = 0;
const interval = 1000 / profile.hz;
function refresh() {
  if(machine.dirty&&allowSaves&&(state==="Running"||state==="Game over")){
    try{localStorage.setItem(saveKey(),JSON.stringify([...machine.saved]));}
    catch{machine.warnings.add("This browser could not keep saved numbers after restart.");}
    machine.dirty=false;
  }
  const ask=el("askForm"), readout=el("readout"), watch=el("watch");
  const hidden=ask.hidden;
  ask.hidden=machine.question===null;
  el("question").textContent=machine.question;
  if(!ask.hidden&&hidden)answer.focus();
  el("runtimeWarning").textContent=[...machine.warnings].join(" ");
  el("runtimeWarning").hidden=!machine.warnings.size;
  const actors=[...machine.sprites,...machine.clones];
  readout.textContent=actors.filter(a=>a.visible&&a.bubble).map(a=>(a.think?"💭 ":"💬 ")+a.bubble).join("  ");
  readout.hidden=!readout.textContent;
  watch.textContent=[...machine.monitors].map(key=>{
    const name=key.slice(1);
    return name+" = "+(key[0]==="l"?(machine.lists.get(name)??[]).join(", "):machine.vars.get(name)??0);
  }).join("\n");
  watch.hidden=!watch.textContent;
  const led = el("rgb");
  const colour = machine.led === "off" ? "#46516c" : machine.led;
  led.style.background = colour;
  led.style.boxShadow = machine.led === "off" ? "none" : "0 0 12px 3px " + colour;
  led.title = "RGB light · " + machine.led + " · Counter " + machine.counter;
  observe?.(machine,state==="Running"||state==="Game over");
  draw(ctx, machine, game.art);
  inspectFrame();
  ctx.canvas.dataset.pilot = machine.pilot.x + "," + machine.pilot.y;
  ctx.canvas.dataset.score = String(machine.score);
}
function change(next: string) {
  state = next;if(next==="Running")allowSaves=true;
  stageState(machine,state==="Ready");
  el("state").textContent = state;
  el("state").dataset.state = state;
  icon(el("pause"), state === "Running" ? "pause" : "play");
  el<HTMLButtonElement>("pause").disabled = state === "Game over";
  held.clear();
  taps.clear();
  highlight();
  last = sample = performance.now();
  elapsed = frames = 0;
  el("fps").textContent = "0 FPS";
}
function restart(run: boolean) {
  allowSaves=run;
  if (!game) return;
  stopVoices();
  if(run) enableAudio();
  dragging=undefined;answer.value="";el("result").hidden=true;
  machine = new Machine(game,{saved:loadSlots(),auxButton:checked("auxButton"),username:el<HTMLInputElement>("nickname").value||"Student",
    loudness:Number(el<HTMLInputElement>("level").value)});
  sensors();
  if(run) playCues();
  change(machine.over ? "Game over" : run ? "Running" : "Ready");
  refresh();
}
/** Load an immutable snapshot. Live edits restart a running game. */
export function preview(next: Game, run = state === "Running") {
  watching=undefined;game = next;
  const bytes = (profile.width * profile.height) / 8 + next.art.length * 8+(next.sheets??[]).reduce((sum,s)=>sum+s.clips.reduce((n,c)=>n+c.frames.length*Math.ceil(s.width/8)*s.height,0),0);
  el("memory").textContent = bytes + " B graphics";
  el("memory").title =
    "Packed framebuffer and sprite bitmaps only. Excludes firmware and game state.";
  el("hint").textContent = game.hint || "Snap a movement block under “every frame”, then press Run.";
  restart(run);
}
export function pause() {
  if (!machine || state === "Game over") return;
  if(state==="Running")stopVoices();else enableAudio();
  change(state === "Running" ? "Paused" : "Running");
}
el("pause").onclick = pause;
el("restart").onclick = el("run").onclick = () => restart(true);
el("stop").onclick = () => restart(false);
function enableAudio(){
  if(!sound || typeof AudioContext==="undefined")return;
  audio??=new AudioContext();
  void audio.resume().catch(()=>{});
}
function stopVoices(){
  for(const voice of voices)voice.stop();
  voices.clear();
}
el("sound").onclick=()=>{
  sound=!sound;
  if(sound)enableAudio();else stopVoices();
  icon(el("sound"),sound?"volume":"muted");
  el("sound").setAttribute("aria-pressed",String(sound));
};
function playCues(){
  for(const cue of machine.audio)beep(cue);
  machine.audio=[];
}
export function previewNote(n:number,duration:number){
  enableAudio();beep({hz:440*2**((n-69)/12),shape:"square",volume:50,duration,pan:0});
}
function beep(cue:Cue) {
  if(cue.stop){stopVoices();return;}
  if(!audio||!sound||!cue.volume||voices.size>=12)return;
  const osc=audio.createOscillator(),gain=audio.createGain(),pan=audio.createStereoPanner();
  const start=audio.currentTime,end=start+cue.duration;
  osc.type=cue.shape;osc.frequency.value=cue.hz;
  gain.gain.setValueAtTime(0,start);
  gain.gain.linearRampToValueAtTime(0.035*cue.volume/100,start+0.004);
  gain.gain.setValueAtTime(0.035*cue.volume/100,Math.max(start+0.004,end-0.012));
  gain.gain.linearRampToValueAtTime(0,end);
  pan.pan.value=cue.pan/100;
  osc.connect(gain).connect(pan).connect(audio.destination);
  voices.add(osc);
  osc.onended=()=>{voices.delete(osc);osc.disconnect();gain.disconnect();pan.disconnect();};
  osc.start();osc.stop(end);
}
const virtual = document.querySelectorAll<HTMLButtonElement>("[data-key]");
function highlight() {
  const keys = new Set(held.values());
  virtual.forEach((b) =>
    b.classList.toggle("down", keys.has(b.dataset.key as Button)),
  );
}
function push(id: string, key: Button) {
  if (!game) return;
  if (state === "Game over") {
    if(key==="Menu")restart(true);
    return;
  }
  if (state === "Paused"&&!panel.open) return;
  if (state === "Ready"){ enableAudio();playCues();change("Running"); }
  held.set(id, key);
  taps.add(key);
  highlight();
}
function release(id: string) {
  held.delete(id);
  highlight();
}
virtual.forEach((button) => {
  button.onpointerdown = (e) => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    push(String(e.pointerId), button.dataset.key as Button);
  };
  button.onlostpointercapture =
    button.onpointercancel =
    button.onpointerup =
      (e) => release(String(e.pointerId));
  button.onclick = (e) => {
    if (!e.detail) {
      push("accessible", button.dataset.key as Button);
      release("accessible");
    }
  };
});
window.addEventListener("keydown", (e) => {
  if (
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    !mapping[e.code] ||
    document.querySelector("dialog[open]") ||
    (e.target instanceof HTMLElement &&
      e.target.closest(
        "input,textarea,select,[contenteditable=true],.blocklyDropDownDiv",
      )) ||
    (e.code === "Enter" && e.target instanceof HTMLButtonElement)
  )
    return;
  e.preventDefault();
  if (!e.repeat) push(e.code, mapping[e.code]);
});
window.addEventListener("keyup", (e) => release(e.code));
window.addEventListener("blur", () => {
  machine?.keyboard.clear();
  if (state === "Running") pause();
  else {
    held.clear();
    taps.clear();
    highlight();
  }
});
function loop(now: number) {
  if (state === "Running" && machine) {
    elapsed += Math.max(0, Math.min(now - last, 200))*Number(el<HTMLSelectElement>("slow").value);
    last = now;
    let changed = false;
    while (elapsed >= interval) {
      machine.step(new Set([...held.values(), ...taps]));
      taps.clear();
      elapsed -= interval;
      frames++;
      changed = true;
      playCues();
      if(matchesBreakpoint(machine.executed)&&!machine.over){panel.open=true;pause();break;}
      if (machine.over) {
        change("Game over");
        break;
      }
    }
    if (changed) refresh();
    if (now - sample >= 1000) {
      el("fps").textContent =
        Math.round((frames * 1000) / (now - sample)) + " FPS";
      frames = 0;
      sample = now;
    }
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

function keyName(e:KeyboardEvent) {
  return e.key===" "?"space":e.key.toLowerCase().replace(/^arrow(.+)$/,"$1 arrow");
}
window.addEventListener("keydown",e=>{
  if(!machine||e.altKey||e.ctrlKey||e.metaKey||document.querySelector("dialog[open]")||
    (e.target instanceof Element&&e.target.closest("input,textarea,select,[contenteditable=true]")))return;
  if(state==="Running")machine.keyboard.add(keyName(e));
});
window.addEventListener("keyup",e=>machine?.keyboard.delete(keyName(e)));
const screen=ctx.canvas;
let dragging:Machine["pilot"]|undefined;
function pointer(e:PointerEvent) {
  if(!machine)return;
  const r=screen.getBoundingClientRect();
  machine.mouse.x=machine.graphics.cameraX+Math.floor(128*(e.clientX-r.left)/r.width);
  machine.mouse.y=machine.graphics.cameraY+Math.floor(64*(e.clientY-r.top)/r.height);
  if(move(e.pointerId,machine)){refresh();return;}
  if(dragging?.draggable){
    const {min,minY,maxX,maxY}=spriteLimits(dragging);
    dragging.x=Math.max(min,Math.min(maxX,machine.mouse.x-dragging.width/2));
    dragging.y=Math.max(minY,Math.min(maxY,machine.mouse.y-dragging.height/2));
  }
}
screen.onpointermove=pointer;
screen.onpointerdown=e=>{
  if(!machine)return;
  pointer(e);
  const {mouse}=machine;
  screen.setPointerCapture(e.pointerId);
  if(grab(e.pointerId,machine))return;
  mouse.down=mouse.click=true;
  dragging=machine.underPointer();
};
screen.onpointercancel=screen.onlostpointercapture=screen.onpointerup=(e:PointerEvent)=>{
  if(machine&&drop(e.pointerId,machine,e.type!=="pointerup"))refresh();
  dragging=undefined;if(machine)machine.mouse.down=false;
};
