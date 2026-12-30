import {sheetFor} from "./assets.ts";
import {matching,category,hint,preferences,type Mode} from "./palette.ts";
import {el,icon,notice} from "./ui.ts";
import * as B from "blockly/core";
import * as en from "blockly/msg/en";
import {specs,spec,colors,event,output,profile,numeric,nameField,checks,flexible,wholeMath,spriteReference,idsOf,walk,type Game,
  type Slot,type Op,type Stack,type Instruction} from "./model.ts";
B.setLocale(en);
const ops=Object.keys(specs) as Op[];
const prefix="pocket_";
const opcode=(type:string)=>type.slice(prefix.length).replace(/^legacy_/,"") as Op;
let whole=true;
type State=B.serialization.blocks.State;
const blockIds=new WeakMap<Instruction,string>();
let mainWorkspace:B.WorkspaceSvg|undefined;
let breakpoint="";
let selectedLine:(()=>Instruction|undefined)|undefined;
export const chosen=()=>selectedLine?.();
export function isChosen(line:Instruction){
  const target=chosen();return !!target&&blockIds.get(target)===blockIds.get(line);
}
export function matchesBreakpoint(lines:Set<Instruction>){
  if(breakpoint)for(const l of lines)if(blockIds.get(l)===breakpoint)return true;
  return false;
}
const lit=new Set<B.BlockSvg>();
export function trace(lines:Set<Instruction>){
  for(const b of lit)if(!b.isDisposed())b.getSvgRoot().classList.remove("executed");
  lit.clear();
  for(const line of lines){
    const id=blockIds.get(line),b=id&&mainWorkspace?.getBlockById(id);
    if(b){b.getSvgRoot().classList.add("executed");lit.add(b);}
  }
}
let clips:string[][]=[["Idle","clip"]],frames:string[][]=[["First","frame"]];
let labels:string[]=["Pilot","Star"];
let ids:string[]=["Pilot","Star"],locals:string[]=[];
let variables:string[]=[],lists:string[]=[];
let calls:Instruction[]=[];
export function configure(game:Game,actor:string) {
  whole=!!game.whole;
  ids=idsOf(game);labels=game.names??ids;
  const sheet=sheetFor(game,actor,ids.indexOf(actor));
  clips=sheet.clips.map(c=>[c.name,c.id]);
  frames=sheet.clips.flatMap(c=>c.frames.map(f=>[c.name+" · "+f.name,f.id]));
  const local=new Set(game.locals?.find(g=>g.actor===actor)?.names);
  const vars=new Set(game.variables),items=new Set(game.lists);
  calls=[];
  for(const stack of game.stacks){
    const [op,name]=stack.code[0];
    if((stack.actor??"Pilot")===actor){
      if(op==="function3")calls.push([name==="number"?"result3":"test3",stack.code[0][2],1,2,3]);
      if(op==="define")calls.push(["call",name,1]);
      if(op==="defineSimple")calls.push(["callSimple",name]);
      if(op==="defineBool")calls.push(["callBool",name,null]);
    }
    walk(stack.code,([op,...args])=>spec(op)[2].forEach((slot,i)=>{
      if(slot==="@local"&&(stack.actor??"Pilot")===actor)local.add(args[i]);
      if(slot==="@points")vars.add(args[i]);
      if(slot==="@items")items.add(args[i]);
    }));
  }
  locals=[...local];variables=[...vars];lists=[...items];
}
function shape(op:Op,slot:Slot,index:number,legacy:boolean) {
  const name="v"+index;
  if(Array.isArray(slot)) {
    const options=slot.flatMap(v=>{
      if(v==="mouse-pointer"&&!legacy)return [];
      if(whole&&op==="math"&&!wholeMath.includes(v))return [];
      const key=spriteReference(op,v);
      if(key){
        const index=ids.indexOf(key);
        return index<0?[]:[[labels[index]+v.slice(key.length),v]];
      }
      return [[v,v]];
    });
    return {type:"field_dropdown",name,options};
  }
  if(nameField(slot)) {
    if(slot==="@clip"||slot==="@frame")return {type:"field_dropdown",name,options:slot==="@clip"?clips:frames};
    const names=slot==="@local"?locals:slot==="@points"?variables:slot==="@items"?lists:[];
    if(op==="local"||op==="variable"||op==="list")return {type:"field_label_serializable",name,text:names[0]??String(slot).slice(1)};
    if(names.length)return {type:"field_dropdown",name,options:names.map(v=>[v,v])};
    return {type:"field_input",name,text:String(slot).slice(1)};
  }
  return {type:"input_value",name,check:checks(op,slot)};
}
B.common.defineBlocksWithJsonArray([
  {type:"pb_integer",message0:"%1",args0:[{type:"field_number",name:"value",value:0,min:-1e9,max:1e9,precision:1}],
    output:"Number",colour:"#ffffff"},
  {type:"pb_float",message0:"%1",args0:[{type:"field_number",name:"value",value:0,min:-1e9,max:1e9}],
    output:"Number",colour:"#ffffff"},
  {type:"pb_text",message0:"%1",args0:[{type:"field_input",name:"value",text:""}],
    output:"String",colour:"#ffffff"},
]);
// Register pointer variants only for restoring old projects. Never offer
// their target in a new block, even when editing a legacy cartridge.
function register(op:Op,legacy=false){
  const type=prefix+(legacy?"legacy_":"")+op;
  // Populate fields when a block is constructed, including after a rename.
  B.Blocks[type]={init(this:B.Block){
    const [group,label,slots]=spec(op);
    const body=slots.indexOf("{}");
    const args=slots.slice(0,body<0?undefined:body).map((slot,i)=>shape(op,slot,i,legacy));
    const statement=(i:number)=>[{type:"input_statement",name:"v"+i}];
    this.jsonInit({
      type,message0:label.replace(/%(?!\d)/g,"%%"),args0:args,
      ...(body>=0 ? {message1:"%1",args1:statement(body)}:{}),
      ...(op==="branch"?{message2:"else",message3:"%1",args3:statement(body+1)}:{}),
      colour:colors[group], inputsInline:true,
      tooltip:whole&&op==="divide"?"Whole-number division. 7 ÷ 2 gives 3. Use mod for the remainder.":hint(op),
      ...(output(op)?{output:flexible(op)?[output(op),"Flexible"]:output(op)}:{...(event(op)?{}:{previousStatement:null}),nextStatement:null}),
      hat:event(op)?"cap":undefined,
    });
  }};
}
for(const op of ops){
  register(op);
  if(spec(op)[2].some(s=>Array.isArray(s)&&s.includes("mouse-pointer")))register(op,true);
}
function literal(slot:Slot,value?:number|string):State {
  const v=typeof slot==="object" && "value" in slot ? slot.value : slot;
  return {type:numeric(slot)&&typeof value!=="string"?(whole?"pb_integer":"pb_float"):"pb_text",fields:{value:value??v}};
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
  const legacy=spec(op)[2].some((s,i)=>Array.isArray(s)&&args[i]==="mouse-pointer");
  return {type:prefix+(legacy?"legacy_":"")+op,fields,inputs};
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
const groups=["Events","Motion","Looks","Sound","Control","Physics","Drawing","Worlds","Sensing","Variables","Operators","Lists","My Blocks","Board","Favourites","Recent"];
const icons:Record<string,string>={Events:"flag",Motion:"arrow",Physics:"loop",Drawing:"art",Worlds:"grid",Looks:"art",Sound:"volume",Control:"loop",
  Sensing:"eye",Variables:"pen",Operators:"plus",Lists:"panel","My Blocks":"blocks",Board:"chip",Favourites:"star",Recent:"clock"};
const storageKey="pocket.toolbox";
let saved:string|null=null;
try{saved=localStorage.getItem(storageKey);}catch{/* Private browsing. */}
const prefs=preferences(saved);
function savePrefs(){
  try{localStorage.setItem(storageKey,JSON.stringify(prefs));}catch{/* Use session choices. */}
}
function items(group:string,query=""){
  const allowed=matching(prefs.mode,prefs.board,query,variables).filter(op=>!whole||op!=="pi");
  if(query)return allowed;
  const list=group==="Favourites"?prefs.stars:group==="Recent"?prefs.recent:null;
  if(list)return list.filter(op=>allowed.includes(op));
  const priority:Partial<Record<string,Op[]>>={
    Events:["start","tick","press","held"],Motion:["steer","move","place"],
    Variables:["variable","score","life","hud","end","read"],Sensing:["pressed","touching"],
  };
  const order=priority[group]??[];
  const rank=(op:Op)=>order.includes(op)?order.indexOf(op):order.length;
  return allowed.filter(op=>spec(op)[0]===group).sort((a,b)=>rank(a)-rank(b));
}
function toolbox(group:string,query="") {
  const palette=items(group,query);
  const rows=palette.flatMap(op=>{
    if(op==="local"&&locals.length)return locals.map(name=>block(op,[name]));
    if(op==="variable"&&variables.length)return variables.map(name=>block(op,[name]));
    if(op==="list"&&lists.length)return lists.map(name=>block(op,[name]));
    const named=calls.filter(call=>call[0]===op).map(([type,...args])=>block(type,args));
    return [...named,block(op)];
  });
  const title=query?"Results · "+rows.length:category(group,prefs.mode);
  return {kind:"flyoutToolbox",contents:[
    {kind:"label",text:title,webClass:"section",gap:14},
    ...rows.map(state=>({kind:"block",...state,gap:15})),
    ...rows.length?[]:[{kind:"label",text:query?"Try Advanced or clear filters":group==="Recent"?"Drag a block to add it":"Select a block, then ☆",gap:14}],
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
export function mount(host: HTMLElement, onEdit: () => void, inspect:(line:Instruction)=>void, declare:(kind:"variables"|"lists"|"local",name:string)=>void) {
  const ws = B.inject(host, {
    toolbox:toolbox("Events"),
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
  mainWorkspace=ws;
  let selected:B.BlockSvg|undefined;
  selectedLine=()=>selected&&!selected.isDisposed()?instruction(selected):undefined;
  el("breakBlock").onclick=()=>{
    if(!selected||selected.isDisposed())return notice("Click a command or event block first.");
    if(selected.outputConnection)return notice("Choose a command or event, then try again.");
    breakpoint=breakpoint===selected.id?"":selected.id;
    notice(breakpoint?"Run will pause after this block’s frame.":"Breakpoint cleared.");
  };
  const star=el<HTMLButtonElement>("starBlock"),tip=el("blockTip");
  const showSelection=(b?:B.BlockSvg)=>{
    selected=b;
    star.disabled=!b;
    const op=b?opcode(b.type):undefined;
    const active=!!op&&prefs.stars.includes(op);
    star.setAttribute("aria-pressed",String(active));
    star.textContent=active?"★":"☆";
    star.title=b?(active?"Remove favourite":"Favourite this block"):"Select a block to favourite";
    tip.hidden=!b;
    if(b&&op)tip.textContent=(b.getRootBlock().data?b.getRootBlock().data+" · ":"")+hint(op);
  };
  const select=(e:PointerEvent)=>{
    const node=e.target instanceof Element?e.target.closest(".blocklyDraggable[data-id]"):null;
    const id=node?.getAttribute("data-id");
    const b=id?ws.getBlockById(id):null;
    showSelection(b&&b.type.startsWith(prefix)?b:undefined);
  };
  host.addEventListener("pointerdown",select,true);
  star.onclick=()=>{
    if(!selected||selected.isDisposed())return showSelection();
    const op=opcode(selected.type);
    prefs.stars=prefs.stars.includes(op)?prefs.stars.filter(o=>o!==op):[op,...prefs.stars];
    savePrefs();showSelection(selected);
    if(group==="Favourites")refresh();
  };
  ws.addChangeListener((e) => {
    if(e.type===B.Events.BLOCK_CREATE&&"blockId" in e&&typeof e.blockId==="string"){
      const b=ws.getBlockById(e.blockId);
      if(b?.type.startsWith(prefix)&&!b.isShadow()){
        const op=opcode(b.type);
        prefs.recent=[op,...prefs.recent.filter(o=>o!==op)].slice(0,12);
        savePrefs();showSelection(b);
      }
    }
    if(e.type===B.Events.BLOCK_DRAG && "isStart" in e && !e.isStart && "blockId" in e && typeof e.blockId==="string"){
      const block=ws.getBlockById(e.blockId);
      if(block){
        dropOnLiteral(ws,block);
        if(prefs.snap&&!block.getParent()){
          const {x,y}=block.getRelativeToSurfaceXY();
          block.moveBy(Math.round(x/20)*20-x,Math.round(y/20)*20-y);
        }
      }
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
      {if(selected?.isDisposed())showSelection();onEdit();}
  });
  const rail=document.getElementById("categories")!;
  const make=document.getElementById("makeData")!;
  const create:Record<string,string>={Variables:"Make a variable",Lists:"Make a list","My Blocks":"Make a block"};
  const search=el<HTMLInputElement>("findBlock"),mode=el<HTMLSelectElement>("levelMode"),
    board=el<HTMLInputElement>("boardOnly"),snap=el<HTMLInputElement>("snapGrid");
  let group="Events";
  mode.value=prefs.mode;board.checked=prefs.board;snap.checked=prefs.snap;
  function refresh(){
    const query=search.value.trim();
    ws.updateToolbox(toolbox(group,query));
    ws.getFlyout()?.scrollToStart();
    rail.querySelectorAll("button").forEach(btn=>btn.setAttribute("aria-pressed",String(!query&&btn.dataset.group===group)));
    el("makeLocal").hidden=!!query||group!=="Variables"||prefs.board||prefs.mode==="Starter";
    make.hidden=!!query||!create[group];
    if(!make.hidden)make.textContent=create[group];
  }
  function categories(){
    rail.replaceChildren();
    for(const g of groups){
      const list=items(g);
      if(!list.length&&g!=="Favourites"&&g!=="Recent")continue;
      const btn=document.createElement("button");
      btn.dataset.group=g;
      btn.textContent=category(g,prefs.mode);
      btn.style.setProperty("--swatch",g==="Favourites"||g==="Recent"?"#6648ee":colors[spec(list[0])[0]]);
      icon(btn,icons[g]);
      btn.title=g==="Recent"||g==="Favourites"?g:list.length+" blocks";
      btn.onclick=()=>{group=g;search.value="";refresh();};
      rail.append(btn);
    }
    if(!rail.querySelector('[data-group="'+group+'"]'))group="Events";
    refresh();
  }
  el("makeLocal").onclick=()=>{
    const name=prompt("Name a variable for this sprite only")?.trim().slice(0,48);
    if(name)declare("local",name);
  };
  make.onclick=()=>{
    const name=prompt(create[group])?.trim().slice(0,48);
    if(!name)return;
    if(group!=="My Blocks")return declare(group==="Variables"?"variables":"lists",name);
    const m=ws.getMetrics();
    B.serialization.blocks.append({...block("define",[name]),
      x:Math.round((m.viewLeft+320)/ws.scale),y:Math.round((m.viewTop+90)/ws.scale)},ws);
  };
  mode.onchange=board.onchange=()=>{
    prefs.mode=mode.value as Mode;prefs.board=board.checked;savePrefs();categories();
  };
  snap.onchange=()=>{prefs.snap=snap.checked;savePrefs();};
  search.oninput=refresh;
  window.addEventListener("keydown",e=>{
    if(e.key!=="/"||e.ctrlKey||e.metaKey||e.altKey||el("coding").hidden||document.querySelector("dialog[open]")||
      (e.target instanceof Element&&e.target.closest("input,textarea,select,[contenteditable=true]")))return;
    e.preventDefault();
    if(el("coding").classList.contains("folded"))el("palette").click();
    search.focus();search.select();
  });
  rail.onkeydown=e=>{
    if(!["ArrowDown","ArrowUp"].includes(e.key)||!(e.target instanceof HTMLButtonElement))return;
    e.preventDefault();e.stopPropagation();
    const next=e.key==="ArrowDown"?e.target.nextElementSibling:e.target.previousElementSibling;
    if(next instanceof HTMLButtonElement){next.focus();next.click();}
  };
  const menu=el<HTMLDetailsElement>("organise");
  let clipboard:Stack|undefined;
  function script(){
    if(!selected||selected.isDisposed()){notice("Click a script first, then open Tools.");return;}
    const top=selected.getRootBlock();
    return {code:readChain(top),note:top.data??undefined,x:0,y:0};
  }
  function paste(item?:Stack){
    if(!item)return notice("Select a script and copy it first.");
    let invalid=false;
    walk(item.code,([op,id])=>{
      if(op==="animate"&&!clips.some(c=>c[1]===id)||op==="wearFrame"&&!frames.some(f=>f[1]===id))invalid=true;
    });
    if(invalid)return notice("This sprite is missing a costume or animation. Duplicate the sprite to copy its artwork too.");
    const m=ws.getMetrics();
    const first=chain(item.code);
    if(!first)return;
    const existing=ws.getTopBlocks(false).map(top=>top.getRelativeToSurfaceXY());
    const x=Math.round((m.viewLeft+m.viewWidth/2)/ws.scale);
    let y=Math.round((m.viewTop+100)/ws.scale);
    while(existing.some(p=>Math.abs(p.x-x)<32&&Math.abs(p.y-y)<36))y+=60;
    const b=B.serialization.blocks.append({...first,x,y,data:item.note},ws);
    if(b instanceof B.BlockSvg)b.select();
  }
  el("copyStack").onclick=()=>{const item=script();if(item){clipboard=item;notice("Script copied. Choose Paste script in Tools.");}};
  el("duplicateStack").onclick=()=>{const item=script();if(item)paste(item);};
  el("pasteStack").onclick=()=>paste(clipboard);
  el("noteStack").onclick=()=>{
    if(!script()||!selected)return;
    const top=selected.getRootBlock(),text=prompt("Comment on this script",top.data??"");
    if(text===null)return;
    top.data=text.trim().slice(0,512);
    showSelection(selected);onEdit();
  };
  el("resetZoom").onclick=()=>{ws.setScale(scale());ws.scroll(0,0);};
  el("tidy").onclick=()=>{ws.cleanUp();center(ws);};
  menu.onclick=e=>{if(e.target instanceof HTMLButtonElement)menu.open=false;};
  document.addEventListener("pointerdown",e=>{if(e.target instanceof Node&&!menu.contains(e.target))menu.open=false;});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")menu.open=false;});
  host.addEventListener("reloadPalette",()=>{showSelection();refresh();});
  host.addEventListener("newProject",()=>{breakpoint="";clipboard=undefined;});
  categories();
  return ws;
}

function instruction(b:B.Block):Instruction {
  const op=opcode(b.type);
  const values=spec(op)[2].map((slot,j)=>{
    const key="v"+j;
    if(Array.isArray(slot)||nameField(slot)) return b.getFieldValue(key);
    const target=b.getInputTargetBlock(key);
    if(slot==="{}") return readChain(target);
    if(!target) return slot==="?"||slot==="~"?null:0;
    if(target.type==="pb_integer"||target.type==="pb_float"||target.type==="pb_text") return target.getFieldValue("value");
    return instruction(target);
  });
  const line:Instruction=[op,...values];blockIds.set(line,b.id);return line;
}
function readChain(b:B.Block|null) {
  const code:Instruction[]=[];
  for(;b;b=b.getNextBlock()) code.push(instruction(b));
  return code;
}
export function read(ws:B.WorkspaceSvg):Stack[] {
  for(const b of ws.getAllBlocks(false)){
    b.getSvgRoot().classList.toggle("loose",!b.getParent()&&b.type.startsWith(prefix)&&!event(opcode(b.type)));
    b.getSvgRoot().classList.toggle("noted",!!b.data);
  }
  return ws.getTopBlocks(true).filter(b=>!b.isShadow()).map(top=>{
    const {x,y}=top.getRelativeToSurfaceXY();
    return {x:Math.round(x),y:Math.round(y),code:readChain(top),...(top.data?{note:top.data}:{})};
  });
}
export function load(ws:B.WorkspaceSvg,stacks:Stack[]) {
  B.Events.disable();
  try {
    ws.clear();
    for(const {x,y,code,note} of stacks) {
      const first=chain(code);
      if(first){
        const root=B.serialization.blocks.append({...first,x,y,data:note},ws);
        const bound:Instruction[]=[];
        walk(readChain(root),l=>bound.push(l));
        let i=0;walk(code,l=>{const id=blockIds.get(bound[i++]);if(id)blockIds.set(l,id);});
      }
    }
    ws.clearUndo();
  } finally { B.Events.enable(); }
  el("workspace").dispatchEvent(new Event("reloadPalette"));
  ws.setScale(scale());ws.getFlyout()?.scrollToStart();ws.scroll(0,0);
}
export function center(ws: B.WorkspaceSvg) {
  ws.zoomToFit();
  ws.scrollCenter();
}
