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
function load() {
  if (document.body.dataset.motion === "on") {
    document.removeEventListener("motionchange", load);
    import("./terminal")
      .then(({ startTerminal }) => startTerminal(field))
      .catch(() => {
        field.hidden = true;
      });
  }
}
document.addEventListener("motionchange", load);
if (document.readyState === "complete") load();
else window.addEventListener("load", load, { once: true });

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
