import {specs,profile,buttons,spriteIds,wholeMath,limit,checks,flexible,compares,numeric,nameField,spriteReference} from "../src/model.ts";
import {matching,modes} from "../src/palette.ts";
import {limits} from "../hardware/check.mjs";

// Independent of the v1 and v2 cartridge formats.
export const version="1.0.0";
function argument(op,slot,i){
  const index=i+1;
  if(Array.isArray(slot)){
    const values=slot.filter(v=>v!=="mouse-pointer"&&(op!=="math"||wholeMath.includes(v)));
    const actors=Object.fromEntries(slot.flatMap(v=>{
      const id=spriteReference(op,v);
      return id?[[v,id]]:[];
    }));
    return {index,type:"enum",values,default:values[0],
      ...(values.length!==slot.length?{importValues:slot}:{}),
      ...(Object.keys(actors).length?{requiresActor:actors}:{})};
  }
  if(slot==="{}")return {index,type:"statements",default:[]};
  if(nameField(slot))return {index,type:"name",minLength:1,maxLength:48,default:slot.slice(1),
    ...(op==="sequence"?{pattern:"^[A-L.]{1,16}$"}:{}),
    ...(op==="animate"||op==="wearFrame"?{reference:op==="animate"?"clip.id":"frame.id"}:{})};
  const reporters=checks(op,slot)??["Number","String","Boolean"];
  if(slot==="?"||slot==="~")return {index,type:"reporter",nullable:true,default:null,reporters};
  const text={type:"string",maxLength:256};
  if(!numeric(slot))return {index,...text,default:slot,reporters};
  const bounded=typeof slot==="object";
  return {index,type:"integer",default:bounded?slot.value:slot,
    min:bounded?slot.min:-limit,max:bounded?slot.max:limit,
    legacyDecimals:!["repeat","every"].includes(op),reporters,
    ...(compares(op)||["assign","setLocal","call","result3","test3","letTemp"].includes(op)?{alsoLiteral:text}:{}),
    ...(op==="place"?{sheetMax:index===2?"max(120,128-width)":"max(56,64-height)"}:{})};
}
export function describe(){
  const levels=modes.map(mode=>[mode,new Set(matching(mode,false))]);
  const opcodes={};
  for(const [op,[category,label,slots,shape,native]] of Object.entries(specs)){
    const level=levels.find(([,set])=>set.has(op))?.[0]??null;
    const constraints=[];
    if(native&&compares(op))constraints.push("numeric comparison only");
    if(["assign","call"].includes(op))constraints.push("numeric value only");
    if(["effectBy","soundFx"].includes(op))constraints.push("pitch only, no pan");
    if(["define","defineSimple","defineBool","call","callSimple","callBool"].includes(op))
      constraints.push("unique matching definition on same actor, no recursive cycles");
    if(["saveSlot","saved"].includes(op))constraints.push("shared slots, unsigned 16-bit values");
    if(op==="auxButton")constraints.push("optional D9 input");
    opcodes[op]={category,label,level,classroom:!!level&&op!=="pi",
      kind:shape==="hat"?"event":shape?"reporter":"statement",output:shape&&shape!=="hat"?shape:null,
      flexible:flexible(op),args:slots.map((slot,i)=>argument(op,slot,i)),native,constraints};
  }
  return {version,profile,buttons,spriteIds,cartridgeVersions:[1,2],wholeMath,
    hardware:{target:"Seeed XIAO RP2040",maxVariables:16,maxCallDepth:8,maxObjectBytes:2048,
      maxStaticRamBytes:limits.ram,maxPayloadBytes:limits.flash,unsupported:["maps","custom sheets"],
      check:"Require makeCompiler()(decode(project), true) with no loose stacks. Firmware size and physical wiring require separate checks."},
    opcodes};
}

export function languageJSON({opcodes,...header}){
  const rows=Object.entries(opcodes).map(([op,row])=>"    "+JSON.stringify(op)+": "+JSON.stringify(row));
  return JSON.stringify(header,null,2).slice(0,-2)+',\n  "opcodes": {\n'+rows.join(",\n")+"\n  }\n}\n";
}
export function exampleIndex(examples){
  return examples.map(({id,request,description,difficulty,categories,tags,requiredOpcodes,hardware,languageVersion,initialProject})=>({
    id,path:"examples/"+id+".json",request,description,difficulty,categories,tags,requiredOpcodes,
    hardware,languageVersion,task:initialProject?"edit":"create",
    search:[id,request,description,...categories,...tags,...requiredOpcodes].join(" ").toLowerCase()
  }));
}
