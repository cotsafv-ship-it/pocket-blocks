import {editWorlds} from "./worldEditor.ts";
import {names,rename,type Scope} from "./names.ts";
import {chosen,isChosen} from "./blocks.ts";
import {expand,explain,replaceLine} from "./debug.ts";
import {walk,type Instruction} from "./model.ts";
import {lessons,progress,rememberLesson} from "./lessons.ts";
import {observeGame} from "./simulator.ts";
import {spec} from "./model.ts";
import boardCheck from "../examples/boardcheck.pocket?raw";
import saveCheck from "../examples/savecheck.pocket?raw";
import {tutorPanel} from "./tutorPanel.ts";
import maze from "../examples/maze.pocket?raw";
import {soundEditor} from "./soundEditor.ts";
import {previewNote} from "./simulator.ts";
import trail from "../examples/trail.pocket?raw";
import beacon from "../examples/beacon.pocket?raw";
import keylight from "../examples/keylight.pocket?raw";
import pulse from "../examples/pulse.pocket?raw";
import rooftop from "../examples/rooftop.pocket?raw";
import prism from "../examples/prism.pocket?raw";
import {behaviours,addBehaviour} from "./behaviours.ts";
import bloom from "../examples/bloom.pocket?raw";
import {editable,insertSprite,layers,removeSprite,shiftLayer} from "./sprites.ts";
import {focusSprite,onPose} from "./stage.ts";
import firefly from "../examples/firefly.pocket?raw";
import "./style.css";
import { configure, mount, read, load, center } from "./blocks.ts";
import { History, replaceStacks } from "./history.ts";
import { setArt, thumbnails } from "./art.ts";
import { updateBoard } from "./board.ts";
import { blockCount, profile, decode, lightLesson, soundLesson, classroom, event, spriteIds, idsOf, type Game, type Project } from "./model.ts";
import { preview, pause, inspectValue } from "./simulator.ts";
import {library} from "./library.ts";
import {record} from "./versions.ts";
import { projects, save } from "./storage.ts";
import { el, notice } from "./ui.ts";

const title = el<HTMLInputElement>("name"),
  dialog = el<HTMLDialogElement>("dialog"),
  content = el("content");
let current: Project,
  revision = 0,
  importRevision = 0,
  previous = "";
const picker=el<HTMLSelectElement>("actor");
let actor=0,history=new History();
const remember=()=>history.remember(current,actor);
function projectNotice(){
  const n=blockCount(current);
  el("resources").textContent=n+" / "+profile.maxBlocks+" blocks";
  notice(n>=profile.maxBlocks*0.8
    ? "You have room for "+(profile.maxBlocks-n)+" more blocks. Remove unused scripts or split the project."
    : current.stacks.some(s=>!event(s.code[0][0]))?"Loose blocks need an event above them.":"");
}
const ws = mount(el("workspace"), synchronize, line=>inspectValue(line,owner()),declare);
const owner=()=>idsOf(current)[actor];
const mine=(s:Game["stacks"][number])=>(s.actor??"Pilot")===owner();
function allStacks() {
  const blocks=read(ws).map(s=>owner()!=="Pilot"?{...s,actor:owner()}:s);
  return replaceStacks(current.stacks,owner(),blocks);
}
function spriteNames(){return current.names??idsOf(current);}
function declare(kind:"variables"|"lists"|"local",name:string){
  synchronize();
  if(!previous)return;
  if(kind==="local"){
    const next=editable(current);
    next.locals??=[];
    let group=next.locals.find(p=>p.actor===owner());
    if(!group){group={actor:owner(),names:[]};next.locals.push(group);}
    if(group.names.length>=64)return notice("One sprite can have up to 64 named local variables.");
    if(group.names.some(n=>n.trim().toLowerCase()===name.trim().toLowerCase()))return notice("That local name already exists.");
    group.names.unshift(name);
    commitSprite(decode(next),actor);
    return;
  }
  const names=current[kind]??[];
  if(names.some(n=>n.trim().toLowerCase()===name.trim().toLowerCase()))return notice("That name already exists.");
  if(names.length>=profile.maxBlocks)return notice("This project has reached the name limit.");
  remember();
  current[kind]=[name,...names];
  configure(current,owner());
  load(ws,current.stacks.filter(mine));
  void persist();
}
function selectActor(index:number){
  actor=index;
  picker.replaceChildren(...spriteNames().map((name,i)=>new Option(name,String(i))));
  picker.value=String(actor);
  focusSprite(actor,spriteNames()[actor],current.starts?.find(item=>item.actor===owner()));
  el<HTMLButtonElement>("addSprite").disabled=current.art.length>=spriteIds.length;
  configure(current,owner());
  load(ws,current.stacks.filter(mine));
  previous=JSON.stringify(allStacks());
  projectNotice();
  el("artNotice").hidden=true;
  const ids=idsOf(current);
  target.replaceChildren(...ids.flatMap((id,i)=>i===actor?[]:[new Option(spriteNames()[i],id)]));
  describe();
  const order=layers(current);
  el<HTMLButtonElement>("duplicateSprite").disabled=current.art.length>=spriteIds.length;
  el<HTMLButtonElement>("deleteSprite").disabled=current.art.length===1;
  el<HTMLButtonElement>("raiseSprite").disabled=order.at(-1)===owner();
  el<HTMLButtonElement>("lowerSprite").disabled=order[0]===owner();
  const refreshStrip=()=>thumbnails(current,actor,i=>{synchronize();if(previous)selectActor(i);});
  refreshStrip();
  setArt(current,actor,game=>commitSprite(game,actor));
}
onPose((index,edit)=>{
  synchronize();
  if(!previous||index<0||index>=current.art.length)return;
  if(edit!==undefined){
    const id=idsOf(current)[index],starts=(current.starts??[]).filter(p=>p.actor!==id);
    if(edit)starts.push({...current.starts?.find(p=>p.actor===id),...edit,actor:id});
    try{decode({...current,starts});}catch(err){return notice((err as Error).message);}
    remember();
    if(starts.length)current.starts=starts;
    else delete current.starts;
    updateBoard(current);preview(current,false);void persist();
  }
  if(index!==actor)selectActor(index);
  else focusSprite(index,spriteNames()[index],current.starts?.find(p=>p.actor===owner()));
});
picker.onchange=()=>{
  synchronize();
  if(!previous){picker.value=String(actor);return;}
  selectActor(Number(picker.value));
};
function commitSprite(game:Game,index:number){
  remember();
  const {id,name,updated}=current;
  current={...game,id,name,updated};
  selectActor(index);updateBoard(current);preview(current,false);void persist();
}
const behaviour=el<HTMLSelectElement>("behaviour"),target=el<HTMLSelectElement>("target");
behaviour.replaceChildren(...behaviours.map(([label],i)=>new Option(label,String(i))));
function describe(){
  const kind=behaviour.selectedIndex;
  el("targetLabel").hidden=kind<5;
  el("targetText").textContent=kind===6?"Shooter":"Target";
  el("behaviourTip").textContent=behaviours[kind][1]+" Adds simulator-only scripts. Undo removes the entire addition.";
}
behaviour.onchange=describe;
el("applyBehaviour").onclick=()=>{
  synchronize();if(!previous)return;
  try{
    const game=addBehaviour(current,actor,behaviour.selectedIndex,target.value);
    commitSprite(game,actor);tab(false);center(ws);
    notice("Scripts added. Edit their numbers to change the behaviour.");
  }catch(err){artworkError((err as Error).message);}
};
function artworkError(message:string){
  el("artNotice").hidden=false;
  el("artNotice").textContent=message;
}
function editSprite(action:string){
  synchronize();
  if(!previous)return;
  const names=spriteNames().slice(),label=names[actor];
  try{
    if(action==="deleteSprite"){
      const next=removeSprite(current,actor);
      if(confirm("Delete "+label+" and its scripts? You can undo this.")){
        el("workspace").dispatchEvent(new Event("newProject"));
        commitSprite(next,Math.min(actor,next.art.length-1));
      }
    }else if(action==="raiseSprite"||action==="lowerSprite"){
      commitSprite(shiftLayer(current,actor,action==="raiseSprite"?1:-1),actor);
    }else{
      const duplicate=action==="duplicateSprite",rename=action==="renameSprite";
      const suggestion=rename?label:duplicate?label.slice(0,19)+" copy":"Sprite "+(names.length+1);
      const name=prompt(rename?"Rename sprite":"New sprite name",suggestion)?.trim().slice(0,24);
      if(!name)return;
      if(rename){
        names[actor]=name;
        if(names.some((n,i)=>i!==actor&&n.trim().toLowerCase()===name.trim().toLowerCase()))return artworkError("Choose a different sprite name.");
        commitSprite(decode({...current,names}),actor);
      }else commitSprite(insertSprite(current,name,duplicate?actor:undefined),names.length);
    }
  }catch(err){artworkError((err as Error).message);}
}
for(const id of ["addSprite","renameSprite","deleteSprite","duplicateSprite","raiseSprite","lowerSprite"])
  el(id).onclick=()=>editSprite(id);

function syncName() {
  current.name = title.value.trim() || "Untitled";
}
async function persist() {
  const rev = ++revision;
  current.updated = Date.now();
  el("status").textContent = "Saving…";
  try {
    await save(structuredClone(current));
    if (rev === revision) el("status").textContent = previous?"Saved locally":"Last valid version saved";
  } catch {
    if(rev!==revision)return;
    el("status").textContent = "Save failed";
    notice("Storage unavailable. Export a copy before leaving.");
  }
}
function synchronize() {
  if (!current) return;
  const stacks = allStacks(),
    signature = JSON.stringify(stacks);
  if (signature === previous) return;
  try {
    decode({...current, stacks});
  } catch (err) {
    updateBoard({...current, stacks});
    notice((err as Error).message + " Fix or undo the edit. Preview and save use the last valid code.");
    previous = "";
    el("status").textContent="Edit needs fixing";
    return;
  }
  previous = signature;
  if(JSON.stringify(current.stacks)!==signature)remember();
  current.stacks = stacks;
  configure(current,owner());
  updateBoard(current);
  projectNotice();
  preview(current);
  void persist();
}
function tab(art: boolean) {
  el("coding").hidden = art;
  el("art").hidden = !art;
  el("sprites").classList.toggle("active", art);
  el("blocks").classList.toggle("active", !art);
  if (!art) ws.resize();
}
function open(project: Project) {
  observeGame();el("guide").hidden=true;
  el("workspace").dispatchEvent(new Event("newProject"));
  history=new History();
  current = project;
  dialog.close();
  title.value = current.name;
  tab(false);
  if (el("palette").getAttribute("aria-pressed") === "false")
    el("palette").click();
  selectActor(0);
  projectNotice();
  updateBoard(current);
  preview(current, false);
  void persist();
}
function create(game: Game, name: string) {
  open({ ...game, id: crypto.randomUUID(), name, updated: Date.now() });
}
function modal(heading: string) {
  // A new dialog supersedes outstanding file reads, even if the old one was cancelled.
  importRevision++;
  if (el("state").textContent === "Running") pause();
  content.replaceChildren();
  el("title").textContent = heading;
  dialog.showModal();
}
function choice(label: string, details: string, fn: () => void) {
  const button = document.createElement("button"),
    hint = document.createElement("small");
  button.textContent = label;
  hint.textContent = details;
  button.append(hint);
  button.onclick = fn;
  content.append(button);
}
el("tutorButton").onclick=()=>{
  synchronize();
  const warning=el("notice").textContent||el("runtimeWarning").textContent||"";
  const snapshot=JSON.stringify(current),stacks=previous?allStacks():current.stacks;
  let target:Instruction|undefined;
  if(previous)for(const stack of stacks)if(mine(stack))walk(stack.code,l=>{if(isChosen(l))target=l;});
  modal("Pocket tutor");
  tutorPanel({...current,stacks},target,warning,!el("guide").hidden||!previous,next=>{
    if(JSON.stringify(current)!==snapshot||!previous){
      el("tutorPreview").textContent="Your project changed. Choose the block again to preview a fresh edit.";
      return;
    }
    commitSprite(decode(next),actor);dialog.close();
  });
};
el("openSound").onclick=()=>{
  synchronize();if(!previous)return;
  const stacks=allStacks();let target:Instruction|undefined;
  for(const stack of stacks)if(mine(stack))walk(stack.code,l=>{if(l[0]==="sequence"&&isChosen(l))target=l;});
  modal("Sound studio · simulator");
  soundEditor(target,previewNote,line=>{
    const next=target?replaceLine({...current,stacks},target,[line]):
      decode({...current,stacks:[...stacks,{actor:owner(),x:32,y:Math.max(0,...stacks.filter(mine).map(s=>s.y))+360,code:[["press","A"],line]}]});
    commitSprite(next,actor);dialog.close();center(ws);
  });
};
el("explainBlock").onclick=()=>{
  synchronize();if(!previous)return;
  const line=chosen();if(!line)return notice("Choose a block in your script first.");
  modal("How does this work?");
  const p=document.createElement("p");p.textContent=explain(line);content.append(p);
  const parts=expand(line);
  if(!parts)return;
  const stacks=allStacks();let target:Instruction|undefined;
  for(const stack of stacks)if(mine(stack))walk(stack.code,l=>{if(isChosen(l))target=l;});
  if(target)choice("Expand into button checks","Replace this movement block. Undo restores it.",()=>{
    try{commitSprite(replaceLine({...current,stacks},target!,parts),actor);dialog.close();}
    catch(err){p.textContent=(err as Error).message;}
  });
};
el("manageData").onclick=()=>{
  synchronize();if(!previous)return;
  modal("Manage names");
  const scopes:Scope[]=["variables","local","scene","lists"];
  for(const scope of scopes)for(const name of names(current,owner(),scope)){
    const row=document.createElement("div"),input=document.createElement("input");
    const submit=document.createElement("button"),remove=document.createElement("button");
    input.value=name;input.maxLength=48;input.setAttribute("aria-label","Rename "+name);
    row.append(scope+" ",input,submit,remove);content.append(row);
    submit.textContent="Rename";remove.textContent="Delete";
    const change=(next?:string)=>{
      try{commitSprite(rename(current,owner(),scope,name,next),actor);dialog.close();}
      catch(err){el("nameHelp").textContent=(err as Error).message;}
    };
    submit.onclick=()=>change(input.value);remove.onclick=()=>change();
  }
  const help=document.createElement("p");help.id="nameHelp";
  help.textContent=content.children.length?"Renaming updates connected scripts too. Undo restores changes.":"Make a variable or list first.";
  content.append(help);
};
el("worlds").onclick=()=>{
  synchronize();if(!previous)return;
  modal("Worlds · maps and scenes");
  editWorlds(current,game=>{commitSprite(game,actor);dialog.close();});
};
el("new").onclick = () => {
  modal("New project");
  choice("Blank project", "Start with a sprite and two event blocks.", () =>
    create(classroom(false), "Untitled"),
  );
  choice("Firefly Pass", "Tap A to fly through lantern gates. Edit gravity, lift and speed.", () => {
    const cartridge=JSON.parse(firefly);
    create(decode(cartridge),cartridge.name);
    el<HTMLSelectElement>("hardware").value="kit";
    updateBoard(current);
    el("simTab").click();
  });
  choice("Night Bloom","Animate a moth and open five flowers. Simulator only.",()=>{
    create(decode(JSON.parse(bloom)),"Night Bloom");el("simTab").click();
  });
  for(const source of [rooftop,prism,pulse,keylight,trail,beacon,maze]){
    const game=JSON.parse(source);
    choice(game.name,game.hint+" Simulator only.",()=>{create(decode(game),game.name);el("simTab").click();});
  }
  for(const source of [boardCheck,saveCheck]){
    const check=JSON.parse(source);
    choice(check.name,check.hint,()=>{
      el<HTMLSelectElement>("hardware").value="kit";
      create(decode(check),check.name);el("simTab").click();
    });
  }
  choice("Sound lab", "Multiply 110 by 3 to set a frequency. Play with A and B.", () => {
    create(soundLesson(),"Sound lab");
    el<HTMLSelectElement>("hardware").value="kit";
    updateBoard(current);
    el("simTab").click();
  });
  choice("Blink", "Alternate the XIAO light between red and blue. No wiring needed.", () => {
    create(lightLesson(), "Blink");
    el<HTMLSelectElement>("hardware").value = "bare";
    updateBoard(current);
    el("simTab").click();
  });
  choice("Star Catcher", "Catch falling stars with a tiny spaceship.", () =>
    create(classroom(true), "Star Catcher"),
  );
  choice(
    "Duplicate current project",
    "Keep a separate copy of your work.",
    () =>
      create(
        structuredClone(decode(current)),
        (current.name + " copy").slice(0, 42),
      ),
  );
};
el("close").onclick = () => dialog.close();
el("files").onclick = async () => {
  modal("My projects");
  choice("Import project", "Open a .pocket or JSON file as a new copy.", () =>
    el("import").click(),
  );
  try {
    await library(current,p=>open(record(p)),(p,name)=>create(decode(p),name),
      ()=>create(classroom(false),"Untitled"),name=>{title.value=current.name=name;});
  } catch {
    el("title").textContent = "Local storage unavailable";
  }
};
const input = el<HTMLInputElement>("import");
input.onchange = async () => {
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  const ticket=++importRevision;
  const active=()=>dialog.open&&ticket===importRevision;
  try {
    if (file.size > profile.maxFileBytes) throw Error("Choose a .pocket file under 2 MiB.");
    const source=await file.text();
    if(!active())return;
    const data = JSON.parse(source);
    create(
      decode(data),
      typeof data.name === "string"
        ? data.name.trim().slice(0, 42) || "Imported"
        : "Imported",
    );
  } catch (err) {
    if(!active())return;
    el("title").textContent = err instanceof SyntaxError?"This file is not a Pocket Blocks project.":(err as Error).message;
  }
};
el("save").onclick = () => {
  synchronize();
  syncName();
  void persist();
};
title.oninput = () => {
  syncName();
  void persist();
};
title.onblur = () => (title.value = current.name);
el("export").onclick = () => {
  synchronize();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(
      [JSON.stringify({ name: current.name, ...decode(current) }, null, 2)],
      { type: "application/json" },
    ),
  );
  link.download = current.name + ".pocket";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
};
el("help").onclick = () => {
  modal("Studio guide");
  content.innerHTML =
    "<h3>Make your character move</h3><ol><li>Choose New → Blank project.</li><li>Open Sprites and select a character or draw one. Return to Blocks.</li><li>Choose Movement. Drag the blue “move D-pad” block under the yellow “every frame” block. Wait for the snap highlight, then release.</li><li>Press Run and use the arrow keys. Change the white speed number and try again.</li></ol><h3>Finding your next block</h3><p>Open Operators for maths and Variables for score, lives and end game. In new projects 7 ÷ 2 gives 3 and 7 mod 2 gives 1. Use Standard for more choices and Advanced for custom blocks, clones and board features. Press / to search. Select a block in a script and click ☆ to keep it in Favourites. Tools copies whole scripts and adds a short comment.</p><p>Stop the game to drag a sprite on the handheld. Open Starting pose to edit speed, direction and visibility or go back to the values from your flag blocks.</p><h3>Editing tips</h3><p>Drag the dotted canvas to pan. Select a block and press Delete to remove it. Loose blocks stay saved but do not run. Changes restart a running game.</p><p>Projects save in this browser. Export a copy before switching devices or clearing site data.</p><p>Choose a coloured category on the left. Use the selector next to Sprites to switch scripts. Make a variable, then drag its orange name into a white input, a condition, or a custom block argument. Use the text block for words. Click a reporter in the workspace to check its value. Right-click a block to duplicate it. Hover over a block for its target. Click Run to enable sound. Choose New → Sound lab to test multiplication and pitch. Open XIAO · C++ to see your events as code. Choose New → Blink to try the built-in RGB light. Run the local studio helper for hardware builds.</p>";
};
el("sprites").onclick = () => {
  // Artwork commits reload the workspace from the last valid cartridge.
  // Keep any rejected blocks on screen so they can be fixed or undone.
  synchronize();
  if(previous)tab(true);
};
el("blocks").onclick = () => tab(false);
el("fit").onclick = () => center(ws);
el("minus").onclick = () => ws.zoomCenter(-1);
el("plus").onclick = () => ws.zoomCenter(1);
function restore(redo:boolean){
  if(!current)return;
  synchronize();
  if(!previous){
    if(!redo){selectActor(actor);updateBoard(current);preview(current);void persist();}
    return;
  }
  const target=history.restore(current,actor,redo);
  if(!target)return;
  const {id,name,updated}=current;
  current={...target.game,id,name,updated};
  selectActor(target.actor);
  updateBoard(current);preview(current);
  void persist();
}
el("undo").onclick=()=>restore(false);
el("redo").onclick=()=>restore(true);
window.addEventListener("keydown", (e) => {
  if (dialog.open || !(e.ctrlKey || e.metaKey)) return;
  if (e.key.toLowerCase() === "s") {
    e.preventDefault();
    el("save").click();
  }
  if (["z","y"].includes(e.key.toLowerCase()) && !(e.target instanceof Element && e.target.closest("input,textarea,[contenteditable=true]"))) {
    e.preventDefault();
    e.stopImmediatePropagation();
    restore(e.shiftKey||e.key.toLowerCase()==="y");
  }
},true);
for(const id of ["new","files","sprites"]){
  el(id).addEventListener("click",e=>{
    synchronize();
    if(!previous)e.stopImmediatePropagation();
  },true);
}
window.addEventListener("beforeunload",e=>{
  if(current&&!previous){e.preventDefault();e.returnValue=true;}
});
window.addEventListener("pagehide", synchronize);
async function boot() {
  let latest: Project | undefined;
  try {
    for(const candidate of await projects()){
      try {
        latest=record(candidate);
        break;
      } catch { /* Preserve damaged records and try the previous valid project. */ }
    }
  } catch {
    latest = undefined;
  }
  if (latest) open(latest);
  else create(classroom(true), "Star Catcher");
}
void boot();
el("palette").onclick = () => {
  const show = el("palette").getAttribute("aria-pressed") !== "true";
  el("palette").setAttribute("aria-pressed", String(show));
  el("coding").classList.toggle("folded",!show);
  ws.getFlyout()?.setVisible(show);
  ws.resize();
};

function lessonGame(example:string,broken=false):Game{
  if(example==="Star Catcher")return classroom(true);
  if(example==="Blink")return lightLesson();
  const blank=classroom(false);
  if(example==="Walk"){
    blank.stacks=[{x:20,y:20,code:[["tick"],["steer",broken?"↑ ↓":"D-pad",2]]}];return blank;
  }
  if(example==="Counter"){
    blank.stacks=[{x:20,y:20,code:[["start"],["assign","total",0],["showVar","total"]]},
      {x:20,y:280,code:[["press","A"],["increment","total",broken?0:2]]}];return blank;
  }
  if(example==="Pattern"){
    blank.stacks=[{x:20,y:20,code:[["start"],["hide"],["rangeLoop","i",12,92,16,
      [["rectangle","filled",["loopValue","i"],24,6,6]]]]}];return blank;
  }
  const source=[bloom,prism,rooftop,pulse,firefly,trail,beacon,keylight,maze].map(s=>JSON.parse(s)).find(g=>g.name===example);
  return decode(source);
}
function guide(index:number){
  const lesson=lessons[index],state=progress(index);
  let done=!!state?.done;
  const initial=JSON.stringify(lessonGame(lesson.example).stacks.map(s=>s.code));
  el("guide").hidden=false;el("guideHint").hidden=true;
  el("goal").textContent=(index+1)+" · "+lesson.title;
  el("guideStep").textContent=lesson.goal;el("guideHint").textContent=lesson.hint;
  el("hintLesson").onclick=()=>{el("guideHint").hidden=!el("guideHint").hidden;};
  el("skipLesson").onclick=()=>{observeGame();el("guide").hidden=true;};
  el("findLesson").onclick=()=>{
    tab(false);
    if(el("palette").getAttribute("aria-pressed")==="false")el("palette").click();
    const mode=el<HTMLSelectElement>("levelMode"),filter=el<HTMLInputElement>("boardOnly");
    mode.value="Advanced";filter.checked=false;mode.dispatchEvent(new Event("change"));
    const search=el<HTMLInputElement>("findBlock");
    search.value=lesson.op;search.dispatchEvent(new Event("input"));
    notice(spec(lesson.op)[1].replace(/%\d/g,"…")+" · "+lesson.concept);
  };
  const show=()=>{
    el("challenge").textContent=done?"✓ Goal reached. "+lesson.concept+" Try this. "+lesson.challenge:"Press Run, then try the goal.";
    rememberLesson(index,{project:current.id,done,predicted:state?.predicted});
  };
  show();el("simTab").click();
  observeGame((m,playing)=>{
    if(done||!playing||!lesson.check(m))return;
    if(index===14&&JSON.stringify(current.stacks.map(s=>s.code))===initial)return;
    done=true;show();
  });
}
el("learn").onclick=()=>{
  synchronize();if(!previous)return;
  modal("Learn · choose a challenge");
  for(const [index,l] of lessons.entries()){
    const state=progress(index);
    choice((state?.done?"✓ ":"")+(index+1)+" · "+l.title,l.goal,()=>{
      modal(l.title);
      const begin=(broken=false)=>{
        create(lessonGame(l.example,broken),l.example+(broken?" repair":" lesson"));
        rememberLesson(index,{project:current.id,done:false});guide(index);
      };
      if(state)choice("Resume lesson","Continue your saved copy.",async()=>{
        const p=(await projects()).find(p=>p.id===state.project);
        if(!dialog.open||el("title").textContent!==l.title)return;
        if(!p)return notice("The lesson copy is missing. Start a new example.");
        open({...p,...decode(p)});guide(index);
      });
      choice(state?"Restart lesson":"Open example",l.example+" · A new editable copy. "+l.concept,()=>begin());
      if(index===0||index===2)choice("Fix the broken game",index?"The counter is stuck at zero.":"Only vertical movement works.",()=>begin(true));
      const teacher=document.createElement("details");
      const heading=document.createElement("summary");heading.textContent="Teacher notes";
      teacher.append(heading,"Ask for a prediction before Run. "+l.concept+" Pair challenge — "+l.challenge);
      if(index===2){
        const q=document.createElement("p");q.textContent="Predict the total after three taps of A.";
        const input=document.createElement("input");input.type="number";input.setAttribute("aria-label","Prediction");
        const reply=document.createElement("p");
        input.oninput=()=>{reply.textContent=input.valueAsNumber===6?"Yes. Each tap adds two.":"Try adding two three times.";};
        content.append(q,input,reply);
      }
      content.append(teacher);
    });
  }
};
