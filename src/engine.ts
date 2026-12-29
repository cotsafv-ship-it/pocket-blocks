import { artLibrary, event, finite, walk, spriteIds, compares, scenes, type Button, type Game, type Instruction } from "./model.ts";

export const costumes=[...Object.keys(artLibrary),"Pilot art","Star art"];
const body=(id:string,index:number)=>({id,tile:"off",draggable:false,x:60,y:28,vx:0,vy:0,visible:index===0,angle:90,rotation:"don't rotate",
  costume:6+index,size:100,layer:index===0?1:index===1?0:index,fx:new Map<string,number>(),bubble:"",think:false});
type Actor=ReturnType<typeof body>;
// Tiled artwork is one solid strip, including its partially visible end tile.
function extent(a:Actor) {
  const half=a.size*0.04;
  return {
    left:a.tile==="left"?0:a.x+4-half, right:a.tile==="right"?128:a.x+4+half,
    top:a.tile==="top"?0:a.y+4-half, bottom:a.tile==="bottom"?64:a.y+4+half
  };
}
type Value=number|string|boolean;
type Context={actor:Actor;input:Value;depth:number};
type Job={actor:Actor;code:Instruction[];run:Generator<void>};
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
  sprites:Actor[];
  pilot:Actor; star:Actor; clones:Actor[]=[];
  private wardrobe:string[];
  private owners=new Map<Instruction[],Actor>();
  private byId=new Map<string,Actor>();
  private exits=new Map<Actor,Set<string>>();
  private contactsAtStep=new Map<Actor,Set<Actor>>();
  led="off"; counter=0; score=0; lives=3; over=false; hud=false; scoreOnly=false; scene:typeof scenes[number]="Plain"; frame=0;
  sound=""; volume=100; pitch=0; pan=0; audio:Cue[]=[];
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
  private budget=1500;
  private stopped=false;
  private active?:Job;
  senseColour=false;
  constructor(game:Game,inputs?:{username:string;loudness:number}) {
    this.sprites=game.art.map((_,i)=>body(spriteIds[i],i));
    [this.pilot,this.star]=this.sprites;
    for(const sprite of this.sprites)this.byId.set(sprite.id,sprite);
    this.wardrobe=[...Object.keys(artLibrary),...this.sprites.map((s,i)=>(game.names?.[i]??s.id)+" art")];
    for(const stack of game.stacks)this.owners.set(stack.code,this.byId.get(stack.actor??"Pilot")!);
    if(inputs){this.username=inputs.username;this.loudness=inputs.loudness;}
    for(const s of game.stacks) walk(s.code,([op])=>{if(op==="colour"||op==="colours")this.senseColour=true;});
    this.handlers=game.stacks.map(s=>s.code).filter(c=>event(c[0][0]));
    this.dispatch("start");
    this.bounds();
  }
  private roll(n:number) {
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
    return (this.seed>>>8)%n;
  }
  private bounds() {
    for(const a of [...this.sprites,...this.clones]) {
      a.x=clip(finite(a.x),120); a.y=clip(finite(a.y),56);
    }
  }
  private key(name:string) {return name==="any"?this.keyboard.size>0:this.keyboard.has(name);}
  private list(name:string) {
    if(!this.lists.has(name))this.lists.set(name,[]);
    return this.lists.get(name)!;
  }
  private target(name:string) {return this.byId.get(name)??this.mouse;}
  private destination(name:string) {
    return name==="random position"?{x:this.roll(121),y:this.roll(57)}:this.target(name);
  }
  get timer() {return finite((this.frame-this.timerStart)/30);}
  inspect(line:Instruction,actorId="Pilot") {
    const seed=this.seed;
    try {return this.value(line,{actor:this.byId.get(actorId)??this.pilot,input:"",depth:0});}
    finally {this.seed=seed;}
  }
  // Values are evaluated left to right. Only arithmetic is rounded to float32.
  value(v:unknown,c:Context={actor:this.pilot,input:"",depth:0}):number|string|boolean {
    if(!Array.isArray(v))return typeof v==="number"?finite(v):typeof v==="string"?v:false;
    const [op,a,b]=v as Instruction, p=c.actor;
    const num=(x:unknown)=>finite(Number(this.value(x,c)));
    const str=(x:unknown)=>text(this.value(x,c));
    const item=(index:number)=>Math.round(index)-1;
    if(compares(op)){
      const diff=compareValues(this.value(a,c),this.value(b,c));
      return op==="gt"?diff>0:op==="lt"?diff<0:op==="gte"?diff>=0:op==="lte"?diff<=0:op==="ne"?diff!==0:diff===0;
    }
    switch(op){
      case "truth":return a==="true";
      case "text":return str(a);
      case "pressed":return this.keys.has(a);
      case "read":return a==="Pilot x"?this.pilot.x:a==="Pilot y"?this.pilot.y:a==="score"?this.score:a==="lives"?this.lives:this.counter;
      case "variable":return this.vars.get(a)??0;
      case "number":return num(a);
      case "x":return p.x; case "y":return p.y; case "direction":return p.angle;
      case "size":return p.size; case "volume":return this.volume;
      case "timer":return this.timer; case "loud":return this.loudness;
      case "key":return this.key(a);
      case "mouse":return this.mouse.down;case "mx":return this.mouse.x;case "my":return this.mouse.y;
      case "distance":return finite(Math.hypot(p.x-this.target(a).x,p.y-this.target(a).y));
      case "touching":return a==="edge"?p.x<=0||p.x>=120||p.y<=0||p.y>=56:
        a==="mouse-pointer"?this.onMouse(p):[...this.sprites,...this.clones].some(t=>t.id===a&&this.overlap(p,t));
      case "colour":return this.touchColours(p,null,str(a));
      case "colours":return this.touchColours(p,str(a),str(b));
      case "answer":return this.answer; case "user":return this.username;
      case "days":return (Date.now()-Date.UTC(2000,0,1))/86400000;
      case "current":{const d=new Date();return ({year:d.getFullYear(),month:d.getMonth()+1,date:d.getDate(),
        "day of week":d.getDay()+1,hour:d.getHours(),minute:d.getMinutes(),second:d.getSeconds()} as Record<string,number>)[a];}
      case "attribute":{const t=this.byId.get(b)!;
        return ({"x position":t.x,"y position":t.y,direction:t.angle,"costume name":this.wardrobe[t.costume],
          "costume number":t.costume+1,size:t.size,volume:this.volume} as Record<string,string|number>)[a];}
      case "costumeInfo":return a==="name"?this.wardrobe[p.costume]:p.costume+1;
      case "backdrop":return a==="name"?this.scene:scenes.indexOf(this.scene)+1;
      case "argument":return c.input;
      case "argumentBool":return truth(c.input);
      case "inputNumber":return finite(Number(c.input));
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
      case "pi":return finite(Math.PI);
      case "round":return Math.round(num(a));
      case "math":{
        const x=num(b);
        switch(a) {
          case "abs":return Math.abs(x); case "floor":return Math.floor(x);case "ceiling":return Math.ceil(x);
          case "sqrt":return finite(Math.sqrt(x));case "sin":return finite(Math.sin(x*deg));case "cos":return finite(Math.cos(x*deg));
          case "tan":return Math.abs(x%180)===90?0:finite(Math.tan(x*deg));
          case "asin":return finite(Math.asin(x)/deg);case "acos":return finite(Math.acos(x)/deg);case "atan":return finite(Math.atan(x)/deg);
          case "ln":return finite(Math.log(x));case "log":return finite(Math.log10(x));
          case "e ^":return finite(Math.exp(x));case "10 ^":return finite(10**x);
          case "truncate":return Math.trunc(x);case "sign":return Math.sign(x);
        }
      }
    }
    const x=num(a),y=num(b);
    switch(op){
      case "plus":return finite(x+y);case "minus":return finite(x-y);
      case "times":return finite(x*y);case "divide":return finite(x/y);
      case "mod":return y?finite(x%y && Math.sign(x)!==Math.sign(y)?x%y+y:x%y):0;
      case "min":return Math.min(x,y);case "max":return Math.max(x,y);case "pow":return finite(x**y);
      case "random":{const low=Math.min(x,y),high=Math.max(x,y);
        return Number.isInteger(x)&&Number.isInteger(y)?finite(low+this.roll(high-low+1)):
          finite(low+this.roll(16777216)/16777216*(high-low));}
      default:throw Error("Unknown reporter "+op);
    }
  }
  private listIndex(value:Value,length:number,insert=false) {
    const last=length+(insert?1:0);
    if(value==="last")return last-1;
    if(value==="random"||value==="any")return last?this.roll(last):-1;
    return Math.floor(finite(Number(value)))-1;
  }
  private findItem(name:string,needle:string) {
    return this.list(name).findIndex(v=>compareValues(v,needle)===0);
  }
  private overlap(p:Actor,t:Actor) {
    if(p===t||!p.visible||!t.visible)return false;
    const a=extent(p),b=extent(t);
    return a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
  }
  private onMouse(p:Actor) {
    const {left,right,top,bottom}=extent(p);
    return this.mouse.x>=left&&this.mouse.x<right&&this.mouse.y>=top&&this.mouse.y<bottom;
  }
  underPointer() {
    return [...this.sprites,...this.clones].filter(a=>a.visible&&this.onMouse(a)).sort((a,b)=>b.layer-a.layer)[0];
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
    if(j.run.next().done)this.jobs.delete(j);
    this.active=prev;
  }
  private dispatch(phase:string,name="",clone:Actor|undefined=undefined,depth=0) {
    const started:Job[]=[];
    if(depth>8)return started;
    // New clones wait for the next event. Deleting a clone cancels its jobs.
    const copies=clone||phase==="start"||phase==="contacts"?[]:this.clones.slice();
    const clicked=phase==="step"&&this.mouse.click?this.underPointer():undefined;
    for(const code of this.handlers){
      if(this.over||this.stopped||this.budget<=0||this.jobs.size>=64)break;
      const owner=this.owners.get(code)!;
      const recipients=clone?[clone]:[owner,...copies];
      for(const actor of recipients){
        if(actor.id!==owner.id || (actor!==owner&&!this.clones.includes(actor)))continue;
        if(this.over||this.stopped||this.budget<=0||this.jobs.size>=64)return started;
        const value=(x:unknown)=>this.value(x,{actor,input:"",depth});
        const [op,a,b]=code[0];
        let match=op===phase;
        if(phase==="contacts"){
          const source=this.byId.get(a??(op==="hit"?"Pilot":"Star"));
          if(!source)continue;
          const hits=this.contactsAtStep.get(source)!;
          // A catch has priority over a simultaneous exit in legacy games.
          match=op==="hit" && hits.has(this.byId.get(b??"Star")!) ||
            op==="miss" && (code[0][3]==="always"||!hits.size) && this.exits.get(source)!.has(b??"bottom");
        }
        if(phase==="step") {
          match=op==="tick" || op==="every" && this.frame%clip(Math.round(finite(Number(value(a)))),900,1)===0 ||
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
        if(!match || ((phase==="receive"||phase==="sceneEvent")&&a!==name))continue;
        if([...this.jobs].some(j=>j.code===code&&j.actor===actor))continue;
        const j={code,actor,run:this.script(code.slice(1),{actor,input:"",depth})};
        started.push(j);this.jobs.add(j);this.resume(j);
      }
    }
    return started;
  }
  private *script(code:Instruction[],ctx:Context):Generator<void> {
    const p=ctx.actor;
    const num=(x:unknown)=>finite(Number(this.value(x,ctx)));
    const str=(x:unknown)=>text(this.value(x,ctx));
    const frames=(x:unknown)=>clip(Math.round(num(x)*30),108000,1);
    const dest=(name:string)=>name===p.id?p:this.byId.get(name)!;
    const delta=(a:Button,b:Button)=>Number(this.keys.has(a))-Number(this.keys.has(b));
    for(const [op,a,b,d] of code){
      if(this.over||this.stopped||!this.active||!this.jobs.has(this.active))return;
      if(--this.budget<=0)yield;
      switch(op){
        case "if":case "branch":yield* this.script(truth(this.value(a,ctx))?b:d??[],ctx);break;
        case "repeat":{const n=clip(Math.round(num(a)),16,1);for(let i=0;i<n&&!this.over;i++)yield* this.script(b,ctx);break;}
        case "forever":case "until":
          while(!this.over && (op==="forever"||!truth(this.value(a,ctx)))){
            yield* this.script(op==="forever"?a:b,ctx);yield;
          }break;
        case "waitUntil":while(!truth(this.value(a,ctx)))yield;break;
        case "wait":for(let n=frames(a);n>0;n--)yield;break;
        case "stop":
          if(a==="all"){this.jobs.clear();this.stopped=true;return;}
          if(a==="this script"){this.jobs.delete(this.active);return;}
          for(const j of this.jobs)if(j!==this.active&&j.actor===p)this.jobs.delete(j);
          break;
        case "call":case "callBool":case "callSimple":{
          const type={call:"define",callBool:"defineBool",callSimple:"defineSimple"}[op];
          const fn=this.handlers.find(s=>s[0][0]===type&&s[0][1]===a&&this.owners.get(s)?.id===p.id);
          if(fn&&ctx.depth<8)yield* this.script(fn.slice(1),{actor:p,input:op==='callSimple'?'':op==='callBool'?truth(this.value(b,ctx)):this.value(b,ctx),depth:ctx.depth+1});
          break;
        }
        case "broadcast":case "sendWait":{
          const jobs=this.dispatch("receive",str(a),undefined,ctx.depth+1);
          if(op==="sendWait")while(jobs.some(j=>this.jobs.has(j)))yield;
          break;
        }
        case "clone":if(this.clones.length<16){
          const src=a==="myself"?p:dest(a);
          const child={...src,fx:new Map(src.fx)};
          this.clones.push(child);this.dispatch("cloneStart","",child,ctx.depth+1);
        }break;
        case "removeClone":if(this.clones.includes(p)){
          this.clones.splice(this.clones.indexOf(p),1);
          this.edges.delete(p);
          for(const j of this.jobs)if(j.actor===p)this.jobs.delete(j);
          return;
        }break;
        case "set":this.counter=num(a);break;
        case "add":this.counter=finite(this.counter+num(a));break;
        case "assign":this.vars.set(a,this.value(b,ctx));break;
        case "increment":this.vars.set(a,finite(finite(Number(this.vars.get(a)))+num(b)));break;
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
        case "place":Object.assign(dest(a),{x:clip(num(b),120),y:clip(num(d),56),visible:true});break;
        case "move":dest(a).x=finite(dest(a).x+num(b));dest(a).y=finite(dest(a).y+num(d));break;
        case "drift":dest(a).vx=clip(num(b),8,-8);dest(a).vy=clip(num(d),8,-8);break;
        case "scatter":Object.assign(dest(a),{visible:true,x:this.roll(121),y:b==="top"?(this.hud?10:0):this.roll(57)});break;
        case "steer":{const speed=clip(num(b),8,1);
          if(a!=="↑ ↓")p.x=finite(p.x+delta("Right","Left")*speed);
          if(a!=="← →")p.y=finite(p.y+delta("Down","Up")*speed);break;}
        case "steps":{const distance=num(a);
          p.x=finite(p.x+Math.sin(p.angle*deg)*distance);p.y=finite(p.y-Math.cos(p.angle*deg)*distance);break;}
        case "right":case "left":p.angle=finite(angle(p.angle+(op==="right"?1:-1)*num(a)));break;
        case "point":p.angle=finite(angle(num(a)));break;
        case "towards":{const target=this.target(a);p.angle=finite(Math.atan2(target.x-p.x,p.y-target.y)/deg);break;}
        case "go":{const {x,y}=this.destination(a);p.x=x;p.y=y;break;}
        case "goXY":p.x=num(a);p.y=num(b);break;
        case "glide":case "glideXY":{
          const n=frames(a),fromX=p.x,fromY=p.y;
          const {x,y}=op==="glide"?this.destination(b):{x:num(b),y:num(d)};
          for(let i=1;i<=n;i++){yield;p.x=finite(fromX+(x-fromX)*i/n);p.y=finite(fromY+(y-fromY)*i/n);}
          break;
        }
        case "rotation":p.rotation=a;break;
        case "changex":p.x=finite(p.x+num(a));break;case "changey":p.y=finite(p.y+num(a));break;
        case "setx":p.x=num(a);break;case "sety":p.y=num(a);break;
        case "bounce":
          if(p.x<=0||p.x>=120){p.vx=-p.vx;p.angle=-p.angle;}
          if(p.y<=0||p.y>=56){p.vy=-p.vy;p.angle=angle(180-p.angle);}break;
        case "scene":case "sceneWait":case "nextScene":{
          this.scene=op==="nextScene"?scenes[(scenes.indexOf(this.scene)+1)%scenes.length]:a;
          const jobs=this.dispatch("sceneEvent",this.scene,undefined,ctx.depth+1);
          if(op==="sceneWait")while(jobs.some(j=>this.jobs.has(j)))yield;
          break;
        }
        case "tile":dest(a).tile=b;break;
        case "show":dest(b).visible=a==="show";break;
        case "reveal":case "hide":p.visible=op==="reveal";break;
        case "say":case "think":case "sayFor":case "thinkFor":
          p.bubble=str(a);p.think=op.startsWith("think");
          if(op.endsWith("For")){for(let n=frames(b);n>0;n--)yield;p.bubble="";}break;
        case "costume":p.costume=a==="my art"?6+this.sprites.indexOf(this.byId.get(p.id)!):costumes.indexOf(a);break;
        case "nextCostume":p.costume=(p.costume+1)%this.wardrobe.length;break;
        case "grow":case "sizeTo":p.size=clip((op==="grow"?p.size:0)+num(a),500,10);break;
        case "effect":case "changeEffect":p.fx.set(a,clip((op==="effect"?0:p.fx.get(a)??0)+num(b),1000,-1000));break;
        case "clearEffects":p.fx.clear();break;
        case "layer":p.layer=(a==="front"?Math.max:Math.min)(...[...this.sprites,...this.clones].map(a=>a.layer))+(a==="front"?1:-1);break;
        case "layers":p.layer+=Math.round(num(b))*(a==="forward"?1:-1);break;
        case "drag":p.draggable=a==="draggable";break;
        case "ask":while(this.question!==null)yield;this.question=str(a);while(this.question!==null)yield;break;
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
        case "silence":this.sound="";this.audio=[{stop:true,hz:0,duration:0,volume:0,pan:0,shape:"sine"}];break;
        case "beep":case "tone":case "soundWait":{
          const hz=clip(Math.round((op==="beep"?num(a):note[a])*2**(this.pitch/120)),8000,100);
          const duration=op==="beep"?clip(num(b),5,0.01):0.1;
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
    this.frame++;this.keys=keys;this.budget=1500;this.sound="";this.audio=[];
    for(const job of [...this.jobs])this.resume(job);
    this.dispatch("step");
    this.previous=new Set(keys);this.previousKeys=new Set(this.keyboard);this.mouse.click=false;
    if(this.over||this.stopped)return;
    for(const a of [...this.sprites,...this.clones]){
      a.x=finite(a.x+a.vx);a.y=finite(a.y+a.vy);
      const edges=new Set<string>();
      if(a.visible){
        if(a.x<0)edges.add("left");
        if(a.x>120)edges.add("right");
        if(a.y<0)edges.add("top");
        if(a.y>56)edges.add("bottom");
        if(edges.size)edges.add("any");
      }
      if(!this.clones.includes(a))this.exits.set(a,edges);
    }
    this.bounds();
    for(const a of this.sprites)
      this.contactsAtStep.set(a,new Set(this.sprites.filter(b=>this.overlap(a,b))));
    this.dispatch("contacts");
    this.bounds();
  }
}
