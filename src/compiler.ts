import { buttons, decode, event, type Instruction, type Predicate } from "./model.ts";
import { runtime } from "./runtime.ts";

const rgb = {off:0,red:1,green:2,yellow:3,blue:4,purple:5,cyan:6,white:7};
function test(p: Predicate | null): string {
  if (!p) return "false";
  if (p[0] === "pressed") return "down(" + buttons.indexOf(p[1]) + ")";
  if (!p[3]) return "false";
  const field = {score:"score",lives:"lives",counter:"counter","Pilot x":"pilot.x","Pilot y":"pilot.y"}[p[3][1]];
  return field + " " + (p[1] === "=" ? "==" : p[1]) + " " + p[2];
}
function statements(code: Instruction[], space: string): string {
  return code.map(i => {
    const actor = (name: string) => name === "Pilot" ? "pilot" : "star";
    let line: string;
    switch(i[0]) {
      case "branch":
        return space + "if (" + test(i[1]) + ") {\n" + statements(i[2],space+"  ") +
          space + "} else {\n" + statements(i[3],space+"  ") + space + "}\n";
      case "repeat":
        return space + "for (int i=0; i<" + i[1] + "; ++i) {\n" +
          statements(i[2],space+"  ") + space + "}\n";
      case "led": line = "light = " + rgb[i[1]] + "; // " + i[1]; break;
      case "set": line = "counter = " + i[1] + ";"; break;
      case "add": line = "counter = clip(counter + 999 + " + i[1] + ", 1998) - 999;"; break;
      case "scene": line = "scene = " + ["Plain","Orbit","Hills"].indexOf(i[1]) + ";"; break;
      case "tone": line = "cue = " + {ping:880,chirp:600,bloop:220}[i[1]] + ";"; break;
      case "show": line = actor(i[2]) + ".visible = " + (i[1]==="show") + ";"; break;
      case "hud": line = "hud = " + (i[1]==="on") + ";"; break;
      case "score": line = "score = clip(score + " + i[1] + ", 999);"; break;
      case "life": line = "lives = clip(lives + " + i[1] + ", 9); if (!lives) { over=true; return; }"; break;
      case "end": line = "over = true; return;"; break;
      case "scatter": line = "scatter(" + actor(i[1]) + ", " + (i[2]==="top") + ");"; break;
      case "steer": line = "steer(" + (i[1]==="↑ ↓"?0:i[2]) + ", " + (i[1]==="← →"?0:i[2]) + ");"; break;
      case "move": case "place": case "drift":
        line = {move:"shift",place:"place",drift:"velocity"}[i[0]] +
          "(" + actor(i[1]) + ", " + i[2] + ", " + i[3] + ");"; break;
      default: throw Error("Unexpected block inside an event");
    }
    return space + line + "\n";
  }).join("");
}
function handler([head,...body]: Instruction[]) {
  let phase = "Frame", guard = "";
  switch(head[0]) {
    case "start": phase="Start"; break;
    case "hit": phase="Hit"; break;
    case "miss": phase="Miss"; break;
    case "every": guard="frame % " + head[1] + " == 0"; break;
    case "held": case "press":
      guard = (head[0]==="held"?"down":"pressed") + "(" + buttons.indexOf(head[1]) + ")";
  }
  const code = guard ? "    if (" + guard + ") {\n" + statements(body,"      ") + "    }\n"
                     : statements(body,"    ");
  return {phase, code};
}

// Keep only the current project's stacks. Moving a block without changing
// its code reuses its translation, while order still follows the workspace.
export function makeCompiler() {
  let cache = new Map<string,ReturnType<typeof handler>>();
  return function compile(input: unknown, handheld = false) {
    const game = decode(input);
    const next = new Map<string,ReturnType<typeof handler>>();
    const groups = game.stacks.filter(s=>event(s.code[0][0])).map(({code})=>{
      const key = JSON.stringify(code);
      const entry = cache.get(key) ?? handler(code);
      next.set(key,entry);
      return entry;
    });
    cache=next;
    const events = ["Start","Frame","Hit","Miss"].map(phase =>
      "  void on" + phase + "() {\n" +
      groups.filter(g=>g.phase===phase).map(g=>g.code).join("") + "  }\n").join("\n");
    const art = game.art.map(rows=>"{" + rows.join(",") + "}").join(", ");
    const sketch = "// Pocket Blocks | Seeed XIAO RP2040 | Arduino-Pico\n" +
      "#include <Arduino.h>\n#include <initializer_list>\n" +
      (handheld ? "#include <hardware/i2c.h>\n#include <hardware/gpio.h>\n" : "") +
      "#define PB_HANDHELD " + Number(handheld) + "\n" +
      "static const uint8_t art[2][8] = {" + art + "};\n" +
      runtime.replace("  // EVENTS",events);
    return { events, sketch, loose: game.stacks.length - groups.length };
  };
}
