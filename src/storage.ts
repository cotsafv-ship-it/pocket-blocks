import type {Project} from "./model.ts";
import {record,versionList,type Stored} from "./versions.ts";
// Upgrade the existing database in place. No game or portable file is rewritten.
const db=new Promise<IDBDatabase>((resolve,reject)=>{
  const req=indexedDB.open("pocket-blocks",2);
  req.onupgradeneeded=()=>{
    if(!req.result.objectStoreNames.contains("games"))req.result.createObjectStore("games",{keyPath:"id"});
    if(!req.result.objectStoreNames.contains("versions"))req.result.createObjectStore("versions");
  };
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
    const db=req.result;db.onversionchange=()=>db.close();resolve(db);
  };
});
async function read<T>(name:string,fn:(s:IDBObjectStore)=>IDBRequest<T>){
  const database=await db;
  return new Promise<T>((resolve,reject)=>{
    const tx=database.transaction(name,"readonly"),r=fn(tx.objectStore(name));
    tx.oncomplete=()=>resolve(r.result);tx.onabort=()=>reject(tx.error);
  });
}
export const versions=async(id:string):Promise<Stored[]>=>versionListFrom(await read("versions",s=>s.get(id)));
function versionListFrom(values:unknown):Stored[]{
  if(!Array.isArray(values)||!values.length)return [];
  return versionList(values[0],values.slice(1,5));
}
export function projects(all=false):Promise<Stored[]>{
  return read<Stored[]>("games",s=>s.getAll()).then(rows=>
    rows.filter(p=>all||(!p.trashed&&!p.template)).sort((a,b)=>b.updated-a.updated));
}
// Save the previous version in the same transaction. A failure leaves both
// versions untouched. Autosave never brings a trashed game back to life.
async function update(id:string,change:(previous:Stored|undefined)=>Stored){
  const database=await db;
  return new Promise<void>((resolve,reject)=>{
    const tx=database.transaction(["games","versions"],"readwrite");
    const games=tx.objectStore("games"),history=tx.objectStore("versions");
    const request=games.get(id);
    tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error??Error("The previous version was kept."));
    request.onsuccess=()=>{
      const old=request.result as Stored|undefined;
      try{
        const next=record(change(old));
        games.put(next);
        if(!old||JSON.stringify({...old,updated:0})===JSON.stringify({...next,updated:0}))return;
        const prior=history.get(id);
        prior.onsuccess=()=>history.put(versionList(old,versionListFrom(prior.result)),id);
      }catch{tx.abort();}
    };
  });
}
export function save(project:Project){
  return update(project.id,old=>{
    if(old?.trashed||old?.template)throw Error("This project is protected.");
    return {...project,folder:old?.folder};
  });
}
export function organize(id:string,patch:Partial<Pick<Stored,"name"|"folder"|"trashed">>){
  return update(id,old=>{
    if(!old)throw Error("Project no longer available.");
    return {...old,...patch,updated:Date.now()};
  });
}
export function saveTemplate(p:Stored){
  const id=crypto.randomUUID();
  return update(id,()=>({...p,id,updated:Date.now(),template:true,trashed:false}));
}
