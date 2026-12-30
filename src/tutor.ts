import {replaceLine,explain} from "./debug.ts";
import {event,output,spec,type Game,type Instruction,type Op} from "./model.ts";
import {hint} from "./palette.ts";

// Model input contains only curriculum text and fixed block metadata. Student
// strings, variable names, diagnostics, credentials and code stay out of it.
export function issue(message:string){
  if(/512|384|too many blocks/i.test(message))return "There is too much work for one project or frame. Can a repeated pattern become a loop or a smaller activity?";
  if(/clone/i.test(message))return "Copies stay alive off screen. Where could you delete a copy when its work ends?";
  if(/function|custom block|recursive/i.test(message))return "Check that the definition and call use the same name and sprite. Which path stops another call?";
  if(/sprite|target/i.test(message))return "Look at both sprite selectors. Do the actors in this event still exist?";
  if(/map|scene|tile/i.test(message))return "Open Worlds. Count cells from zero and scenes from one. Is the chosen cell inside the map?";
  if(/long script|active|broadcast/i.test(message))return "Follow the event chain. Which event could be starting a copy of its own work?";
  if(message)return "Read the first warning, change one thing and try Step. Undo returns to your previous script.";
  return "Pause and step one frame. Which value is different from your prediction?";
}
export function guidance(line:Instruction|undefined,warning:string){
  if(!line)return {lesson:"Choose a block in your script for a closer look.",question:issue(warning)};
  const [op]=line;
  const question=warning?issue(warning):event(op)?"What needs to happen before this script starts?":
    output(op)?"Predict the value. Click this reporter, then compare the result in Debug.":
    "What changes after one frame? Pause and use Step to check.";
  return {lesson:explain(line)+" "+hint(op),question};
}
// One numeric literal can change. Never replace a reporter, event, target or
// statement body. The final cartridge goes through the normal validator.
const knobs:Partial<Record<Op,[number,number,number,number,string]>>={
  steer:[2,1,8,1,"Movement speed"],gravity:[1,-2,2,0.1,"Gravity per tick"],
  jump:[1,1,8,0.5,"Jump strength"],every:[1,1,900,1,"Frame interval"],
  wait:[1,0.1,30,0.1,"Wait in seconds"],repeat:[1,1,16,1,"Repeat count"],
  changex:[1,-32,32,1,"Horizontal step"],changey:[1,-32,32,1,"Vertical step"]
};
export function proposals(game:Game,line?:Instruction,guided=false){
  if(!line||guided)return [];
  const knob=knobs[line[0]];
  if(!knob)return [];
  const [at,min,max,step,label]=knob,before=line[at];
  if(typeof before!=="number"||before<min||before>max)return [];
  const delta=game.whole?Math.max(1,step):step;
  return [-delta,delta].flatMap(amount=>{
    const after=Number((before+amount).toFixed(6));
    if(after<min||after>max||after===before)return [];
    const next:Instruction=[...line];next[at]=after;
    return [{label,before,after,game:replaceLine(game,line,[next])}];
  });
}
type Session={prompt:(text:string,options:{signal:AbortSignal})=>Promise<string>;destroy:()=>void};
export type LocalModel={availability:()=>Promise<string>;create:(options:{signal:AbortSignal})=>Promise<Session>};
export function parseReply(raw:string,allowed:number){
  const text=raw.trim();
  if(!text||text.length>600||/[<>{}`]|https?:|www\./i.test(text))throw Error("Try another hint.");
  const match=/^([012])\s*\|\s*(.+)$/s.exec(text);
  if(!match||!match[2].trim()||Number(match[1])>allowed)throw Error("Try another hint.");
  return {text:match[2].trim(),choice:Number(match[1])};
}
export async function coach(model:LocalModel|undefined,line:Instruction|undefined,warning:string,
  question:"explain"|"debug"|"experiment",guided:boolean,choices:{before:number;after:number}[],signal:AbortSignal){
  const offline=()=>({text:"On-device AI is unavailable. "+guidance(line,warning).question,choice:0,ai:false});
  if(!model||signal.aborted)return offline();
  let session:Session|undefined;
  try{
    if(await model.availability()!=="available"||signal.aborted)return offline();
    const safe=guided?[]:choices;
    const prompt=[
      "You are a classroom tutor for Pocket Blocks, a 30-tick per second visual game editor. Use simple English.",
      "Give a short hint and one guiding question. No code, links, personal requests or complete solutions.",
      guided?"This is a guided lesson. Ask one prediction question only.":"Encourage trying one change and using Undo.",
      "Topic "+question+". "+(line?spec(line[0])[0]+" "+guidance(line,"").lesson:"General debugging."),
      "Troubleshooting advice. "+issue(warning),
      ...safe.map((o,i)=>"Option "+(i+1)+" changes "+o.before+" to "+o.after+"."),
      "Respond with 0 for no edit or the number of a listed option, followed by | and your hint. Under 60 words."
    ].join("\n");
    session=await model.create({signal});
    if(signal.aborted)return offline();
    const reply=parseReply(await session.prompt(prompt,{signal}),safe.length);
    return signal.aborted?offline():{...reply,ai:true};
  }catch{return offline();}
  finally{session?.destroy();}
}
