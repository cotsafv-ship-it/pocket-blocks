import {layers} from "./sprites.ts";
import {idsOf} from "./model.ts";
import { artLibrary, type Game } from "./model.ts";
import { el } from "./ui.ts";
type Art = Game["art"];
const grid = el<HTMLCanvasElement>("grid");
let art: Art,
  actor = 0,
  erase = false,
  changed: () => void;
let remember:()=>void;
function paint(canvas: HTMLCanvasElement, pixels: number[], lines = false) {
  const ctx = canvas.getContext("2d")!,
    size = canvas.width / 8;
  ctx.fillStyle = "#c2fadd";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#182641";
  ctx.strokeStyle = "#638bb055";
  pixels.forEach((row, y) => {
    for (let x = 0; x < 8; x++) {
      if (row & (128 >> x)) ctx.fillRect(x * size, y * size, size, size);
      if (lines) ctx.strokeRect(x * size, y * size, size, size);
    }
  });
}
function update() {
  paint(grid, art[actor], true);
  for (const [id, on] of Object.entries({
    pencil: !erase,
    erase,
  }))
    el(id).classList.toggle("active", !!on);
}
export function setArt(data: Art, index:number, beforeEdit:()=>void, onEdit: () => void) {
  art = data;
  actor = index;
  erase = false;
  changed = onEdit;
  remember=beforeEdit;
  update();
}
function stroke(e: PointerEvent) {
  if (!grid.hasPointerCapture(e.pointerId)) return;
  const r = grid.getBoundingClientRect();
  const x = Math.floor(((e.clientX - r.left) * 8) / r.width),
    y = Math.floor(((e.clientY - r.top) * 8) / r.height);
  if (x < 0 || x > 7 || y < 0 || y > 7) return;
  const row = art[actor][y],
    bit = 128 >> x;
  const next = erase || e.buttons === 2 ? row & ~bit : row | bit;
  if (row !== next) {
    art[actor][y] = next;
    update();
    changed();
  }
}
grid.oncontextmenu = (e) => e.preventDefault();
grid.onpointerdown = (e) => {
  grid.setPointerCapture(e.pointerId);
  remember();
  stroke(e);
};
grid.onpointermove = stroke;
el("pencil").onclick = () => {
  erase = false;
  update();
};
el("erase").onclick = () => {
  erase = true;
  update();
};
el("clear").onclick = () => {
  remember();
  art[actor].fill(0);
  update();
  changed();
};
for (const [name, bitmap] of Object.entries(artLibrary)) {
  const button = document.createElement("button"),
    canvas = document.createElement("canvas");
  canvas.width = canvas.height = 40;
  paint(canvas, bitmap);
  button.title = name;
  button.setAttribute("aria-label", name);
  button.append(canvas);
  el("library").append(button);
  button.onclick = () => {
    remember();
    art[actor] = bitmap.slice();
    update();
    changed();
  };
}

export function thumbnails(game:Game,active:number,select:(index:number)=>void){
  const ids=idsOf(game);
  el("characters").replaceChildren(...layers(game).slice().reverse().map(id=>{
    const i=ids.indexOf(id),btn=document.createElement("button"),canvas=document.createElement("canvas");
    canvas.width=canvas.height=40;
    paint(canvas,game.art[i]);
    btn.append(canvas,game.names?.[i]??id);
    btn.setAttribute("aria-pressed",String(active===i));
    btn.onclick=()=>select(i);
    return btn;
  }));
}
