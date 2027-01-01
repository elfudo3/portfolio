import { boot } from "./studio/app";
import { setupHeadings } from "./effects/decrypt";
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
let startPreview: ReturnType<typeof lens> | undefined;
let preview: ReturnType<ReturnType<typeof lens>> | undefined;
let pending: Discipline | undefined;
let frame = 0;
let dragging:
  | { pointer: number; x: number; y: number; time: number; width: number }
  | undefined;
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
function clear() {
  cancelAnimationFrame(frame);
  preview?.clear();
  preview = undefined;
  dragging = undefined;
}
function commit(id: Discipline) {
  show(id);
  if (location.hash !== "#" + id) history.pushState({ tape: id }, "", "#" + id);
  status.textContent = tapes[id].role + " selected";
  document.dispatchEvent(new Event("tapechange"));
}
function interrupt() {
  clear();
  if (pending) commit(pending);
  pending = undefined;
}
function settle(target: Discipline | undefined, progress = 0, y = 0.5) {
  dragging = undefined;
  pending = target;
  if (!preview) {
    interrupt();
    return;
  }
  const start = performance.now();
  const end = target ? 1 : 0;
  const duration = target ? Math.max(180, 580 * (1 - progress)) : 230;
  function tick(now: number) {
    const t = Math.min(1, (now - start) / duration);
    const eased = progress === 0 ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 3;
    preview?.draw(progress + (end - progress) * eased, y);
    if (t < 1) frame = requestAnimationFrame(tick);
    else interrupt();
  }
  tick(start);
}
function choose(id: Discipline, dir: number) {
  interrupt();
  if (id !== active && motion())
    preview = startPreview?.(panel(active), panel(id), dir);
  settle(id);
}
function restore() {
  pending = undefined;
  clear();
  const hash = document
    .getElementById(location.hash.slice(1))
    ?.closest(".tape")?.id;
  const id = selectedTape(hash ? "#" + hash : location.hash);
  show(
    id,
    hash || ["#" + id, "#" + id + "-work"].includes(location.hash)
      ? id
      : "profile",
  );
}
restore();
// Firefox can resolve the initial fragment while all four static panels
// still occupy space. Re-align once after hiding the other editions.
const initialHash = location.hash;
if (["#" + active, "#" + active + "-work"].includes(initialHash)) {
  const align = () =>
    requestAnimationFrame(() => {
      if (location.hash !== initialHash) return;
      const target = document.getElementById(initialHash.slice(1))!;
      const top = target.getBoundingClientRect().top;
      if (top < 0 || top > innerHeight * 0.5)
        target.scrollIntoView({ behavior: "instant" });
    });
  if (document.readyState === "complete") align();
  else window.addEventListener("load", align, { once: true });
}
window.addEventListener("hashchange", restore);
window.addEventListener("popstate", restore);
if (new URLSearchParams(location.search).get("view") === "text") {
  // Visibility only triggers the drag hint. Selection owns the page colour.
  const enterDeck = new IntersectionObserver(
    (entries) => {
      if (
        !entries.some(
          (entry) =>
            entry.intersectionRatio >= 0.45 &&
            entry.target.parentElement === panel(active),
        )
      )
        return;
      enterDeck.disconnect();
      const hero = panel(active).querySelector<HTMLElement>(".hero")!;
      hero.classList.add("hinted");
      hero.addEventListener(
        "animationend",
        () => hero.classList.remove("hinted"),
        { once: true },
      );
    },
    { threshold: 0.45 },
  );
  collection
    .querySelectorAll(".hero")
    .forEach((hero) => enterDeck.observe(hero));
  document.addEventListener("motionchange", interrupt);
  window.addEventListener("resize", interrupt);
  window.addEventListener(
    "scroll",
    () => {
      if (preview) interrupt();
    },
    { passive: true },
  );
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      pending = undefined;
      clear();
    }
  });
  keys.forEach((key, i) => {
    key.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
        return;
      event.preventDefault();
      const id = disciplines[i];
      choose(id, Math.sign(i - disciplines.indexOf(pending ?? active)));
    });
    key.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const dir = event.key === "ArrowLeft" ? -1 : 1;
      const id = stepTape(disciplines[i], dir);
      keys[disciplines.indexOf(id)].focus();
      choose(id, dir);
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
          startPreview = (await import("./effects/liquid")).lens();
        } catch {
          /* The DOM swipe remains available. */
        }
      }
      document.addEventListener("motionchange", enhance);
      void enhance();
    },
    { rootMargin: "40px" },
  );
  collection
    .querySelectorAll(".hero")
    .forEach((hero) => nearDeck.observe(hero));

  for (const id of disciplines) {
    const host = panel(id).querySelector<HTMLElement>(".hero")!;
    host.addEventListener("pointerdown", (e) => {
      if (
        !e.isPrimary ||
        e.button !== 0 ||
        (e.target as Element).closest("a,button")
      )
        return;
      interrupt();
      if (active !== id) return;
      host.setPointerCapture(e.pointerId);
      dragging = {
        pointer: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        time: e.timeStamp,
        width: host.clientWidth,
      };
    });
    let direction = 0;
    host.addEventListener("pointermove", (e) => {
      if (dragging?.pointer !== e.pointerId) return;
      const dx = dragging.x - e.clientX;
      if (
        !preview &&
        Math.abs(e.clientY - dragging.y) > Math.max(12, Math.abs(dx))
      ) {
        clear();
        return;
      }
      if (Math.abs(dx) < 6) {
        preview?.clear();
        preview = undefined;
        return;
      }
      if (!motion() || !startPreview) return;
      if (!preview || Math.sign(dx) !== direction) {
        preview?.clear();
        direction = Math.sign(dx);
        preview = startPreview(
          panel(id),
          panel(stepTape(id, direction)),
          direction,
        );
      }
      preview.draw(
        Math.min(0.96, (Math.abs(dx) / dragging.width) * 1.65),
        e.clientY / innerHeight,
      );
    });
    host.addEventListener("pointerup", (e) => {
      if (dragging?.pointer !== e.pointerId) return;
      const dx = dragging.x - e.clientX;
      const fraction = Math.abs(dx) / dragging.width;
      const finish =
        fraction >= 0.25 ||
        (Math.abs(dx) > Math.max(34, dragging.width * 0.06) &&
          e.timeStamp - dragging.time < 320);
      settle(
        finish ? stepTape(id, Math.sign(dx)) : undefined,
        Math.min(0.96, fraction * 1.65),
        e.clientY / innerHeight,
      );
    });
    for (const event of ["pointercancel", "lostpointercapture"] as const) {
      host.addEventListener(event, (e) => {
        if (dragging?.pointer === e.pointerId) clear();
      });
    }
  }
}
// Keep the tape permalink intact for scrolling within the current edition.
document
  .querySelectorAll<HTMLAnchorElement>(
    ".brand,.explore,footer a,.skip,.sections a",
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

setupHeadings();

boot();
