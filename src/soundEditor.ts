import type {Instruction} from "./model.ts";
import {el} from "./ui.ts";

export function soundEditor(target:Instruction|undefined,hear:(midi:number,duration:number)=>void,apply:(line:Instruction)=>void){
  const pitches=["C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B"];
  const steps:string[]=[...(target?.[1]??"A.......")];
  const dialog=el<HTMLDialogElement>("dialog");
  el("content").innerHTML=`<section class="workshop" id="soundStudio">
    <p>Tap a cell to play a note. Tap it again to leave a rest. Each step lasts half a beat.</p>
    <div><label>Tempo <input id="bpm" type="number" min="30" max="300" step="1" value="120"></label>
      <label><input id="loopNotes" type="checkbox"> Loop</label>
      <button id="shorten">− Step</button><button id="lengthen">+ Step</button>
      <button id="hearSteps">Preview</button><button id="applySteps" class="primary"></button></div>
    <section id="noteGrid"></section><small id="soundNote" role="status"></small>
    </section>`;
  const bpm=el<HTMLInputElement>("bpm"),loop=el<HTMLInputElement>("loopNotes");
  const grid=el("noteGrid"),note=el("soundNote");
  if(target&&typeof target[2]==="number")bpm.value=String(target[2]);
  loop.checked=target?.[3]==="loop";
  if(Array.isArray(target?.[2])){bpm.disabled=true;note.textContent="A block controls tempo. Preview uses 120 bpm. Applying keeps the original block.";}
  const valid=()=>bpm.checkValidity()&&Number.isFinite(bpm.valueAsNumber);
  let timer=0;
  const stop=()=>{clearTimeout(timer);grid.querySelectorAll(".playing").forEach(el=>el.classList.remove("playing"));};
  dialog.addEventListener("close",stop,{once:true});
  function paint(){
    stop();grid.replaceChildren();grid.style.gridTemplateColumns="30px repeat("+steps.length+", minmax(28px,1fr))";
    for(let row=11;row>=0;row--){
      const title=document.createElement("span");title.textContent=pitches[row];grid.append(title);
      steps.forEach((step,i)=>{
        const key=document.createElement("button"),code=String.fromCharCode(65+row);
        key.setAttribute("aria-label",pitches[row]+" step "+(i+1));key.setAttribute("aria-pressed",String(code===step));
        key.dataset.column=String(i);
        key.onclick=()=>{steps[i]=step===code?".":code;if(steps[i]!==".")hear(60+row,0.12);paint();};
        grid.append(key);
      });
    }
  }
  el("shorten").onclick=()=>{if(steps.length>1)steps.pop();paint();};
  el("lengthen").onclick=()=>{if(steps.length<16)steps.push(".");paint();};
  el("hearSteps").onclick=()=>{
    stop();if(!valid())return note.textContent="Use a tempo from 30 to 300.";
    const ms=30000/bpm.valueAsNumber;
    let i=0;
    function play(){
      stop();if(i===steps.length||!dialog.open)return;
      grid.querySelectorAll('[data-column="'+i+'"]').forEach(k=>k.classList.add("playing"));
      if(steps[i]!==".")hear(60+steps[i].charCodeAt(0)-65,ms/1000);
      i++;timer=window.setTimeout(play,ms);
    }
    play();
  };
  el("applySteps").textContent=target?"Update block":"Play when A pressed";
  el("applySteps").onclick=()=>{
    if(!valid())return note.textContent="Use a tempo from 30 to 300.";
    try{apply(["sequence",steps.join(""),bpm.disabled?target![2]:bpm.valueAsNumber,loop.checked?"loop":"once"]);}
    catch(error){note.textContent=(error as Error).message;}
  };
  paint();
}
