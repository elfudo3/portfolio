import "./effects/motion";
import {
  disciplines,
  selectedTape,
  stepTape,
  tapes,
  type Discipline,
} from "./disciplines";
import type { lens } from "./effects/liquid";

const collection = document.querySelector<HTMLElement>("#tapes")!;
const keys = Array.from(
  collection.querySelectorAll<HTMLAnchorElement>("[data-key]"),
);
const status = collection.querySelector<HTMLElement>(".announce")!;
const panel = (id: Discipline) => document.getElementById(id)!;
const artwork = (id: Discipline) =>
  panel(id).querySelector<HTMLElement>(".art")!;
const image = (id: Discipline) => artwork(id).querySelector("img")!;
const motion = () => document.body.dataset.motion === "on";
let active = selectedTape(location.hash);
let glass: ReturnType<typeof lens>;
let frame = 0;
let dragging:
  | {
      pointer: number;
      start: number;
      progress: number;
      direction: number;
      y: number;
      time: number;
    }
  | undefined;
let serialAnimation = 0;

function show(id: Discipline, theme: Discipline | "profile" = id) {
  active = id;
  for (const name of disciplines) panel(name).hidden = name !== id;
  for (const key of keys) {
    if (key.dataset.key === id) key.setAttribute("aria-current", "page");
    else key.removeAttribute("aria-current");
  }
  document.body.dataset.active = id;
  document.body.dataset.theme = theme;
}
function cancel() {
  dragging = undefined;
  cancelAnimationFrame(frame);
  glass?.canvas.remove();
}
function resolveSerial(id: Discipline) {
  const serial = panel(id).querySelector<HTMLElement>(".serial")!;
  const original = serial.dataset.original ?? serial.textContent!;
  serial.dataset.original = original;
  clearInterval(serialAnimation);
  document
    .querySelectorAll<HTMLElement>(".serial[data-original]")
    .forEach((el) => (el.textContent = el.dataset.original!));
  if (!motion()) return;
  let n = 0;
  serialAnimation = window.setInterval(() => {
    serial.textContent =
      original.slice(0, n) +
      original.slice(n).replace(/[A-Z0-9]/g, () =>
        Math.floor(Math.random() * 16)
          .toString(16)
          .toUpperCase(),
      );
    if (n++ === original.length || !motion()) {
      serial.textContent = original;
      clearInterval(serialAnimation);
    }
  }, 42);
}
function prepare(
  host: HTMLElement,
  to: Discipline,
  dir: number,
  from = active,
) {
  const a = image(from),
    b = image(to);
  if (!motion() || !glass) return false;
  return glass.prepare(host, dir > 0 ? a : b, dir > 0 ? b : a);
}
function draw(progress: number, dir: number, y: number) {
  glass?.render(dir > 0 ? progress : 1 - progress, dir * 1.6, y);
}
function switchTo(id: Discipline, dir: number, start = 0, y = 0.5) {
  const previous = active;
  cancel();
  show(id);
  const animate = prepare(artwork(id), id, dir, previous);
  if (previous !== id) {
    history.pushState({ tape: id }, "", "#" + id);
    status.textContent = tapes[id].role + " selected";
    resolveSerial(id);
  }
  if (animate) settleGlass(start, dir, y);
}
function settleGlass(start: number, dir: number, y: number) {
  const begin = performance.now();
  function settle(now: number) {
    const elapsed = Math.min(
      1,
      (now - begin) / Math.max(145, 435 * (1 - start)),
    );
    draw(start + (1 - start) * (1 - (1 - elapsed) ** 3), dir, y);
    if (elapsed < 1) frame = requestAnimationFrame(settle);
    else glass?.canvas.remove();
  }
  settle(begin);
}
function restore() {
  cancel();
  const id = selectedTape(location.hash);
  show(
    id,
    ["#" + id, "#" + id + "-work"].includes(location.hash) ? id : "profile",
  );
}
restore();
// Activate the first tape just once. Scrolling back never resets its colour.
const enterDeck = new IntersectionObserver(
  (entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    enterDeck.disconnect();
    document.body.dataset.theme = active;
  },
  { rootMargin: "0px 0px -25% 0px" },
);
enterDeck.observe(collection.querySelector(".hero")!);
window.addEventListener("hashchange", restore);
window.addEventListener("popstate", restore);
document.addEventListener("motionchange", cancel);
collection.querySelector<HTMLElement>(".transport")!.hidden = false;
collection
  .querySelectorAll<HTMLButtonElement>("[data-step]")
  .forEach((button) =>
    button.addEventListener("click", () => {
      const dir = Number(button.dataset.step);
      switchTo(stepTape(active, dir), dir);
    }),
  );
keys.forEach((key, i) => {
  key.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    const id = disciplines[i];
    if (id === active) {
      show(id);
      if (location.hash !== "#" + active)
        history.pushState({ tape: id }, "", "#" + id);
      return;
    }
    switchTo(id, Math.sign(i - disciplines.indexOf(active)));
  });
  key.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const dir = event.key === "ArrowLeft" ? -1 : 1;
    const id = stepTape(disciplines[i], dir);
    keys[disciplines.indexOf(id)].focus();
    if (id !== active) switchTo(id, dir);
  });
});

// Preload adjacent editions only as the deck approaches the viewport.
const nearDeck = new IntersectionObserver(
  (entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    nearDeck.disconnect();
    async function enhance() {
      if (!motion()) return;
      document.removeEventListener("motionchange", enhance);
      for (const id of disciplines) image(id).loading = "eager";
      try {
        glass = (await import("./effects/liquid")).lens();
      } catch {
        /* The DOM swipe remains available. */
      }
    }
    document.addEventListener("motionchange", enhance);
    void enhance();
  },
  { rootMargin: "40px" },
);
collection.querySelectorAll(".hero").forEach((hero) => nearDeck.observe(hero));

for (const id of disciplines) {
  const host = artwork(id);
  host.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    cancel();
    host.setPointerCapture(e.pointerId);
    const rect = host.getBoundingClientRect();
    dragging = {
      pointer: e.pointerId,
      start: e.clientX,
      progress: 0,
      direction: 0,
      y: (e.clientY - rect.top) / rect.height,
      time: e.timeStamp,
    };
  });
  host.addEventListener("pointermove", (e) => {
    if (!dragging || e.pointerId !== dragging.pointer) return;
    const delta = dragging.start - e.clientX;
    const direction = Math.sign(delta);
    if (!direction || Math.abs(delta) < 4) {
      dragging.progress = 0;
      glass?.canvas.remove();
      return;
    }
    if (direction !== dragging.direction || !glass?.canvas.isConnected) {
      prepare(host, stepTape(id, direction), direction);
      dragging.direction = direction;
    }
    dragging.progress = Math.min(
      0.99,
      (Math.abs(delta) / host.clientWidth) * 1.6,
    );
    if (glass?.canvas.isConnected)
      draw(dragging.progress, direction, dragging.y);
  });
  host.addEventListener("pointerup", (e) => {
    if (!dragging || e.pointerId !== dragging.pointer) return;
    const { start, direction, progress, y, time } = dragging;
    const dx = start - e.clientX;
    const finish =
      progress > 0.27 || (Math.abs(dx) > 28 && e.timeStamp - time < 320);
    if (finish)
      switchTo(
        stepTape(id, direction || Math.sign(dx)),
        direction || Math.sign(dx),
        progress,
        y,
      );
    else if (progress && glass?.canvas.isConnected) {
      dragging = undefined;
      settleGlass(1 - progress, -direction, y);
    } else cancel();
  });
  host.addEventListener("lostpointercapture", (e) => {
    if (dragging?.pointer === e.pointerId) cancel();
  });
  host.addEventListener("pointercancel", cancel);
}
// Keep the tape permalink intact for scrolling within the current edition.
document
  .querySelectorAll<HTMLAnchorElement>(
    ".explore,.about-link,footer a,.skip,.sections a,.text-link,.all-skills",
  )
  .forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      target.focus({ preventScroll: true });
      target.scrollIntoView({ behavior: motion() ? "smooth" : "instant" });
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

const menu = document.querySelector<HTMLButtonElement>("#menu-switch")!;
const navigation = document.querySelector<HTMLElement>(".sections")!;
menu.hidden = false;
function setMenu(open: boolean) {
  menu.setAttribute("aria-expanded", String(open));
}
menu.addEventListener("click", () =>
  setMenu(menu.getAttribute("aria-expanded") !== "true"),
);
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target as Node)) setMenu(false);
});
document.addEventListener("focusin", (e) => {
  if (e.target !== menu && !navigation.contains(e.target as Node))
    setMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});
