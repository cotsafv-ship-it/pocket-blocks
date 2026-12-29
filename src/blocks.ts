import * as B from "blockly/core";
import * as en from "blockly/msg/en";
import {specs,spec,colors,event,output,profile,numeric,nameField,checks,flexible,spriteIds,walk,type Game,
  type Slot,type Op,type Stack,type Instruction} from "./model.ts";
B.setLocale(en);
const ops=Object.keys(specs) as Op[];
const prefix="pocket_";
type State=B.serialization.blocks.State;
let labels:string[]=["Pilot","Star"];
let variables:string[]=[],lists:string[]=[];
let calls:Instruction[]=[];
export function configure(game:Game,actor:string) {
  labels=game.names??spriteIds.slice(0,game.art.length);
  const vars=new Set(game.variables),items=new Set(game.lists);
  calls=[];
  for(const stack of game.stacks){
    const [op,name]=stack.code[0];
    if((stack.actor??"Pilot")===actor){
      if(op==="define")calls.push(["call",name,1]);
      if(op==="defineSimple")calls.push(["callSimple",name]);
      if(op==="defineBool")calls.push(["callBool",name,null]);
    }
    walk(stack.code,([op,...args])=>spec(op)[2].forEach((slot,i)=>{
      if(slot==="@points")vars.add(args[i]);
      if(slot==="@items")items.add(args[i]);
    }));
  }
  variables=[...vars];lists=[...items];
}
function shape(op:Op,slot:Slot,index:number) {
  const name="v"+index;
  if(Array.isArray(slot)) {
    const options=slot.flatMap(v=>{
      const id=spriteIds.indexOf(v);
      if(id>=0)return labels[id]?[[labels[id],v]]:[];
      if(v==="Pilot art"||v==="Star art")return [[labels[v==="Pilot art"?0:1]+" art",v]];
      if(v==="Pilot x"||v==="Pilot y")return [[labels[0]+v.slice(5),v]];
      return [[v,v]];
    });
    return {type:"field_dropdown",name,options};
  }
  if(nameField(slot)) {
    const names=slot==="@points"?variables:slot==="@items"?lists:[];
    if(op==="variable"||op==="list")return {type:"field_label_serializable",name,text:names[0]??String(slot).slice(1)};
    if(names.length)return {type:"field_dropdown",name,options:names.map(v=>[v,v])};
    return {type:"field_input",name,text:String(slot).slice(1)};
  }
  return {type:"input_value",name,check:checks(op,slot)};
}
B.common.defineBlocksWithJsonArray([
  {type:"pb_float",message0:"%1",args0:[{type:"field_number",name:"value",value:0,min:-1e9,max:1e9}],
    output:"Number",colour:"#ffffff"},
  {type:"pb_text",message0:"%1",args0:[{type:"field_input",name:"value",text:""}],
    output:"String",colour:"#ffffff"},
]);
for(const op of ops) {
  // Populate fields when a block is constructed, including after a rename.
  B.Blocks[prefix+op]={init(this:B.Block){
    const [group,label,slots,,native]=spec(op);
    const body=slots.indexOf("{}");
    const args=slots.slice(0,body<0?undefined:body).map((slot,i)=>shape(op,slot,i));
    const statement=(i:number)=>[{type:"input_statement",name:"v"+i}];
    this.jsonInit({
      type:prefix+op,message0:label.replace(/%(?!\d)/g,"%%"),args0:args,
      ...(body>=0 ? {message1:"%1",args1:statement(body)}:{}),
      ...(op==="branch"?{message2:"else",message3:"%1",args3:statement(body+1)}:{}),
      colour:colors[group], inputsInline:true,
      tooltip:(native?"XIAO + simulator":"Simulator only")+" · "+label.replace(/%\d/g,"…"),
      ...(output(op)?{output:flexible(op)?[output(op),"Flexible"]:output(op)}:{...(event(op)?{}:{previousStatement:null}),nextStatement:null}),
      hat:event(op)?"cap":undefined,
    });
  }};
}
function literal(slot:Slot,value?:number|string):State {
  const v=typeof slot==="object" && "value" in slot ? slot.value : slot;
  return {type:numeric(slot)&&typeof value!=="string"?"pb_float":"pb_text",fields:{value:value??v}};
}
function block(op:Op,args:unknown[]=[]):State {
  const inputs:Record<string,{shadow?:State;block?:State}>={},fields:Record<string,unknown>={};
  spec(op)[2].forEach((slot,j)=>{
    const key="v"+j,v=args[j];
    if(Array.isArray(slot)||nameField(slot)) {
      if(v!==undefined) fields[key]=v;
    } else if(slot==="{}") {
      const child=chain((v??[]) as Instruction[]);
      if(child) inputs[key]={block:child};
    } else {
      const shadow=slot==="?"||slot==="~"?undefined:literal(slot,Array.isArray(v)?undefined:v as number|string);
      const child=Array.isArray(v)?block(v[0],v.slice(1)):undefined;
      if(child||shadow) inputs[key]={...(child?{block:child}:{}),...(shadow?{shadow}:{})};
    }
  });
  return {type:prefix+op,fields,inputs};
}
function chain(code:Instruction[]) {
  let next:State|undefined;
  for(const [op,...args] of code.slice().reverse()) {
    const item=block(op,args);
    if(next) item.next={block:next};
    next=item;
  }
  return next;
}
const groups:Record<string,Op[]>={Start:["start","tick","steer","led","press","move","tone","set","plus","branch"]};
for(const name of ["Motion","Looks","Sound","Events","Control","Sensing","Operators","Variables","Lists","My Blocks","Game","Board"])
  groups[name]=ops.filter(op=>spec(op)[0]===name && op!=="compare");
function toolbox(group:string) {
  const named=group==="Variables"?variables.map(name=>block("variable",[name])):
    group==="Lists"?lists.map(name=>block("list",[name])):
    group==="My Blocks"?calls.map(([op,...args])=>block(op,args)):[];
  const palette=groups[group].filter(op=>!(named.length&&(op==="variable"||op==="list")));
  return {kind:"flyoutToolbox",contents:[
    {kind:"label",text:group==="Start"?"Quick start":group,webClass:"section",gap:14},
    ...named.concat(palette.map(op=>block(op))).map(state=>({kind:"block",...state,gap:15})),
  ]};
}
const theme = B.Theme.defineTheme("pocket", {
  name: "pocket",
  base: B.Themes.Zelos,
  fontStyle: { family: "Segoe UI, sans-serif", weight: "600", size: 16 },
  startHats: true,
  componentStyles: {
    workspaceBackgroundColour: "transparent",
    flyoutBackgroundColour: "#ffffff",
    flyoutOpacity: 1,
    scrollbarColour: "#949cb8",
    scrollbarOpacity: 0.45,
  },
});
// The outer socket of a nested expression is very close to its first
// operand in Zelos. Don't eject the whole expression while filling it.
// Drag the expression out explicitly to replace it.
class PocketChecker extends B.ConnectionChecker {
  override doDragChecks(...args:Parameters<B.ConnectionChecker["doDragChecks"]>) {
    if(!super.doDragChecks(...args))return false;
    for(const connection of [args[0],args[1]]){
      if(connection.type!==B.ConnectionType.INPUT_VALUE)continue;
      const existing=connection.targetBlock();
      if(existing&&!existing.isShadow()&&existing.inputList.some(i=>i.connection))return false;
    }
    return true;
  }
}
B.registry.register(B.registry.Type.CONNECTION_CHECKER,"pocket",PocketChecker);

// Zelos normally snaps by the left connection point. A long variable can
// cover a literal while its connection is still outside the snap radius.
function dropOnLiteral(ws:B.WorkspaceSvg,block:B.BlockSvg) {
  const output=block.outputConnection;
  if(!output||output.isConnected()||block.isShadow()||block.isDisposed())return;
  const box=block.getSvgRoot().getBoundingClientRect();
  const x=box.x+box.width/2,y=box.y+box.height/2;
  let best=Infinity, target:B.Connection|undefined;
  for(const literal of ws.getAllBlocks(false)){
    if(!literal.isShadow()||literal.getRootBlock()===block)continue;
    const input=literal.outputConnection?.targetConnection;
    if(!input||!ws.connectionChecker.doTypeChecks(output,input))continue;
    const r=literal.getSvgRoot().getBoundingClientRect();
    if(!r.width||Math.abs(r.y+r.height/2-y)>r.height*0.55)continue;
    if(box.right<r.left||box.left>r.right)continue;
    const distance=Math.hypot(r.x+r.width/2-x,r.y+r.height/2-y);
    if(distance<best){best=distance;target=input;}
  }
  if(target)target.connect(output);
}
function scale() {
  return innerWidth >= 1390 ? 0.73 : innerWidth >= 1250 ? 0.66 : 0.61;
}
export function mount(host: HTMLElement, onEdit: () => void, inspect:(line:Instruction)=>void, declare:(kind:"variables"|"lists",name:string)=>void) {
  const ws = B.inject(host, {
    toolbox:toolbox("Start"),
    plugins:{connectionChecker:"pocket"},
    theme,
    renderer: "zelos",
    sounds: false,
    trashcan: false,
    comments: false,
    collapse: false,
    disable: false,
    maxBlocks: profile.maxBlocks * 5, // literals are shadows, decode counts program nodes
    media: "./media/",
    zoom: {
      startScale: scale(),
      maxScale: 1.3,
      minScale: 0.38,
      scaleSpeed: 1.12,
      pinch: true,
      wheel: false,
    },
    move: { scrollbars: true, drag: true, wheel: true },
  });
  new ResizeObserver(() => B.svgResize(ws)).observe(host);
  ws.addChangeListener((e) => {
    if(e.type===B.Events.BLOCK_DRAG && "isStart" in e && !e.isStart && "blockId" in e && typeof e.blockId==="string"){
      const block=ws.getBlockById(e.blockId);
      if(block)dropOnLiteral(ws,block);
    }
    if(e.type===B.Events.CLICK && "blockId" in e && typeof e.blockId==="string"){
      const b=ws.getBlockById(e.blockId);
      if(b && !b.isShadow() && b.outputConnection && b.type.startsWith(prefix))
        inspect(instruction(b));
    }
    if (
      !e.isUiEvent &&
      e.type !== B.Events.FINISHED_LOADING &&
      !ws.isDragging()
    )
      onEdit();
  });
  const rail=document.getElementById("categories")!;
  const make=document.getElementById("makeData")!;
  const create:Record<string,string>={Variables:"Make a variable",Lists:"Make a list","My Blocks":"Make a block"};
  for(const [group,items] of Object.entries(groups)) {
    const btn=document.createElement("button");
    btn.textContent=group;
    btn.title=items.length+" blocks";
    btn.setAttribute("aria-pressed",String(group==="Start"));
    btn.style.setProperty("--swatch",group==="Start"?"#6648ee":colors[spec(items[0])[0]]);
    btn.onclick=()=>{
      rail.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));
      ws.updateToolbox(toolbox(group));
      ws.getFlyout()?.scrollToStart();
      make.hidden=!create[group];
      if(create[group]){
        const title=create[group];
        make.textContent=title;
        make.onclick=()=>{
          const name=prompt(title)?.trim().slice(0,48);
          if(!name) return;
          if(group!=="My Blocks"){
            declare(group==="Variables"?"variables":"lists",name);
            return;
          }
          const m=ws.getMetrics();
          B.serialization.blocks.append({...block("define",[name]),
            x:Math.round((m.viewLeft+320)/ws.scale),y:Math.round((m.viewTop+90)/ws.scale)},ws);
        };
      }
    };
    rail.append(btn);
  }
  return ws;
}

function instruction(b:B.Block):Instruction {
  const op=b.type.slice(prefix.length) as Op;
  const values=spec(op)[2].map((slot,j)=>{
    const key="v"+j;
    if(Array.isArray(slot)||nameField(slot)) return b.getFieldValue(key);
    const target=b.getInputTargetBlock(key);
    if(slot==="{}") return readChain(target);
    if(!target) return slot==="?"||slot==="~"?null:0;
    if(target.type==="pb_float"||target.type==="pb_text") return target.getFieldValue("value");
    return instruction(target);
  });
  return [op,...values];
}
function readChain(b:B.Block|null) {
  const code:Instruction[]=[];
  for(;b;b=b.getNextBlock()) code.push(instruction(b));
  return code;
}
export function read(ws:B.WorkspaceSvg):Stack[] {
  return ws.getTopBlocks(true).filter(b=>!b.isShadow()).map(top=>{
    const {x,y}=top.getRelativeToSurfaceXY();
    return {x:Math.round(x),y:Math.round(y),code:readChain(top)};
  });
}
export function load(ws:B.WorkspaceSvg,stacks:Stack[]) {
  B.Events.disable();
  try {
    ws.clear();
    for(const {x,y,code} of stacks) {
      const first=chain(code);
      if(first) B.serialization.blocks.append({...first,x,y},ws);
    }
    ws.clearUndo();
  } finally { B.Events.enable(); }
  document.querySelector<HTMLButtonElement>("#categories [aria-pressed=true]")?.click();
  ws.setScale(scale());ws.getFlyout()?.scrollToStart();ws.scroll(0,0);
}
export function center(ws: B.WorkspaceSvg) {
  ws.zoomToFit();
  ws.scrollCenter();
}
