import {atlas,kinds,level,type Atlas} from "./maps.ts";
import {decode,idsOf,type Game} from "./model.ts";
import {editable} from "./sprites.ts";
import {el} from "./ui.ts";

export function editWorlds(game:Game,done:(g:Game)=>void){
  const source=editable(game),ids=idsOf(source);
  let data=source.maps??atlas(),at=0,tile=0,zoom=4,grid=true;
  const past:string[]=[],future:string[]=[];
  let selection:number[][]=[];
  const root=el("content");
  root.innerHTML=`<section class="workshop" id="worldStudio">
    <div><select aria-label="Map" id="mapList"></select><button id="addMap">+ Scene</button>
    <input id="mapName" maxlength="24" aria-label="Scene name">
    <label>Columns <input type="number" min="1" max="64" id="mapW"></label>
    <label>Rows <input type="number" min="1" max="64" id="mapH"></label>
    <button id="resizeMap">Resize</button></div>
    <div><select id="mapTool" aria-label="Painting tool"></select>
    <select id="mapLayer" aria-label="Layer"><option>Base</option><option>Front</option></select>
    <select aria-label="Sprite to place" id="mapActor"></select>
    <button id="mapGrid">Grid</button><button id="mapOut">−</button><button id="mapIn">+</button>
    <button id="mapUndo">Undo</button><button id="mapRedo">Redo</button></div>
    <div class="pan"><canvas id="mapBoard" aria-label="Tile map"></canvas></div>
    <div id="swatches"></div>
    <div><canvas id="tileBrush" width="8" height="8" title="Click a pixel to change the tile"></canvas>
    <input id="tileName" maxlength="24" aria-label="Tile name">
    <select aria-label="Tile type" id="tileType"></select><button id="addTile">+ Tile</button>
    <button class="primary" id="mapSave">Apply worlds</button></div>
    <small id="mapNote" role="status"></small>
  </section>`;
  const canvas=el<HTMLCanvasElement>("mapBoard"),brush=el<HTMLCanvasElement>("tileBrush");
  const input=(id:string)=>el<HTMLInputElement>(id),select=(id:string)=>el<HTMLSelectElement>(id);
  const map=()=>data.levels[at],current=()=>map().layers[select("mapLayer").selectedIndex];
  const note=(s:string)=>{el("mapNote").textContent=s;};
  function record(){
    past.push(JSON.stringify(data));if(past.length>24)past.shift();future.length=0;
  }
  function restore(from:string[],to:string[]){
    if(!from.length)return;
    to.push(JSON.stringify(data));data=JSON.parse(from.pop()!) as Atlas;
    at=Math.min(at,data.levels.length-1);tile=Math.min(tile,data.tiles.length-1);selection=[];refresh();
  }
  function pixel(ctx:CanvasRenderingContext2D,n:number,x=0,y=0){
    ctx.fillStyle="#182641";
    data.tiles[n].rows.forEach((r,j)=>{for(let i=0;i<8;i++)if(r&(128>>i))ctx.fillRect(x+i,y+j,1,1);});
  }
  function paint(){
    const m=map(),c=canvas.getContext("2d")!;
    canvas.width=m.w*8*zoom;canvas.height=m.h*8*zoom;
    c.scale(zoom,zoom);
    for(const row of m.layers)row.forEach((n,i)=>{if(n)pixel(c,n-1,i%m.w*8,Math.floor(i/m.w)*8);});
    if(grid){
      c.fillStyle="#23525833";
      for(let i=0;i<m.w;i++)c.fillRect(i*8,0,1/zoom,m.h*8);
      for(let j=0;j<m.h;j++)c.fillRect(0,j*8,m.w*8,1/zoom);
    }
    for(const s of m.spawns){
      c.fillStyle="#883574";c.fillRect(s.x*8,s.y*8,8,8);
      c.fillStyle="white";c.font="bold 7px sans-serif";c.fillText(String(ids.indexOf(s.actor)+1),s.x*8+2,s.y*8+7);
    }
  }
  function refresh(){
    const m=map(),t=data.tiles[tile];
    select("mapList").replaceChildren(...data.levels.map(l=>new Option(l.id+" · "+l.name)));
    select("mapList").selectedIndex=at;
    input("mapName").value=m.name;input("mapW").value=String(m.w);input("mapH").value=String(m.h);
    input("tileName").value=t.name;select("tileType").value=t.kind;
    el("swatches").replaceChildren(...data.tiles.map((t,i)=>{
      const button=document.createElement("button"),sample=document.createElement("canvas");
      sample.width=sample.height=8;pixel(sample.getContext("2d")!,i);
      button.append(sample,String(i+1));button.title=t.name+" · "+t.kind;
      button.setAttribute("aria-pressed",String(i===tile));
      button.onclick=()=>{tile=i;refresh();};return button;
    }));
    brush.width=8;pixel(brush.getContext("2d")!,tile);paint();
  }
  const tools=["Paint","Erase","Fill","Rectangle","Select & copy","Paste","Place spawn","Clear spawn","Pan"];
  for(const [id,items] of [["mapTool",tools],["tileType",kinds],["mapActor",source.names]] as const)
    select(id).replaceChildren(...items.map((s,i)=>new Option(id==="mapActor"?i+1+" · "+s:s,s)));
  select("mapList").onchange=()=>{at=select("mapList").selectedIndex;refresh();};
  el("addMap").onclick=()=>{
    if(data.levels.length===8)return note("All eight scene slots are in use.");
    record();at=data.levels.length;data.levels.push(level([1,2,3,4,5,6,7,8].find(i=>!data.levels.some(l=>l.id===i))!));refresh();
  };
  input("mapName").onchange=()=>{record();map().name=input("mapName").value.trim()||map().name;refresh();};
  input("tileName").onchange=()=>{record();data.tiles[tile].name=input("tileName").value.trim()||data.tiles[tile].name;refresh();};
  select("tileType").onchange=()=>{record();data.tiles[tile].kind=kinds[select("tileType").selectedIndex];refresh();};
  el("resizeMap").onclick=()=>{
    const w=input("mapW").valueAsNumber,h=input("mapH").valueAsNumber,m=map();
    if(![w,h].every(n=>Number.isInteger(n)&&n>0&&n<=64))return note("Choose whole numbers from 1 to 64.");
    record();
    m.layers=m.layers.map(layer=>Array.from({length:w*h},(_,i)=>i%w<m.w?layer[Math.floor(i/w)*m.w+i%w]??0:0));
    m.spawns=m.spawns.filter(s=>s.x<w&&s.y<h);m.w=w;m.h=h;refresh();note("Resized. Undo restores any trimmed cells.");
  };
  el("addTile").onclick=()=>{
    if(data.tiles.length===16)return note("All 16 tiles are in use.");
    record();tile=data.tiles.length;data.tiles.push({kind:"custom",rows:Array(8).fill(0),name:"Tile "+(tile+1)});refresh();
  };
  brush.onclick=e=>{
    record();const r=brush.getBoundingClientRect();
    data.tiles[tile].rows[Math.floor(e.offsetY*8/r.height)]^=128>>Math.floor(e.offsetX*8/r.width);refresh();
  };
  let start:{x:number;y:number;u:number;v:number}|undefined;
  function act(e:PointerEvent,finish:boolean){
    if(!start)return;
    const m=map(),a=current(),mode=select("mapTool").value;
    const x=Math.max(0,Math.min(m.w-1,Math.floor(e.offsetX/(zoom*8))));
    const y=Math.max(0,Math.min(m.h-1,Math.floor(e.offsetY/(zoom*8))));
    const i=y*m.w+x;
    if(mode==="Pan"){
      canvas.parentElement!.scrollBy(start.u-e.clientX,start.v-e.clientY);start.u=e.clientX;start.v=e.clientY;return;
    }
    if(mode==="Paint"||mode==="Erase")a[i]=mode==="Paint"?tile+1:0;
    else if(!finish)return;
    else if(mode==="Fill"){
      const old=a[i],todo=[i];
      if(old===tile+1)return;
      while(todo.length){
        const j=todo.pop()!;
        if(a[j]!==old)continue;
        a[j]=tile+1;
        if(j%m.w)todo.push(j-1);
        if(j%m.w<m.w-1)todo.push(j+1);
        todo.push(j-m.w,j+m.w);
      }
    }else if(mode==="Rectangle"||mode==="Select & copy"){
      const l=Math.min(x,start.x),r=Math.max(x,start.x);selection=[];
      for(let j=Math.min(y,start.y);j<=Math.max(y,start.y);j++){
        if(mode==="Rectangle")a.fill(tile+1,j*m.w+l,j*m.w+r+1);
        else selection.push(a.slice(j*m.w+l,j*m.w+r+1));
      }
      if(selection.length){select("mapTool").value="Paste";note("Copied. Tap where the top left corner should go.");}
    }else if(mode==="Paste"){
      selection.forEach((row,j)=>row.forEach((v,k)=>{if(x+k<m.w&&y+j<m.h)a[i+j*m.w+k]=v;}));
    }else{
      const actor=ids[select("mapActor").selectedIndex];
      m.spawns=m.spawns.filter(s=>s.actor!==actor);
      if(mode==="Place spawn")m.spawns.push({actor,x,y});
    }
    paint();
  }
  canvas.onpointerdown=e=>{
    if(start)return;
    canvas.setPointerCapture(e.pointerId);
    start={x:Math.floor(e.offsetX/(zoom*8)),y:Math.floor(e.offsetY/(zoom*8)),u:e.clientX,v:e.clientY};
    if(!["Pan","Select & copy"].includes(select("mapTool").value))record();
    act(e,false);
  };
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))act(e,false);};
  canvas.onpointerup=e=>{if(canvas.hasPointerCapture(e.pointerId)){act(e,true);start=undefined;}};
  canvas.onpointercancel=()=>{start=undefined;};
  el("mapGrid").onclick=()=>{grid=!grid;paint();};
  el("mapIn").onclick=()=>{zoom=Math.min(6,zoom+1);paint();};
  el("mapOut").onclick=()=>{zoom=Math.max(1,zoom-1);paint();};
  el("mapUndo").onclick=()=>restore(past,future);
  el("mapRedo").onclick=()=>restore(future,past);
  el("mapSave").onclick=()=>{
    try{done(decode({...source,maps:data}));}catch(err){note((err as Error).message);}
  };
  refresh();note("Paint a map, then place a spawn for each sprite. Click the big tile to change its pixels. Apply saves all scenes.");
}
