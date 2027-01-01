import {decode,idsOf,spriteIds,spriteReference,spec,walk,type Game,type Instruction} from "./model.ts";

// IDs are independent of storage indices. Old games keep their initial z-order.
export function layers(g:Game){
  const ids=idsOf(g);
  return g.order??(ids.length>1?[ids[1],ids[0],...ids.slice(2)]:ids);
}
export function editable(g:Game){
  const game=structuredClone(decode(g)),ids=idsOf(game);
  return {...game,version:2 as const,ids,names:game.names??ids.slice(),order:layers(game).slice()};
}
function references(code:Instruction[],id:string,replace?:string){
  let count=0;
  walk(code,line=>{
    spec(line[0])[2].forEach((slot,i)=>{
      if(!Array.isArray(slot))return;
      const v=line[i+1];
      if(spriteReference(line[0],v)!==id)return;
      count++;
      if(!replace)return;
      if(v===id)line[i+1]=replace;
      else if(v.endsWith(" art"))line[i+1]="my art";
      else line.splice(0,line.length,v.endsWith(" x")?"x":"y");
    });
  });
  return count;
}
export function insertSprite(input:Game,name:string,copy?:number){
  const game=editable(input),id=spriteIds.find(key=>!game.ids.includes(key));
  if(!id)throw Error("Eight sprites are in use. Remove one or use a clone.");
  if(!name.trim()||game.names.some(n=>n.trim().toLowerCase()===name.trim().toLowerCase()))
    throw Error("Choose a different sprite name.");
  const index=game.ids.length;
  if(copy===undefined){
    game.art.push([60,126,255,219,255,126,36,66]);
    game.stacks.push({x:42,y:40,actor:id,code:[["start"],["place",id,12*index,12]]});
  }else{
    const src=game.ids[copy];
    game.art.push(game.art[copy].slice());
    for(const s of game.stacks.slice()){
      if((s.actor??"Pilot")!==src)continue;
      const stack=structuredClone(s);
      stack.actor=id;
      references(stack.code,src,id);
      game.stacks.push(stack);
    }
    const pose=game.starts?.find(p=>p.actor===src);
    game.starts??=[];
    game.starts.push({actor:id,visible:true,...(pose?{...pose,actor:id}:{})});
    const sheet=game.sheets?.find(p=>p.actor===src);
    if(sheet)game.sheets!.push({...structuredClone(sheet),actor:id});
    const local=game.locals?.find(p=>p.actor===src);
    if(local)game.locals!.push({actor:id,names:local.names.slice()});
  }
  game.names.push(name.trim());game.ids.push(id);game.order.push(id);
  return decode(game);
}
export function removeSprite(input:Game,index:number){
  const game=editable(input),id=game.ids[index];
  if(!id||game.ids.length===1)throw Error("Keep at least one sprite in your game.");
  game.stacks=game.stacks.filter(s=>(s.actor??"Pilot")!==id);
  for(const s of game.stacks){
    if(references(s.code,id)){
      const other=game.names[game.ids.indexOf(s.actor??"Pilot")];
      throw Error(other+" still uses "+game.names[index]+". Change its target or remove the referring block first.");
    }
  }
  for(const map of game.maps?.levels??[])map.spawns=map.spawns.filter(p=>p.actor!==id);
  game.ids.splice(index,1);game.names.splice(index,1);game.art.splice(index,1);
  game.order=game.order.filter(key=>key!==id);
  game.starts=game.starts?.filter(p=>p.actor!==id);
  game.sheets=game.sheets?.filter(p=>p.actor!==id);
  game.locals=game.locals?.filter(p=>p.actor!==id);
  return decode(game);
}
export function shiftLayer(input:Game,index:number,delta:number){
  const game=editable(input),order=game.order,at=order.indexOf(game.ids[index]);
  const to=Math.max(0,Math.min(order.length-1,at+delta));
  order.splice(to,0,...order.splice(at,1));
  return decode(game);
}
