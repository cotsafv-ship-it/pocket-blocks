import {artLibrary,idsOf,decode,type Game,type Project} from "./model.ts";
import {editable,layers} from "./sprites.ts";
import {advance,drawTool,dot,pixel,region,resize,rotateSheet,sheetFor,stamp,transform,
  type Sheet,type Frame,type Box} from "./assets.ts";
import {el} from "./ui.ts";

const input=(id:string)=>el<HTMLInputElement>(id);
const button=(id:string)=>el<HTMLButtonElement>(id);
const grid=el<HTMLCanvasElement>("grid"),preview=el<HTMLCanvasElement>("animPreview");
const select=el<HTMLSelectElement>("clipName");
let project:Project,index:number,sheet:Sheet,save:(game:Game)=>void;
let ci=0,fi=0,tool="pencil",identity="",selection:Box|undefined;
let copy:{width:number;rows:number[]}|undefined;
const clip=()=>sheet.clips[ci],frame=()=>clip().frames[fi];
const uid=()=>"a"+crypto.randomUUID();
const whole=()=>({x:0,y:0,w:sheet.width,h:sheet.height});
function message(text:string){
  el("artNotice").hidden=!text;
  el("artNotice").textContent=text;
}
function paint(canvas:HTMLCanvasElement,rows:number[],width:number,previous?:number[]){
  const ctx=canvas.getContext("2d")!,cw=canvas.width,ch=canvas.height;
  const size=Math.min(cw/width,ch/rows.length);
  const left=(cw-width*size)/2,top=(ch-rows.length*size)/2;
  ctx.fillStyle="#c2fadd";ctx.fillRect(0,0,cw,ch);
  for(let y=0;y<rows.length;y++)for(let x=0;x<width;x++){
    if(pixel(rows,width,x,y))ctx.fillStyle="#182641";
    else if(previous&&pixel(previous,width,x,y))ctx.fillStyle="#8fadd0";
    else continue;
    ctx.fillRect(left+x*size,top+y*size,size,size);
  }
}
function draw(rows=frame().rows,box=sheet.box){
  const {width:w,height:h}=sheet;
  const size=32;
  grid.width=size*w;grid.height=size*h;
  grid.style.width=(320*w/Math.max(w,h)*input("artZoom").valueAsNumber/100)+"px";
  const previous=input("onion").checked&&fi>0?clip().frames[fi-1].rows:undefined;
  paint(grid,rows,w,previous);
  const ctx=grid.getContext("2d")!;
  ctx.strokeStyle="#557fa055";
  if(input("showGrid").checked)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)ctx.strokeRect(x*size,y*size,size,size);
  const outline=(b:Box,colour:string)=>{
    ctx.strokeStyle=colour;ctx.lineWidth=Math.max(2,Math.max(w,h)/4);
    ctx.strokeRect(b.x*size+2,b.y*size+2,b.w*size-4,b.h*size-4);
  };
  if(input("showBox").checked||tool==="boxTool")outline(box??whole(),"#e14640");
  if(selection){ctx.setLineDash([10,5]);outline(selection,"#6542dd");}
  const b=box??whole();
  el("toolHelp").textContent=tool==="boxTool"?"Drag to set the red collision area. Box "+b.w+" × "+b.h+" at "+b.x+", "+b.y:
    tool==="selectArea"?"Drag a region. Copy it, then click a new starting pixel and Paste.":
    tool==="circle"?"Drag from the centre to the edge.":"Resize affects all frames. Rotate turns a rectangular sheet as a whole.";
}
function thumb(label:string,rows:number[],width:number,active:boolean,fn:()=>void){
  const btn=document.createElement("button"),canvas=document.createElement("canvas");
  canvas.width=canvas.height=44;paint(canvas,rows,width);
  btn.append(canvas,label);btn.title=label;btn.setAttribute("aria-pressed",String(active));btn.onclick=fn;
  return btn;
}
export function thumbnails(game:Game,active:number,choose:(index:number)=>void){
  const ids=idsOf(game);
  el("characters").replaceChildren(...layers(game).slice().reverse().map(id=>{
    const i=ids.indexOf(id),s=sheetFor(game,id,i);
    return thumb(game.names?.[i]??id,s.clips[0].frames[0].rows,s.width,active===i,()=>choose(i));
  }));
}
let timer=0,previewIndex=0,elapsed=0;
function pause(){
  window.clearInterval(timer);timer=0;button("playClip").textContent="Play";
}
function showFrame(i:number){
  previewIndex=i;paint(preview,clip().frames[i].rows,sheet.width);
  el("frameHelp").textContent="Frame "+(i+1)+" of "+clip().frames.length+" · 30 ticks per second";
}
button("playClip").onclick=()=>{
  if(timer){pause();return;}
  if(previewIndex===clip().frames.length-1&&elapsed===0)showFrame(0);
  button("playClip").textContent="Pause";
  timer=window.setInterval(()=>{
    if(el("art").hidden)return pause();
    const next=advance(clip(),previewIndex,elapsed);
    elapsed=next.elapsed;showFrame(next.index);if(next.finished)pause();
  },1000/30);
};
function update(){
  pause();elapsed=0;
  ci=Math.min(ci,sheet.clips.length-1);fi=Math.min(fi,clip().frames.length-1);
  select.replaceChildren(...sheet.clips.map(c=>new Option(c.name,c.id)));
  select.selectedIndex=ci;
  input("spriteW").value=String(sheet.width);input("spriteH").value=String(sheet.height);
  input("clipSpeed").value=String(clip().speed);input("frameTicks").value=String(frame().ticks);
  input("loopClip").checked=clip().loop;
  input("startClip").checked=sheet.initial===clip().id;
  button("flattenArt").hidden=!project.sheets?.some(s=>s.actor===sheet.actor);
  button("removeClip").disabled=sheet.clips.length===1;
  button("removeFrame").disabled=clip().frames.length===1;
  button("prevFrame").disabled=fi===0;button("nextFrame").disabled=fi===clip().frames.length-1;
  button("pastePixels").disabled=!copy;
  el("frameStrip").replaceChildren(...clip().frames.map((f,i)=>thumb(f.name,f.rows,sheet.width,i===fi,()=>{
    fi=i;selection=undefined;update();
  })));
  el("paint").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.id===tool)));
  draw();showFrame(fi);
}
export function setArt(game:Project,actor:number,commit:(game:Game)=>void){
  const id=idsOf(game)[actor],key=game.id+"/"+id;
  if(identity!==key){
    ci=fi=0;selection=undefined;tool="pencil";input("artZoom").value="100";
    if(project?.id!==game.id)copy=undefined;
    identity=key;
  }
  project=game;index=actor;save=commit;
  sheet=structuredClone(sheetFor(game,id,index));
  if(selection&&(selection.x+selection.w>sheet.width||selection.y+selection.h>sheet.height))selection=undefined;
  update();
}
function commit(){
  // Keep ordinary 8×8 drawing compatible with v1 and the board.
  const simple=sheet.width===8&&sheet.height===8&&!sheet.box&&!sheet.initial&&sheet.clips.length===1&&
    clip().frames.length===1&&clip().id==="clip"&&clip().name==="Idle"&&frame().id==="frame"&&
    frame().name==="First"&&clip().loop&&clip().speed===100&&frame().ticks===5;
  const game=simple?structuredClone(decode(project)):editable(project);
  game.sheets=game.sheets?.filter(s=>s.actor!==sheet.actor);
  if(simple)game.art[index]=frame().rows.slice();
  else game.sheets=[...game.sheets??[],sheet];
  if(!game.sheets?.length)delete game.sheets;
  const valid=decode(game);
  if(JSON.stringify(valid)!==JSON.stringify(decode(project)))save(valid);
  else update();
}
function change(edit:()=>void){
  const old=[ci,fi];
  message("");
  try{edit();commit();}
  catch(error){[ci,fi]=old;setArt(project,index,save);message((error as Error).message);}
}
select.onchange=()=>{ci=select.selectedIndex;fi=0;selection=undefined;update();};
function ask(label:string,initial:string){
  return prompt(label,initial)?.trim().slice(0,32);
}
function newFrame(name:string,rows?:number[]):Frame{
  return {id:uid(),name,rows:rows?.slice()??Array(sheet.height).fill(0),ticks:frame().ticks};
}
button("addClip").onclick=()=>{
  const name=ask("New animation","Motion "+(sheet.clips.length+1));
  if(name)change(()=>{
    const first=newFrame("First",frame().rows);
    sheet.clips.push({id:uid(),name,loop:true,speed:100,frames:[first]});
    ci=sheet.clips.length-1;fi=0;
  });
};
button("renameClip").onclick=()=>{
  const name=ask("Animation name",clip().name);if(name)change(()=>clip().name=name);
};
button("removeClip").onclick=()=>{
  if(confirm("Delete this animation and its frames?"))change(()=>{
    if(sheet.initial===clip().id)delete sheet.initial;
    sheet.clips.splice(ci,1);ci=fi=0;
  });
};
for(const id of ["addFrame","copyFrame"])button(id).onclick=()=>change(()=>{
  let n=clip().frames.length+1;
  while(clip().frames.some(f=>f.name==="Frame "+n))n++;
  const f=newFrame("Frame "+n,id==="copyFrame"?frame().rows:undefined);
  clip().frames.splice(++fi,0,f);
});
button("renameFrame").onclick=()=>{
  const name=ask("Costume name",frame().name);if(name)change(()=>frame().name=name);
};
button("removeFrame").onclick=()=>change(()=>{
  clip().frames.splice(fi,1);fi=Math.min(fi,clip().frames.length-1);
});
for(const id of ["prevFrame","nextFrame"])button(id).onclick=()=>change(()=>{
  const frames=clip().frames,to=fi+(id==="prevFrame"?-1:1);
  frames.splice(to,0,...frames.splice(fi,1));fi=to;
});
input("frameTicks").onchange=()=>change(()=>frame().ticks=input("frameTicks").valueAsNumber);
input("clipSpeed").onchange=()=>change(()=>clip().speed=input("clipSpeed").valueAsNumber);
input("loopClip").onchange=()=>change(()=>clip().loop=input("loopClip").checked);
input("startClip").onchange=()=>change(()=>{
  if(input("startClip").checked)sheet.initial=clip().id;else delete sheet.initial;
});
function resizeAll(w:number,h:number){
  if((w<sheet.width||h<sheet.height)&&!confirm("Crop all frames to this size? You can undo this."))return;
  if(w!==sheet.width||h!==sheet.height)change(()=>{resize(sheet,w,h);selection=undefined;});
}
button("resizeArt").onclick=()=>resizeAll(input("spriteW").valueAsNumber,input("spriteH").valueAsNumber);
const preset=el<HTMLSelectElement>("preset");
preset.onchange=()=>{const n=Number(preset.value);preset.value="";if(n)resizeAll(n,n);};
for(const id of ["artZoom","onion","showBox","showGrid"])input(id).oninput=()=>draw();
el("paint").querySelectorAll("button").forEach(b=>b.onclick=()=>{
  tool=b.id;if(tool!=="selectArea")selection=undefined;update();
});
type Stroke={id:number;x:number;y:number;u:number;v:number;tool:string;rows:number[]};
let stroke:Stroke|undefined;
function point(e:PointerEvent){
  const rect=grid.getBoundingClientRect();
  return [Math.min(sheet.width-1,Math.max(0,Math.floor((e.clientX-rect.left)*sheet.width/rect.width))),
    Math.min(sheet.height-1,Math.max(0,Math.floor((e.clientY-rect.top)*sheet.height/rect.height)))];
}
function drag(e:PointerEvent){
  const s=stroke;if(!s||s.id!==e.pointerId)return;
  const [u,v]=point(e);
  if(s.tool==="boxTool"||s.tool==="selectArea"){
    const box=region(s.x,s.y,u,v);
    if(s.tool==="selectArea")selection=box;
    draw(frame().rows,s.tool==="boxTool"?box:sheet.box);
  }else{
    const free=s.tool==="pencil"||s.tool==="erase";
    if(!free)s.rows=frame().rows.slice();
    drawTool(s.rows,sheet.width,s.tool,free?s.u:s.x,free?s.v:s.y,u,v);
    draw(s.rows);
  }
  s.u=u;s.v=v;
}
grid.oncontextmenu=e=>e.preventDefault();
grid.onpointerdown=e=>{
  if(stroke)return;
  const [x,y]=point(e);grid.setPointerCapture(e.pointerId);
  stroke={id:e.pointerId,x,y,u:x,v:y,tool:e.button===2?"erase":tool,rows:frame().rows.slice()};
  drag(e);
};
grid.onpointermove=drag;
grid.onpointerup=e=>{
  if(!stroke||stroke.id!==e.pointerId)return;
  drag(e);const s=stroke;stroke=undefined;
  if(s.tool!=="selectArea")change(()=>{
    if(s.tool==="boxTool")sheet.box=region(s.x,s.y,s.u,s.v);
    else frame().rows=s.rows;
  });
};
grid.onlostpointercapture=grid.onpointercancel=e=>{
  if(stroke?.id===e.pointerId){stroke=undefined;draw();}
};
button("flattenArt").onclick=()=>{
  if(!confirm("Keep just this frame at 8 × 8? Other frames and the custom hitbox will be removed. Undo restores them."))return;
  const {width,height}=sheet,rows=frame().rows.slice(),old=sheet;
  change(()=>{
    sheet=sheetFor({...project,sheets:undefined},old.actor,index);
    fi=ci=0;selection=undefined;
    applyPicture(rows,width,height);
  });
};
button("resetBox").onclick=()=>change(()=>{delete sheet.box;});
button("copyPixels").onclick=()=>{
  const box=selection??whole();
  copy={width:box.w,rows:stamp(frame().rows,sheet.width,box)};
  button("pastePixels").disabled=false;
  message("Copied "+box.w+" × "+box.h+". Choose a starting pixel with Select, then Paste.");
};
button("pastePixels").onclick=()=>change(()=>{
  if(!copy)return;
  const {x,y}=selection??whole();
  for(let j=0;j<copy.rows.length;j++)for(let i=0;i<copy.width;i++)
    dot(frame().rows,sheet.width,x+i,y+j,pixel(copy.rows,copy.width,i,j));
});
button("clear").onclick=()=>change(()=>{
  const b=selection??whole();
  for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++)dot(frame().rows,sheet.width,x+b.x,y+b.y,false);
});
for(const id of ["flipX","flipY","rotate"])button(id).onclick=()=>change(()=>{
  if(id==="rotate"&&sheet.width!==sheet.height)rotateSheet(sheet);
  else transform(sheet,frame(),id);
  selection=undefined;
});
function applyPicture(rows:number[],w:number,h:number){
  for(let y=0;y<sheet.height;y++)for(let x=0;x<sheet.width;x++)
    dot(frame().rows,sheet.width,x,y,pixel(rows,w,Math.floor(x*w/sheet.width),Math.floor(y*h/sheet.height)));
}
for(const [name,bitmap] of Object.entries(artLibrary)){
  const b=thumb("",bitmap,8,false,()=>change(()=>applyPicture(bitmap,8,8)));
  b.title=name;b.setAttribute("aria-label",name);el("library").append(b);
}
const picture=input("picture");
button("importArt").onclick=()=>picture.click();
picture.onchange=async()=>{
  const file=picture.files?.[0],target=frame();picture.value="";
  if(!file)return;
  if(file.size>4*1024*1024||!/^image\/(png|webp|jpeg)$/.test(file.type))
    return message("Choose a PNG, JPEG or WebP under 4 MiB.");
  try{
    const bitmap=await createImageBitmap(file,{resizeWidth:sheet.width,resizeHeight:sheet.height,resizeQuality:"high"});
    if(frame()!==target){bitmap.close();return;}
    const canvas=document.createElement("canvas");
    canvas.width=sheet.width;canvas.height=sheet.height;
    const ctx=canvas.getContext("2d")!;
    ctx.drawImage(bitmap,0,0);bitmap.close();
    const rgba=ctx.getImageData(0,0,sheet.width,sheet.height).data;
    change(()=>{
      for(let i=0;i<rgba.length;i+=4){
        const dark=rgba[i]*0.299+rgba[i+1]*0.587+rgba[i+2]*0.114<128;
        dot(frame().rows,sheet.width,i/4%sheet.width,Math.floor(i/4/sheet.width),rgba[i+3]>=128&&dark);
      }
    });
  }catch{message("This image could not be opened. Try a smaller PNG.");}
};
