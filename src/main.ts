import "./style.css";
import { mount, read, load, center } from "./blocks.ts";
import { setArt, undoArt } from "./art.ts";
import { updateBoard } from "./board.ts";
import { decode, lightLesson, soundLesson, starter, event, type Game, type Project } from "./model.ts";
import { preview, pause, inspectValue } from "./simulator.ts";
import { projects, save } from "./storage.ts";
import { el, notice } from "./ui.ts";

const title = el<HTMLInputElement>("name"),
  dialog = el<HTMLDialogElement>("dialog"),
  content = el("content");
let current: Project,
  revision = 0,
  editingArt = false,
  previous = "";
const ws = mount(el("workspace"), synchronize, inspectValue);

function syncName() {
  current.name = title.value.trim() || "Untitled";
}
async function persist() {
  const rev = ++revision;
  current.updated = Date.now();
  el("status").textContent = "Saving…";
  try {
    await save(structuredClone(current));
    if (rev === revision) el("status").textContent = "Saved locally";
  } catch {
    el("status").textContent = "Save failed";
    notice("Storage unavailable. Export a copy before leaving.");
  }
}
function synchronize() {
  if (!current) return;
  const stacks = read(ws),
    signature = JSON.stringify(stacks);
  if (signature === previous) return;
  try {
    decode({...current, stacks});
  } catch (err) {
    updateBoard({...current, stacks});
    notice((err as Error).message + " Fix or undo the edit. Preview and save use the last valid code.");
    previous = "";
    return;
  }
  previous = signature;
  current.stacks = stacks;
  updateBoard(current);
  notice(
    stacks.some((s) => !event(s.code[0][0]))
      ? "Loose blocks need a yellow event above them."
      : "",
  );
  preview(current);
  void persist();
}
function tab(art: boolean) {
  editingArt = art;
  el("coding").hidden = art;
  el("art").hidden = !art;
  el("sprites").classList.toggle("active", art);
  el("blocks").classList.toggle("active", !art);
  if (!art) ws.resize();
}
function open(project: Project) {
  current = project;
  dialog.close();
  title.value = current.name;
  tab(false);
  if (el("palette").getAttribute("aria-pressed") === "false")
    el("palette").click();
  load(ws, current.stacks);
  current.stacks = read(ws);
  previous = JSON.stringify(current.stacks);
  setArt(current.art, () => {
    updateBoard({...current, stacks:read(ws)});
    preview(current);
    void persist();
  });
  notice(
    current.stacks.some((s) => !event(s.code[0][0]))
      ? "Loose blocks need a yellow event above them."
      : "",
  );
  updateBoard(current);
  preview(current, false);
  void persist();
}
function create(game: Game, name: string) {
  open({ ...game, id: crypto.randomUUID(), name, updated: Date.now() });
}
function modal(heading: string) {
  if (el("state").textContent === "Running") pause();
  content.replaceChildren();
  el("title").textContent = heading;
  dialog.showModal();
}
function choice(label: string, details: string, fn: () => void) {
  const button = document.createElement("button"),
    hint = document.createElement("small");
  button.textContent = label;
  hint.textContent = details;
  button.append(hint);
  button.onclick = fn;
  content.append(button);
}
el("new").onclick = () => {
  modal("New project");
  choice("Blank project", "Start with a Pilot and two event blocks.", () =>
    create(starter(false), "Untitled"),
  );
  choice("Sound lab", "Multiply a decimal to set a frequency. Play with A and B.", () => {
    create(soundLesson(),"Sound lab");
    el<HTMLSelectElement>("hardware").value="kit";
    updateBoard(current);
    el("simTab").click();
  });
  choice("Blink", "Alternate the XIAO light between red and blue. No wiring needed.", () => {
    create(lightLesson(), "Blink");
    el<HTMLSelectElement>("hardware").value = "bare";
    updateBoard(current);
    el("simTab").click();
  });
  choice("Star Catcher", "Catch falling stars with a tiny spaceship.", () =>
    create(starter(true), "Star Catcher"),
  );
  choice(
    "Duplicate current project",
    "Keep a separate copy of your work.",
    () =>
      create(
        structuredClone(decode(current)),
        (current.name + " copy").slice(0, 42),
      ),
  );
};
el("close").onclick = () => dialog.close();
el("files").onclick = async () => {
  modal("My projects");
  choice("Import project", "Open a .pocket or JSON file as a new copy.", () =>
    el("import").click(),
  );
  try {
    const rows = await projects();
    if (!dialog.open || el("title").textContent !== "My projects") return;
    for (const p of rows)
      choice(p.name, new Date(p.updated).toLocaleString(), () => {
        try {
          open({ ...p, ...decode(p) });
        } catch {
          el("title").textContent = "Cannot open this version";
        }
      });
  } catch {
    el("title").textContent = "Local storage unavailable";
  }
};
const input = el<HTMLInputElement>("import");
input.onchange = async () => {
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  try {
    if (file.size > 100000) throw Error();
    const data = JSON.parse(await file.text());
    create(
      decode(data),
      typeof data.name === "string"
        ? data.name.trim().slice(0, 42) || "Imported"
        : "Imported",
    );
  } catch {
    el("title").textContent = "Invalid project file";
  }
};
el("save").onclick = () => {
  synchronize();
  syncName();
  void persist();
};
title.oninput = () => {
  syncName();
  void persist();
};
title.onblur = () => (title.value = current.name);
el("export").onclick = () => {
  synchronize();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(
      [JSON.stringify({ name: current.name, ...decode(current) }, null, 2)],
      { type: "application/json" },
    ),
  );
  link.download = current.name + ".pocket";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
};
el("help").onclick = () => {
  modal("Studio guide");
  content.innerHTML =
    "<h3>Make your character move</h3><ol><li>Choose New → Blank project.</li><li>Open Sprites and select a character or draw one. Return to Blocks.</li><li>Drag the blue “move Pilot D-pad” block under the yellow “every frame” block. Wait for the snap highlight, then release.</li><li>Press Run and use the arrow keys. Change the white speed number and try again.</li></ol><h3>Editing tips</h3><p>Drag the dotted canvas to pan. Select a block and press Delete to remove it. Loose blocks stay saved but do not run. Changes restart a running game.</p><p>Projects save in this browser. Export a copy before switching devices or clearing site data.</p><p>Choose a coloured category on the left. Drop a round reporter into a white input. Click a reporter in the workspace to check its value. Right-click a block to duplicate it. Hover over a block for its target. Click Run to enable sound. Choose New → Sound lab to test decimals and pitch. Open XIAO · C++ to see your events as code. Choose New → Blink to try the built-in RGB light. Run the local studio helper for hardware builds.</p>";
};
el("sprites").onclick = () => tab(true);
el("blocks").onclick = () => tab(false);
el("fit").onclick = () => center(ws);
el("minus").onclick = () => ws.zoomCenter(-1);
el("plus").onclick = () => ws.zoomCenter(1);
el("undo").onclick = () => (editingArt ? undoArt(false) : ws.undo(false));
el("redo").onclick = () => (editingArt ? undoArt(true) : ws.undo(true));
window.addEventListener("keydown", (e) => {
  if (dialog.open || !(e.ctrlKey || e.metaKey)) return;
  if (e.key.toLowerCase() === "s") {
    e.preventDefault();
    el("save").click();
  }
  if (editingArt && e.key.toLowerCase() === "z" && e.target !== title) {
    e.preventDefault();
    undoArt(e.shiftKey);
  }
});
window.addEventListener("pagehide", synchronize);
async function boot() {
  let latest: Project | undefined;
  try {
    latest = (await projects())[0];
    if (latest) decode(latest);
  } catch {
    latest = undefined;
  }
  if (latest) open(latest);
  else create(starter(true), "Star Catcher");
}
void boot();
el("palette").onclick = () => {
  const show = el("palette").getAttribute("aria-pressed") !== "true";
  el("palette").setAttribute("aria-pressed", String(show));
  el("coding").classList.toggle("folded",!show);
  ws.getFlyout()?.setVisible(show);
  ws.resize();
};
