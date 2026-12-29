import { artLibrary, profile, type Game } from "./model.ts";
import type { Machine } from "./engine.ts";
const digits = [
  "75557",
  "26227",
  "71747",
  "71717",
  "55711",
  "74717",
  "74757",
  "71111",
  "75757",
  "75717",
];
const letters: Record<string, string> = {
  G: "74657",
  A: "25755",
  M: "57755",
  E: "74647",
  O: "75557",
  V: "55552",
  R: "65655",
};
const sky = "#c2fadd",
  ink = "#182641";
/** Render using just two colours, whole pixels and the profile resolution. */
export function draw(
  ctx: CanvasRenderingContext2D,
  m: Machine,
  art: Game["art"],
) {
  const box = (x: number, y: number, w = 1, h = 1) => ctx.fillRect(x, y, w, h);
  const bits = (
    x: number,
    y: number,
    rows: readonly number[],
    width = 8,
    scale = 1,
  ) =>
    rows.forEach((row, j) => {
      for (let i = 0; i < width; i++)
        if (row & (1 << (width - 1 - i)))
          box(x + i * scale, y + j * scale, scale, scale);
    });
  const text = (x: number, y: number, s: string, size = 1) =>
    [...s].forEach((c, i) =>
      bits(
        x + i * 4 * size,
        y,
        [...(letters[c] ?? digits[+c] ?? "")].map(Number),
        3,
        size,
      ),
    );
  ctx.fillStyle = sky;
  box(0, 0, profile.width, profile.height);
  ctx.fillStyle = ink;
  if (m.scene === "Orbit") {
    for (let i = 0; i < 32; i++)
      box(
        (i * 47 + 11) % 127,
        11 + ((i * i * 7 + Math.floor(m.frame / 10)) % 51),
      );
    for (const [x, y] of [
      [16, 28],
      [82, 16],
      [114, 45],
      [49, 44],
      [75, 34],
    ])
      bits(x, y, [2, 7, 2], 3);
    bits(94, 20, [62, 193, 256, 512, 512, 1024, 1025, 515, 518, 268, 248], 11);
    for (let i = 0; i < 18; i++) box(90 + i, 29 - (i >> 1), 1, 2);
  }
  if (m.scene === "Dusk") {
    // A crescent, slow-moving sparks and a thin strip of distant reeds.
    bits(94,6,[30,48,96,96,96,113,63,14]);
    for(let i=0;i<16;i++){
      const x=(i*43+128-Math.floor(m.frame/6)%128)%128;
      const y=10+(i*i*11+19)%44;
      if((Math.floor(m.frame/12)+i)%11===0)bits(x,y,[2,7,2],3);
      else box(x,y);
    }
    for(let x=0;x<128;x++){
      const h=1+((x*13+Math.floor(x/5))%5===0?3:0)+(x%3===0?1:0);
      box(x,64-h,1,h);
    }
  }
  if (m.scene === "Orbit" || m.scene === "Hills") {
    for (let x = 0; x < 128; x++) {
      const h = Math.max(
        0,
        17 - Math.abs(x - 7),
        10 - Math.abs(x - 22),
        14 - Math.abs(x - 119),
        7 - Math.abs(x - 106),
      );
      if (h) {
        box(x, 64 - h, 1, h);
        ctx.fillStyle = sky;
        if (x % 2 === 0) box(x, 66 - h);
        ctx.fillStyle = ink;
      }
    }
  }
  if (m.hud && !m.scoreOnly) {
    bits(2, 1, [16, 16, 124, 56, 56, 68]);
    text(11, 2, String(m.score).padStart(3, "0"));
    for (let i = 0; i < m.lives; i++)
      bits(120 - 8 * i, 2, [54, 127, 127, 62, 28, 8], 7);
  }
  const library=[...Object.values(artLibrary),...art];
  m.contacts.clear();
  for(const a of [...m.sprites,...m.clones].sort((a,b)=>a.layer-b.layer)){
    if(!a.visible)continue;
    const rows=library[a.costume], fx=(key:string)=>a.fx.get(key)??0;
    const samples=new Set<string>();
    const n=Math.max(1,Math.round(a.size*0.08)), copies=1+Math.min(7,Math.round(Math.abs(fx("mosaic"))/10));
    const pixel=1+Math.min(7,Math.floor(Math.abs(fx("pixelate"))/10));
    const x0=Math.trunc(a.x)+4-Math.floor(n/2),y0=Math.trunc(a.y)+4-Math.floor(n/2);
    const left=a.tile==="left"?0:x0, top=a.tile==="top"?0:y0;
    const right=a.tile==="right"?128:x0+n, bottom=a.tile==="bottom"?64:y0+n;
    const under=m.senseColour?ctx.getImageData(left,top,right-left,bottom-top).data:null;
    ctx.save();
    ctx.fillStyle=fx("colour")||fx("brightness")?"hsl("+(218+fx("colour")*1.8)+" 46% "+Math.max(0,Math.min(100,18+fx("brightness")))+"%)":ink;
    ctx.globalAlpha=1-Math.max(0,Math.min(100,fx("ghost")))/100;
    for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
      const i=((x-x0)%n+n)%n, j=((y-y0)%n+n)%n;
      if(x<0||x>=128||y<0||y>=64)continue;
      let u=((i+0.5)*copies/n%1)-0.5;
      const v=((j+0.5)*copies/n%1)-0.5;
      if(a.rotation==="left-right"&&a.angle<0)u=-u;
      const r=Math.hypot(u,v)*2;
      const theta=((a.rotation==="all around"?90-a.angle:0)+fx("whirl")*Math.max(0,1-r)**2)*Math.PI/180;
      const scale=Math.pow(Math.max(0.01,Math.min(1,r)),Math.max(-0.95,fx("fisheye")/100));
      const col=Math.floor(((u*Math.cos(theta)-v*Math.sin(theta))*scale+0.5)*8/pixel)*pixel;
      const row=Math.floor(((v*Math.cos(theta)+u*Math.sin(theta))*scale+0.5)*8/pixel)*pixel;
      if(col<0||col>=8||row<0||row>=8||!(rows[row]&(128>>col)))continue;
      if(under){
        const offset=((y-top)*(right-left)+x-left)*4;
        const hex=Array.from(under.subarray(offset,offset+3),c=>c.toString(16).padStart(2,"0")).join("");
        samples.add(String(ctx.fillStyle)+"/#"+hex);
      }
      box(x,y);
    }
    if(under)m.contacts.set(a,samples);
    ctx.restore();
  }
  if(m.hud && m.scoreOnly){
    ctx.fillStyle=sky;
    box(0,0,23,9);
    ctx.fillStyle=ink;
    bits(2,1,[16,16,124,56,56,68]);
    text(11,2,String(m.score).padStart(3,"0"));
  }
  if (m.over) {
    box(22, 21, 84, 22);
    ctx.fillStyle = sky;
    text(29, 27, "GAME OVER", 2);
  }
}
