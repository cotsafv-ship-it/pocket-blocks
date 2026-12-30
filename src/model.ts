import {checkMaps,kinds,type Atlas} from "./maps.ts";
import {checkSheets,type Sheet} from "./assets.ts";
/** Phase 1 cartridge format. Every operation has fixed arity and bounded fields. */
export const profile = {
  id: "mono128",
  width: 128,
  height: 64,
  hz: 30,
  ram: 264 * 1024,
  flash: 2 * 1024 * 1024,
  maxBlocks: 512,
  maxDepth: 12,
  maxFileBytes: 2 * 1024 * 1024,
  nativeWork: 384,
  frameWork: 1500,
} as const;
export const buttons = [
  "Left",
  "Right",
  "Up",
  "Down",
  "A",
  "B",
  "Menu",
] as const;
export type Button = (typeof buttons)[number];
export const saveSlots=["high score","level","setting","slot 1","slot 2","slot 3","slot 4","slot 5"] as const;
export const colors = {
  Events: "#e8a509",
  Motion: "#2763bd",
  Physics: "#116d77",
  Worlds: "#1b617a",
  Drawing: "#914387",
  Looks: "#7440c6",
  Sound: "#a7389d",
  Control: "#f69c12",
  Sensing: "#007598",
  Operators: "#227d3c",
  Variables: "#ad5004",
  Lists: "#ac4009",
  "My Blocks": "#bd2e53",
  Board: "#137c99",
};
// [category, block text, arguments, shape, native support]. Numbers and
// plain strings are editable reporter sockets. @ names are direct fields.
// ? is a Boolean, ~ a nullable legacy numeric input, {} a statement chain.
export type Slot = number | string | readonly string[] | {value:number;min:number;max:number};
type Spec = readonly [keyof typeof colors,string,readonly Slot[],string,boolean];
// IDs stay stable in cartridges and generated code. Only labels are editable.
export const spriteIds = ["Pilot","Star","Sprite3","Sprite4","Sprite5","Sprite6","Sprite7","Sprite8"] as const;
const targets = ["Star","Pilot",...spriteIds.slice(2)];
export const edges = ["bottom","top","left","right","any"] as const;
export const scenes=["Plain","Orbit","Hills","Dusk"] as const;
export const tileModes=["top","bottom","left","right","off"] as const;
export const specs = {
  loadMap: ["Worlds","load map %1",[1],"",false],
  tileAt: ["Worlds","%1 tile at column %2 row %3",[["base","front"],0,0],"Number",false],
  tileKind: ["Worlds","type at column %1 row %2",[0,0],"String",false],
  writeTile: ["Worlds","on %1 set column %2 row %3 to tile %4",[["base","front"],0,0,1],"",false],
  onTile: ["Worlds","touching a %1 tile?",[kinds],"Boolean",false],
  toTile: ["Worlds","go to column %1 row %2",[1,1],"",false],
  gridUnit: ["Worlds","%1 of %2",[["pixel to tile","tile to pixel"],8],"Number",false],
  camera: ["Worlds","camera x %1 y %2",[0,0],"",false],
  panBy: ["Worlds","move camera x %1 y %2",[8,0],"",false],
  tracking: ["Worlds","follow %1 smoothing %2",[spriteIds,1],"",false],
  viewport: ["Worlds","camera %1",[["x","y"]],"Number",false],
  screenPos: ["Worlds","my screen %1",[["x","y"]],"Number",false],
  switchLevel: ["Worlds","switch to scene %1 with %2",[1,["cut","wipe in","flash"]],"",false],
  levelStart: ["Events","when scene %1 begins",[1],"hat",false],
  levelEnd: ["Events","when scene %1 ends",[1],"hat",false],
  levelNo: ["Worlds","scene number",[],"Number",false],
  resetLevel: ["Worlds","restart this scene",[],"",false],
  pauseLevel: ["Worlds","%1 scene",[["pause","resume"]],"",false],
  scenePaused: ["Worlds","scene paused?",[],"Boolean",false],
  checkpoint: ["Worlds","%1 checkpoint",[["save","restore"]],"",false],
  sceneValue: ["Variables","scene variable %1",["@coins"],"Number",false],
  sceneSet: ["Variables","set scene variable %1 to %2",["@coins",0],"",false],
  pen: ["Drawing","draw in %1",[["ink","paper","invert","transparent"]],"",false],
  plane: ["Drawing","drawing layer %1",[["front","back"]],"",false],
  space: ["Drawing","draw in %1 coordinates",[["screen","world"]],"",false],
  erase: ["Drawing","clear %1",[["drawing layer","display"]],"",false],
  dot: ["Drawing","pixel x %1 y %2",[64,32],"",false],
  pixelAt: ["Drawing","ink at x %1 y %2 ?",[64,32],"Boolean",false],
  segment: ["Drawing","line from %1 %2 to %3 %4",[0,0,100,50],"",false],
  rectangle: ["Drawing","%1 rectangle x %2 y %3 width %4 height %5",[["outline","filled"],4,10,24,15],"",false],
  circle: ["Drawing","%1 circle x %2 y %3 radius %4",[["outline","filled"],64,32,12],"",false],
  triangle: ["Drawing","triangle %1 %2 to %3 %4 to %5 %6",[50,45,64,15,78,45],"",false],
  stamp: ["Drawing","stamp %1 at x %2 y %3",[spriteIds,10,12],"",false],
  printText: ["Drawing","print %1 at x %2 y %3",["Hello!",20,18],"",false],
  printNumber: ["Drawing","show number %1 at x %2 y %3",[42,50,25],"",false],
  meter: ["Drawing","%1 bar %2 of %3 x %4 y %5 width %6",[["progress","health"],3,5,30,5,60],"",false],
  dither: ["Drawing","shading %1",[["solid","checker","sparse"]],"",false],
  screenFx: ["Drawing","%1 for %2 ticks",[["shake","flash","wipe in","wipe out"],8],"",false],
  sparks: ["Drawing","scatter %1 sparks at x %2 y %3",[8,60,32],"",false],
  flicker: ["Drawing","flicker for %1 ticks",[24],"",false],
  physics: ["Physics","motion %1",[["automatic","manual","legacy"]],"",false],
  surface: ["Physics","make me %1",[["solid","platform","sensor"]],"",false],
  accel: ["Physics","acceleration x %1 y %2",[0,0],"",false],
  gravity: ["Physics","gravity %1",[1],"",false],
  friction: ["Physics","horizontal friction %1 %",[{value:10,min:0,max:100}],"",false],
  maxSpeed: ["Physics","limit speed per axis %1",[{value:8,min:0,max:32}],"",false],
  speedX: ["Physics","set x speed to %1",[2],"",false],
  speedY: ["Physics","set y speed to %1",[-3],"",false],
  vx: ["Physics","x speed",[],"Number",false],
  vy: ["Physics","y speed",[],"Number",false],
  jump: ["Physics","jump if grounded, power %1",[3],"",false],
  grounded: ["Physics","on ground?",[],"Boolean",false],
  blocked: ["Physics","blocked at %1 ?",[["left","right","ceiling","floor"]],"Boolean",false],
  edgeMode: ["Physics","at screen edge %1",[["stop","wrap","bounce"]],"",false],
  rebound: ["Physics","bounce off solids %1 %",[{value:100,min:0,max:100}],"",false],
  collisionLayer: ["Physics","collision layer %1 mask %2",[{value:1,min:1,max:8},{value:255,min:0,max:255}],"",false],
  pixelTest: ["Physics","detect overlap by %1",[["pixels","box"]],"",false],
  group: ["Physics","join group %1",["team"],"",false],
  touchingGroup: ["Physics","touching group %1 ?",["team"],"Boolean",false],
  countGroup: ["Physics","visible in group %1",["team"],"Number",false],
  follow: ["Physics","follow %1 at speed %2",[targets,1],"",false],
  shoot: ["Physics","launch %1 at speed x %2 y %3",[targets,4,0],"",false],
  enter: ["Events","when %1 first touches %2",[spriteIds,targets],"hat",false],
  leave: ["Events","when %1 stops touching %2",[spriteIds,targets],"hat",false],
  steps: ["Motion","move %1 steps",[10],"",true],
  right: ["Motion","turn ↻ %1 degrees",[15],"",true],
  left: ["Motion","turn ↺ %1 degrees",[15],"",true],
  go: ["Motion","go to %1",[["random position","mouse-pointer",...targets]],"",false],
  goXY: ["Motion","go to x %1 y %2",[60,28],"",true],
  glide: ["Motion","glide %1 secs to %2",[1,["random position","mouse-pointer",...targets]],"",false],
  glideXY: ["Motion","glide %1 secs to x %2 y %3",[1,60,28],"",false],
  point: ["Motion","point in direction %1",[90],"",true],
  towards: ["Motion","point towards %1",[["mouse-pointer",...targets]],"",false],
  changex: ["Motion","change x by %1",[10],"",true],
  setx: ["Motion","set x to %1",[0],"",true],
  changey: ["Motion","change y by %1",[10],"",true],
  sety: ["Motion","set y to %1",[0],"",true],
  bounce: ["Motion","if on edge, bounce",[],"",true],
  rotation: ["Motion","set rotation style %1",[["left-right","all around","don't rotate"]],"",false],
  x: ["Motion","x position",[],"Number",true],
  y: ["Motion","y position",[],"Number",true],
  direction: ["Motion","direction",[],"Number",true],
  steer: ["Motion","move %1 speed %2",[["D-pad","← →","↑ ↓"],{"value":2,"min":1,"max":8}],"",true],
  place: ["Motion","put %1 at x %2 y %3",[spriteIds,{"value":60,"min":0,"max":120},{"value":28,"min":0,"max":56}],"",true],
  move: ["Motion","move %1 by x %2 y %3",[spriteIds,1,0],"",true],
  drift: ["Motion","velocity of %1 x %2 y %3",[spriteIds,{"value":0,"min":-8,"max":8},{"value":1,"min":-8,"max":8}],"",true],
  scatter: ["Motion","send %1 to %2",[spriteIds,["anywhere","top"]],"",true],
  sayFor: ["Looks","say %1 for %2 seconds",["Hello!",2],"",false],
  say: ["Looks","say %1",["Hello!"],"",false],
  thinkFor: ["Looks","think %1 for %2 seconds",["Hmm…",2],"",false],
  think: ["Looks","think %1",["Hmm…"],"",false],
  animate: ["Looks","play animation %1",["@clip"],"",false],
  playback: ["Looks","%1 animation",[["pause","resume","stop"]],"",false],
  wearFrame: ["Looks","wear costume %1",["@frame"],"",false],
  frameTo: ["Looks","switch to frame %1",[1],"",false],
  frameIndex: ["Looks","frame number",[],"Number",false],
  animationDone: ["Looks","animation finished?",[],"Boolean",false],
  animationEnd: ["Events","when my animation ends",[],"hat",false],
  costume: ["Looks","switch costume to %1",[["Ship","Star","Cat","Bot","Gem","Bug","Pilot art","Star art","my art"]],"",false],
  nextCostume: ["Looks","next costume",[],"",false],
  scene: ["Looks","switch backdrop to %1",[["Orbit","Plain","Hills","Dusk"]],"",true],
  sceneWait: ["Looks","switch backdrop to %1 and wait",[["Orbit","Plain","Hills","Dusk"]],"",false],
  nextScene: ["Looks","next backdrop",[],"",true],
  grow: ["Looks","change size by %1",[10],"",false],
  sizeTo: ["Looks","set size to %1 %",[100],"",false],
  changeEffect: ["Looks","change %1 effect by %2",[["colour","fisheye","whirl","pixelate","mosaic","brightness","ghost"],25],"",false],
  effect: ["Looks","set %1 effect to %2",[["colour","fisheye","whirl","pixelate","mosaic","brightness","ghost"],0],"",false],
  clearEffects: ["Looks","clear graphic effects",[],"",false],
  reveal: ["Looks","show",[],"",true],
  hide: ["Looks","hide",[],"",true],
  tile: ["Looks","tile %1 to %2",[spriteIds,tileModes],"",true],
  show: ["Looks","%1 %2",[["show","hide"],spriteIds],"",true],
  layer: ["Looks","go to %1 layer",[["front","back"]],"",false],
  layers: ["Looks","go %1 %2 layers",[["forward","backward"],1],"",false],
  costumeInfo: ["Looks","costume %1",[["number","name"]],"String",false],
  backdrop: ["Looks","backdrop %1",[["number","name"]],"String",false],
  size: ["Looks","size",[],"Number",false],
  soundWait: ["Sound","play sound %1 until done",[["ping","bloop","chirp","pop","buzz","sweep"]],"",false],
  sequence: ["Sound","play steps %1 at %2 bpm %3",["@A...",120,["once","loop"]],"",false],
  noteBeat: ["Sound","play MIDI note %1 for %2 beats",[60,1],"",false],
  restBeat: ["Sound","rest %1 beats",[1],"",false],
  tempoTo: ["Sound","set tempo to %1 bpm",[120],"",false],
  tempo: ["Sound","tempo",[],"Number",false],
  soundEnd: ["Events","when sound ends",[],"hat",false],
  tone: ["Sound","start sound %1",[["ping","bloop","chirp","pop","buzz","sweep"]],"",true],
  beep: ["Sound","play %1 Hz for %2 seconds",[440,1],"",true],
  silence: ["Sound","stop all sounds",[],"",true],
  effectBy: ["Sound","change %1 effect by %2",[["pitch","pan"],10],"",true],
  soundFx: ["Sound","set %1 effect to %2",[["pitch","pan"],100],"",true],
  resetFx: ["Sound","clear sound effects",[],"",true],
  volumeBy: ["Sound","change volume by %1",[-10],"",true],
  volumeTo: ["Sound","set volume to %1 %",[100],"",true],
  volume: ["Sound","volume",[],"Number",true],
  start: ["Events","when ⚑ clicked",[],"hat",true],
  keyEvent: ["Events","when %1 key pressed",[["space","up arrow","down arrow","left arrow","right arrow","any","a","b","c","d","e","f","g","h","i","j","k","l","m","n","o","p","q","r","s","t","u","v","w","x","y","z","0","1","2","3","4","5","6","7","8","9"]],"hat",false],
  click: ["Events","when this sprite clicked",[],"hat",false],
  stageClick: ["Events","when stage clicked",[],"hat",false],
  sceneEvent: ["Events","when backdrop switches to %1",[["Orbit","Plain","Hills","Dusk"]],"hat",false],
  above: ["Events","when %1 > %2",[["loudness","timer"],10],"hat",false],
  receive: ["Events","when I receive %1",["@message1"],"hat",false],
  broadcast: ["Events","broadcast %1",["message1"],"",false],
  sendWait: ["Events","broadcast %1 and wait",["message1"],"",false],
  tick: ["Events","every frame",[],"hat",true],
  held: ["Events","while %1 held",[["Left","Right","Up","Down","A","B","Menu"]],"hat",true],
  press: ["Events","when %1 pressed",[["Left","Right","Up","Down","A","B","Menu"]],"hat",true],
  hit: ["Events","when %1 touches %2",[spriteIds,targets],"hat",true],
  miss: ["Events","when %1 exits %2 %3",[targets,edges,["always","unless touching"]],"hat",true],
  every: ["Events","every %1 frames",[{"value":30,"min":1,"max":900}],"hat",true],
  wait: ["Control","wait %1 seconds",[1],"",false],
  repeat: ["Control","repeat %1",[{"value":3,"min":1,"max":16},"{}"],"",true],
  forever: ["Control","forever",["{}"],"",false],
  if: ["Control","if %1 then",["?","{}"],"",true],
  branch: ["Control","if %1 then",["?","{}","{}"],"",true],
  waitUntil: ["Control","wait until %1",["?"],"",false],
  until: ["Control","repeat until %1",["?","{}"],"",false],
  stop: ["Control","stop %1",[["all","this script","other scripts in sprite"]],"",false],
  cloneStart: ["Control","when I start as a clone",[],"hat",false],
  clone: ["Control","create clone of %1",[["myself",...targets]],"",false],
  removeClone: ["Control","delete this clone",[],"",false],
  touching: ["Sensing","touching %1 ?",[["mouse-pointer","edge",...targets]],"Boolean",false],
  colour: ["Sensing","touching colour %1 ?",["#182641"],"Boolean",false],
  colours: ["Sensing","colour %1 is touching %2 ?",["#182641","#c2fadd"],"Boolean",false],
  distance: ["Sensing","distance to %1",[["mouse-pointer",...targets]],"Number",false],
  ask: ["Sensing","ask %1 and wait",["What's your name?"],"",false],
  answer: ["Sensing","answer",[],"String",false],
  key: ["Sensing","key %1 pressed?",[["space","up arrow","down arrow","left arrow","right arrow","any","a","b","c","d","e","f","g","h","i","j","k","l","m","n","o","p","q","r","s","t","u","v","w","x","y","z","0","1","2","3","4","5","6","7","8","9"]],"Boolean",false],
  pressed: ["Sensing","button %1 down?",[["Left","Right","Up","Down","A","B","Menu"]],"Boolean",true],
  mouse: ["Sensing","mouse down?",[],"Boolean",false],
  mx: ["Sensing","mouse x",[],"Number",false],
  my: ["Sensing","mouse y",[],"Number",false],
  drag: ["Sensing","set drag mode %1",[["draggable","not draggable"]],"",false],
  loud: ["Sensing","loudness",[],"Number",false],
  timer: ["Sensing","timer",[],"Number",true],
  resetTimer: ["Sensing","reset timer",[],"",true],
  attribute: ["Sensing","%1 of %2",[["x position","y position","direction","costume number","costume name","size","volume"],spriteIds],"String",false],
  current: ["Sensing","current %1",[["year","month","date","day of week","hour","minute","second"]],"Number",false],
  days: ["Sensing","days since 2000",[],"Number",false],
  user: ["Sensing","username",[],"String",false],
  plus: ["Operators","%1 + %2",[1,2],"Number",true],
  minus: ["Operators","%1 − %2",[1,2],"Number",true],
  times: ["Operators","%1 × %2",[1,2],"Number",true],
  divide: ["Operators","%1 ÷ %2",[1,2],"Number",true],
  random: ["Operators","pick random %1 to %2",[1,10],"Number",true],
  gt: ["Operators","%1 > %2",[0,50],"Boolean",true],
  lt: ["Operators","%1 < %2",[0,50],"Boolean",true],
  eq: ["Operators","%1 = %2",[0,50],"Boolean",true],
  gte: ["Operators","%1 ≥ %2",[0,50],"Boolean",true],
  lte: ["Operators","%1 ≤ %2",[0,50],"Boolean",true],
  ne: ["Operators","%1 ≠ %2",[0,50],"Boolean",true],
  and: ["Operators","%1 and %2",["?","?"],"Boolean",true],
  or: ["Operators","%1 or %2",["?","?"],"Boolean",true],
  not: ["Operators","not %1",["?"],"Boolean",true],
  join: ["Operators","join %1 %2",["apple","banana"],"String",false],
  letter: ["Operators","letter %1 of %2",[1,"apple"],"String",false],
  length: ["Operators","length of %1",["apple"],"Number",false],
  contains: ["Operators","%1 contains %2 ?",["apple","a"],"Boolean",false],
  mod: ["Operators","%1 mod %2",[10,3],"Number",true],
  round: ["Operators","round %1",[2],"Number",true],
  math: ["Operators","%1 of %2",[["abs","floor","ceiling","sqrt","sin","cos","tan","asin","acos","atan","ln","log","e ^","10 ^","truncate","sign"],9],"Number",true],
  pow: ["Operators","%1 ^ %2",[2,3],"Number",true],
  min: ["Operators","min %1 %2",[1,2],"Number",true],
  max: ["Operators","max %1 %2",[1,2],"Number",true],
  pi: ["Operators","π",[],"Number",true],
  text: ["Operators","text %1",["hello"],"String",false],
  truth: ["Operators","%1",[["true","false"]],"Boolean",true],
  number: ["Operators","%1",[1],"Number",true],
  compare: ["Operators","%3 %1 %2",[["<","=",">"],5,"~"],"Boolean",true],
  local: ["Variables","my %1",["@local"],"Number",false],
  setLocal: ["Variables","set my %1 to %2",["@local",0],"",false],
  changeLocal: ["Variables","change my %1 by %2",["@local",1],"",false],
  variable: ["Variables","%1",["@points"],"Number",true],
  assign: ["Variables","set %1 to %2",["@points",0],"",true],
  increment: ["Variables","change %1 by %2",["@points",1],"",true],
  showVar: ["Variables","show variable %1",["@points"],"",false],
  hideVar: ["Variables","hide variable %1",["@points"],"",false],
  read: ["Variables","%1",[["counter","score","lives","Pilot x","Pilot y"]],"Number",true],
  set: ["Variables","set counter to %1",[0],"",true],
  add: ["Variables","change counter by %1",[1],"",true],
  list: ["Lists","%1",["@items"],"String",false],
  append: ["Lists","add %1 to %2",["thing","@items"],"",false],
  delete: ["Lists","delete %1 of %2",[1,"@items"],"",false],
  clear: ["Lists","delete all of %1",["@items"],"",false],
  insert: ["Lists","insert %1 at %2 of %3",["thing",1,"@items"],"",false],
  replace: ["Lists","replace item %1 of %2 with %3",[1,"@items","thing"],"",false],
  item: ["Lists","item %1 of %2",[1,"@items"],"String",false],
  index: ["Lists","item # of %1 in %2",["thing","@items"],"Number",false],
  count: ["Lists","length of %1",["@items"],"Number",false],
  includes: ["Lists","%1 contains %2 ?",["@items","thing"],"Boolean",false],
  showList: ["Lists","show list %1",["@items"],"",false],
  hideList: ["Lists","hide list %1",["@items"],"",false],
  function3: ["My Blocks","define %1 %2 with A B C",[["number","condition"],"@calculate"],"hat",false],
  result3: ["My Blocks","%1 of %2 %3 %4",["@calculate",1,2,3],"Number",false],
  test3: ["My Blocks","%1 of %2 %3 %4 ?",["@calculate",1,2,3],"Boolean",false],
  parameter: ["My Blocks","input %1",[["A","B","C"]],"Number",false],
  temp: ["My Blocks","temporary %1",["@total"],"Number",false],
  letTemp: ["My Blocks","set temporary %1 to %2",["@total",0],"",false],
  giveBack: ["My Blocks","return %1",[0],"",false],
  giveTruth: ["My Blocks","return condition %1",["?"],"",false],
  finishCall: ["My Blocks","leave this command",[],"",false],
  freeze: ["Variables","define constant %1 as %2",["@limit",10],"",false],
  constant: ["Variables","constant %1",["@limit"],"Number",false],
  whileTrue: ["Control","while %1",["?","{}"],"",false],
  rangeLoop: ["Control","for %1 from %2 to %3 step %4",["@i",1,10,1,"{}"],"",false],
  eachItem: ["Lists","for each %1 in %2",["@entry","@items","{}"],"",false],
  loopValue: ["Control","loop value %1",["@i"],"Number",false],
  loopExit: ["Control","%1 loop",[["break","continue"]],"",false],
  define: ["My Blocks","define %1 with input",["@jump"],"hat",true],
  call: ["My Blocks","run %1 with %2",["@jump",1],"",true],
  argument: ["My Blocks","input",[],"Number",true],
  inputNumber: ["My Blocks","input as number",[],"Number",true],
  defineSimple: ["My Blocks","define %1",["@greet"],"hat",true],
  callSimple: ["My Blocks","run %1",["@greet"],"",true],
  defineBool: ["My Blocks","define %1 with condition",["@test"],"hat",true],
  callBool: ["My Blocks","run %1 with condition %2",["@test","?"],"",true],
  argumentBool: ["My Blocks","condition",[],"Boolean",true],
  toNumber: ["Operators","number from %1",["42"],"Number",false],
  sameText: ["Operators","%1 equals %2",["apple","Apple"],"Boolean",false],
  stageInfo: ["Sensing","%1 of Stage",[["backdrop number","backdrop name","volume"]],"String",false],
  score: ["Variables","change score by %1",[1],"",true],
  life: ["Variables","change lives by %1",[{"value":-1,"min":-9,"max":9}],"",true],
  hud: ["Variables","score and lives %1",[["on","off","score only"]],"",true],
  end: ["Variables","end game",[],"",true],
  saveSlot: ["Board","remember %1 as %2",[saveSlots,0],"",true],
  saved: ["Board","remembered %1",[saveSlots],"Number",true],
  auxButton: ["Board","extra button D9 down?",[],"Boolean",true],
  led: ["Board","set RGB light to %1",[["red","green","blue","yellow","cyan","purple","white","off"]],"",true],
} as const satisfies Record<string,Spec>;
export type Op=keyof typeof specs;
export const spec=(op:Op):Spec=>specs[op];
// Only call for dropdown fields. A library costume can share an actor ID
// ("Star"). Only the "Star art" entry depends on that actor.
export function spriteReference(op:Op,value:string){
  if(op==="costume"&&!value.endsWith(" art"))return;
  const key=value.replace(/ (art|x|y)$/,"");
  return spriteIds.find(id=>id===key);
}
export const event=(op:Op)=>spec(op)[3]==="hat";
export function output(op:Op) { return event(op) ? "" : spec(op)[3]; }
export const numeric=(slot:Slot)=>typeof slot==="number" || (typeof slot==="object" && "min" in slot);
export const nameField=(slot:Slot)=>typeof slot==="string" && slot.startsWith("@");
// Blockly and the cartridge validator share one compatibility rule.
export const flexible = (op:Op)=>op==="variable" || op==="local" || op==="parameter" || op==="temp" || op==="loopValue" || op==="argument" || op==="item";
export const compares = (op:Op)=>["gt","lt","eq","gte","lte","ne"].includes(op);
export function checks(op:Op,slot:Slot):string[]|undefined {
  if(slot==="?")return ["Boolean","Flexible"];
  if(["result3","test3","letTemp"].includes(op)||compares(op)||op==="setLocal"||op==="assign"||op==="call")return undefined;
  if(numeric(slot)||slot==="~")return ["Number","String","Flexible"];
  return undefined;
}
// Fixed-point coefficients generated on the host, shared with the sketch.
export const quarterWave=Array.from({length:91},(_,i)=>Math.round(Math.sin(i*Math.PI/180)*32768));
export const pitchScale=Array.from({length:120},(_,i)=>Math.round(32768*2**(i/120)));
export function component(angle:number,distance:number){
  const a=((Math.trunc(angle)%360)+360)%360;
  const wave=quarterWave[Math.min(a%180,180-a%180)];
  // Snap a single step to a grid direction. Truncating both axes can erase it.
  const magnitude=Math.abs(distance)===1?Number(wave>=16384):Math.trunc(Math.abs(distance)*wave/32768);
  return magnitude===0?0:(a>=180?-1:1)*Math.sign(distance)*magnitude;
}
export function frequency(hz:number,pitch:number){
  const p=Math.trunc(pitch)+360;
  return Math.round(hz*pitchScale[p%120]*2**Math.floor(p/120)/262144);
}
export const wholeMath=["abs","sqrt","sign"];
export const limit=1e9;
export function wholeNumber(n:number){
  return Number.isFinite(n)?Math.trunc(Math.max(-limit,Math.min(limit,n)))||0:0;
}
export function finite(n:number) {
  return Number.isFinite(n) ? Math.fround(Math.max(-limit,Math.min(limit,n))) : 0;
}
// Positional fields are checked against the schema by decode on import,
// after editing, and again on the build server. Only the opcode is static.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Instruction=[Op,...any[]];
export function walk(code:Instruction[], visit:(line:Instruction)=>void) {
  for(const line of code) {
    visit(line);
    spec(line[0])[2].forEach((slot,j)=>{
      const value=line[j+1];
      if(slot==="{}") walk(value,visit);
      else if(Array.isArray(value)) walk([value as Instruction],visit);
    });
  }
}
export function blockCount(game:Game){
  let total=0;
  for(const s of game.stacks)walk(s.code,()=>total++);
  return total;
}
export function nativeProblem([op,a,b]:Instruction):string|undefined{
  if(!spec(op)[4])return "Use the simulator or choose a block with the board filter.";
  if((op==="effectBy"||op==="soundFx")&&a==="pan")return "The buzzer is mono. Choose pitch.";
  if(compares(op)&&[a,b].some(v=>typeof v==="string"||Array.isArray(v)&&output(v[0])==="Boolean"))
    return "Compare two numbers for the board.";
  if((op==="assign"||op==="call")&&(typeof b==="string"||Array.isArray(b)&&output(b[0])!=="Number"))
    return "Choose a number or use a condition block.";
}
export function nativeInfo(game:Game) {
  const unsupported=new Set<string>(), variables=new Set<string>();
  if(game.maps)unsupported.add("Worlds · play tilemaps and scenes in the simulator.");
  for(const sheet of game.sheets??[]){
    const label=game.names?.[idsOf(game).indexOf(sheet.actor)]??sheet.actor;
    unsupported.add(label+" · custom artwork, animation or collision box. Use the simulator or restore a single 8×8 costume with the full box.");
  }
  game.stacks.forEach((stack,index)=>{
    let position=0;
    const actor=idsOf(game).findIndex(id=>id===(stack.actor??"Pilot"));
    walk(stack.code,line=>{
      const [op,a]=line;
      position++;
      const problem=nativeProblem(line);
      if(problem)unsupported.add((game.names?.[actor]??idsOf(game)[actor])+" · stack "+(index+1)+
        " · block "+position+" ("+spec(op)[1].replace(/%\d/g,"…")+") — "+problem);
      if(["assign","increment","variable"].includes(op))variables.add(a);
    });
  });
  if(unsupported.size)throw Error("Simulator only\n"+[...unsupported].join("\n"));
  if(variables.size>16) throw Error("The board supports up to 16 named variables.");
  return [...variables];
}
export const soundLesson=():Game=>({
  ...classroom(false),hint:"Press Run for sound. Use A and B to compare frequencies. Click the speaker to mute.",stacks:[
    {x:34,y:30,code:[["start"],["assign","Hz",["times",110,3]],["volumeTo",45],["led","cyan"],["beep",["variable","Hz"],1]]},
    {x:34,y:390,code:[["press","A"],["beep",["variable","Hz"],1]]},
    {x:34,y:580,code:[["press","B"],["beep",["divide",["variable","Hz"],2],1]]}
  ]
});
export const lightLesson = (): Game => ({
  ...classroom(false),
  hint:"Watch the RGB light above the screen. Try changing the colour or the frame interval.",
  stacks: [
    { x: 36, y: 38, code: [["start"], ["led","red"]] },
    { x: 36, y: 215, code: [["every", 15], ["add", 1],
      ["branch", ["compare","=",2,["read","counter"]],
        [["led","red"],["set",0]], [["led","blue"]]]] },
  ],
});
export type Stack = { note?: string; actor?: string; x: number; y: number; code: Instruction[] };
export const stageFields=["x","y","vx","vy","angle"] as const;
export type Placement={actor:string;visible?:boolean}&Partial<Record<typeof stageFields[number],number>>;
export type Game = {
  maps?:Atlas;
  starts?:Placement[];
  version: 1|2;
  whole?: true;
  sheets?:Sheet[];
  ids?:string[];
  order?:string[];
  locals?:{actor:string;names:string[]}[];
  profile: "mono128";
  art: number[][];
  names?: string[];
  hint?: string;
  variables?: string[];
  lists?: string[];
  stacks: Stack[];
};
export const idsOf=(g:Game):string[]=>g.ids??spriteIds.slice(0,g.art.length);
export type Project = Game & { id: string; name: string; updated: number };
export const artLibrary = {
  Ship: [24, 24, 60, 60, 126, 219, 153, 36],
  Star: [24, 24, 255, 126, 60, 126, 102, 66],
  Cat: [129, 195, 255, 255, 165, 255, 102, 60],
  Bot: [24, 126, 255, 165, 255, 126, 90, 195],
  Gem: [60, 126, 219, 255, 126, 60, 24, 0],
  Bug: [66, 36, 126, 219, 255, 90, 165, 66],
};
export function classroom(demo:boolean):Game{
  return {...starter(demo),whole:true};
}
export function starter(demo: boolean): Game {
  const stacks: Stack[] = demo
    ? [
        {
          x: 42,
          y: 40,
          code: [
            ["start"],
            ["scene", "Orbit"],
            ["place", "Pilot", 60, 54],
            ["place", "Star", 34, 12],
            ["drift", "Star", 0, 1],
            ["hud", "on"],
          ],
        },
        { x: 42, y: 434, code: [["tick"], ["steer", "← →", 3]] },
        {
          x: 42,
          y: 603,
          code: [
            ["hit","Pilot","Star"],
            ["score", 1],
            ["scatter", "Star", "top"],
            ["tone", "ping"],
          ],
        },
        {
          x: 454,
          y: 40,
          code: [["miss","Star","bottom","unless touching"], ["life", -1], ["scatter", "Star", "top"]],
        },
        {
          x: 454,
          y: 300,
          code: [
            ["press", "A"],
            ["move", "Pilot", -10, 0],
          ],
        },
        {
          x: 454,
          y: 478,
          code: [
            ["press", "B"],
            ["move", "Pilot", 10, 0],
          ],
        },
      ]
    : [
        { x: 42, y: 40, code: [["start"], ["place", "Pilot", 60, 28]] },
        { x: 42, y: 210, code: [["tick"]] },
      ];
  return {
    version: 1,
    profile: "mono128",
    art: [[...artLibrary.Ship], [...artLibrary.Star]],
    ...(demo?{hint:"Catch the stars before you lose all three lives. Use Z and X to dash."}:{names:["Sprite 1","Sprite 2"]}),
    stacks,
  };
}
export function decode(input: unknown): Game {
  function fail():never { throw Error("Invalid or unsupported Pocket Blocks project"); }
  if(!input || typeof input!=="object") return fail();
  const {profile:id,version,whole,art,stacks,names,variables,lists,hint,starts,maps,ids,order,locals,sheets}=input as Partial<Game>;
  if(whole!==undefined&&whole!==true)fail();
  if(id!==profile.id || (version!==1&&version!==2) || !Array.isArray(art) || art.length<(version===1?2:1) || art.length>spriteIds.length ||
     !art.every(rows=>Array.isArray(rows)&&rows.length===8&&rows.every(v=>Number.isInteger(v)&&v>=0&&v<=255)) ||
     !Array.isArray(stacks)) return fail();
  if(hint!==undefined&&(typeof hint!=="string"||hint.length>160))return fail();
  if(stacks.length>profile.maxBlocks)throw Error("Too many stacks. Use at most 512 blocks.");
  const validNames=(values:string[],max:number,width:number)=>
    Array.isArray(values) && values.length<=max &&
    values.every(v=>typeof v==="string" && !!v.trim() && v.length<=width) &&
    new Set(values.map(v=>v.trim().toLowerCase())).size===values.length;
  if(names!==undefined && (!validNames(names,spriteIds.length,24)||names.length!==art.length))fail();
  for(const data of [variables,lists])if(data!==undefined&&!validNames(data,profile.maxBlocks,48))fail();
  if(version===1&&(sheets!==undefined||ids!==undefined||order!==undefined||locals!==undefined))return fail();
  if(version===2&&(!ids||!validNames(ids,8,16)||ids.length!==art.length||
    !ids.every(id=>spriteIds.some(key=>key===id))||!order||!validNames(order,8,16)||
    order.length!==ids.length||!order.every(id=>ids.includes(id))))return fail();
  const available:string[]=ids??spriteIds.slice(0,art.length);
  if(maps!==undefined){if(version!==2)fail();checkMaps(maps,available);}
  if(sheets!==undefined)checkSheets(sheets,available);
  if(locals!==undefined&&(!Array.isArray(locals)||locals.length>art.length||
    !locals.every(p=>p&&available.includes(p.actor)&&validNames(p.names,64,48))||
    new Set(locals.map(p=>p.actor)).size!==locals.length))return fail();
  // Optional v1 editor metadata. Old files retain script-only startup.
  if(starts!==undefined){
    const seen=new Set<string>();
    if(!Array.isArray(starts)||starts.length>available.length)fail();
    for(const item of starts){
      if(!item||!available.includes(item.actor)||seen.has(item.actor)||
        Object.keys(item).some(k=>!["actor","visible",...stageFields].includes(k))||
        ("visible" in item&&typeof item.visible!=="boolean"))fail();
      seen.add(item.actor);
      for(const k of stageFields){
        if(!(k in item))continue;
        const v=item[k]!;
        const [lo,hi]=k==="x"?[-16,maps?512:128]:k==="y"?[-16,maps?512:64]:k==="angle"?[-180,180]:[-8,8];
        if(whole&&!Number.isInteger(v))throw Error("Use whole numbers in Starting pose.");
        if(!Number.isFinite(v)||v<lo||v>hi)throw Error("Choose "+k+" between "+lo+" and "+hi+" in Starting pose.");
      }
    }
  }
  let count=0;
  function check(raw:unknown,depth:number,kind:string|string[]) {
    if(depth>profile.maxDepth)throw Error("More than 12 levels inside a block. Move an inner expression to a variable.");
    if(++count>profile.maxBlocks)throw Error("This project exceeds 512 blocks. Undo or split it into smaller games.");
    if(!Array.isArray(raw)||typeof raw[0]!=="string"||!Object.hasOwn(specs,raw[0]))throw Error("Unknown block. Check the file or try a newer editor.");
    const op=raw[0] as Op, [,,slots,shape]=spec(op);
    if(whole&&(op==="pi"||op==="math"&&!wholeMath.includes(raw[1])))
      throw Error("Choose abs, sign or square root for a whole-number project.");
    const label=spec(op)[1].replace(/%\d/g,"…");
    if(raw.length!==slots.length+1)throw Error("Missing or extra inputs in “"+label+"”. Try exporting again from the original project.");
    if(Array.isArray(kind)){
      const flexibleInput=flexible(op)&&kind.includes("Flexible");
      if(!output(op)||(!kind.includes(shape)&&!flexibleInput))return fail();
    }else if(kind==="value"?!output(op):kind!=="top"&&shape!==kind)return fail();
    slots.forEach((slot,index)=>{
      const value=raw[index+1];
      if(Array.isArray(slot)) {
        if(!slot.includes(value))fail();
        const key=spriteReference(op,value);
        if(key&&!available.includes(key))throw Error("Missing sprite in “"+label+"”. Choose an existing sprite.");
      } else if(slot==="{}") {
        if(!Array.isArray(value)) return fail();
        for(const child of value) check(child,depth+1,"");
      } else if(slot==="?" || slot==="~") {
        if(value!==null) check(value,depth+1,checks(op,slot)??"value");
      } else if(nameField(slot)) {
        if(op==="sequence"&&(typeof value!=="string"||!/^[A-L.]{1,16}$/.test(value)))
          throw Error("Use Tools → Sound studio to enter 1–16 steps. A through L are notes and a dot is a rest.");
        if(typeof value!=="string" || value.length>48 || !value.trim())
          throw Error("Give “"+label+"” a name from 1 to 48 letters.");
      } else if(Array.isArray(value)) {
        check(value,depth+1,checks(op,slot)??"value");
      } else if(typeof value==="string" && (["result3","test3","letTemp"].includes(op)||op==="call"||op==="assign"||op==="setLocal"||compares(op))) {
        if(value.length>256)fail();
      } else if(numeric(slot)) {
        if(whole&&!Number.isInteger(value))throw Error("Use a whole number in “"+label+"”.");
        if(!Number.isFinite(value) || Math.abs(value)>limit) fail();
        if(typeof slot==="object" && "min" in slot){
          const sheet=op==="place"?sheets?.find(s=>s.actor===raw[1]):undefined;
          const max=sheet?Math.max(slot.max,index===1?128-sheet.width:64-sheet.height):slot.max;
          if(value<slot.min||value>max)throw Error("In “"+label+"”, change "+value+" to a number from "+slot.min+" to "+max+".");
        }
        if((op==="every"||op==="repeat")&&!Number.isInteger(value))
          throw Error("“"+label+"” counts whole steps. Try "+Math.round(value)+".");
      } else if(typeof value!=="string"||value.length>256) fail();
    });
  }
  return {version,profile:id,art,...(whole?{whole}:{}),...(maps?{maps}:{}),...(ids?{ids,order}:{}),...(sheets?.length?{sheets}:{}),...(locals?.length?{locals}:{}),...(starts?.length?{starts}:{}),...(hint?{hint}:{}),...(names?{names}:{}),...(variables?{variables}:{}),...(lists?{lists}:{}),
    stacks:stacks.map(stack=>{
    if(!stack) return fail();
    const {x,y,actor,note}=stack;
    if(note!==undefined&&(typeof note!=="string"||note.length>512))throw Error("Keep each script comment under 513 characters.");
    if(!available.includes(actor??"Pilot"))return fail();
    let {code}=stack;
    if(![x,y].every(v=>Number.isFinite(v)&&Math.abs(v)<=100000) ||
       !Array.isArray(code)||!code.length) return fail();
    // Upgrade original Star Catcher events without mutating the imported JSON.
    if(Array.isArray(code[0])&&code[0].length===1){
      if(code[0][0]==="hit")code=[["hit","Pilot","Star"],...code.slice(1)];
      if(code[0][0]==="miss")code=[["miss","Star","bottom","unless touching"],...code.slice(1)];
    }
    if(Array.isArray(code[0])&&code[0][0]==="miss"&&code[0].length===3)
      code=[["miss",code[0][1],code[0][2],"always"],...code.slice(1)];
    code.forEach((line,i)=>check(line,0,i?"":"top"));
    const sheet=sheets?.find(s=>s.actor===(actor??"Pilot"));
    walk(code,([op,name])=>{
      if(op==="animate"&&!(sheet?sheet.clips.some(c=>c.id===name):name==="clip"))
        throw Error("That animation is used by a Play animation block. Change its selection before deleting.");
      if(op==="wearFrame"&&!(sheet?sheet.clips.some(c=>c.frames.some(f=>f.id===name)):name==="frame"))
        throw Error("A Wear costume block uses that frame. Choose another costume first.");
    });
    if(output(code[0][0])&&code.length!==1) fail();
    return {x,y,code,...(note?{note}:{}),...(actor?{actor}:{})};
  })};
}
