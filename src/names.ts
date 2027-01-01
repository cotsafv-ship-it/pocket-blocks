import {decode,spec,walk,type Game} from "./model.ts";
export type Scope="variables"|"lists"|"local"|"scene";
const slots={variables:"@points",lists:"@items",local:"@local",scene:"@coins"};
function declarations(g:Game,actor:string,scope:Scope){
  if(scope==="scene")return [];
  if(scope==="local")return g.locals?.find(group=>group.actor===actor)?.names??[];
  return g[scope]??[];
}
function visit(g:Game,actor:string,scope:Scope,fn:(line:unknown[],i:number)=>void){
  for(const s of g.stacks){
    if(scope==="local"&&(s.actor??"Pilot")!==actor)continue;
    walk(s.code,line=>spec(line[0])[2].forEach((slot,i)=>{if(slot===slots[scope])fn(line,i+1);}));
  }
}
export function names(g:Game,actor:string,scope:Scope){
  const all=new Set(declarations(g,actor,scope));
  visit(g,actor,scope,(line,i)=>all.add(String(line[i])));
  return [...all];
}
export function rename(g:Game,actor:string,scope:Scope,old:string,next?:string){
  const copy=structuredClone(g),collection=declarations(copy,actor,scope),at=collection.indexOf(old);
  const value=next?.trim();
  if(next!==undefined&&(!value||value.length>48||names(g,actor,scope).some(n=>n!==old&&n.trim().toLowerCase()===value.toLowerCase())))
    throw Error("Use a unique name from 1 to 48 characters.");
  visit(copy,actor,scope,(line,i)=>{
    if(line[i]!==old)return;
    if(!value)throw Error("Remove blocks using "+old+" before deleting the name. Renaming updates them for you.");
    line[i]=value;
  });
  if(at>=0)collection.splice(at,1,...(value?[value]:[]));
  return decode(copy);
}
