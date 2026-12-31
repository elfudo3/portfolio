import "./effects/motion";
import { selectedTape } from "./disciplines";

const panels = document.querySelectorAll<HTMLElement>(".tape");
const keys = document.querySelectorAll<HTMLAnchorElement>("[data-key]");

function syncTape() {
  const id = selectedTape(location.hash);
  document.body.dataset.active = id;
  document.dispatchEvent(new Event("tapechange"));
  panels.forEach((panel) => (panel.hidden = panel.id !== id));
  keys.forEach((key) => {
    if (key.dataset.key === id) key.setAttribute("aria-current", "page");
    else key.removeAttribute("aria-current");
  });
}

syncTape();
window.addEventListener("hashchange", syncTape);
// Keep the tape permalink intact for scrolling within the current edition.
document
  .querySelectorAll<HTMLAnchorElement>(".explore,.about-link,footer a,.skip")
  .forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      target.focus({ preventScroll: true });
      target.scrollIntoView();
    });
  });

const controls = document.querySelectorAll<HTMLButtonElement>("[data-layout]");
document
  .querySelectorAll<HTMLElement>(".views")
  .forEach((group) => (group.hidden = false));
controls.forEach((button) =>
  button.addEventListener("click", () => {
    document.body.dataset.layout = button.dataset.layout;
    controls.forEach((other) =>
      other.setAttribute(
        "aria-pressed",
        String(other.dataset.layout === button.dataset.layout),
      ),
    );
  }),
);
