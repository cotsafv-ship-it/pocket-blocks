import {decode,idsOf,walk,type Game,type Instruction} from "./model.ts";

export const behaviours=[
  ["Platformer","Move with Left and Right. Press A to jump when grounded."],
  ["Top-down","Use all four directions. Solid sprites block your path."],
  ["Flying","Press A for lift. Gravity pulls you down."],
  ["Bouncing object","Bounce off the edges and other solid sprites."],
  ["Patrol enemy","Travel left and right. Reverse on walls."],
  ["Following enemy","Move toward the selected sprite on each tick."],
  ["Projectile","Hide this sprite at launch. Press B on the selected shooter to fire copies."],
  ["Collectible","Hide and award one point on first contact with the selected sprite."]
] as const;

// Expand into regular visible stacks. The simulation has no preset IDs.
export function addBehaviour(input:Game,index:number,kind:number,target:string){
  const game=structuredClone(decode(input)),ids=idsOf(game),id=ids[index];
  if(!id||!behaviours[kind])throw Error("Choose a sprite and a behaviour.");
  if(kind>=5&&(!ids.includes(target)||id===target))throw Error("Add a second sprite to use this behaviour.");
  const append=(actor:string,code:Instruction[])=>{
    let y=40;
    for(const s of game.stacks){
      if((s.actor??"Pilot")!==actor)continue;
      let rows=1;
      walk(s.code,()=>rows++);
      y=Math.max(y,s.y+rows*85);
    }
    if(y>99000)throw Error("Use Tidy scripts to make room first.");
    game.stacks.push({actor,x:42,y,code,note:behaviours[kind][0]+" · "+behaviours[kind][1]});
  };
  const start=(...actions:Instruction[])=>append(id,[["start"],["physics","automatic"],...actions]);
  const horizontal:Instruction[]=[["speedX",0],["if",["pressed","Left"],[["speedX",-2]]],["if",["pressed","Right"],[["speedX",2]]]];
  switch(kind){
    case 0:
      start(["gravity",game.whole?1:0.25],["maxSpeed",5]);
      append(id,[["tick"],...horizontal]);append(id,[["press","A"],["jump",game.whole?7:3.5]]);break;
    case 1:
      start();
      append(id,[["tick"],...horizontal,["speedY",0],["if",["pressed","Up"],[["speedY",-2]]],
        ["if",["pressed","Down"],[["speedY",2]]]]);break;
    case 2:
      start(["gravity",game.whole?1:0.2],["maxSpeed",4]);append(id,[["press","A"],["speedY",-3]]);break;
    case 3:
      start(["edgeMode","bounce"],["rebound",100],["speedX",2],["speedY",game.whole?2:1.5]);break;
    case 4:
      start(["edgeMode","bounce"],["rebound",100],["speedX",1],["speedY",0],["group","enemies"]);break;
    case 5:
      start(["group","enemies"]);append(id,[["tick"],["follow",target,1]]);break;
    case 6:
      append(id,[["start"],["hide"],["group","shots"]]);
      append(target,[["press","B"],["shoot",id,6,0]]);
      append(id,[["miss",id,"any","always"],["removeClone"]]);break;
    case 7:
      append(id,[["start"],["reveal"],["group","prizes"]]);
      append(id,[["enter",id,target],["hide"],["score",1]]);break;
  }
  return decode(game);
}
