import {specs,spec,event,output,type Op} from "./model.ts";

export const modes=["Starter","Standard","Advanced"] as const;
export type Mode=typeof modes[number];
const starter=new Set<Op>(["start","tick","steer","press","move","tone","assign","plus","branch",
  "minus","times","divide","lt","and","or","not","mod","round","math","min","max",
  "join","letter","length","contains","read","hud","hit","miss","place","drift","scatter","bounce","x","y","say","scene","hide","reveal",
  "silence","repeat","if","touching","pressed","random","gt","eq","variable","changey","increment","score","life","end"]);
const advanced=new Set<Op>(["attribute","colour","colours","user","days","current","loud","pow","pi","cloneStart","clone","removeClone",
  "rotation","effectBy","soundFx","effect","changeEffect","layers","layer","stageInfo"]);
const examples:Partial<Record<Op,string>>={
  saveSlot:"Stores a whole number from 0 to 65535. On XIAO the eight slots are shared across games. Repeated writes are limited.",
  saved:"Read a saved number, or zero if the slot has not been set.",
  auxButton:"Advanced XIAO profile. D9 is an optional pull-up button input. Use Simulator inputs to try it.",
  sequence:"Each step lasts half a beat. Use Tools → Sound studio to edit notes and rests. A through L are the twelve pitches starting at C4.",
  noteBeat:"60 is middle C. This note starts immediately. Use rest to let it finish.",
  soundEnd:"Runs when the last note or effect ends. Stop all sounds cancels it.",
  function3:"Return a number or condition using A, B and C. Use temporary values, If, Repeat and Return. Other commands belong outside a reporter.",
  result3:"Define a number function with the same name on this sprite. Drag variables into A, B and C.",
  test3:"Drop this inside If. Use Return condition in a matching condition function.",
  rangeLoop:"The end is included. Try a step of −1 to count down. Use loop value i inside.",
  eachItem:"Visit a copy of the list in order. Set loop value to the same name as your item.",
  freeze:"Give a number a name once at startup. Read it with constant.",
  touching:"Edge follows the outside of a scrolling world. Use my screen x or y to test the camera window.",
  loadMap:"Open Worlds to paint a map. This loads fresh tiles without firing scene events.",
  switchLevel:"Scene numbers are shown in Worlds. This starts fresh tiles, spawns and scene variables on the next frame.",
  tracking:"Larger smoothing makes the camera catch up gradually. Use 1 to follow immediately.",
  pauseLevel:"Pauses motion and scene time. Use a button event to resume.",
  checkpoint:"Saves the tiles, scene variables and sprite positions in this run.",
  space:"World points are projected with the current camera. Redraw each frame when scrolling.",
  pixelAt:"Reads ink on the current drawing layer. Transparent pixels and paper both return false.",
  plane:"Back draws below sprites. Front draws above them, under the score.",
  stamp:"Copies the selected sprite’s current bitmap at its original size. Empty pixels stay transparent.",
  screenFx:"Try a short shake when you bump into an obstacle.",
  physics:"Automatic applies gravity and resolves walls. Manual only uses position changes. Legacy keeps the original velocity rules.",
  surface:"Solid blocks stop automatic bodies. Platforms only catch them from above.",
  collisionLayer:"1, 2 and 3 use mask bits 1, 2 and 4. Add bits to select layers. 255 selects all eight.",
  gravity:"In automatic motion, add this to y speed each tick. Try 1.",
  jump:"Use under when A pressed. Only works while resting on a surface in automatic mode.",
  pixelTest:"For overlaps, ignore empty pixels in the current costume. Solid response uses rectangles.",
  shoot:"A visible clone launches here. Add a delete-clone block when it exits.",
  enter:"Runs on first contact. Use the yellow touches block to repeat every frame instead.",
  animate:"Start the named animation from its first costume. Try it under the flag.",
  animationEnd:"Runs once after the last frame. Turn Loop off in Sprites.",
  frameTo:"Count from 1. Try dropping a variable here to choose a frame.",
  local:"Only this sprite and its own script can see this value. Each clone gets its own copy.",
  start:"Runs once when you press Run. Put a sprite in its starting spot here.",
  tick:"Runs 30 times a second. Try snapping move D-pad below it.",
  steer:"Hold an arrow key to move. Try speed 2 under every frame.",
  hit:"Choose two sprites. Try playing a sound when they meet.",
  miss:"Choose an edge. Send the sprite back to the top when it leaves.",
  drift:"Speed in pixels each frame. Negative y moves up.",
  press:"Runs once per press. Try making A play a sound.",
  variable:"Drag this name into a white input. Try adding 1 to its value.",
  assign:"Give a variable a new value. Try setting points to 0 at the flag.",
  mod:"Find the remainder. 7 mod 2 gives 1.",
  plus:"Add two values. Drop a variable into either white input.",
  branch:"Put a test in the hole. The first stack runs if true, the second if false.",
  repeat:"Runs the blocks inside a fixed number of times. Try 3 small moves.",
  wait:"Pauses this script. Other scripts keep running.",
  define:"Name a command and use the input block inside it. Call it by name.",
  place:"Put the top left corner at x and y. Try 60 and 28 for the centre.",
};
const legacy=new Set<Op>(["compare","click","stageClick","mouse","mx","my","drag"]);
const catalogue:Op[]=(Object.keys(specs) as Op[]).filter(op=>!legacy.has(op));
export function matching(mode:Mode,board:boolean,query="",names:string[]=[]){
  const words=query.toLowerCase().trim().split(/\s+/);
  return catalogue.filter(op=>{
    const [group,label,slots,,native]=spec(op);
    if(board&&!native)return false;
    if(mode==="Starter"&&!starter.has(op))return false;
    if(mode==="Standard"&&(advanced.has(op)||["My Blocks","Board"].includes(group)))return false;
    if(!query.trim())return true;
    const terms=[group,label,op,category(group,mode),...slots.filter(Array.isArray).flat().filter(v=>v!=="mouse-pointer"),
      ...(op==="variable"?names:[]),...(op==="start"?["flag"]:[])].join(" ").toLowerCase();
    return words.every(word=>terms.includes(word));
  });
}
export function category(group:string,mode:Mode){
  if(mode==="Starter"&&group==="Motion")return "Movement";
  if(mode==="Starter"&&group==="Looks")return "Appearance";
  return group;
}
export function hint(op:Op){
  const [group,label,,,native]=spec(op);
  const tip=examples[op]??(event(op)?"Starts a script. Snap actions underneath.":
    output(op)==="Boolean"?"Drag this test into an if block.":output(op)?"Drag this value into an input, for example inside an operator.":
    "Snap this "+group.toLowerCase()+" action below an event, such as the flag.");
  return (native?"XIAO + simulator":"Simulator only")+" · "+label.replace(/%\d/g,"…")+" · "+tip;
}
export function preferences(raw:string|null){
  let p;
  try{p=JSON.parse(raw??"{}");}catch{/* Damaged browser preferences are disposable. */}
  const known=(a:unknown)=>Array.isArray(a)?[...new Set(a.filter(x=>catalogue.includes(x)))] as Op[]:[];
  return {mode:(modes.includes(p?.mode)?p.mode:"Starter") as Mode,board:p?.board===true,
    stars:known(p?.stars),recent:known(p?.recent).slice(0,12),snap:p?.snap===true};
}
