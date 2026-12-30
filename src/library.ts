import {projects,versions,saveTemplate,organize} from "./storage.ts";
import {matches,record,type Stored} from "./versions.ts";
import {idsOf,type Project} from "./model.ts";
import {sheetFor} from "./assets.ts";
import {el} from "./ui.ts";

// Preview the first costume without starting student scripts or playing sounds.
function thumbnail(p:Project){
  const c=document.createElement("canvas");c.width=64;c.height=36;
  const ctx=c.getContext("2d")!;
  ctx.fillStyle="#c2fadd";ctx.fillRect(0,0,64,36);ctx.fillStyle="#182641";
  const ids=idsOf(p).slice(0,3);
  ids.forEach((id,i)=>{
    const sheet=sheetFor(p,id,i);
    const scale=Math.max(1,Math.floor(Math.min(24/sheet.height,58/ids.length/sheet.width)));
    const x=Math.round((i+0.5)*64/ids.length-sheet.width*scale/2),y=Math.round(18-sheet.height*scale/2);
    sheet.clips[0].frames[0].rows.forEach((row,j)=>{
      for(let k=0;k<sheet.width;k++)if(row&(1<<(sheet.width-k-1)))ctx.fillRect(x+k*scale,y+j*scale,scale,scale);
    });
  });
  return c;
}
export async function library(active:Project,open:(p:Project)=>void,copy:(p:Project,name:string)=>void,
  removed:()=>void,rename:(value:string)=>void){
  const root=document.createElement("section");
  root.className="workshop";root.id="library";
  el("content").append(root);
  root.innerHTML=`<div><input type="search" id="projectSearch" placeholder="Find a project" aria-label="Find a project">
    <select aria-label="Folder" id="folder"></select>
    <select aria-label="Show" id="libraryView"><option>All</option><option>Templates</option><option>Trash</option></select>
    <button id="saveTemplate">Make template</button></div>
    <small id="libraryNote" role="status"></small><section id="cards"></section>`;
  const search=el<HTMLInputElement>("projectSearch"),folder=el<HTMLSelectElement>("folder");
  const view=el<HTMLSelectElement>("libraryView"),cards=el("cards"),message=el("libraryNote");
  let rows:Stored[]=[];
  const notify=(text:string)=>{message.textContent=text;};
  const failure=()=>notify("Could not update the library. Check browser storage and export a backup.");
  async function reload(){
    const was=folder.value;
    rows=await projects(true);
    const folders=[...new Set(rows.flatMap(p=>p.folder?[p.folder]:[]))].sort();
    folder.replaceChildren(new Option("All folders",""),...folders.map(n=>new Option(n,n)));
    if(folders.includes(was))folder.value=was;
    paint();
  }
  function action(parent:HTMLElement,label:string,fn:()=>void|Promise<void>){
    const b=document.createElement("button");b.textContent=label;
    b.onclick=async()=>{
      b.disabled=true;
      try{await fn();}catch{failure();}finally{b.disabled=false;}
    };
    parent.append(b);return b;
  }
  function paint(){
    cards.replaceChildren();
    for(const row of rows){
      if(!matches(row,search.value,folder.value,view.value))continue;
      const item=document.createElement("article");cards.append(item);
      const menu=document.createElement("div");
      const history=async()=>{
        const entries=await versions(row.id);
        const list=document.createElement("div");list.className="earlier";
        item.querySelector(".earlier")?.remove();item.append(list);
        if(!entries.length)list.textContent="No earlier versions yet.";
        for(const entry of entries)action(list,"Recover "+entry.name+" · "+new Date(entry.updated).toLocaleString(),
          ()=>copy(entry,(entry.name+" recovered").slice(0,42)));
      };
      let p:Stored;
      try{p=record(row);}catch{
        item.textContent="Damaged copy · "+row.name;action(item,"Earlier versions",history);continue;
      }
      const subtitle=document.createElement("small");
      subtitle.textContent=(p.template?"Template · ":"")+(p.folder?p.folder+" · ":"")+new Date(p.updated).toLocaleString();
      if(p.trashed){
        item.append(p.name,subtitle);
        action(menu,"Restore",async()=>{await organize(p.id,{trashed:false});await reload();notify("Restored "+p.name+".");});
      }else{
        const button=action(item,p.name,()=>p.template?copy(p,p.name):open(p));
        button.className="projectCard";button.prepend(thumbnail(p));button.append(subtitle);
        action(menu,"Rename",async()=>{
          const name=prompt("Project name",p.name)?.trim().slice(0,42);if(!name)return;
          await organize(p.id,{name});if(active.id===p.id)rename(name);await reload();
        });
        action(menu,"Move",async()=>{
          const value=prompt("Folder name. Leave blank to remove from a folder.",p.folder??"");
          if(value===null)return;
          await organize(p.id,{folder:value.trim().slice(0,32)});await reload();
        });
        action(menu,"Duplicate",()=>copy(p,(p.name+" copy").slice(0,42)));
        action(menu,"Earlier versions",history);
        action(menu,"Trash",async()=>{
          await organize(p.id,{trashed:true});
          if(p.id===active.id)removed();
          else {await reload();notify("Moved to Trash. You can restore it here.");}
        });
      }
      item.append(menu);
    }
    if(!cards.childElementCount)cards.textContent="No matching projects.";
  }
  el("saveTemplate").onclick=async()=>{
    const name=prompt("Template name",active.name)?.trim().slice(0,42);if(!name)return;
    const hint=prompt("Student goal or instructions",active.hint??"")?.trim().slice(0,160);if(hint===undefined)return;
    try{
      await saveTemplate({...active,name,hint});view.value="Templates";folder.value="";search.value="";
      await reload();notify("Open a template to make an editable copy. Export that copy to share the lesson.");
    }catch{failure();}
  };
  search.oninput=folder.onchange=view.onchange=paint;
  await reload();
}
