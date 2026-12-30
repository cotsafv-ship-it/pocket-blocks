const paths: Record<string, string> = {
  flag: "M5 22V3q4-2 8 0t7 0v10q-4 2-7 0t-8 0",
  arrow: "M3 12h18M14 5l7 7-7 7",
  loop: "M3 11V9q0-3 3-3h14l-3-3m3 3-3 3M21 13v2q0 3-3 3H4l3 3m-3-3 3-3",
  eye: "M2 12Q12-3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  star: "M12 2l3 7h7l-5.5 5 2 7-6.5-4-6.5 4 2-7L2 9h7z",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2",
  chip: "M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3",
  folder: "M3 6q0-2 2-2h5l2 3h8q1 0 1 2v9q0 2-2 2H5q-2 0-2-2zM4 10h16",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  close: "M6 6l12 12M6 18L18 6",
  pen: "M4 16L16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4",
  save: "M4 4h13l4 4v12H4zM8 4v6h8V4M8 20v-6h9v6",
  export: "M12 3v12M7 10l5 5 5-5M4 15v5h16v-5",
  moon: "M21 14a9 9 0 0 1-11-11 9 9 0 1 0 11 11z",
  help: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M9 9a3 3 0 1 1 5 2l-2 2v1M12 17v.1",
  blocks: "M3 3h7v7H3zM14 4l6-2 2 6-6 2zM3 14h7v7H3zM14 14h7v7h-7z",
  grid: "M3 3h18v18H3zM3 12h18M12 3v18",
  art: "M9 3h6v3h3v3h3v12h-6v-3H9v3H3V9h3V6h3zM9 11v2M15 11v2",
  undo: "M9 5L3 11l6 6M4 11h10q7 0 7 8",
  redo: "M15 5l6 6-6 6M20 11H10q-7 0-7 8",
  play: "M6 4l14 8-14 8z",
  pause: "M6 5h3v14H6zM15 5h3v14h-3z",
  stop: "M5 5h14v14H5z",
  restart: "M3 4v6h6M4 10a8.5 8.5 0 1 1 1 7",
  panel: "M3 4h18v16H3zM15 4v16",
  fit: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  pad: "M7 6h10q3 0 4 6l1 5q-1 5-6-1H8q-5 6-6 1l1-5q1-6 4-6zM6 11h4M8 9v4M15 12h.1M18 10h.1",
  muted: "M3 9h4l5-5v16l-5-5H3zM16 9l6 6M16 15l6-6",
  volume: "M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14",
};
export const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
export function icon(node: HTMLElement, name: string) {
  node.querySelector("svg")?.remove();
  node.insertAdjacentHTML(
    "afterbegin",
    '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="' +
      (["play", "stop", "pause"].includes(name) ? "currentColor" : "none") +
      '" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      paths[name] +
      '"/></svg>',
  );
  if (node.title) node.setAttribute("aria-label", node.title);
}
document
  .querySelectorAll<HTMLElement>("[data-icon]")
  .forEach((node) => icon(node, node.dataset.icon!));
export function notice(text: string) {
  el("notice").hidden = !text;
  el("notice").textContent = text;
}
el("theme").onclick = () => document.body.classList.toggle("dark");
el("expand").onclick = () => document.body.classList.toggle("wide");
const split = el("split");
split.onpointerdown = (e) => split.setPointerCapture(e.pointerId);
split.onpointermove = (e) => {
  if (split.hasPointerCapture(e.pointerId))
    document.documentElement.style.setProperty(
      "--panel",
      Math.min(innerWidth * 0.55, Math.max(330, innerWidth - e.clientX)) + "px",
    );
};

// A pointer click on Run should not redirect the next Menu keystroke.
document.addEventListener("click", (e) => {
  const button =
    e.target instanceof Element ? e.target.closest("button") : null;
  if (e.detail && button && button === document.activeElement) button.blur();
});
