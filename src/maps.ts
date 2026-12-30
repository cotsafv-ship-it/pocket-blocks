// Map numbers are permanent keys. Names may change freely.
export const kinds=["solid","platform","hazard","collectible","trigger","custom","decorative"] as const;
export type Tile={kind:typeof kinds[number];name:string;rows:number[]};
export type Level={id:number;name:string;w:number;h:number;layers:number[][];spawns:{actor:string;x:number;y:number}[]};
export type Atlas={tiles:Tile[];levels:Level[]};
export function level(id=1,w=16,h=8):Level{
  return {id,name:"Scene "+id,w,h,layers:[Array(w*h).fill(0),Array(w*h).fill(0)],spawns:[]};
}
export function atlas():Atlas{
  const tiles=[
    [255,129,189,165,165,189,129,255],[255,170,85,0,0,0,0,0],
    [0,0,0,36,36,126,126,255],[0,24,36,66,66,36,24,0],[126,66,66,90,90,66,66,126],
    [24,24,126,126,24,24,0,0],[0,0,32,0,0,4,0,0]
  ].map((rows,i)=>({rows,kind:kinds[i],name:String(kinds[i])}));
  return {tiles,levels:[level()]};
}
export function checkMaps(data:Atlas,ids:string[]){
  const fail=():never=>{throw Error("Check Worlds. Use 1–8 scenes, two layers per scene and valid 8×8 tiles and spawns.");};
  const n=(v:number,max:number,min=0)=>Number.isInteger(v)&&v>=min&&v<=max;
  const name=(v:string)=>typeof v==="string"&&v.trim()&&v.length<=24;
  if(!data||!Array.isArray(data.tiles)||!n(data.tiles.length,16,1)||!Array.isArray(data.levels)||!n(data.levels.length,8,1))fail();
  for(const t of data.tiles)if(!t||!name(t.name)||!kinds.includes(t.kind)||!Array.isArray(t.rows)||t.rows.length!==8||!t.rows.every(r=>n(r,255)))fail();
  const seen=new Set<number>();
  for(const m of data.levels){
    if(!m||!n(m.id,8,1)||seen.has(m.id)||!name(m.name)||!n(m.w,64,1)||!n(m.h,64,1)||
      !Array.isArray(m.layers)||m.layers.length!==2||!m.layers.every(a=>Array.isArray(a)&&a.length===m.w*m.h&&a.every(v=>n(v,data.tiles.length)))||
      !Array.isArray(m.spawns)||m.spawns.length>ids.length||
      !m.spawns.every(s=>s&&ids.includes(s.actor)&&n(s.x,m.w-1)&&n(s.y,m.h-1))||
      new Set(m.spawns.map(s=>s.actor)).size!==m.spawns.length)fail();
    seen.add(m.id);
  }
}
