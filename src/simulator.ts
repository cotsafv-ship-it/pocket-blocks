import { Machine } from "./engine.ts";
import { draw } from "./render.ts";
import { el, icon } from "./ui.ts";
import { profile, type Game, type Button } from "./model.ts";
const ctx = el<HTMLCanvasElement>("screen").getContext("2d")!;
const held = new Map<string, Button>(),
  taps = new Set<Button>();
const mapping: Record<string, Button> = {
  ArrowLeft: "Left",
  ArrowRight: "Right",
  ArrowUp: "Up",
  ArrowDown: "Down",
  KeyZ: "A",
  KeyX: "B",
  Enter: "Menu",
};
let game: Game,
  machine: Machine,
  state = "Ready",
  audio: AudioContext | undefined,
  sound = false;
let last = 0,
  elapsed = 0,
  sample = 0,
  frames = 0;
const interval = 1000 / profile.hz;
function refresh() {
  const led = el("rgb");
  const colour = machine.led === "off" ? "#46516c" : machine.led;
  led.style.background = colour;
  led.style.boxShadow = machine.led === "off" ? "none" : "0 0 12px 3px " + colour;
  led.title = "RGB light · " + machine.led + " · Counter " + machine.counter;
  draw(ctx, machine, game.art);
  ctx.canvas.dataset.pilot = machine.pilot.x + "," + machine.pilot.y;
  ctx.canvas.dataset.score = String(machine.score);
}
function change(next: string) {
  state = next;
  el("state").textContent = state;
  el("state").dataset.state = state;
  icon(el("pause"), state === "Running" ? "pause" : "play");
  el<HTMLButtonElement>("pause").disabled = state === "Game over";
  held.clear();
  taps.clear();
  highlight();
  last = sample = performance.now();
  elapsed = frames = 0;
  el("fps").textContent = "0 FPS";
}
function restart(run: boolean) {
  if (!game) return;
  machine = new Machine(game);
  change(machine.over ? "Game over" : run ? "Running" : "Ready");
  refresh();
}
/** Load an immutable snapshot. Live edits restart a running game. */
export function preview(next: Game, run = state === "Running") {
  game = next;
  const bytes = (profile.width * profile.height) / 8 + 16;
  el("memory").textContent = bytes + " B graphics";
  el("memory").title =
    "Packed framebuffer and two bitmaps only. Excludes firmware and game state.";
  el("hint").textContent = game.stacks.some(s=>s.code.some(i=>i[0]==="led"))
    ? "Watch the RGB light above the screen. Try changing the colour or the frame interval."
    : game.stacks.some((s) => s.code[0][0] === "miss")
    ? "Catch the stars before you lose all three lives. Use Z and X to dash."
    : "Snap a movement block under “every frame”, then press Run.";
  restart(run);
}
export function pause() {
  if (!machine || state === "Game over") return;
  change(state === "Running" ? "Paused" : "Running");
}
el("pause").onclick = pause;
el("restart").onclick = el("run").onclick = () => restart(true);
el("stop").onclick = () => restart(false);
el("sound").onclick = () => {
  audio ??= new AudioContext();
  void audio.resume();
  sound = !sound;
  icon(el("sound"), sound ? "volume" : "muted");
};
function beep(effect: string) {
  if (!sound || !audio) return;
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime;
  osc.type = "square";
  osc.frequency.value =
    effect === "ping" ? 880 : effect === "chirp" ? 600 : 220;
  gain.gain.value = 0.035;
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(now + 0.11);
}
const virtual = document.querySelectorAll<HTMLButtonElement>("[data-key]");
function highlight() {
  const keys = new Set(held.values());
  virtual.forEach((b) =>
    b.classList.toggle("down", keys.has(b.dataset.key as Button)),
  );
}
function push(id: string, key: Button) {
  if (!game || state === "Game over") return;
  if (state === "Paused") return;
  if (state === "Ready") change("Running");
  held.set(id, key);
  taps.add(key);
  highlight();
}
function release(id: string) {
  held.delete(id);
  highlight();
}
virtual.forEach((button) => {
  button.onpointerdown = (e) => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    push(String(e.pointerId), button.dataset.key as Button);
  };
  button.onlostpointercapture =
    button.onpointercancel =
    button.onpointerup =
      (e) => release(String(e.pointerId));
  button.onclick = (e) => {
    if (!e.detail) {
      push("accessible", button.dataset.key as Button);
      release("accessible");
    }
  };
});
window.addEventListener("keydown", (e) => {
  if (
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    !mapping[e.code] ||
    document.querySelector("dialog[open]") ||
    (e.target instanceof HTMLElement &&
      e.target.closest(
        "input,textarea,select,[contenteditable=true],.blocklyDropDownDiv",
      )) ||
    (e.code === "Enter" && e.target instanceof HTMLButtonElement)
  )
    return;
  e.preventDefault();
  if (!e.repeat) push(e.code, mapping[e.code]);
});
window.addEventListener("keyup", (e) => release(e.code));
window.addEventListener("blur", () => {
  if (state === "Running") pause();
  else {
    held.clear();
    taps.clear();
    highlight();
  }
});
function loop(now: number) {
  if (state === "Running" && machine) {
    elapsed += Math.max(0, Math.min(now - last, 200));
    last = now;
    let changed = false;
    while (elapsed >= interval) {
      machine.step(new Set([...held.values(), ...taps]));
      taps.clear();
      elapsed -= interval;
      frames++;
      changed = true;
      if (machine.sound) beep(machine.sound);
      if (machine.over) {
        change("Game over");
        break;
      }
    }
    if (changed) refresh();
    if (now - sample >= 1000) {
      el("fps").textContent =
        Math.round((frames * 1000) / (now - sample)) + " FPS";
      frames = 0;
      sample = now;
    }
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
