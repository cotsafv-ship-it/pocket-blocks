import { spriteIds, edges, buttons, decode, event, finite, nativeInfo, type Instruction } from "./model.ts";
import { runtime } from "./runtime.ts";

const rgb:Record<string,number>={off:0,red:1,green:2,yellow:3,blue:4,purple:5,cyan:6,white:7};
const hz:Record<string,number>={ping:880,bloop:220,chirp:600,pop:330,buzz:110,sweep:700};
const infix:Record<string,string>={plus:"+",minus:"-",times:"*",gt:">",lt:"<",eq:"==",gte:">=",lte:"<=",ne:"!="};
const functions:Record<string,string>={abs:"fabs",floor:"floor",ceiling:"ceil",sqrt:"sqrt",sin:"sin",cos:"cos",tan:"tan",
  asin:"asin",acos:"acos",atan:"atan",ln:"log",log:"log10","e ^":"exp",truncate:"trunc"};
function literal(value:number) {
  const x=String(finite(value));
  return /[.e]/i.test(x)?x+"f":x;
}
function handler([head,...body]:Instruction[],variables:string[], owner:string) {
  const index=(id:string)=>(spriteIds as readonly string[]).indexOf(id);
  const actor=(id:string)=>id==="Pilot"?"pilot":id==="Star"?"star":"sprite("+index(id)+")";
  const self=actor(owner);
  let phase="Frame",guard="",serial=0;
  function cpp(value:unknown):string {
    if(value===null)return "false";
    if(typeof value==="number")return literal(value);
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
      const formula=pair((l,r)=>"(float("+l+") "+infix[op]+" float("+r+"))");
      return ["plus","minus","times"].includes(op)?"safe("+formula+")":formula;
    }
    switch(op){
      case "number":return left();
      case "truth":return a==="true"?"true":"false";
      case "variable":return "vars["+variables.indexOf(a)+"]";
      case "read":return ({"Pilot x":"pilot.x","Pilot y":"pilot.y",counter:"counter",lives:"lives",score:"score"} as Record<string,string>)[a];
      case "x":case "y":return self+"."+op;
      case "direction":return self+".heading";
      case "volume":return "volume";
      case "timer":return "((frame - timerStart) / 30.0f)";
      case "pi":return "3.14159265f";
      case "pressed":return "down("+buttons.indexOf(a)+")";
      case "compare":return !d?"false":"("+cpp(d)+" "+(a==="="?"==":a)+" "+right()+")";
      case "and":case "or":return "("+left()+(op==="and"?" && ":" || ")+right()+")";
      case "not":return "(!"+left()+")";
      case "round":return "safe(floor(double("+left()+") + 0.5))";
      case "math":{
        const x="double("+right()+")";
        if(a==="sign")return "signOf("+x+")";
        if(a==="10 ^")return "safe(pow(10.0,"+x+"))";
        if(["sin","cos","tan"].includes(a))return "trig("+["sin","cos","tan"].indexOf(a)+","+x+")";
        return "safe("+functions[a]+"("+x+")"+(["asin","acos","atan"].includes(a)?"/rad":"")+")";
      }
      case "divide":case "min":case "max":case "mod":case "pow":case "random":{
        const fn={divide:"quotient",min:"fmin",max:"fmax",mod:"modulo",pow:"pow",random:"pick"}[op];
        return pair((l,r)=>"safe("+fn+"(double("+l+"),double("+r+")))");
      }
      default:throw Error("Unsupported native expression "+op);
    }
  }
  function lines(code:Instruction[],space:string):string {
    return code.map(([op,a,b,d])=>{
      const x=()=>cpp(a),y=()=>cpp(b),z=()=>cpp(d);
      let line:string;
      switch(op){
        case "if":case "branch":
          return space+"if "+(a?.[0]==="compare"&&a[3]?x():"("+x()+")")+" {\n"+lines(b,space+"  ")+space+"}"+
            (op==="branch"?" else {\n"+lines(d,space+"  ")+space+"}":"")+"\n";
        case "repeat":{
          const n="n"+serial++;
          return space+"for (int i=0, "+n+"=int(bound(roundf("+x()+"),1,16)); i<"+n+"; ++i) {\n"+
            lines(b,space+"  ")+space+"}\n";
        }
        case "led":line="light = "+rgb[a]+"; // "+a;break;
        case "set":line="counter = "+x()+";";break;
        case "add":line="counter = safe(counter + "+x()+");";break;
        case "assign":case "increment":{
          const variable="vars["+variables.indexOf(a)+"]";
          line=variable+" = safe("+(op==="increment"?variable+" + ":"")+y()+");";break;
        }
        case "scene":line="scene = "+["Plain","Orbit","Hills"].indexOf(a)+";";break;
        case "nextScene":line="scene = (scene+1)%3;";break;
        case "tone":line="play("+hz[a]+", 0.1f);";break;
        case "beep":line="play("+x()+", "+y()+");";break;
        case "silence":line="cue = -1;";break;
        case "effectBy":case "soundFx":line="pitch = bound("+(op==="effectBy"?"pitch + ":"")+y()+",-360,360);";break;
        case "resetFx":line="pitch = 0;";break;
        case "volumeBy":case "volumeTo":line="volume = bound("+(op==="volumeBy"?"volume + ":"")+x()+",0,100);";break;
        case "resetTimer":line="timerStart = frame;";break;
        case "reveal":case "hide":line=self+".visible = "+(op==="reveal")+";";break;
        case "show":line=actor(b)+".visible = "+(a==="show")+";";break;
        case "hud":line="hud = "+(a==="on")+";";break;
        case "score":line="score = int(bound(score + int("+x()+"),0,999));";break;
        case "life":line="lives = int(bound(lives + int(bound("+x()+",-9,9)),0,9)); if (!lives) { over=true; return; }";break;
        case "end":line="over = true; return;";break;
        case "scatter":line="scatter("+actor(a)+", "+(b==="top")+");";break;
        case "steer":{
          const speed="speed"+serial++;
          line="{ float "+speed+" = bound("+y()+",1,8); steer("+self+", "+(a==="↑ ↓"?0:speed)+", "+(a==="← →"?0:speed)+"); }";break;
        }
        case "move":case "place":case "drift":
          line={move:"shift",place:"place",drift:"velocity"}[op]+"("+actor(a)+", "+y()+", "+z()+");";break;
        case "steps":line="advance("+self+", "+x()+");";break;
        case "left":case "right":case "point":
          line=self+".heading = wrap("+(op==="point"?"":self+(op==="left"?".heading - ":".heading + "))+x()+");";break;
        case "bounce":line="bounce("+self+");";break;
        case "goXY":line=self+".x = "+x()+"; "+self+".y = "+y()+";";break;
        case "setx":case "sety":line=self+"."+op.at(-1)+" = "+x()+";";break;
        case "changex":case "changey":line="shift("+self+","+(op==="changex"?x()+",0":"0,"+x())+");";break;
        default:throw Error("Unsupported native action "+op);
      }
      return space+line+"\n";
    }).join("");
  }
  switch(head[0]){
    case "start":phase="Start";break;
    case "hit":phase="Contacts";guard="hits["+index(head[1])+"] & "+(1<<index(head[2]));break;
    case "miss":{
      const id=index(head[1]),mask=head[2]==="any"?15:1<<edges.indexOf(head[2]);
      phase="Contacts";guard="!hits["+id+"] && (exits["+id+"] & "+mask+")";break;
    }
    case "every":guard="frame % "+(typeof head[1]==="number"?head[1]:"int(bound(roundf("+cpp(head[1])+"),1,900))")+" == 0";break;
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
    const game = decode(input), variables=nativeInfo(game);
    const next = new Map<string,ReturnType<typeof handler>>();
    const groups = game.stacks.filter(s=>event(s.code[0][0])).map(({code,actor="Pilot"})=>{
      const key = JSON.stringify([variables,actor,code]);
      const entry = cache.get(key) ?? handler(code,variables,actor);
      next.set(key,entry);
      return entry;
    });
    cache=next;
    const events = ["Start","Frame","Contacts"].map(phase =>
      "  void on" + phase + "() {\n" +
      groups.filter(g=>g.phase===phase).map(g=>g.code).join("") + "  }\n").join("\n");
    const art = game.art.map(rows=>"{" + rows.join(",") + "}").join(", ");
    const sketch = "// Pocket Blocks | Seeed XIAO RP2040 | Arduino-Pico\n" +
      "#include <Arduino.h>\n#include <initializer_list>\n#include <math.h>\n" +
      (handheld ? "#include <hardware/i2c.h>\n#include <hardware/gpio.h>\n" : "") +
      "#define PB_HANDHELD " + Number(handheld) + "\n" +
      "static const uint8_t art["+game.art.length+"][8] = {" + art + "};\n" +
      runtime.replace("PB_COUNT",String(game.art.length)).replace("  // EVENTS",events);
    return { events, sketch, loose: game.stacks.length - groups.length };
  };
}
