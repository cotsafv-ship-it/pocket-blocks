import {decode,type Project} from "./model.ts";
export type Stored=Project&{folder?:string;trashed?:boolean;template?:boolean};
export function record(p:Stored):Stored{
  if(typeof p?.name!=="string"||!p.name.trim()||typeof p.id!=="string"||!p.id||!Number.isFinite(p.updated))
    throw Error("This copy is damaged. Try an earlier version.");
  return {...decode(p),name:p.name.slice(0,42),id:p.id,updated:p.updated,
    ...(typeof p.folder==="string"&&p.folder?{folder:p.folder.slice(0,32)}:{}),
    ...(p.trashed?{trashed:true}:{}),...(p.template?{template:true}:{})};
}
export function versionList(p:Stored,older:Stored[]){
  const versions:Stored[]=[];let bytes=0;
  for(const v of [p,...older]){
    try{
      const clean=record(v);
      bytes+=new TextEncoder().encode(JSON.stringify(clean)).length;
      if(versions.length&&(bytes>2*1024*1024||versions.length>=5))break;
      versions.push(clean);
    }catch{/* A damaged revision must not hide older valid copies. */}
  }
  return versions;
}
export function matches(p:Stored,query:string,folder:string,view:string){
  const visible=view==="Trash"?p.trashed:!p.trashed&&(view!=="Templates"||p.template);
  return !!visible&&(!folder||p.folder===folder)&&
    (p.name+" "+(p.folder??"")).toLowerCase().includes(query.trim().toLowerCase());
}
