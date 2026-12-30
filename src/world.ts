import type {Atlas,Level} from "./maps.ts";
import type {Actor} from "./engine.ts";
import type {Graphics} from "./graphics.ts";
import {extent} from "./geometry.ts";
const bound=(v:number,hi:number)=>Math.max(0,Math.min(Math.round(v),hi));
export class World {
  library?:Atlas;
  map?:Level;
  scene=0;
  paused=false;
  values=new Map<string,number>();
  follow?:Actor;
  smoothing=1;
  pending?:{id:number;effect:string;restore?:boolean};
  mark?:{cameraX:number;cameraY:number;follow?:string;smoothing:number;map:Level;scene:number;values:Map<string,number>;poses:{x:number;y:number;vx:number;vy:number;visible:boolean}[]};
  constructor(maps?:Atlas){this.library=maps;}
  save(actors:Actor[],g:Graphics){
    if(this.map)this.mark=structuredClone({map:this.map,scene:this.scene,values:this.values,
      cameraX:g.cameraX,cameraY:g.cameraY,smoothing:this.smoothing,
      follow:this.follow&&actors.includes(this.follow)?this.follow.id:undefined,
      poses:actors.map(({x,y,vx,vy,visible})=>({x,y,vx,vy,visible}))});
  }
  load(id:number,actors:Actor[],restore=false){
    const mark=restore?this.mark:undefined;
    const m=mark?.map??this.library?.levels.find(m=>m.id===id);
    if(!m)return false;
    this.map=structuredClone(m);
    for(const [index,a] of actors.entries()){
      a.worldW=Math.max(128,m.w*8);a.worldH=Math.max(64,m.h*8);
      const spawn=m.spawns.find(s=>s.actor===a.id);
      if(mark?.poses[index])Object.assign(a,mark.poses[index]);
      else if(spawn)Object.assign(a,{x:spawn.x*8,y:spawn.y*8,visible:true,vx:0,vy:0});
      a.motion.travelX=a.motion.travelY=0;
    }
    if(mark)this.values=new Map(mark.values);
    return true;
  }
  camera(g:Graphics,x:number,y:number){
    g.cameraX=bound(x,(this.map?.w??16)*8-128);
    g.cameraY=bound(y,(this.map?.h??8)*8-64);
  }
  update(g:Graphics){
    const a=this.follow;if(!a)return;
    const move=(d:number)=>Math.sign(d)*Math.ceil(Math.abs(Math.round(d))/this.smoothing);
    this.camera(g,g.cameraX+move(a.x+a.width/2-64-g.cameraX),g.cameraY+move(a.y+a.height/2-32-g.cameraY));
  }
  cell(x:number,y:number,layer=0,value?:number){
    const map=this.map;
    if(!map||x<0||x>=map.w||y<0||y>=map.h)return 0;
    const row=map.layers[layer],i=y*map.w+x;
    if(value!==undefined&&value>=0&&value<=this.library!.tiles.length)row[i]=value;
    return row[i];
  }
  type(x:number,y:number){
    return this.library?.tiles[(this.cell(x,y,1)||this.cell(x,y))-1]?.kind??"empty";
  }
  touches(a:Actor,kind:string){
    if(!this.map)return false;
    const b=extent(a);
    const pad=kind==="solid"||kind==="platform"?0.00001:0;
    for(let y=Math.floor((b.top-pad)/8);y<Math.ceil((b.bottom+pad)/8);y++)
      for(let x=Math.floor((b.left-pad)/8);x<Math.ceil((b.right+pad)/8);x++)
        if(this.type(x,y)===kind)return true;
    return false;
  }
  // Called per swept pixel. Check only the leading edge of the hitbox.
  wall(a:Actor,axis:"x"|"y",delta:number){
    const b=extent(a),horizontal=axis==="x",positive=delta>0;
    const face=horizontal?(positive?b.right:b.left):(positive?b.bottom:b.top);
    const index=positive?Math.floor((face+1e-5)/8):Math.ceil((face-1e-5)/8)-1;
    const shift=8*(index+(positive?0:1))-face;
    if(Math.abs(shift)>Math.abs(delta)+1e-5)return;
    const lo=horizontal?b.top:b.left,hi=horizontal?b.bottom:b.right;
    for(let i=Math.floor(lo/8);i<Math.ceil(hi/8);i++){
      const kind=horizontal?this.type(index,i):this.type(i,index);
      if(kind==="solid"||kind==="platform"&&!horizontal&&positive)return shift;
    }
  }
  draw(layer:number,g:Graphics,bits:(x:number,y:number,rows:number[])=>void){
    if(!this.map)return;
    const u=g.cameraX>>3,v=g.cameraY>>3;
    for(let j=v;j<=v+8;j++)for(let i=u;i<=u+16;i++){
      const n=this.cell(i,j,layer);
      if(n)bits(i*8-g.cameraX,j*8-g.cameraY,this.library!.tiles[n-1].rows);
    }
  }
}
