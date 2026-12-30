import type {World} from "./world.ts";
import {finite} from "./model.ts";
import type {Actor} from "./engine.ts";
import {extent,spriteLimits,sampler} from "./geometry.ts";

export function dynamics(){
  return {travelX:0,travelY:0,mode:"legacy",surface:"sensor",edge:"stop",ax:0,ay:0,gravity:0,friction:0,limit:16,
    rebound:0,layer:1,mask:255,pixels:false,group:"",grounded:false,ceiling:false,left:false,right:false};
}
export type Pairs=Map<Actor,Set<Actor>>;
type Image=(a:Actor)=>readonly number[];
export function eligible(a:Actor,b:Actor){
  return a!==b&&a.visible&&b.visible&&!!(a.motion.layer&b.motion.mask)&&!!(b.motion.layer&a.motion.mask);
}
// A face snapped in double precision may move by one float32 rounding
// when the position is stored. Use the same tolerance as the axis sweep.
const epsilon=1e-5;
function restingSide(a:Actor,b:Actor){
  if(a.motion.mode!=="automatic"||b.motion.surface==="sensor")return;
  const p=extent(a),q=extent(b);
  const horizontal=p.left<q.right&&p.right>q.left;
  if(horizontal&&Math.abs(p.bottom-q.top)<=epsilon)return "grounded";
  if(b.motion.surface==="platform")return;
  if(horizontal&&Math.abs(p.top-q.bottom)<=epsilon)return "ceiling";
  if(p.top<q.bottom&&p.bottom>q.top){
    if(Math.abs(p.right-q.left)<=epsilon)return "right";
    if(Math.abs(p.left-q.right)<=epsilon)return "left";
  }
}
export function overlap(a:Actor,b:Actor,image:Image){
  if(!eligible(a,b))return false;
  const pixels=a.motion.pixels||b.motion.pixels;
  const p=extent(a,pixels),q=extent(b,pixels);
  const left=Math.max(p.left,q.left),right=Math.min(p.right,q.right);
  const top=Math.max(p.top,q.top),bottom=Math.min(p.bottom,q.bottom);
  if(left>=right||top>=bottom)return !!(restingSide(a,b)||restingSide(b,a));
  if(!pixels)return true;
  const ra=image(a),rb=image(b);
  if(!ra.some(Boolean)||!rb.some(Boolean))return false;
  const pa=sampler(a,ra),pb=sampler(b,rb);
  for(let y=top;y<bottom;y++)
    for(let x=left;x<right;x++)
      if(pa(x,y)&&pb(x,y))return true;
  return false;
}
function record(hits:Pairs,a:Actor,b:Actor){
  hits.get(a)!.add(b);hits.get(b)!.add(a);
}
function respond(a:Actor,axis:"x"|"y",bounce:number){
  const key=axis==="x"?"vx":"vy";
  a[key]=bounce?finite(-a[key]*bounce):0;
}
// Sequential, stable actor order. Solid bodies are kinematic, not impulse pairs.
// A swept axis moves at most one pixel per substep, even at the 32 px/tick cap.
function advanceActor(a:Actor,actors:Actor[],hits:Pairs,image:Image,edges:Set<string>,world?:World){
  const m=a.motion,{min,minY,maxX,maxY}=spriteLimits(a);
  const limit=(v:number)=>finite(Math.min(m.limit,Math.max(-m.limit,v)));
  a.vx=limit((a.vx+m.ax)*(1-m.friction));a.vy=limit(a.vy+m.ay+m.gravity);
  const amountX=limit(m.travelX+a.vx),amountY=limit(m.travelY+a.vy);
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(amountX),Math.abs(amountY))));
  let dx=amountX/steps,dy=amountY/steps;
  function sweep(axis:"x"|"y",delta:number,lo:number,hi:number){
    if(!delta&&a[axis]>=lo&&a[axis]<=hi)return 0;
    const positive=delta>0,old=a[axis],before=extent(a);
    a[axis]=old+delta;
    const next=extent(a);
    let correction=0,walls:Actor[]|undefined;
    if(delta)for(const b of actors){
      if(!eligible(a,b))continue;
      const surface=b.motion.surface;
      if(surface==="sensor")continue;
      const wall=extent(b);
      const across=axis==="x"?next.top<wall.bottom&&next.bottom>wall.top:next.left<wall.right&&next.right>wall.left;
      if(!across)continue;
      const face=axis==="x"?(positive?wall.left:wall.right):(positive?wall.top:wall.bottom);
      const side=axis==="x"?(positive?"right":"left"):(positive?"bottom":"top");
      if(surface==="platform"&&(axis==="x"||!positive||before.bottom>wall.top+epsilon))continue;
      if(positive?before[side]>face+epsilon||next[side]<face:before[side]<face-epsilon||next[side]>face)continue;
      // Several fractional faces may be crossed by one pixel of motion.
      // Retain ties, but never hit a wall behind the nearest one.
      const offset=face-next[side];
      if(!walls||(positive?offset<correction:offset>correction)){
        correction=offset;
        walls=[b];
      }else if(offset===correction)walls.push(b);
    }
    if(delta&&world?.map){
      const tile=world.wall(a,axis,delta);
      if(tile!==undefined&&(!walls||(positive?tile<correction:tile>correction))){
        correction=tile;walls=[];
      }
    }
    a[axis]+=correction;
    if(a[axis]<lo||a[axis]>hi){
      // A teleport or resize can leave the body outside while it is
      // travelling inward. The position determines which edge it crossed.
      const high=a[axis]>hi;
      edges.add(axis==="x"?(high?"right":"left"):(high?"bottom":"top"));
      if(m.edge==="wrap"){
        a[axis]=high?lo:hi;
        return delta;
      }
      a[axis]=high?hi:lo;
      if(axis==="x")m[high?"right":"left"]=true;
      else m[high?"grounded":"ceiling"]=true;
      const v=axis==="x"?a.vx:a.vy;
      if(high?v>0:v<0)respond(a,axis,m.edge==="bounce"?1:0);
      return 0;
    }
    if(walls){
      // Swept hits are events. Grounding and wall support depend on where
      // both bodies end the frame, including moving platforms.
      for(const wall of walls)record(hits,a,wall);
      respond(a,axis,m.rebound);
      return 0;
    }
    return delta;
  }
  for(let i=0;i<steps;i++){
    dx=sweep("x",dx,min,maxX);dy=sweep("y",dy,minY,maxY);
    for(const b of actors)if(b.motion.surface==="sensor"&&!hits.get(a)!.has(b)&&overlap(a,b,image))record(hits,a,b);
    if(!dx&&!dy)break;
  }
  a.x=finite(a.x);a.y=finite(a.y);
}
export function supports(a:Actor,actors:Actor[],hits?:Pairs,world?:World){
  if(a.motion.mode!=="automatic")return;
  const m=a.motion,{min,minY,maxX,maxY}=spriteLimits(a);
  if(m.edge!=="wrap"){
    m.grounded||=a.y===maxY&&a.vy>=0;m.ceiling||=a.y===minY&&a.vy<=0;
    m.left||=a.x===min&&a.vx<=0;m.right||=a.x===maxX&&a.vx>=0;
  }
  if(world?.map){
    m.grounded||=world.wall(a,"y",1e-6)!==undefined;
    m.ceiling||=world.wall(a,"y",-1e-6)!==undefined;
    m.left||=world.wall(a,"x",-1e-6)!==undefined;
    m.right||=world.wall(a,"x",1e-6)!==undefined;
  }
  // Evaluate support only once all actors have moved and been bounded.
  for(const b of actors){
    if(!eligible(a,b))continue;
    const side=restingSide(a,b);
    if(side){
      m[side]=true;
      if(hits)record(hits,a,b);
    }
  }
}
export function integrate(actors:Actor[],hits:Pairs,exits:Map<Actor,Set<string>>,image:Image,world?:World){
  exits.clear();
  for(const a of actors){
    hits.set(a,new Set());exits.set(a,new Set());
    const m=a.motion;
    m.grounded=m.left=m.right=m.ceiling=false;
    if(m.mode==="automatic"){a.x-=m.travelX;a.y-=m.travelY;}
  }
  for(const a of actors){
    const edges=exits.get(a)!;
    const {min,minY,maxX,maxY}=spriteLimits(a);
    if(a.motion.mode==="automatic")advanceActor(a,actors,hits,image,edges,world);
    else if(a.motion.mode==="legacy"){
      a.x=finite(a.x+a.vx);a.y=finite(a.y+a.vy);
    }
    if(a.visible){
      if(a.x<min)edges.add("left");
      if(a.x>maxX)edges.add("right");
      if(a.y<minY)edges.add("top");
      if(a.y>maxY)edges.add("bottom");
      if(edges.size)edges.add("any");
    }else edges.clear();
  }
}
