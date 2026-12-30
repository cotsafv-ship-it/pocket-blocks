import type {Machine} from "./engine.ts";
import type {Op} from "./model.ts";
type Lesson={
  title:string;example:string;op:Op;goal:string;hint:string;challenge:string;concept:string;
  check:(m:Machine)=>boolean;
};
function lesson(title:string,example:string,op:Op,goal:string,hint:string,challenge:string,concept:string,check:Lesson["check"]):Lesson{
  return {title,example,op,goal,hint,challenge,concept,check};
}
export const lessons=[
  lesson("Move on purpose","Walk","steer","Move your character 12 pixels right.","Press Run and hold Right. Each tick adds to x.","Make vertical movement twice as fast.","An event tells a script when to run.",m=>m.pilot.x>=72),
  lesson("Catch a star","Star Catcher","hit","Catch one falling star.","Line up the ship under a star using the arrows.","Move the star to a new place on contact.","An overlap can start an event on either sprite.",m=>m.score>0),
  lesson("Count with a variable","Counter","increment","Press A until the total reaches 6.","Each press adds 2. Watch the number below the device.","Start at 10 and count down.","A variable remembers its value between events.",m=>Number(m.vars.get("total"))>=6),
  lesson("Dodge a gate","Firefly Pass","branch","Pass one gate without losing.","Tap A in short bursts. Aim for the gap.","Make the gap wider for a younger player.","A condition chooses which action runs.",m=>m.score>0&&!m.over),
  lesson("React to a signal","Pulse Check","random","Wait for GO and then tap A.","Press Run again after a false start.","Display your time in seconds instead.","A random delay makes the signal harder to predict.",m=>m.score>0&&m.vars.has("ms")),
  lesson("Draw a pattern","Pattern","rangeLoop","Draw six evenly spaced marks.","Press Run. Start at column 12 and add 16 each time.","Draw a second row eight pixels lower.","A loop repeats a rule at different coordinates.",m=>[12,28,44,60,76,92].every(x=>m.graphics.read(x,24))),
  lesson("Bring a flower to life","Night Bloom","animate","Open a flower with A.","Touch a bud, then press A. Watch the score when the last frame ends.","Change a frame duration and predict when the point arrives.","A costume sequence changes the drawing over time.",m=>m.score>0),
  lesson("Lift against gravity","Firefly Pass","changey","Make the flying sprite rise.","Press A before it falls. Check fall speed in Debug.","Reduce the lift and try the same rhythm.","A negative y speed moves up. Gravity increases it.",m=>Number(m.vars.get("fall speed"))<0),
  lesson("Reflect the ball","Prism Rally","rebound","Return one serve.","Press A. Move right under the incoming ball.","Change horizontal speed and predict the next bounce.","A bounce reverses motion along the struck axis.",m=>m.score>=1),
  lesson("Grow a trail","Ribbon Run","eachItem","Grow to ten segments.","Let the ribbon travel forward. Avoid reversing.","Shorten the tail to six and explain what disappears first.","Lists keep a sequence. Removing the oldest cell shortens the tail.",m=>(m.lists.get("trail")?.length??0)>=10),
  lesson("Launch a copy","Beacon Guard","shoot","Intercept a drone.","Hold A. Check Drone in My Blocks to see how a lane is chosen.","Change the lane spacing inside the function.","Copies share scripts but have their own position and speed.",m=>m.score>0),
  lesson("Land a jump","Rooftop Relay","jump","Clear the first obstacle.","Press A as the thorns approach. Watch the ground box in Debug.","Raise the jump and compare time in the air.","A grounded check stops a second jump in the air.",m=>m.score>0),
  lesson("Keep a key","Keylight","switchLevel","Reach the second room.","Press A. Get the ring. Pass through the wall opening and reach the door.","Add a new scene after the second room.","Scene variables reset when you leave. Project scores carry over.",m=>m.world.scene===3&&m.score>0),
  lesson("Carve a maze","Lantern Maze","writeTile","Reach the top left door.","Move with arrows. B generates another layout.","Change the chance of carving left.","Each room links north or west. Following these links always reaches the first room.",m=>m.score>0),
  lesson("Design a game","Star Catcher","score","Change a rule and score at least two points.","Try changing what a catch is worth. Explain how the new rule affects play.","Invent a win condition and ask someone else to play.","A playtest checks whether the rules communicate your idea.",m=>m.score>=2),
  lesson("From blocks to board","Blink","led","Run until the light changes to blue.","Select XIAO · C++ and the bare board profile. Read First upload before building. Upload only with your teacher.","Change the interval and predict the blink rate.","Blocks become C++ before a checked build produces firmware. This check verifies simulation only.",m=>m.led==="blue")
];
export type Progress={project:string;done:boolean;predicted?:boolean};
export function progress(index:number):Progress|undefined{
  try{
    const value=JSON.parse(localStorage.getItem("pocket.lesson."+index)??"null");
    if(value&&typeof value.project==="string"&&typeof value.done==="boolean")return value;
  }catch{/* Local storage may be disabled. */}
}
export function rememberLesson(index:number,data:Progress){
  try{localStorage.setItem("pocket.lesson."+index,JSON.stringify(data));}catch{/* Keep the current session usable. */}
}
