import {spec,type Instruction,type Game,decode} from "./model.ts";
import {extent} from "./geometry.ts";
import type {Machine} from "./engine.ts";

export function explain([op]:Instruction){
  if(op==="steer")return "Read both buttons on each axis. A held button moves one step at the chosen speed. Opposite buttons cancel. With a fixed speed you can open these checks as editable blocks.";
  if(op==="jump")return "Check for ground under the hitbox. When supported, set a negative vertical speed to lift off. Each tick gravity adds to that speed until the sprite descends.";
  if(op==="shoot")return "Make a separate copy at this position and give it its own speed. Remove the copy when it leaves the stage.";
  if(op==="tracking")return "Move the camera towards the sprite centre each tick. Stop at the map edges. Higher smoothing spreads the movement over more frames.";
  if(op==="hit")return "After motion, check this pair and their clones. Each touching participant can run its own script. A fast-moving sprite can cross another between frames.";
  return spec(op)[1].replace(/%\d/g,"…")+" belongs to "+spec(op)[0]+".";
}
export function expand(line:Instruction):Instruction[]|undefined{
  const [op,direction,speed]=line;
  if(op!=="steer"||typeof speed!=="number")return;
  const commands:Instruction[]=[];
  const axis=(op:"changex"|"changey",positive:string,negative:string)=>{
    for(const [key,other,n] of [[positive,negative,speed],[negative,positive,-speed]])
      commands.push(["if",["and",["pressed",key],["not",["pressed",other]]],[[op,n]]]);
  };
  if(direction!=="↑ ↓")axis("changex","Right","Left");
  if(direction!=="← →")axis("changey","Down","Up");
  return commands;
}
export function replaceLine(game:Game,target:Instruction,replacement:Instruction[]){
  let found=false;
  function rewrite(lines:Instruction[]):Instruction[]{
    return lines.flatMap((line):Instruction[]=>{
      if(line===target){found=true;return replacement;}
      const copy:Instruction=[...line];
      spec(line[0])[2].forEach((slot,i)=>{if(slot==="{}")copy[i+1]=rewrite(line[i+1]);});
      return [copy];
    });
  }
  const stacks=game.stacks.map(s=>({...s,code:rewrite(s.code)}));
  if(!found)throw Error("Select the block again.");
  return decode({...game,stacks});
}
export function overlay(c:CanvasRenderingContext2D,m:Machine,grid:boolean,boxes:boolean,arrows:boolean){
  c.save();
  const {cameraX, cameraY}=m.graphics;
  if(grid){
    c.fillStyle="#509695";
    for(let x=-cameraX%8;x<128;x+=8)for(let y=-cameraY%8;y<64;y+=8)c.fillRect(x,y,1,1);
  }
  for(const a of m.drawOrder()){
    if(!a.visible)continue;
    const b=extent(a);
    c.strokeStyle="#e74454";c.lineWidth=1;
    if(boxes)c.strokeRect(Math.floor(b.left)-cameraX+0.5,Math.floor(b.top)-cameraY+0.5,b.right-b.left-1,b.bottom-b.top-1);
    if(arrows&&(a.vx||a.vy)){
      const x=(b.left+b.right)/2-cameraX,y=(b.top+b.bottom)/2-cameraY;
      const angle=Math.atan2(a.vy,a.vx),length=Math.min(40,Math.hypot(a.vx,a.vy)*3);
      const u=x+Math.cos(angle)*length,v=y+Math.sin(angle)*length;
      c.strokeStyle="#0062cc";c.beginPath();c.moveTo(x,y);c.lineTo(u,v);
      for(const t of [angle+0.55,angle-0.55]){c.moveTo(u,v);c.lineTo(u-3*Math.cos(t),v-3*Math.sin(t));}
      c.stroke();
    }
  }
  c.restore();
}
