import { saveSlots,walk,profile, stageFields, idsOf, edges, tileModes, scenes, buttons, spec, type Game, decode, event, finite, nativeInfo, type Instruction } from "./model.ts";
import { runtime,integerRuntime } from "./runtime.ts";

const rgb:Record<string,number>={off:0,red:1,green:2,yellow:3,blue:4,purple:5,cyan:6,white:7};
const hz:Record<string,number>={ping:880,bloop:220,chirp:600,pop:330,buzz:110,sweep:700};
const infix:Record<string,string>={plus:"+",minus:"-",times:"*",gt:">",lt:"<",eq:"==",gte:">=",lte:"<=",ne:"!="};
const functions:Record<string,string>={abs:"fabs",floor:"floor",ceiling:"ceil",sqrt:"sqrt",sin:"sin",cos:"cos",tan:"tan",
  asin:"asin",acos:"acos",atan:"atan",ln:"log",log:"log10","e ^":"exp",truncate:"trunc"};
function literal(value:number) {
  const x=String(finite(value));
  return /[.e]/i.test(x)?x+"f":x;
}
const signatures=new Map([["call","define"],["callSimple","defineSimple"],["callBool","defineBool"]]);
function procedures(game:Game) {
  const table=new Map<string,number>();
  const key=(owner:string,kind:string,name:string)=>JSON.stringify([owner,kind,name]);
  for(const {actor="Pilot",code} of game.stacks){
    const [op,name]=code[0];
    if(op.startsWith("define")){
      const id=key(actor,op,name);
      if(table.has(id))throw Error("Duplicate custom block: "+name);
      table.set(id,table.size);
    }
  }
  const id=(owner:string,op:string,name:string)=>{
    const n=table.get(key(owner,signatures.get(op)??op,name));
    if(n===undefined)throw Error("Define custom block "+name+" on this sprite first.");
    return n;
  };
  const definitions=game.stacks.filter(s=>s.code[0][0].startsWith("define"));
  // Generated methods may call other methods. Count the expanded work and
  // reject cycles before emitting code for the fixed-stack board.
  let work=0;
  function count(owner:string,code:Instruction[],depth:number,weight:number){
    for(const line of code){
      if(depth>8)throw Error("Simulator only · recursive custom block calls. Use a short repeat instead.");
      if((work+=weight)>profile.nativeWork)throw Error("Simulator only · oversized program. The board budget is 384 expanded operations. Reduce repeats or split work across frames.");
      const [op,a]=line;
      if(signatures.has(op)){
        const fn=definitions[id(owner,op,a)];
        count(owner,fn.code.slice(1),depth+1,weight);
      }
      spec(op)[2].forEach((slot,i)=>{
        const v=line[i+1];
        if(slot==="{}")count(owner,v,depth,weight*(op==="repeat"?(typeof a==="number"?a:16):1));
        else if(Array.isArray(v))count(owner,[v as Instruction],depth,weight);
      });
    }
  }
  for(const {actor="Pilot",code} of game.stacks)count(actor,code,0,1);
  return {id,signature:[...table.keys()],work};
}
function handler([head,...body]:Instruction[],variables:string[], owner:string, procs:ReturnType<typeof procedures>,ids:string[],whole:boolean) {
  const scalar=whole?"int32_t":"float";
  const rounded=(x:string)=>whole?x:"roundf("+x+")";
  const index=(id:string)=>ids.indexOf(id);
  const actor=(id:string)=>index(id)===0?"pilot":index(id)===1?"star":"sprite("+index(id)+")";
  const self=actor(owner);
  let phase="Frame",guard="",serial=0;
  function cpp(value:unknown):string {
    if(value===null)return "false";
    if(typeof value==="number")return whole?String(value):literal(value);
    const [op,a,b,d]=value as Instruction;
    // C++ does not prescribe operand evaluation order. Bind random draws
    // in the same order as the simulator before combining two expressions.
    const left=()=>cpp(a),right=()=>cpp(b);
    const pair=(combine:(l:string,r:string)=>string)=>{
      const l=left(),r=right();
      return l.includes("pick(")&&r.includes("pick(")
        ? "([&](){ auto first = "+l+"; auto second = "+r+"; return "+combine("first","second")+"; }())"
        : combine(l,r);
    };
    if(Object.hasOwn(infix,op)){
      const cast=whole?"int64_t":"float";
      const formula=pair((l,r)=>"("+cast+"("+l+") "+infix[op]+" "+cast+"("+r+"))");
      return ["plus","minus","times"].includes(op)?"safe("+formula+")":formula;
    }
    switch(op){
      case "auxButton":return "auxButton";
      case "saved":return "saved["+saveSlots.indexOf(a)+"]";
      case "number":return left();
      case "truth":return a==="true"?"true":"false";
      case "argument":case "inputNumber":case "argumentBool":return head[0].startsWith("define")?"arg":"0";
      case "variable":return "vars["+variables.indexOf(a)+"]";
      case "read":return ({"Pilot x":actor("Pilot")+".x","Pilot y":actor("Pilot")+".y",counter:"counter",lives:"lives",score:"score"} as Record<string,string>)[a];
      case "x":case "y":return self+"."+op;
      case "direction":return self+".heading";
      case "volume":return "volume";
      case "timer":return whole?"int32_t((frame - timerStart) / 30)":"((frame - timerStart) / 30.0f)";
      case "pi":return "3.14159265f";
      case "pressed":return "down("+buttons.indexOf(a)+")";
      case "compare":{
        if(!d)return "false";
        const left=cpp(d),r=right(),sign=a==="="?"==":a;
        return left.includes("pick(")&&r.includes("pick(")
          ? "([&](){auto lhs="+left+"; auto rhs="+r+"; return lhs "+sign+" rhs;}())"
          : "("+left+" "+sign+" "+r+")";
      }
      case "and":case "or":return "("+left()+(op==="and"?" && ":" || ")+right()+")";
      case "not":return "(!"+left()+")";
      case "round":return whole?left():"safe(floor(double("+left()+") + 0.5))";
      case "math":{
        if(whole)return (a==="abs"?"magnitude":a==="sign"?"signOf":"rootOf")+"("+right()+")";
        const x="double("+right()+")";
        if(a==="sign")return "signOf("+x+")";
        if(a==="10 ^")return "safe(pow(10.0,"+x+"))";
        if(["sin","cos","tan"].includes(a))return "trig("+["sin","cos","tan"].indexOf(a)+","+x+")";
        return "safe("+functions[a]+"("+x+")"+(["asin","acos","atan"].includes(a)?"/rad":"")+")";
      }
      case "divide":case "min":case "max":case "mod":case "pow":case "random":{
        if(whole){
          const fn={divide:"quotient",min:"lowerOf",max:"higherOf",mod:"modulo",pow:"powerOf",random:"pick"}[op];
          return pair((l,r)=>fn+"("+l+","+r+")");
        }
        const fn={divide:"quotient",min:"fmin",max:"fmax",mod:"modulo",pow:"pow",random:"pick"}[op];
        return pair((l,r)=>"safe("+fn+"(double("+l+"),double("+r+")))");
      }
      default:throw Error("Unsupported native expression "+op);
    }
  }
  function lines(code:Instruction[],space:string):string {
    return code.map(([op,a,b,d])=>{
      const x=()=>cpp(a),y=()=>cpp(b),z=()=>cpp(d);
      // Bind random arguments in input order, even on compilers that
      // evaluate the last function argument first.
      const ordered=(l:string,r:string,emit:(x:string,y:string)=>string)=>
        l.includes("pick(")&&r.includes("pick(")
          ? "{ "+scalar+" lhs = "+l+"; "+scalar+" rhs = "+r+"; "+emit("lhs","rhs")+" }"
          : emit(l,r);
      let line:string;
      switch(op){
        case "if":case "branch":
          return space+"if "+(a?.[0]==="compare"&&a[3]?x():"("+x()+")")+" {\n"+lines(b,space+"  ")+space+"}"+
            (op==="branch"?" else {\n"+lines(d,space+"  ")+space+"}":"")+"\n";
        case "repeat":{
          const n="n"+serial++;
          return space+"for (int i=0, "+n+"=int(bound("+rounded(x())+",1,16)); i<"+n+"; ++i) {\n"+
            lines(b,space+"  ")+space+"}\n";
        }
        case "call":case "callSimple":case "callBool":{
          const input=op==="callSimple"?"0":op==="callBool"?"bool("+y()+")":y();
          line="custom"+procs.id(owner,op,a)+"("+input+"); if (over) return;";break;
        }
        case "saveSlot":line="remember("+saveSlots.indexOf(a)+", "+y()+");";break;
        case "led":line="light = "+rgb[a]+"; // "+a;break;
        case "set":line="counter = "+x()+";";break;
        case "add":line="counter = safe(counter + "+x()+");";break;
        case "assign":case "increment":{
          const variable="vars["+variables.indexOf(a)+"]";
          line=variable+" = safe("+(op==="increment"?variable+" + ":"")+y()+");";break;
        }
        case "scene":line="scene = "+scenes.indexOf(a)+";";break;
        case "nextScene":line="scene = (scene+1)%"+scenes.length+";";break;
        case "tone":line=whole?"playMs("+hz[a]+", 100);":"play("+hz[a]+", 0.1f);";break;
        case "beep":line=ordered(x(),y(),(l,r)=>"play("+l+", "+r+");");break;
        case "silence":line="cue = -1;";break;
        case "effectBy":case "soundFx":line="pitch = bound("+(op==="effectBy"?"pitch + ":"")+y()+",-360,360);";break;
        case "resetFx":line="pitch = 0;";break;
        case "volumeBy":case "volumeTo":line="volume = bound("+(op==="volumeBy"?"volume + ":"")+x()+",0,100);";break;
        case "resetTimer":line="timerStart = frame;";break;
        case "reveal":case "hide":line=self+".visible = "+(op==="reveal")+";";break;
        case "show":line=actor(b)+".visible = "+(a==="show")+";";break;
        case "hud":line="hud = "+(a!=="off")+"; scoreOnly = "+(a==="score only")+";";break;
        case "tile":line=actor(a)+".tile = "+tileModes.indexOf(b)+";";break;
        case "score":line="score = int(bound(score + int("+x()+"),0,999));";break;
        case "life":line="lives = int(bound(lives + int(bound("+x()+",-9,9)),0,9)); if (!lives) { over=true; return; }";break;
        case "end":line="over = true; return;";break;
        case "scatter":line="scatter("+actor(a)+", "+(b==="top")+");";break;
        case "steer":{
          const speed="speed"+serial++;
          line="{ "+scalar+" "+speed+" = bound("+y()+",1,8); steer("+self+", "+(a==="↑ ↓"?0:speed)+", "+(a==="← →"?0:speed)+"); }";break;
        }
        case "move":case "place":case "drift":
          line=ordered(y(),z(),(l,r)=>({move:"shift",place:"place",drift:"velocity"})[op]+"("+actor(a)+", "+l+", "+r+");");break;
        case "steps":line="advance("+self+", "+x()+");";break;
        case "left":case "right":case "point":
          line=self+".heading = wrap("+(op==="point"?"":self+(op==="left"?".heading - ":".heading + "))+x()+");";break;
        case "bounce":line="bounce("+self+");";break;
        case "goXY":line="{ "+scalar+" px = "+x()+"; "+scalar+" py = "+y()+"; "+self+".x = px; "+self+".y = py; }";break;
        case "setx":case "sety":line=self+"."+op.at(-1)+" = "+x()+";";break;
        case "changex":case "changey":line="shift("+self+","+(op==="changex"?x()+",0":"0,"+x())+");";break;
        default:throw Error("Unsupported native action "+op);
      }
      return space+line+"\n";
    }).join("");
  }
  switch(head[0]){
    case "define":case "defineSimple":case "defineBool":{
      const n=procs.id(owner,head[0],head[1]);
      return {phase:"Definition",code:"  void custom"+n+"("+scalar+" arg) {\n    (void)arg;\n"+lines(body,"    ")+"  }\n"};
    }
    case "start":phase="Start";break;
    case "hit":phase="Contacts";guard="hits["+index(head[1])+"] & "+(1<<index(head[2]));break;
    case "miss":{
      const id=index(head[1]),mask=head[2]==="any"?15:1<<edges.indexOf(head[2]);
      const priority=head[3]==="unless touching"?"!hits["+id+"] && ":"";
      phase="Contacts";guard=priority+"(exits["+id+"] & "+mask+")";break;
    }
    case "every":guard="frame % "+(typeof head[1]==="number"?head[1]:"int(bound("+rounded(cpp(head[1]))+",1,900))")+" == 0";break;
    case "held":case "press":guard=(head[0]==="held"?"down":"pressed")+"("+buttons.indexOf(head[1])+")";break;
    case "tick":break;
    default:throw Error("Unsupported native event");
  }
  const code=guard?"    if ("+guard+") {\n"+lines(body,"      ")+"    }\n":lines(body,"    ");
  return {phase,code};
}
// Keep only the current project's stacks. Moving a block without changing
// its code reuses its translation, while order still follows the workspace.
export function makeCompiler() {
  let cache = new Map<string,ReturnType<typeof handler>>();
  return function compile(input: unknown, handheld = false) {
    const game = decode(input), variables=nativeInfo(game), procs=procedures(game);
    const ids=idsOf(game);
    const next = new Map<string,ReturnType<typeof handler>>();
    const groups = game.stacks.filter(s=>event(s.code[0][0])).map(({code,actor="Pilot"})=>{
      const key = JSON.stringify([game.whole,ids,variables,actor,code,procs.signature]);
      const entry = cache.get(key) ?? handler(code,variables,actor,procs,ids,!!game.whole);
      next.set(key,entry);
      return entry;
    });
    cache=next;
    // Emit only validated values and fixed field names. Keep the preview in sync.
    const pose=(game.starts??[]).map(item=>{
      const body="    sprite("+ids.findIndex(id=>id===item.actor)+").";
      return stageFields.map(k=>item[k]===undefined?"":body+(k==="angle"?"heading":k)+" = "+literal(item[k]!)+";\n").join("")+
        (item.visible===undefined?"":body+"visible = "+String(item.visible)+";\n");
    }).join("");
    const events = groups.filter(g=>g.phase==="Definition").map(g=>g.code).join("")+["Start","Frame","Contacts"].map(phase =>
      "  void on" + phase + "() {\n" +
      groups.filter(g=>g.phase===phase).map(g=>g.code).join("") + "  }\n").join("\n")+(pose?"\n  void applyPose() {\n"+pose+"  }\n":"");
    const art = game.art.map(rows=>"{" + rows.join(",") + "}").join(", ");
    let saving=false,aux=false;
    for(const stack of game.stacks)walk(stack.code,([op])=>{
      if(op==="saveSlot"||op==="saved")saving=true;
      if(op==="auxButton")aux=true;
    });
    const sketch = "// Pocket Blocks | Seeed XIAO RP2040 | Arduino-Pico\n" +
      "#include <Arduino.h>\n#include <initializer_list>\n#include <math.h>\n" +
      (handheld ? "#include <hardware/i2c.h>\n#include <hardware/gpio.h>\n" : "") +
      (saving?"#include <EEPROM.h>\n#define PB_SAVES 1\n":"")+
      (aux?"#define PB_AUX 1\nstatic_assert(D9==4, \"Check the XIAO RP2040 variant before enabling D9\");\n":"")+
      "#define PB_HANDHELD " + Number(handheld) + "\n" +
      "static const uint8_t art["+game.art.length+"][8] = {" + art + "};\n" +
      (game.whole?integerRuntime:runtime).replace("PB_COUNT",String(game.art.length))
        .replace("    pilot.visible=true;",ids.includes("Pilot")?"    sprite("+ids.indexOf("Pilot")+").visible=true;":"")
        .replace("      Body &a=sprite(i);\n      if(!a.visible)continue;",game.order?
          "      const uint8_t order[]={"+game.order.map(key=>ids.indexOf(key)).join(",")+"};\n      Body &a=sprite(order[i]);\n      if(!a.visible)continue;":
          "      Body &a=sprite(i);\n      if(!a.visible)continue;")
        .replace("art[i]",game.order?"art[order[i]]":"art[i]").replace("  // EVENTS",events)
        .replace("    onStart();",pose?"    onStart();\n    applyPose();":"    onStart();");
    return { events, sketch, saving,aux, work:procs.work, loose: game.stacks.length - groups.length };
  };
}
