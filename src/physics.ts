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
function resting(a:Actor,b:Actor){
  if(a.motion.mode!=="automatic"||b.motion.surface==="sensor")return false;
  const p=extent(a),q=extent(b);
  const horizontal=p.left<q.right&&p.right>q.left;
  if(horizontal&&p.bottom===q.top)return true;
  if(b.motion.surface==="platform")return false;
  return (horizontal&&p.top===q.bottom)||(p.top<q.bottom&&p.bottom>q.top&&(p.right===q.left||p.left===q.right));
}
export function overlap(a:Actor,b:Actor,image:Image){
  if(!eligible(a,b))return false;
  const p=extent(a),q=extent(b);
  const left=Math.max(p.left,q.left),right=Math.min(p.right,q.right);
  const top=Math.max(p.top,q.top),bottom=Math.min(p.bottom,q.bottom);
  if(left>=right||top>=bottom)return resting(a,b)||resting(b,a);
  if(!a.motion.pixels&&!b.motion.pixels)return true;
  const ra=image(a),rb=image(b);
  if(!ra.some(Boolean)||!rb.some(Boolean))return false;
  const pa=sampler(a,ra),pb=sampler(b,rb);
  for(let y=Math.trunc(top);y<Math.trunc(bottom);y++)
    for(let x=Math.trunc(left);x<Math.trunc(right);x++)
      if(pa(x,y)&&pb(x,y))return true;
  return false;
}
function record(hits:Pairs,a:Actor,b:Actor){
  hits.get(a)!.add(b);hits.get(b)!.add(a);
}
function block(a:Actor,axis:"x"|"y",positive:boolean,bounce:number){
  const m=a.motion;
  if(axis==="x"){
    if(positive)m.right=true;else m.left=true;
    a.vx=bounce?finite(-a.vx*bounce):0;
  }else{
    if(positive)m.grounded=true;else m.ceiling=true;
    a.vy=bounce?finite(-a.vy*bounce):0;
  }
}
// Sequential, stable actor order. Solid bodies are kinematic, not impulse pairs.
// A swept axis moves at most one pixel per substep, even at the 32 px/tick cap.
function advanceActor(a:Actor,actors:Actor[],hits:Pairs,image:Image,edges:Set<string>){
  const m=a.motion,{min,minY,maxX,maxY}=spriteLimits(a);
  const limit=(v:number)=>finite(Math.min(m.limit,Math.max(-m.limit,v)));
  a.vx=limit((a.vx+m.ax)*(1-m.friction));a.vy=limit(a.vy+m.ay+m.gravity);
  const amountX=limit(m.travelX+a.vx),amountY=limit(m.travelY+a.vy);
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(amountX),Math.abs(amountY))));
  let dx=amountX/steps,dy=amountY/steps;
  function sweep(axis:"x"|"y",delta:number,lo:number,hi:number){
    if(!delta)return 0;
    const positive=delta>0,old=a[axis],before=extent(a);
    a[axis]=old+delta;
    let blocked=false,screen=false;
    for(const b of actors){
      if(!eligible(a,b))continue;
      const surface=b.motion.surface;
      if(surface==="sensor")continue;
      const next=extent(a),wall=extent(b);
      const across=axis==="x"?next.top<wall.bottom&&next.bottom>wall.top:next.left<wall.right&&next.right>wall.left;
      if(!across)continue;
      const face=axis==="x"?(positive?wall.left:wall.right):(positive?wall.top:wall.bottom);
      const side=axis==="x"?(positive?"right":"left"):(positive?"bottom":"top");
      if(surface==="platform"&&(axis==="x"||!positive||before.bottom>wall.top+1e-5))continue;
      if(positive?before[side]>face+1e-5||next[side]<face:before[side]<face-1e-5||next[side]>face)continue;
      a[axis]+=face-next[side];record(hits,a,b);blocked=true;
    }
    if(a[axis]<lo||a[axis]>hi){
      edges.add(axis==="x"?(positive?"right":"left"):(positive?"bottom":"top"));
      if(m.edge==="wrap")a[axis]=positive?lo:hi;
      else{a[axis]=positive?hi:lo;screen=blocked=true;}
    }
    if(blocked){
      block(a,axis,positive,screen?(m.edge==="bounce"?1:0):m.rebound);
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
  supports(a,actors,hits);
}
export function supports(a:Actor,actors:Actor[],hits?:Pairs){
  if(a.motion.mode!=="automatic")return;
  const m=a.motion,{min,minY,maxX,maxY}=spriteLimits(a);
  if(m.edge!=="wrap"){
    m.grounded||=a.y===maxY&&a.vy>=0;m.ceiling||=a.y===minY&&a.vy<=0;
    m.left||=a.x===min&&a.vx<=0;m.right||=a.x===maxX&&a.vx>=0;
  }
  // A resting body keeps its contacts even when gravity is zero.
  const p=extent(a);
  for(const b of actors){
    if(b.motion.surface==="sensor"||!eligible(a,b))continue;
    const q=extent(b);
    const horiz=p.left<q.right&&p.right>q.left,vert=p.top<q.bottom&&p.bottom>q.top;
    if(horiz&&p.bottom===q.top){m.grounded=true;if(hits)record(hits,a,b);}
    if(b.motion.surface==="platform")continue;
    if(horiz&&p.top===q.bottom){m.ceiling=true;if(hits)record(hits,a,b);}
    if(vert&&p.left===q.right){m.left=true;if(hits)record(hits,a,b);}
    if(vert&&p.right===q.left){m.right=true;if(hits)record(hits,a,b);}
  }
}
export function integrate(actors:Actor[],hits:Pairs,exits:Map<Actor,Set<string>>,image:Image){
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
    if(a.motion.mode==="automatic")advanceActor(a,actors,hits,image,edges);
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
