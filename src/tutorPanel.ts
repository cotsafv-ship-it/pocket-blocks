import {coach,guidance,proposals,type LocalModel} from "./tutor.ts";
import type {Game,Instruction} from "./model.ts";
import {el} from "./ui.ts";

export function tutorPanel(game:Game,line:Instruction|undefined,warning:string,guided:boolean,apply:(game:Game)=>void){
  const root=el("content"),dialog=el<HTMLDialogElement>("dialog");
  root.innerHTML=`<section class="workshop" id="tutor">
    <h3>Think it through</h3><p id="tutorFact"></p>
    <p id="tutorQuestion"></p>
    <div><select id="tutorTopic" aria-label="Ask about">
      <option value="explain">Explain this block</option><option value="debug">Help me debug</option>
      <option value="experiment">Suggest an experiment</option></select>
      <button id="askTutor">Ask on-device AI</button></div>
    <small>Optional. Uses a model already installed in your browser. No downloads, accounts or uploads. Check its suggestions in the simulator.</small>
    <p id="tutorReply" role="status"></p><div id="tryChanges"></div>
    <p id="tutorPreview"></p><div><button class="primary" id="applyTutor" hidden>Apply one change</button></div>
  </section>`;
  const help=guidance(line,warning),options=proposals(game,line,guided);
  el("tutorFact").textContent=help.lesson;
  el("tutorQuestion").textContent=help.question;
  const submit=el<HTMLButtonElement>("applyTutor"),preview=el("tutorPreview");
  function choose(i:number){
    const o=options[i];
    preview.textContent=o.label+" changes from "+o.before+" to "+o.after+". Only this number will change. Undo restores it.";
    submit.hidden=false;
    submit.onclick=()=>apply(o.game);
  }
  options.forEach((o,i)=>{
    const button=document.createElement("button");
    button.textContent="Preview "+o.label.toLowerCase()+" "+o.after;button.onclick=()=>choose(i);
    el("tryChanges").append(button);
  });
  if(!options.length)preview.textContent=guided?"During lessons, try your own edit first.":"Select a movement, gravity, jump, wait or repeat command with a fixed number to preview a small experiment.";
  const ask=el<HTMLButtonElement>("askTutor"),reply=el("tutorReply");
  const lifetime=new AbortController();
  let request:AbortController|undefined;
  dialog.addEventListener("close",()=>{lifetime.abort();request?.abort();},{once:true});
  ask.onclick=async()=>{
    ask.disabled=true;submit.hidden=true;preview.textContent="";reply.textContent="Checking for an installed model…";
    const topic=el<HTMLSelectElement>("tutorTopic").value as "explain"|"debug"|"experiment";
    const controller=new AbortController(),signal=controller.signal;request=controller;
    const cancel=window.setTimeout(()=>controller.abort(),12000);
    const result=await coach((globalThis as {LanguageModel?:LocalModel}).LanguageModel,line,warning,topic,guided,options,signal);
    clearTimeout(cancel);
    if(!dialog.open||!root.contains(ask)||lifetime.signal.aborted)return;
    ask.disabled=false;reply.textContent=(result.ai?"AI hint · ":"")+result.text;
    if(result.choice)choose(result.choice-1);
  };
}
