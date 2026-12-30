import {spriteLimits,type Machine} from "./engine.ts";
import {stageFields,type Placement} from "./model.ts";
import {el} from "./ui.ts";

type Actor=Machine["pilot"];
type Change=(index:number,edit?:Partial<Placement>|null)=>void;
const field=(name:string)=>el<HTMLInputElement>("pose-"+name);
const form=el<HTMLFormElement>("poseForm");
const fields=el<HTMLFieldSetElement>("poseFields");
let index=0,change:Change,preview:Machine|undefined,ready=false;
let custom:Placement|undefined;
let drag:{id:number;actor:Actor;x:number;y:number;dx:number;dy:number}|undefined;

export function onPose(fn:Change){change=fn;}
export function focusSprite(i:number,name:string,pose?:Placement){
  index=i;custom=pose;
  el("poseName").textContent=name+(pose?" • edited":"");
  showFields();
}
export function stageState(machine:Machine,editing:boolean){
  preview=machine;ready=editing;drag=undefined;
  el("screen").classList.toggle("editable",ready);
  el("screen").title=ready?"Drag a sprite to set where it starts":"Press Stop to edit starting positions";
  showFields();
}
function showFields(){
  fields.disabled=!ready;
  fields.hidden=!ready;
  el("poseHelp").textContent=ready?
    "Drag a sprite on the screen or change a value below. Changes apply after the flag blocks run.":
    "Press Stop to edit. Movements during play stay in the game.";
  const a=preview?.sprites[index];
  if(!a||!ready)return;
  const {min,minY,maxX,maxY}=spriteLimits(a);
  field("x").min=String(min);field("y").min=String(minY);
  field("x").max=String(maxX);field("y").max=String(maxY);
  for(const k of stageFields){
    field(k).step=preview?.whole?"1":"any";
    field(k).value=String(a[k]);
  }
  field("visible").checked=a.visible;
  el<HTMLButtonElement>("poseClear").disabled=!custom;
}
form.onsubmit=e=>{
  e.preventDefault();
  const a=preview?.sprites[index];
  if(!ready||!a)return;
  const edit:Partial<Placement>={};
  for(const k of stageFields)if(field(k).valueAsNumber!==a[k])edit[k]=field(k).valueAsNumber;
  if(field("visible").checked!==a.visible)edit.visible=!a.visible;
  if(Object.keys(edit).length)change(index,edit);
};
el("poseClear").onclick=()=>{if(ready)change(index,null);};

// No game clicks are queued while positioning sprites. Keep the point
// grabbed by the pointer fixed under the cursor, even on a tiled sprite.
export function grab(id:number,m:Machine){
  if(!ready)return false;
  const a=m.underPointer(true);
  if(a&&m.sprites.includes(a)&&!drag)
    drag={id,actor:a,x:a.x,y:a.y,dx:m.mouse.x-a.x,dy:m.mouse.y-a.y};
  return true;
}
export function move(id:number,m:Machine){
  if(!drag||drag.id!==id)return false;
  const {actor:a,dx,dy}=drag,{min,minY,maxX,maxY}=spriteLimits(a);
  a.x=Math.max(min,Math.min(maxX,m.mouse.x-dx));
  a.y=Math.max(minY,Math.min(maxY,m.mouse.y-dy));
  return true;
}
export function drop(id:number,m:Machine,cancel:boolean){
  if(!drag||drag.id!==id)return false;
  const {actor:a,x,y}=drag;
  drag=undefined;
  const edit:Partial<Placement>={};
  if(x!==a.x)edit.x=a.x;
  if(y!==a.y)edit.y=a.y;
  a.x=x;a.y=y;
  if(!cancel)change(m.sprites.indexOf(a),Object.keys(edit).length?edit:undefined);
  return true;
}

const view=el("simView"),full=el("fullScreen");
function setFull(on:boolean){
  view.classList.toggle("enlarged",on);
  full.setAttribute("aria-pressed",String(on));
  full.title=on?"Exit fullscreen":"Fullscreen simulator";
  full.setAttribute("aria-label",full.title);
}
full.onclick=async()=>{
  if(document.fullscreenElement===view){await document.exitFullscreen();return;}
  if(view.classList.contains("enlarged"))return setFull(false);
  setFull(true);
  try{await view.requestFullscreen();}catch{/* CSS expansion works in embedded browsers. */}
};
document.addEventListener("fullscreenchange",()=>setFull(document.fullscreenElement===view));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!document.fullscreenElement)setFull(false);});
