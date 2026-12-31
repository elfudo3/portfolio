const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const toggle = document.querySelector<HTMLButtonElement>(".motion")!;
let paused = false;
try {
  paused = localStorage.getItem("elfudo-motion") === "off";
} catch {
  /* Private storage can be disabled. */
}
function apply() {
  const active = !reduce.matches && !paused;
  document.body.dataset.motion = active ? "on" : "off";
  toggle.hidden = reduce.matches;
  toggle.setAttribute("aria-pressed", String(active));
  toggle.title = active ? "Pause motion" : "Enable motion";
  document.dispatchEvent(new Event("motionchange"));
}
toggle.addEventListener("click", () => {
  paused = !paused;
  try {
    localStorage.setItem("elfudo-motion", paused ? "off" : "on");
  } catch {
    /* Keep the in-memory preference. */
  }
  apply();
});
reduce.addEventListener("change", apply);
apply();
const field = document.querySelector<HTMLCanvasElement>(".terminal canvas")!;

let worker: Worker | undefined;
let ready = false;
function resize() {
  worker?.postMessage({ width: innerWidth, height: innerHeight });
}
function syncField() {
  const enabled = document.body.dataset.motion === "on";
  field.hidden = !enabled || !ready;
  if (enabled && !worker && field.transferControlToOffscreen) {
    try {
      worker = new Worker(new URL("./terminal.ts", import.meta.url), {
        type: "module",
      });
      const canvas = field.transferControlToOffscreen();
      worker.onmessage = ({ data }) => {
        ready = data === "ready";
        field.hidden = !ready || document.body.dataset.motion !== "on";
      };
      worker.onerror = () => {
        field.hidden = true;
        worker?.terminate();
      };
      worker.postMessage({ canvas }, [canvas]);
      resize();
    } catch {
      worker?.terminate();
      field.hidden = true;
    }
  }
  worker?.postMessage({ run: enabled && !document.hidden });
}
window.addEventListener("resize", resize);
document.addEventListener("visibilitychange", syncField);
document.addEventListener("motionchange", syncField);
window.addEventListener(
  "pointermove",
  (e) => {
    if (!field.hidden)
      worker?.postMessage({
        x: e.clientX / innerWidth,
        y: e.clientY / innerHeight,
      });
  },
  { passive: true },
);
document.documentElement.addEventListener("pointerleave", () =>
  worker?.postMessage({ x: -1, y: -1 }),
);
if (document.readyState === "complete") syncField();
else window.addEventListener("load", syncField, { once: true });
const collection = document.querySelector("#tapes")!;
function updateTheme() {
  const box = collection.getBoundingClientRect();
  const inDeck =
    box.top < innerHeight * 0.55 && box.bottom > innerHeight * 0.35;
  document.body.dataset.theme = inDeck
    ? document.body.dataset.active
    : "profile";
}
window.addEventListener("scroll", updateTheme, { passive: true });
window.addEventListener("resize", updateTheme);
document.addEventListener("tapechange", updateTheme);
requestAnimationFrame(updateTheme);
