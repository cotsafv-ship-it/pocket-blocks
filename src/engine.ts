import {World} from "./world.ts";
import {Graphics} from "./graphics.ts";
import {dynamics,integrate,overlap,supports,type Pairs} from "./physics.ts";
import {spriteLimits,extent} from "./geometry.ts";
export {spriteLimits,extent} from "./geometry.ts";
import {advance,sheetFor,type Sheet,type Box} from "./assets.ts";
import {layers} from "./sprites.ts";
import { saveSlots,wholeNumber,component,frequency,profile, artLibrary, event, finite, walk, idsOf, compares, scenes, type Button, type Game, type Instruction } from "./model.ts";

export const costumes=[...Object.keys(artLibrary),"Pilot art","Star art"];
const body=(id:string,index:number,sheet:Sheet)=>({id,sheet,worldW:128,worldH:64,motion:dynamics(),flickerUntil:0,width:sheet.width,height:sheet.height,box:sheet.box as Box|undefined,
  clip:sheet.clips.find(c=>c.id===sheet.initial)??sheet.clips[0],frameIndex:0,elapsed:0,playing:!!sheet.initial,finished:false,custom:true,tile:"off",draggable:false,x:60,y:28,vx:0,vy:0,visible:id==="Pilot",angle:90,rotation:"don't rotate",
  locals:new Map<string,Value>(),artIndex:6+index,costume:6+index,size:100,layer:index===0?1:index===1?0:index,fx:new Map<string,number>(),bubble:"",think:false});
export type Actor=ReturnType<typeof body>;
function selectFrame(a:Actor,clip=a.clip,index=0,playing=false){
  Object.assign(a,{costume:a.artIndex,clip,frameIndex:index,elapsed:0,playing,finished:false,custom:true,
    width:a.sheet.width,height:a.sheet.height,box:a.sheet.box});
}
type Value=number|string|boolean;
type Context={actor:Actor;input:Value;depth:number;args?:Value[];temps?:Map<string,Value>;
  loop?:Map<string,Value>;signal?:"break"|"continue"|"return";command?:boolean};
type Job={actor:Actor;code:Instruction[];run:Generator<void>;waiting?:Job[]};
export type Cue={hz:number;duration:number;volume:number;pan:number;shape:OscillatorType;stop?:boolean};
const clip=(v:number,max:number,min=0)=>Math.max(min,Math.min(max,v));
const text=(v:unknown)=>String(v).slice(0,256);
const truth=(v:Value)=>typeof v==="string"?!!v&&v!=="0"&&v.toLowerCase()!=="false":Boolean(v);
function compareValues(a:Value,b:Value) {
  const numeric=(v:Value)=>String(v).trim()!=="" && Number.isFinite(Number(v));
  if(numeric(a)&&numeric(b))return Number(a)-Number(b);
  const x=String(a).toLowerCase(),y=String(b).toLowerCase();
  return x<y?-1:x>y?1:0;
}
const deg=Math.PI/180;
const angle=(n:number)=>((n%360+540)%360)-180;
const note:Record<string,number>={ping:880,bloop:220,chirp:600,pop:330,buzz:110,sweep:700};

export class Machine {
  world:World;
  graphics=new Graphics();
  sprites:Actor[];
  pilot:Actor; star:Actor; clones:Actor[]=[];
  private wardrobe:string[];
  executed=new Set<Instruction>();
  events:string[]=[];
  private owners=new Map<Instruction[],Actor>();
  private byId=new Map<string,Actor>();
  private exits=new Map<Actor,Set<string>>();
  private contactsAtStep:Pairs=new Map();
  private previousContacts:Pairs=new Map();
  private contactGroups?:Map<Actor,string>;
  led="off"; counter=0; score=0; lives=3; over=false; hud=false; scoreOnly=false; scene:typeof scenes[number]="Plain"; frame=0;
  saved=new Uint16Array(8);
  dirty=false;
  auxButton=false;
  tempo=120;
  private sequence?:{steps:string;loop:boolean;index:number;time:number};
  private quietAt=0;
  private emitNote(midi:number,duration:number){
    const hz=clip(440*2**((midi-69)/12+this.pitch/120),8000,20);
    if(this.audio.length<32)this.audio.push({hz,duration,volume:this.volume,pan:this.pan,shape:"square"});
    this.quietAt=Math.max(this.quietAt,this.frame+Math.ceil(duration*30));
  }
  private playStep(){
    const seq=this.sequence;
    if(!seq||seq.time>this.frame)return;
    if(seq.index===seq.steps.length){
      if(!seq.loop){this.sequence=undefined;return;}
      seq.index=0;
    }
    const step=seq.steps[seq.index++];
    seq.time+=900/this.tempo;
    if(step!==".")this.emitNote(60+step.charCodeAt(0)-65,Math.max(1,Math.ceil(seq.time)-this.frame)/30);
    else this.quietAt=Math.max(this.quietAt,Math.ceil(seq.time));
  }
  sound=""; volume=100; pitch=0; pan=0; audio:Cue[]=[];
  constants=new Map<string,number>();
  private functionBudget=1500;
  vars=new Map<string,Value>(); lists=new Map<string,string[]>(); monitors=new Set<string>();
  mouse={x:0,y:0,down:false,click:false};
  keyboard=new Set<string>(); previousKeys=new Set<string>();
  loudness=0; answer=""; question:string|null=null; username="Student";
  private timerStart=0;
  private seed=17;
  private keys=new Set<Button>(); private previous=new Set<Button>();
  private handlers:Instruction[][];
  private jobs=new Set<Job>();
  private edges=new Map<Actor,Set<Instruction[]>>();
  private budget:number=profile.frameWork;
  private stopped=false;
  private active?:Job;
  private asking?:Job;
  readonly warnings=new Set<string>();
  private cancel(job:Job){
    this.jobs.delete(job);
    if(this.asking===job){this.asking=undefined;this.question=null;}
  }
  private *join(jobs:Job[]):Generator<void>{
    const current=this.active!;
    const reaches=(job:Job,seen:Set<Job>):boolean=>{
      if(job===current)return true;
      if(seen.has(job)||!this.jobs.has(job))return false;
      seen.add(job);
      return job.waiting?.some(child=>reaches(child,seen))??false;
    };
    current.waiting=jobs.filter(job=>!reaches(job,new Set()));
    while(current.waiting.some(job=>this.jobs.has(job)))yield;
    current.waiting=undefined;
  }
  senseColour=false;
  readonly whole:boolean;
  private readonly scalar:(n:number)=>number;
  constructor(game:Game,inputs?:{username:string;loudness:number;saved?:number[];auxButton?:boolean}) {
    this.world=new World(game.maps);
    this.whole=!!game.whole;
    this.scalar=this.whole?wholeNumber:finite;
    const order=layers(game);
    this.sprites=idsOf(game).map((id,i)=>({...body(id,i,sheetFor(game,id,i)),layer:order.indexOf(id)}));
    this.pilot=this.sprites.find(s=>s.id==="Pilot")??this.sprites[0];
    this.star=this.sprites.find(s=>s.id==="Star")??this.sprites[0];
    for(const sprite of this.sprites)this.byId.set(sprite.id,sprite);
    this.wardrobe=[...Object.keys(artLibrary),...this.sprites.map((s,i)=>(game.names?.[i]??s.id)+" art")];
    for(const stack of game.stacks)this.owners.set(stack.code,this.byId.get(stack.actor??"Pilot")!);
    if(inputs?.saved)this.saved.set(inputs.saved.slice(0,8));
    this.auxButton=!!inputs?.auxButton;
    if(inputs){this.username=inputs.username;this.loudness=inputs.loudness;}
    for(const s of game.stacks) walk(s.code,([op])=>{if(op==="colour"||op==="colours")this.senseColour=true;});
    this.handlers=game.stacks.map(s=>s.code).filter(c=>event(c[0][0]));
    if(game.maps){
      this.world.scene=game.maps.levels[0].id;
      this.world.load(this.world.scene,this.sprites);
    }
    this.dispatch("start");
    if(this.world.scene)this.dispatch("levelStart",String(this.world.scene));
    for(const {actor,...values} of game.starts??[]){
      const sprite=this.byId.get(actor)!;
      Object.assign(sprite,values);
      sprite.vx=this.scalar(sprite.vx);sprite.vy=this.scalar(sprite.vy);sprite.angle=this.scalar(sprite.angle);
    }
    this.bounds();
    const actors=[...this.sprites,...this.clones];
    for(const a of actors)supports(a,actors,undefined,this.world);
    this.world.update(this.graphics);
  }
  image(a:Actor){
    if(a.custom)return a.clip.frames[a.frameIndex].rows;
    if(a.costume<6)return Object.values(artLibrary)[a.costume];
    return this.sprites[a.costume-6].sheet.clips[0].frames[0].rows;
  }
  private costumeName(a:Actor){
    return a.custom&&a.sheet.clips.some(c=>c.frames.length>1||c.name!=="Idle"||c.frames[0].name!=="First")
      ?a.clip.frames[a.frameIndex].name:this.wardrobe[a.costume];
  }
  private costumeNumber(a:Actor){
    return a.custom&&a.clip.frames.length>1?a.frameIndex+1:a.costume+1;
  }
  private legacy(a:Actor,n:number){
    const sheet=this.sprites[n-6]?.sheet;
    Object.assign(a,{costume:n,custom:false,playing:false,finished:false,width:sheet?.width??8,height:sheet?.height??8,box:sheet?.box});
  }
  private roll(n:number) {
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
    return (this.seed>>>8)%n;
  }
  private bounds() {
    for(const a of [...this.sprites,...this.clones]) {
      const {min,minY,maxX,maxY}=spriteLimits(a);
      a.x=clip(this.scalar(a.x),maxX,min); a.y=clip(this.scalar(a.y),maxY,minY);
    }
  }
  private key(name:string) {return name==="any"?this.keyboard.size>0:this.keyboard.has(name);}
  private list(name:string) {
    if(!this.lists.has(name))this.lists.set(name,[]);
    return this.lists.get(name)!;
  }
  private target(name:string) {return this.byId.get(name)??this.mouse;}
  private randomPosition(a:Actor,top=false){
    const {min,minY,maxX,maxY}=spriteLimits(a);
    const x=min+this.roll(maxX-min+1);
    const y=top?Math.min(maxY,minY+(this.hud?10:0)):minY+this.roll(maxY-minY+1);
    return {x,y};
  }
  private destination(a:Actor,name:string) {
    return name==="random position"?this.randomPosition(a):this.target(name);
  }
  get timer() {return this.scalar((this.frame-this.timerStart)/30);}
  inspect(line:Instruction,actorId="Pilot") {
    const seed=this.seed,budget=this.functionBudget;this.functionBudget=1500;
    try {return this.value(line,{actor:this.byId.get(actorId)??this.pilot,input:"",depth:0});}
    finally {this.seed=seed;this.functionBudget=budget;}
  }
  // Synchronous reporters can only touch their own call frame. They cannot
  // yield, alter the scheduler or run an unbounded script during inspection.
  private result(kind:string,name:string,args:Value[],parent:Context):Value {
    const fallback=kind==="condition"?false:0;
    const fn=this.handlers.find(code=>code[0][0]==="function3"&&code[0][1]===kind&&code[0][2]===name&&this.owners.get(code)?.id===parent.actor.id);
    if(!fn){this.warnings.add("Define "+name+" as a "+kind+" function on this sprite.");return fallback;}
    if(parent.depth>=8||--this.functionBudget<0){
      this.warnings.add("Function limit reached. Check recursive calls or use fewer repeats.");return fallback;
    }
    const ctx:Context={actor:parent.actor,input:args[0],args,temps:new Map(),depth:parent.depth+1};
    const read=(v:unknown)=>this.value(v,ctx);
    const run=(lines:Instruction[]):Value|undefined=>{
      for(const [op,a,b,d] of lines){
        if(--this.functionBudget<0){this.warnings.add("Too much function work this frame. Try fewer calls.");return fallback;}
        if(op==="giveBack"&&kind==="number")return this.scalar(Number(read(a)));
        if(op==="giveTruth"&&kind==="condition")return truth(read(a));
        if(op==="letTemp")ctx.temps!.set(a,read(b));
        else if(op==="if"||op==="branch"){
          const v=run(truth(read(a))?b:d??[]);if(v!==undefined)return v;
        }else if(op==="repeat"){
          const n=clip(Math.round(Number(read(a))),16,1);
          for(let i=0;i<n;i++){const v=run(b);if(v!==undefined)return v;}
        }else{
          this.warnings.add(name+" needs temporary values, If, Repeat and a matching Return. Put actions outside the function.");
          return fallback;
        }
      }
    };
    const result=run(fn.slice(1));
    if(result===undefined)this.warnings.add("Add a return to every path in "+name+".");
    return result??fallback;
  }
  // Apply integer semantics at every reporter, including nested operands.
  value(v:unknown,c:Context={actor:this.pilot,input:"",depth:0}):number|string|boolean {
    const result=this.evaluate(v,c);
    return this.whole&&typeof result==="number"?wholeNumber(result):result;
  }
  private evaluate(v:unknown,c:Context):Value {
    if(!Array.isArray(v))return typeof v==="number"?this.scalar(v):typeof v==="string"?v:false;
    const [op,a,b]=v as Instruction, p=c.actor;
    const num=(x:unknown)=>this.scalar(Number(this.value(x,c)));
    const str=(x:unknown)=>text(this.value(x,c));
    const item=(index:number)=>Math.round(index)-1;
    if(compares(op)){
      const diff=compareValues(this.value(a,c),this.value(b,c));
      return op==="gt"?diff>0:op==="lt"?diff<0:op==="gte"?diff>=0:op==="lte"?diff<=0:op==="ne"?diff!==0:diff===0;
    }
    switch(op){
      case "result3":case "test3":return this.result(op==="result3"?"number":"condition",a,v.slice(2).map(x=>this.value(x,c)),c);
      case "parameter":return c.args?.["ABC".indexOf(a)]??0;
      case "temp":return c.temps?.get(a)??0;
      case "constant":return this.constants.get(a)??0;
      case "loopValue":return c.loop?.get(a)??0;
      case "tileAt":return this.world.cell(Math.floor(num(b)),Math.floor(num(v[3])),a==="base"?0:1);
      case "tileKind":return this.world.type(Math.floor(num(a)),Math.floor(num(b)));
      case "onTile":return this.world.touches(p,a);
      case "gridUnit":return a==="pixel to tile"?Math.floor(num(b)/8):num(b)*8;
      case "viewport":return a==="x"?this.graphics.cameraX:this.graphics.cameraY;
      case "screenPos":return a==="x"?p.x-this.graphics.cameraX:p.y-this.graphics.cameraY;
      case "levelNo":return this.world.scene;
      case "scenePaused":return this.world.paused;
      case "sceneValue":return this.world.values.get(a)??0;
      case "saved":return this.saved[saveSlots.indexOf(a)];
      case "auxButton":return this.auxButton;
      case "pixelAt":return this.graphics.read(this.graphics.x(num(a)),this.graphics.y(num(b)));
      case "truth":return a==="true";
      case "text":return str(a);
      case "pressed":return this.keys.has(a);
      case "read":return a==="Pilot x"?this.pilot.x:a==="Pilot y"?this.pilot.y:a==="score"?this.score:a==="lives"?this.lives:this.counter;
      case "local":return p.locals.get(a)??0;
      case "vx":return p.vx;
      case "vy":return p.vy;
      case "grounded":return p.motion.grounded;
      case "blocked":return a==="left"?p.motion.left:a==="right"?p.motion.right:a==="floor"?p.motion.grounded:p.motion.ceiling;
      case "touchingGroup":return this.touching(p,str(a),true);
      case "countGroup":{
        const name=str(a);
        return [...this.sprites,...this.clones].filter(t=>t.visible&&t.motion.group===name).length;
      }
      case "variable":return this.vars.get(a)??0;
      case "number":return num(a);
      case "x":return p.x; case "y":return p.y; case "direction":return p.angle;
      case "size":return p.size; case "volume":return this.volume;case "tempo":return this.tempo;
      case "timer":return this.timer; case "loud":return this.loudness;
      case "key":return this.key(a);
      case "mouse":return this.mouse.down;case "mx":return this.mouse.x;case "my":return this.mouse.y;
      case "distance":return this.scalar(Math.hypot(p.x-this.target(a).x,p.y-this.target(a).y));
      case "touching":{
        const box=extent(p);
        return a==="edge"?box.left<=0||box.right>=p.worldW||box.top<=0||box.bottom>=p.worldH:
        a==="mouse-pointer"?this.onMouse(p):this.touching(p,a);
      }
      case "colour":return this.touchColours(p,null,str(a));
      case "colours":return this.touchColours(p,str(a),str(b));
      case "answer":return this.answer; case "user":return this.username;
      case "days":return (Date.now()-Date.UTC(2000,0,1))/86400000;
      case "current":{const d=new Date();return ({year:d.getFullYear(),month:d.getMonth()+1,date:d.getDate(),
        "day of week":d.getDay()+1,hour:d.getHours(),minute:d.getMinutes(),second:d.getSeconds()} as Record<string,number>)[a];}
      case "attribute":{const t=this.byId.get(b)!;
        return ({"x position":t.x,"y position":t.y,direction:t.angle,"costume name":this.costumeName(t),
          "costume number":this.costumeNumber(t),size:t.size,volume:this.volume} as Record<string,string|number>)[a];}
      case "costumeInfo":return a==="name"?this.costumeName(p):this.costumeNumber(p);
      case "frameIndex":return p.frameIndex+1;
      case "animationDone":return p.finished;
      case "backdrop":return a==="name"?this.scene:scenes.indexOf(this.scene)+1;
      case "argument":return c.input;
      case "argumentBool":return truth(c.input);
      case "inputNumber":return this.scalar(Number(c.input));
      case "toNumber":return num(a);
      case "sameText":return str(a).toLowerCase()===str(b).toLowerCase();
      case "stageInfo":return a==="volume"?this.volume:a==="backdrop name"?this.scene:scenes.indexOf(this.scene)+1;
      case "list":return text(this.list(a).join(" "));
      case "item":{const l=this.list(b);return l[this.listIndex(this.value(a,c),l.length)]??"";}
      case "index":return this.findItem(b,str(a))+1;
      case "count":return this.list(a).length;
      case "includes":return this.findItem(a,str(b))>=0;
      case "join":return text(str(a)+str(b));
      case "letter":return [...str(b)][item(num(a))]??"";
      case "length":return [...str(a)].length;
      case "contains":return str(a).toLowerCase().includes(str(b).toLowerCase());
      case "and":return truth(this.value(a,c))&&truth(this.value(b,c));
      case "or":return truth(this.value(a,c))||truth(this.value(b,c));
      case "not":return !truth(this.value(a,c));
      case "compare":{if(!v[3])return false;const x=num(v[3]),y=num(b);return a==="="?x===y:a===">"?x>y:x<y;}
      case "pi":return this.scalar(Math.PI);
      case "round":return Math.round(num(a));
      case "math":{
        const x=num(b);
        switch(a) {
          case "abs":return Math.abs(x); case "floor":return Math.floor(x);case "ceiling":return Math.ceil(x);
          case "sqrt":return this.scalar(Math.sqrt(x));case "sin":return this.scalar(Math.sin(x*deg));case "cos":return this.scalar(Math.cos(x*deg));
          case "tan":return Math.abs(x%180)===90?0:this.scalar(Math.tan(x*deg));
          case "asin":return this.scalar(Math.asin(x)/deg);case "acos":return this.scalar(Math.acos(x)/deg);case "atan":return this.scalar(Math.atan(x)/deg);
          case "ln":return this.scalar(Math.log(x));case "log":return this.scalar(Math.log10(x));
          case "e ^":return this.scalar(Math.exp(x));case "10 ^":return this.scalar(10**x);
          case "truncate":return Math.trunc(x);case "sign":return Math.sign(x);
        }
      }
    }
    const x=num(a),y=num(b);
    switch(op){
      case "plus":return this.scalar(x+y);case "minus":return this.scalar(x-y);
      case "times":return this.scalar(x*y);case "divide":return this.scalar(x/y);
      case "mod":return y?this.scalar(x%y && Math.sign(x)!==Math.sign(y)?x%y+y:x%y):0;
      case "min":return Math.min(x,y);case "max":return Math.max(x,y);case "pow":return this.whole&&Math.abs(x**y)===Infinity&&x!==0?Math.sign(x**y)*1e9:this.scalar(x**y);
      case "random":{const low=Math.min(x,y),high=Math.max(x,y);
        return Number.isInteger(x)&&Number.isInteger(y)?this.scalar(low+this.roll(high-low+1)):
          this.scalar(low+this.roll(16777216)/16777216*(high-low));}
      default:throw Error("Unknown reporter "+op);
    }
  }
  private listIndex(value:Value,length:number,insert=false) {
    const last=length+(insert?1:0);
    if(value==="last")return last-1;
    if(value==="random"||value==="any")return last?this.roll(last):-1;
    return Math.floor(this.scalar(Number(value)))-1;
  }
  private findItem(name:string,needle:string) {
    return this.list(name).findIndex(v=>compareValues(v,needle)===0);
  }
  private touching(p:Actor,name:string,group=false){
    // Read the same snapshot as the contact hats, even after an earlier
    // handler moves a sprite, changes a group or deletes a clone.
    if(this.contactGroups){
      for(const t of this.contactsAtStep.get(p)??[]){
        if((group?this.contactGroups.get(t):t.id)===name)return true;
      }
      return false;
    }
    return [...this.sprites,...this.clones].some(t=>
      (group?t.motion.group:t.id)===name&&overlap(p,t,a=>this.image(a)));
  }
  private onMouse(p:Actor) {
    const {left,right,top,bottom}=extent(p);
    return this.mouse.x>=left&&this.mouse.x<right&&this.mouse.y>=top&&this.mouse.y<bottom;
  }
  drawOrder(editing=false){
    return [...this.sprites,...(editing?[]:this.clones)].sort((a,b)=>a.layer-b.layer);
  }
  underPointer(editing=false) {
    return this.drawOrder(editing).reverse().find(a=>a.visible&&this.onMouse(editing?{...a,box:undefined}:a));
  }
  // Packed colour samples for the previous frame, populated by the renderer.
  contacts=new Map<Actor,Set<string>>();
  private touchColours(p:Actor,own:string|null,other:string) {
    const samples=this.contacts.get(p);
    return !!samples && [...samples].some(pair=>pair.endsWith("/"+other.toLowerCase())&&(!own||pair.startsWith(own.toLowerCase()+"/")));
  }
  private resume(j:Job) {
    if(this.over||this.stopped||!this.jobs.has(j)||this.budget<=0)return;
    const prev=this.active;this.active=j;
    try {if(j.run.next().done)this.cancel(j);}
    finally {this.active=prev;}
  }
  // A hat on either participant runs once per touching instance. A script
  // on an unrelated sprite observes the pair once, in its own context.
  private contactMatch(head:Instruction,actor:Actor,owner:Actor){
    const [op,first,second,priority]=head;
    if(op!=="hit"&&op!=="miss"&&op!=="enter"&&op!=="leave")return false;
    const local=owner.id===first||(op!=="miss"&&owner.id===second);
    if(!local&&actor!==owner)return false;
    const matched=(pairs:Pairs)=>{
      for(const [body,hits] of pairs){
        if(local?body!==actor:body.id!==first)continue;
        if(op==="miss"){
          if((priority==="always"||!hits.size)&&this.exits.get(body)?.has(second))return true;
        }else{
          const other=body.id===first?second:first;
          for(const hit of hits)if(hit.id===other)return true;
        }
      }
      return false;
    };
    const now=matched(this.contactsAtStep);
    return op==="enter"?now&&!matched(this.previousContacts):
      op==="leave"?!now&&matched(this.previousContacts):now;
  }
  private dispatch(phase:string,name="",clone:Actor|undefined=undefined,depth=0) {
    const started:Job[]=[];
    if(depth>8){this.warnings.add("Events called each other more than eight times. Check your broadcasts.");return started;}
    // New clones wait for the next event. Deleting a clone cancels its jobs.
    const copies=clone||phase==="start"?[]:this.clones.slice();
    const clicked=phase==="step"&&this.mouse.click?this.underPointer():undefined;
    for(const code of this.handlers){
      if(this.over||this.stopped)break;
      const owner=this.owners.get(code)!;
      const recipients=clone?[clone]:[owner,...copies];
      for(const actor of recipients){
        if(actor.id!==owner.id || (actor!==owner&&!this.clones.includes(actor)))continue;
        if(this.over||this.stopped)return started;
        const value=(x:unknown)=>this.value(x,{actor,input:"",depth});
        const [op,a,b]=code[0];
        let match=op===phase;
        if(phase==="contacts")match=this.contactMatch(code[0],actor,owner);
        if(phase==="step") {
          match=op==="tick" || op==="every" && this.frame%clip(Math.round(this.scalar(Number(value(a)))),900,1)===0 ||
            op==="held"&&this.keys.has(a) || op==="press"&&this.keys.has(a)&&!this.previous.has(a) ||
            op==="keyEvent"&&this.key(a)&&!(a==="any"?this.previousKeys.size:this.previousKeys.has(a)) ||
            this.mouse.click && (op==="click"&&clicked===actor || op==="stageClick"&&!clicked);
          if(op==="above"){
            const high=(a==="timer"?this.timer:this.loudness)>Number(value(b));
            const edges=this.edges.get(actor)??new Set<Instruction[]>();
            this.edges.set(actor,edges);
            match=high&&!edges.has(code);
            if(high)edges.add(code);else edges.delete(code);
          }
        }
        if(phase==="pausedInput")match=op==="press"&&this.keys.has(a)&&!this.previous.has(a);
        if((phase==="levelStart"||phase==="levelEnd")&&match)match=Number(value(a))===Number(name);
        if(!match || ((phase==="receive"||phase==="sceneEvent")&&a!==name))continue;
        const busy=[...this.jobs].find(j=>j.code===code&&j.actor===actor);
        if(busy){started.push(busy);continue;}
        if(this.jobs.size>=64){
          this.warnings.add("64 scripts are active. Stop a loop or delete unused clones.");
          continue;
        }
        const j={code,actor,run:this.script(code.slice(1),{actor,input:"",depth})};
        this.executed.add(code[0]);
        this.events.push(this.frame+" · "+actor.id+" · "+op);
        if(this.events.length>32)this.events.shift();
        started.push(j);this.jobs.add(j);this.resume(j);
      }
    }
    return started;
  }
  private *script(code:Instruction[],ctx:Context):Generator<void> {
    const p=ctx.actor;
    const num=(x:unknown)=>this.scalar(Number(this.value(x,ctx)));
    const str=(x:unknown)=>text(this.value(x,ctx));
    const frames=(x:unknown)=>clip(Math.round(num(x)*30),108000,1);
    const dest=(name:string)=>name===p.id?p:this.byId.get(name)!;
    const shift=(t:Actor,dx:number,dy:number)=>{
      const x=this.scalar(t.x+dx),y=this.scalar(t.y+dy);
      t.motion.travelX+=x-t.x;t.motion.travelY+=y-t.y;
      t.x=x;t.y=y;
    }
    const delta=(a:Button,b:Button)=>Number(this.keys.has(a))-Number(this.keys.has(b));
    const w=this.world,g=this.graphics, X=(n:unknown)=>g.x(num(n)),Y=(n:unknown)=>g.y(num(n)),N=(n:unknown)=>Math.round(num(n));
    for(const line of code){
      const [op,a,b,d,e,f,h]=line;
      if(ctx.signal||this.over||this.stopped||!this.active||!this.jobs.has(this.active))return;
      if(--this.budget<=0){
        this.warnings.add("A long script continued on the next frame. Try fewer repeats.");
        yield;
      }
      this.executed.add(line);
      switch(op){
        case "loadMap":
          if(!w.load(N(a),[...this.sprites,...this.clones]))this.warnings.add("Open Worlds and add that map number first.");
          else w.camera(g,0,0);
          break;
        case "writeTile":{
          const x=Math.floor(num(b)),y=Math.floor(num(d)),id=N(e);
          if(!w.map||x<0||x>=w.map.w||y<0||y>=w.map.h||id<0||id>w.library!.tiles.length)
            this.warnings.add("Choose a tile and a cell inside the current map. Rows and columns start at 0.");
          else w.cell(x,y,a==="base"?0:1,id);
          break;
        }
        case "toTile":p.x=N(a)*8;p.y=N(b)*8;p.motion.travelX=p.motion.travelY=0;break;
        case "camera":case "panBy":
          w.follow=undefined;w.camera(g,num(a)+(op==="panBy"?g.cameraX:0),num(b)+(op==="panBy"?g.cameraY:0));break;
        case "tracking":w.follow=dest(a);w.smoothing=clip(N(b),60,1);break;
        case "sceneSet":w.values.set(a,num(b));break;
        case "pauseLevel":w.paused=a==="pause";break;
        case "checkpoint":
          if(!w.map||a==="restore"&&!w.mark)this.warnings.add("Load a map and save a checkpoint before restoring.");
          else if(a==="save")w.save(this.sprites,g);
          else w.pending={id:w.mark!.scene,effect:"cut",restore:true};
          break;
        case "switchLevel":case "resetLevel":{
          const id=op==="resetLevel"?w.scene:N(a);
          if(!w.library?.levels.some(m=>m.id===id))this.warnings.add("Open Worlds and create the target scene first.");
          else w.pending={id,effect:b??"cut"};
          break;
        }
        case "pen":g.ink=a;break;
        case "plane":g.layer=a==="front"?g.front:g.back;break;
        case "space":g.world=a==="world";break;
        case "erase":
          if(a==="display"){g.front.fill(0);g.back.fill(2);g.particles=[];}
          else g.layer.fill(0);
          break;
        case "dot":g.point(X(a),Y(b));break;
        case "segment":g.line(X(a),Y(b),X(d),Y(e));break;
        case "rectangle":g.rect(X(b),Y(d),N(e),N(f),a==="filled");break;
        case "circle":g.circle(X(b),Y(d),N(e),a==="filled");break;
        case "triangle":{
          const x=X(a),y=Y(b),u=X(d),v=Y(e),i=X(f),j=Y(h);
          g.line(x,y,u,v,true);g.line(u,v,i,j,true);g.line(i,j,x,y,true);break;
        }
        case "stamp":{const t=dest(a);g.bitmap(X(b),Y(d),this.image(t),t.width);break;}
        case "printText":case "printNumber":{
          const value=op==="printText"?str(a):String(num(a));g.print(X(b),Y(d),value);break;
        }
        case "meter":g.bar(a==="health",num(b),num(d),X(e),Y(f),N(h));break;
        case "dither":g.shading=a;break;
        case "screenFx":g.effect=a;g.remaining=g.duration=clip(N(b),900,1);break;
        case "sparks":g.burst(N(a),X(b),Y(d));break;
        case "flicker":p.flickerUntil=this.frame+clip(N(a),900);break;
        case "freeze":
          if(this.constants.has(a))this.warnings.add("Constant "+a+" already has a value. Use a variable to change it.");
          else this.constants.set(a,num(b));
          break;
        case "letTemp":(ctx.temps??=new Map()).set(a,this.value(b,ctx));break;
        case "finishCall":
          if(ctx.command)ctx.signal="return";else this.warnings.add("Use Leave inside a custom command.");
          break;
        case "giveBack":case "giveTruth":this.warnings.add("Use Return inside a number or condition function.");break;
        case "loopExit":
          if(ctx.loop)ctx.signal=a;else this.warnings.add("Use Break or Continue inside a loop.");
          break;
        case "if":case "branch":yield* this.script(truth(this.value(a,ctx))?b:d??[],ctx);break;
        case "repeat":case "whileTrue":case "forever":case "until":case "rangeLoop":case "eachItem":{
          const outer=ctx.loop;ctx.loop=new Map(outer);
          const range=op==="rangeLoop",list=op==="eachItem"?this.list(b).slice():undefined;
          const start=range?num(b):0,end=range?num(d):0,step=range?num(e):1;
          const count=range?(step?Math.floor((end-start)/step)+1:0):list?list.length:
            op==="repeat"?clip(Math.round(num(a)),16,1):Infinity;
          if(!step)this.warnings.add("For needs a step above or below zero.");
          const body=range?f:list?d:op==="forever"?a:b;
          for(let i=0;i<count&&!this.over&&!this.stopped&&this.active&&this.jobs.has(this.active);i++){
            if(op==="until"&&truth(this.value(a,ctx))||op==="whileTrue"&&!truth(this.value(a,ctx)))break;
            if(range||list)ctx.loop.set(a,list?list[i]:this.scalar(start+i*step));
            if(range&&--this.budget<=0)yield;
            yield* this.script(body,ctx);
            const signal=ctx.signal as Context["signal"];
            if(signal==="return")return;
            ctx.signal=undefined;if(signal==="break")break;
            if(op==="forever"||op==="until"||op==="whileTrue")yield;
          }
          ctx.loop=outer;
          break;
        }
        case "waitUntil":while(!truth(this.value(a,ctx)))yield;break;
        case "wait":for(let n=frames(a);n>0;n--)yield;break;
        case "stop":
          if(a==="all"){for(const job of this.jobs)this.cancel(job);this.stopped=true;return;}
          if(a==="this script"){this.cancel(this.active);return;}
          for(const j of this.jobs)if(j!==this.active&&j.actor===p)this.cancel(j);
          break;
        case "call":case "callBool":case "callSimple":{
          const type={call:"define",callBool:"defineBool",callSimple:"defineSimple"}[op];
          const fn=this.handlers.find(s=>s[0][0]===type&&s[0][1]===a&&this.owners.get(s)?.id===p.id);
          if(!fn)this.warnings.add("Define the missing custom block on this sprite.");
          else if(ctx.depth>=8)this.warnings.add("A custom block called too many other blocks. Check for recursion.");
          else yield* this.script(fn.slice(1),{actor:p,command:true,input:op==='callSimple'?'':op==='callBool'?truth(this.value(b,ctx)):this.value(b,ctx),depth:ctx.depth+1});
          break;
        }
        case "broadcast":case "sendWait":{
          const jobs=this.dispatch("receive",str(a),undefined,ctx.depth+1);
          if(op==="sendWait")yield* this.join(jobs);
          break;
        }
        case "clone":case "shoot":if(this.clones.length>=16)this.warnings.add("16 clones are on screen. Delete one before creating another.");else{
          const src=a==="myself"?p:dest(a);
          const child={...src,fx:new Map(src.fx),locals:new Map(src.locals),motion:{...src.motion,travelX:0,travelY:0}};
          if(op==="shoot"){
            Object.assign(child,{x:p.x,y:p.y,visible:true,vx:clip(num(b),32,-32),vy:clip(num(d),32,-32)});
            child.motion.mode="automatic";child.motion.limit=32;
          }
          this.clones.push(child);this.dispatch("cloneStart","",child,ctx.depth+1);
        }break;
        case "removeClone":if(this.clones.includes(p)){
          if(this.world.follow===p)this.world.follow=undefined;
          this.clones.splice(this.clones.indexOf(p),1);
          this.edges.delete(p);
          for(const j of this.jobs)if(j.actor===p)this.cancel(j);
          return;
        }break;
        case "set":this.counter=num(a);break;
        case "add":this.counter=this.scalar(this.counter+num(a));break;
        case "setLocal":p.locals.set(a,this.value(b,ctx));break;
        case "changeLocal":p.locals.set(a,this.scalar(this.scalar(Number(p.locals.get(a)))+num(b)));break;
        case "assign":this.vars.set(a,this.value(b,ctx));break;
        case "increment":this.vars.set(a,this.scalar(this.scalar(Number(this.vars.get(a)))+num(b)));break;
        case "showVar":case "showList":this.monitors.add((op==="showVar"?"v":"l")+a);break;
        case "hideVar":case "hideList":this.monitors.delete((op==="hideVar"?"v":"l")+a);break;
        case "append":if(this.list(b).length<128)this.list(b).push(str(a));break;
        case "clear":this.list(a).length=0;break;
        case "delete":{
          const l=this.list(b),v=this.value(a,ctx),i=this.listIndex(v,l.length);
          if(v==="all")l.length=0;else if(i>=0)l.splice(i,1);
          break;
        }
        case "insert":{const v=str(a),l=this.list(d),i=this.listIndex(this.value(b,ctx),l.length,true);if(i>=0&&i<=l.length&&l.length<128)l.splice(i,0,v);break;}
        case "replace":{const l=this.list(b),i=this.listIndex(this.value(a,ctx),l.length);if(i>=0&&i<l.length)l[i]=str(d);break;}
        case "led":this.led=a;break;
        case "place":{
          const t=dest(a),{min,minY,maxX,maxY}=spriteLimits(t);
          t.motion.travelX=t.motion.travelY=0;
          Object.assign(t,{x:clip(num(b),maxX,min),y:clip(num(d),maxY,minY),visible:true});break;
        }
        case "move":{
          const t=dest(a),dx=num(b),dy=num(d);
          shift(t,dx,dy);break;
        }
        case "physics":p.motion.mode=a;break;
        case "surface":p.motion.surface=a;break;
        case "accel":p.motion.ax=num(a);p.motion.ay=num(b);break;
        case "gravity":p.motion.gravity=num(a);break;
        case "friction":p.motion.friction=clip(num(a),100)/100;break;
        case "maxSpeed":p.motion.limit=clip(num(a),32);break;
        case "speedX":p.vx=clip(num(a),32,-32);break;
        case "speedY":p.vy=clip(num(a),32,-32);break;
        case "jump":if(p.motion.grounded){p.vy=-clip(num(a),32);p.motion.grounded=false;}break;
        case "edgeMode":p.motion.edge=a;break;
        case "rebound":p.motion.rebound=clip(num(a),100)/100;break;
        case "collisionLayer":p.motion.layer=1<<(clip(Math.round(num(a)),8,1)-1);
          p.motion.mask=clip(Math.round(num(b)),255);break;
        case "pixelTest":p.motion.pixels=a==="pixels";break;
        case "group":p.motion.group=str(a);break;
        case "follow":{
          const t=dest(a),x=t.x-p.x,y=t.y-p.y,r=Math.hypot(x,y),amount=Math.min(r,clip(num(b),32));
          // Keep a speed-one chase moving on the integer grid, in either direction.
          const velocity=(delta:number)=>{
            if(!r||!amount)return 0;
            if(this.whole&&amount===1)return 2*Math.abs(delta)>=r?Math.sign(delta):0;
            return this.scalar(amount*delta/r);
          };
          p.vx=velocity(x);p.vy=velocity(y);break;
        }
        case "drift":dest(a).vx=clip(num(b),8,-8);dest(a).vy=clip(num(d),8,-8);break;
        case "scatter":{
          const t=dest(a);
          t.motion.travelX=t.motion.travelY=0;
          Object.assign(t,{visible:true,...this.randomPosition(t,b==="top")});break;
        }
        case "steer":{const speed=clip(num(b),8,1);
          shift(p,a==="↑ ↓"?0:delta("Right","Left")*speed,a==="← →"?0:delta("Down","Up")*speed);break;}
        case "steps":{const distance=num(a);
          if(this.whole)shift(p,component(p.angle,distance),-component(p.angle+90,distance));
          else shift(p,Math.sin(p.angle*deg)*distance,-Math.cos(p.angle*deg)*distance);
          break;}
        case "right":case "left":p.angle=this.scalar(angle(p.angle+(op==="right"?1:-1)*num(a)));break;
        case "point":p.angle=this.scalar(angle(num(a)));break;
        case "towards":{const target=this.target(a);p.angle=this.scalar(Math.atan2(target.x-p.x,p.y-target.y)/deg);break;}
        case "go":{const {x,y}=this.destination(p,a);p.motion.travelX=p.motion.travelY=0;p.x=x;p.y=y;break;}
        case "goXY":{const x=num(a),y=num(b);p.motion.travelX=p.motion.travelY=0;p.x=x;p.y=y;break;}
        case "glide":case "glideXY":{
          const n=frames(a),fromX=p.x,fromY=p.y;
          const {x,y}=op==="glide"?this.destination(p,b):{x:num(b),y:num(d)};
          for(let i=1;i<=n;i++){yield;p.motion.travelX=p.motion.travelY=0;p.x=this.scalar(fromX+(x-fromX)*i/n);p.y=this.scalar(fromY+(y-fromY)*i/n);}
          break;
        }
        case "rotation":p.rotation=a;break;
        case "changex":shift(p,num(a),0);break;case "changey":shift(p,0,num(a));break;
        case "setx":p.motion.travelX=0;p.x=num(a);break;case "sety":p.motion.travelY=0;p.y=num(a);break;
        case "bounce":{
          const {min,minY,maxX,maxY}=spriteLimits(p);
          if(p.x<=min||p.x>=maxX){p.vx=-p.vx;p.angle=-p.angle;}
          if(p.y<=minY||p.y>=maxY){p.vy=-p.vy;p.angle=angle(180-p.angle);}break;
        }
        case "scene":case "sceneWait":case "nextScene":{
          this.scene=op==="nextScene"?scenes[(scenes.indexOf(this.scene)+1)%scenes.length]:a;
          const jobs=this.dispatch("sceneEvent",this.scene,undefined,ctx.depth+1);
          if(op==="sceneWait")yield* this.join(jobs);
          break;
        }
        case "tile":dest(a).tile=b;break;
        case "show":dest(b).visible=a==="show";break;
        case "reveal":case "hide":p.visible=op==="reveal";break;
        case "say":case "think":case "sayFor":case "thinkFor":
          p.bubble=str(a);p.think=op.startsWith("think");
          if(op.endsWith("For")){for(let n=frames(b);n>0;n--)yield;p.bubble="";}break;
        case "animate":selectFrame(p,p.sheet.clips.find(c=>c.id===a)!,0,true);break;
        case "playback":
          if(a==="stop")selectFrame(p);
          else if(a==="pause")p.playing=false;
          else if(!p.finished){if(!p.custom)selectFrame(p);p.playing=true;}
          break;
        case "wearFrame":{
          const clip=p.sheet.clips.find(c=>c.frames.some(f=>f.id===a))!;
          selectFrame(p,clip,clip.frames.findIndex(f=>f.id===a));break;
        }
        case "frameTo":selectFrame(p,p.clip,clip(Math.round(num(a))-1,p.clip.frames.length-1));break;
        case "costume":
          if(a==="my art")selectFrame(p,p.sheet.clips[0]);
          else this.legacy(p,a.endsWith(" art")?6+this.sprites.indexOf(this.byId.get(a.slice(0,-4))!):costumes.indexOf(a));
          break;
        case "nextCostume":
          if(p.custom&&p.clip.frames.length>1)selectFrame(p,p.clip,(p.frameIndex+1)%p.clip.frames.length);
          else this.legacy(p,(p.costume+1)%this.wardrobe.length);
          break;
        case "grow":case "sizeTo":p.size=clip((op==="grow"?p.size:0)+num(a),500,10);break;
        case "effect":case "changeEffect":p.fx.set(a,clip((op==="effect"?0:p.fx.get(a)??0)+num(b),1000,-1000));break;
        case "clearEffects":p.fx.clear();break;
        case "layer":p.layer=(a==="front"?Math.max:Math.min)(...[...this.sprites,...this.clones].map(a=>a.layer))+(a==="front"?1:-1);break;
        case "layers":p.layer+=Math.round(num(b))*(a==="forward"?1:-1);break;
        case "drag":p.draggable=a==="draggable";break;
        case "ask":while(this.question!==null)yield;this.asking=this.active;this.question=str(a);while(this.asking===this.active&&this.question!==null)yield;break;
        case "resetTimer":this.timerStart=this.frame;break;
        case "hud":this.hud=a!=="off";this.scoreOnly=a==="score only";break;
        case "score":this.score=clip(this.score+Math.trunc(num(a)),999);break;
        case "life":this.lives=clip(this.lives+clip(Math.trunc(num(a)),9,-9),9);this.over=!this.lives;break;
        case "end":this.over=true;return;
        case "volumeTo":case "volumeBy":this.volume=clip((op==="volumeBy"?this.volume:0)+num(a),100);break;
        case "soundFx":case "effectBy":{
          const prop=a==="pitch"?"pitch":"pan", max=prop==="pitch"?360:100;
          this[prop]=clip((op==="effectBy"?this[prop]:0)+num(b),max,-max);break;
        }
        case "resetFx":this.pitch=this.pan=0;break;
        case "saveSlot":{
          const i=saveSlots.indexOf(a),v=clip(Math.trunc(num(b)),65535);
          if(this.saved[i]!==v){this.saved[i]=v;this.dirty=true;}
          break;
        }
        case "tempoTo":this.tempo=clip(num(a),300,30);break;
        case "sequence":
          this.tempo=clip(num(b),300,30);
          this.sequence={steps:a,loop:d==="loop",index:0,time:this.frame};this.playStep();break;
        case "noteBeat":this.emitNote(clip(num(a),127),clip(num(b)*60/this.tempo,5,1/30));break;
        case "restBeat":for(let n=clip(Math.round(num(a)*1800/this.tempo),3600,1);n>0;n--)yield;break;
        case "silence":this.sequence=undefined;this.quietAt=0;this.sound="";this.audio=[{stop:true,hz:0,duration:0,volume:0,pan:0,shape:"sine"}];break;
        case "beep":case "tone":case "soundWait":{
          const base=op==="beep"?num(a):note[a];
          const hz=clip(this.whole?frequency(base,this.pitch):Math.round(base*2**(this.pitch/120)),8000,100);
          const duration=op==="beep"?clip(num(b),5,0.01):0.1;
          this.quietAt=Math.max(this.quietAt,this.frame+Math.ceil(duration*30));
          this.sound=op==="beep"?"beep":a;
          if(this.audio.length<32)this.audio.push({hz,duration,pan:this.pan,volume:this.volume,
            shape:a==="buzz"?"sawtooth":a==="pop"?"sine":a==="sweep"?"triangle":"square"});
          if(op==="soundWait")for(let n=Math.ceil(duration*30);n>0;n--)yield;
          break;
        }
        default:throw Error("Unknown action "+op);
      }
    }
  }
  step(keys:Set<Button>) {
    if(this.over||this.stopped)return;
    this.executed.clear();
    this.functionBudget=profile.frameWork;
    const w=this.world;
    if(w.pending){
      this.budget=profile.frameWork;this.keys=keys;this.previous=new Set(keys);this.audio=[];this.sound="";
      const next=w.pending;w.pending=undefined;
      this.dispatch("levelEnd",String(w.scene));
      for(const job of this.jobs)this.cancel(job);
      this.clones=[];this.edges.clear();this.contactsAtStep.clear();this.previousContacts.clear();
      w.scene=next.id;w.values.clear();w.paused=false;w.follow=undefined;
      w.load(next.id,this.sprites,next.restore);
      this.graphics=new Graphics();
      this.graphics.effect=next.effect;
      if(next.effect!=="cut")this.graphics.duration=this.graphics.remaining=9;
      if(next.restore&&w.mark){
        w.follow=this.sprites.find(a=>a.id===w.mark?.follow);w.smoothing=w.mark.smoothing;
        w.camera(this.graphics,w.mark.cameraX,w.mark.cameraY);
      }else this.dispatch("levelStart",String(w.scene));
      this.bounds();if(!next.restore)w.update(this.graphics);
      for(const a of this.sprites){
        a.motion.grounded=a.motion.ceiling=a.motion.left=a.motion.right=false;
        supports(a,this.sprites,undefined,w);
      }
      return;
    }
    if(w.paused){
      this.audio=[];this.sound="";
      this.keys=keys;this.budget=profile.frameWork;
      this.dispatch("pausedInput");this.previous=new Set(keys);this.mouse.click=false;return;
    }
    this.graphics.tick();
    this.frame++;this.keys=keys;this.budget=profile.frameWork;this.sound="";this.audio=[];
    const pending=[...this.jobs];
    this.playStep();
    if(this.quietAt&&this.frame>=this.quietAt&&!this.sequence){
      this.quietAt=0;this.dispatch("soundEnd");
    }
    const atStart=[...this.sprites,...this.clones];
    for(const a of atStart)a.motion.travelX=a.motion.travelY=0;
    for(const a of atStart){
      if(!a.playing||!this.sprites.includes(a)&&!this.clones.includes(a))continue;
      const next=advance(a.clip,a.frameIndex,a.elapsed);
      a.frameIndex=next.index;a.elapsed=next.elapsed;
      if(next.finished){a.playing=false;a.finished=true;this.dispatch("animationEnd","",a);}
    }
    for(const job of pending)this.resume(job);
    this.dispatch("step");
    this.previous=new Set(keys);this.previousKeys=new Set(this.keyboard);this.mouse.click=false;
    if(this.over||this.stopped)return;
    const actors=[...this.sprites,...this.clones];
    this.previousContacts=this.contactsAtStep;
    this.contactsAtStep=new Map();
    integrate(actors,this.contactsAtStep,this.exits,a=>this.image(a),w);
    this.bounds();
    for(const a of actors)supports(a,actors,this.contactsAtStep,w);
    for(let i=0;i<actors.length;i++)for(let j=i+1;j<actors.length;j++){
      const a=actors[i],b=actors[j];
      if(overlap(a,b,t=>this.image(t))){
        this.contactsAtStep.get(a)!.add(b);this.contactsAtStep.get(b)!.add(a);
      }
    }
    this.contactGroups=new Map(actors.map(a=>[a,a.motion.group]));
    try{this.dispatch("contacts");}finally{this.contactGroups=undefined;}
    this.bounds();w.update(this.graphics);
  }
}
