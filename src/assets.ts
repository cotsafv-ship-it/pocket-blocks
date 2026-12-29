import type {Game} from "./model.ts";

export type Box={x:number;y:number;w:number;h:number};
export type Frame={id:string;name:string;ticks:number;rows:number[]};
export type Clip={id:string;name:string;speed:number;loop:boolean;frames:Frame[]};
export type Sheet={actor:string;width:number;height:number;box?:Box;initial?:string;clips:Clip[]};
export const frameLimit=192;
export function sheetFor(game:Game,actor:string,index:number):Sheet{
  return game.sheets?.find(s=>s.actor===actor)??{actor,width:8,height:8,clips:[
    {id:"clip",name:"Idle",speed:100,loop:true,frames:[{id:"frame",name:"First",ticks:5,rows:game.art[index].slice()}]}
  ]};
}
export function checkSheets(sheets:Sheet[],ids:string[]){
  const n=(v:number,lo:number,hi:number)=>Number.isInteger(v)&&v>=lo&&v<=hi;
  const valid=(kind:string,items:{id:string;name:string}[],max:number)=>{
    if(!Array.isArray(items)||items.length<1||items.length>max||
      !items.every(i=>i&&typeof i.id==="string"&&/^[a-zA-Z][a-zA-Z0-9_-]{0,39}$/.test(i.id)&&
        typeof i.name==="string"&&i.name.trim()&&i.name.length<=32)||
      new Set(items.map(i=>i.id)).size!==items.length||
      new Set(items.map(i=>i.name.trim().toLowerCase())).size!==items.length)
      throw Error("Give each "+kind+" a different short name. Use up to "+max+".");
  };
  if(!Array.isArray(sheets)||sheets.length>ids.length)throw Error("Check the number of sprite sheets.");
  let total=0;
  const seen=new Set<string>();
  for(const sheet of sheets){
    if(!sheet||!ids.includes(sheet.actor)||seen.has(sheet.actor)||!n(sheet.width,1,32)||!n(sheet.height,1,32))
      throw Error("Choose an existing sprite and an image between 1 and 32 pixels on each side.");
    seen.add(sheet.actor);
    const {width:w,height:h,box:b,clips}=sheet;
    if(b!==undefined&&(!b||!n(b.x,0,w-1)||!n(b.y,0,h-1)||!n(b.w,1,w-b.x)||!n(b.h,1,h-b.y)))
      throw Error("Keep the collision box inside the artwork.");
    valid("animation",clips,8);
    if(sheet.initial!==undefined&&!clips.some(c=>c.id===sheet.initial))throw Error("Choose a starting animation.");
    const frames=new Set<string>();
    for(const clip of clips){
      if(!n(clip.speed,25,400)||typeof clip.loop!=="boolean")throw Error("Choose an animation speed from 25 to 400 percent.");
      valid("costume",clip.frames,32);
      for(const f of clip.frames){
        if(++total>frameLimit)throw Error("Use at most 192 custom frames per game. Remove an unused frame first.");
        if(frames.has(f.id)||!n(f.ticks,1,900)||!Array.isArray(f.rows)||f.rows.length!==h||
          !f.rows.every(row=>n(row,0,2**w-1)))throw Error("Check the frame pixels and duration (1–900 ticks).");
        frames.add(f.id);
      }
    }
  }
}
export function advance(clip:Clip,index:number,elapsed:number){
  elapsed+=clip.speed;
  // At most four transitions at 400% and a one-tick frame.
  while(elapsed>=clip.frames[index].ticks*100){
    elapsed-=clip.frames[index].ticks*100;
    if(index+1<clip.frames.length)index++;
    else if(clip.loop)index=0;
    else return {index,elapsed:0,finished:true};
  }
  return {index,elapsed,finished:false};
}
export function pixel(rows:number[],w:number,x:number,y:number){
  return x>=0&&x<w&&y>=0&&y<rows.length&&!!(rows[y]&(1<<(w-1-x)));
}
export function dot(rows:number[],w:number,x:number,y:number,on=true){
  if(x>=0&&x<w&&y>=0&&y<rows.length){
    const bit=1<<(w-1-x);
    rows[y]=(on?rows[y]|bit:rows[y]&~bit)>>>0;
  }
}
export function resize(sheet:Sheet,w:number,h:number){
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>32||h>32)throw Error("Choose a whole size from 1 to 32 pixels.");
  for(const clip of sheet.clips)for(const f of clip.frames){
    const next=Array<number>(h).fill(0);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)dot(next,w,x,y,pixel(f.rows,sheet.width,x,y));
    f.rows=next;
  }
  sheet.width=w;sheet.height=h;delete sheet.box;
}
export function stamp(rows:number[],width:number,box:Box){
  const out=Array<number>(box.h).fill(0);
  for(let y=0;y<box.h;y++)for(let x=0;x<box.w;x++)dot(out,box.w,x,y,pixel(rows,width,x+box.x,y+box.y));
  return out;
}
export function line(rows:number[],w:number,x:number,y:number,u:number,v:number,on=true){
  const n=Math.max(1,Math.abs(u-x),Math.abs(v-y));
  for(let i=0;i<=n;i++)dot(rows,w,Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),on);
}
export function region(x:number,y:number,u:number,v:number):Box{
  return {x:Math.min(x,u),y:Math.min(y,v),w:Math.abs(x-u)+1,h:Math.abs(y-v)+1};
}
export function drawTool(rows:number[],w:number,tool:string,x:number,y:number,u:number,v:number){
  if(tool==="fill"){
    const on=!pixel(rows,w,x,y),queue=[[x,y]];
    while(queue.length){
      const [a,b]=queue.pop()!;
      if(a<0||b<0||a>=w||b>=rows.length||pixel(rows,w,a,b)===on)continue;
      dot(rows,w,a,b,on);queue.push([a-1,b],[a+1,b],[a,b-1],[a,b+1]);
    }
  }else if(tool==="rectangle"){
    line(rows,w,x,y,x,v);line(rows,w,u,y,u,v);
    line(rows,w,x,y,u,y);line(rows,w,x,v,u,v);
  }else if(tool==="circle"){
    const r=Math.round(Math.hypot(x-u,y-v));
    let a=r,b=0,d=1-r;
    while(a>=b){
      for(const i of [-1,1])for(const j of [-1,1]){
        dot(rows,w,x+a*i,y+b*j);dot(rows,w,x+b*i,y+a*j);
      }
      b++;
      if(d<0)d+=2*b+1;else{a--;d+=2*(b-a)+1;}
    }
  }else line(rows,w,x,y,u,v,tool!=="erase");
}
export function transform(sheet:Sheet,f:Frame,kind:string){
  const {width:w,height:h}=sheet;
  if(kind==="rotate"&&w!==h)throw Error("Use a square canvas for a quarter turn, or rotate the entire sheet.");
  const rows=Array<number>(h).fill(0);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const [i,j]=kind==="rotate"?[h-1-y,x]:kind==="flipX"?[w-1-x,y]:[x,h-1-y];
    dot(rows,w,i,j,pixel(f.rows,w,x,y));
  }
  f.rows=rows;
}
export function rotateSheet(sheet:Sheet){
  const {width:w,height:h,box:b}=sheet;
  for(const c of sheet.clips)for(const f of c.frames){
    const rows=Array<number>(w).fill(0);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)dot(rows,h,h-1-y,x,pixel(f.rows,w,x,y));
    f.rows=rows;
  }
  sheet.width=h;sheet.height=w;
  if(b)sheet.box={x:h-b.y-b.h,y:b.x,w:b.h,h:b.w};
}
