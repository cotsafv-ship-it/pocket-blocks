import type {Actor} from "./engine.ts";
// Tiled artwork is one solid strip, including its partially visible end tile.
export function spriteLimits(a:Pick<Actor,"size"|"width"|"height"> & {worldW?:number;worldH?:number}){
  const ratio=Math.min(a.size/100,128/a.width,64/a.height);
  const w=Math.max(1,Math.round(a.width*ratio)),h=Math.max(1,Math.round(a.height*ratio));
  const min=Math.floor(w/2)-Math.floor(a.width/2),minY=Math.floor(h/2)-Math.floor(a.height/2);
  return {min,minY,w,h,maxX:(a.worldW??128)+min-w,maxY:(a.worldH??64)+minY-h};
}
export function extent(a:Actor,snapToPixels=false) {
  const {min,minY,w,h}=spriteLimits(a);
  // The renderer truncates the anchor before applying the scale offset.
  // For a small sprite near the edge the anchor itself can be negative.
  const x=(snapToPixels?Math.trunc(a.x):a.x)-min;
  const y=(snapToPixels?Math.trunc(a.y):a.y)-minY,b=a.box;
  return {
    left:a.tile==="left"?0:x+(b?Math.floor(b.x*w/a.width):0),
    right:a.tile==="right"?a.worldW:x+(b?Math.ceil((b.x+b.w)*w/a.width):w),
    top:a.tile==="top"?0:y+(b?Math.floor(b.y*h/a.height):0),
    bottom:a.tile==="bottom"?a.worldH:y+(b?Math.ceil((b.y+b.h)*h/a.height):h)
  };
}

// Both rendering and optional pixel collision use the same inverse transform.
export function sampler(a:Actor,rows:readonly number[]){
  const {w,h,min,minY}=spriteLimits(a);
  const x0=Math.trunc(a.x)-min,y0=Math.trunc(a.y)-minY;
  const fx=(key:string)=>a.fx.get(key)??0;
  const copies=1+Math.min(7,Math.round(Math.abs(fx("mosaic"))/10));
  const pixel=1+Math.min(7,Math.floor(Math.abs(fx("pixelate"))/10));
  const turn=a.rotation==="all around"?90-a.angle:0;
  const whirl=fx("whirl"),fisheye=Math.max(-0.95,fx("fisheye")/100);
  const simple=!turn&&!whirl&&!fisheye&&copies===1&&pixel===1;
  return (x:number,y:number)=>{
    const i=((x-x0)%w+w)%w,j=((y-y0)%h+h)%h;
    let u=((i+0.5)*copies/w%1)-0.5;
    const v=((j+0.5)*copies/h%1)-0.5;
    if(a.rotation==="left-right"&&a.angle<0)u=-u;
    let col:number,row:number;
    if(simple){
      col=Math.floor((u+0.5)*a.width);row=Math.floor((v+0.5)*a.height);
    }else{
      const r=Math.hypot(u,v)*2;
      const theta=(turn+whirl*Math.max(0,1-r)**2)*Math.PI/180;
      const scale=Math.pow(Math.max(0.01,Math.min(1,r)),fisheye);
      col=Math.floor(((u*Math.cos(theta)-v*Math.sin(theta))*scale+0.5)*a.width/pixel)*pixel;
      row=Math.floor(((v*Math.cos(theta)+u*Math.sin(theta))*scale+0.5)*a.height/pixel)*pixel;
    }
    return col>=0&&col<a.width&&row>=0&&row<a.height&&!!(rows[row]&(1<<(a.width-1-col)));
  };
}
