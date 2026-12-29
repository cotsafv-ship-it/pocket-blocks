import { artLibrary, type Game } from "./model.ts";
import { el } from "./ui.ts";
type Art = Game["art"];
const grid = el<HTMLCanvasElement>("grid");
let art: Art,
  actor = 0,
  erase = false,
  changed: () => void;
const past: Art[] = [],
  future: Art[] = [];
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
    pilot: !actor,
    star: actor,
    pencil: !erase,
    erase,
  }))
    el(id).classList.toggle("active", !!on);
}
export function setArt(data: Art, onEdit: () => void) {
  art = data;
  actor = 0;
  erase = false;
  changed = onEdit;
  past.length = future.length = 0;
  update();
}
function remember() {
  past.push(structuredClone(art));
  if (past.length > 80) past.shift();
  future.length = 0;
}
export function undoArt(redo: boolean) {
  const from = redo ? future : past,
    to = redo ? past : future;
  if (!from.length) return;
  to.push(structuredClone(art));
  const prev = from.pop()!;
  art[0] = prev[0];
  art[1] = prev[1];
  update();
  changed();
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
el("pilot").onclick = () => {
  actor = 0;
  update();
};
el("star").onclick = () => {
  actor = 1;
  update();
};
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
