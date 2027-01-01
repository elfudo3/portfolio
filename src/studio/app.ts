import { disciplines } from "../disciplines";
import { terminal } from "./terminal";
export interface Stage {
  react: (action: "typing" | "enter" | "idle") => void;
  intro: () => void;
  play: (index: number, reverse?: boolean) => Promise<void>;
  sync: () => void;
  lamp: () => void;
  focus: (zoom: boolean, duration?: number) => void;
}
export function boot() {
  const studio = document.getElementById("studio")!;
  const archive = document.getElementById("archive")!;
  const eject = document.getElementById("eject")!;
  const body = document.body;
  const text = document.getElementById("desk-return")!;
  if (new URLSearchParams(location.search).get("view") === "text") {
    text.hidden = false;
    return;
  }
  let scene: Stage | undefined;
  let version = 0;
  let last: HTMLElement | null = null;
  function navigate(id: string) {
    location.hash = id;
  }
  const term = terminal(
    studio,
    (action) => scene?.react(action),
    (id) => void select(id),
  );
  function route() {
    ++version;
    const id = location.hash.slice(1);
    const target = document.getElementById(id);
    const tape = target?.closest(".tape");
    const mode =
      tape || id === "tapes"
        ? "tape"
        : ["experience", "education", "leadership", "about"].includes(id)
          ? "book"
          : id === "links"
            ? "card"
            : "";
    const desk = !mode;
    if (desk) delete body.dataset.reading;
    else body.dataset.reading = mode;
    studio.hidden = !desk;
    archive.hidden = desk;
    document.dispatchEvent(new Event("viewchange"));
    eject.hidden = desk;
    eject.textContent = mode === "tape" ? "Eject · Desk" : "Back to desk";
    scene?.sync();
    if (desk) {
      window.scrollTo(0, 0);
      if (last) {
        last.focus({ preventScroll: true });
        last = null;
      }
      return;
    }
    if (target?.matches(".project"))
      target.querySelector("details")!.open = true;
    const focus = target?.matches(".project")
      ? target.querySelector("summary")!
      : mode === "book" && id === "about"
        ? document.getElementById("experience")!
        : target;
    requestAnimationFrame(() => {
      if (archive.hidden) return;
      if (focus && !focus.hasAttribute("tabindex") && !focus.matches("summary"))
        focus.tabIndex = -1;
      focus?.focus({ preventScroll: true });
      if (
        id.startsWith("project-") ||
        id.endsWith("-work") ||
        id === "education" ||
        id === "leadership"
      )
        focus?.scrollIntoView({ block: "start" });
      else window.scrollTo(0, 0);
    });
  }
  const sound = studio.querySelector<HTMLButtonElement>("#audio")!;
  let audio: AudioContext | undefined;
  function click() {
    if (!audio || sound.getAttribute("aria-pressed") !== "true") return;
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      now = audio.currentTime;
    osc.type = "triangle";
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.055);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(now + 0.08);
  }
  sound.onclick = () => {
    audio ??= new AudioContext();
    void audio.resume();
    const on = sound.getAttribute("aria-pressed") !== "true";
    sound.setAttribute("aria-pressed", String(on));
    sound.textContent = "Sound " + (on ? "on" : "off");
  };
  const motion = studio.querySelector<HTMLButtonElement>("#animate")!;
  function update() {
    const on = body.dataset.motion === "on";
    motion.hidden = matchMedia("(prefers-reduced-motion: reduce)").matches;
    motion.setAttribute("aria-pressed", String(on));
    motion.textContent = "Motion " + (on ? "on" : "off");
  }
  motion.onclick = () =>
    document.querySelector<HTMLButtonElement>(".motion")!.click();
  update();
  document.addEventListener("motionchange", update);
  async function select(id: string) {
    const key = ++version;
    const index = disciplines.findIndex(
      (d) =>
        d === id || document.getElementById(id)?.closest(".tape")?.id === d,
    );
    last =
      document.activeElement instanceof HTMLElement &&
      studio.contains(document.activeElement)
        ? document.activeElement
        : term.input;
    if (scene && index >= 0) await scene.play(index);
    if (key === version) navigate(id);
  }
  studio.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("button,a");
    if (!el || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    click();
    if (el.dataset.object === "screen") {
      term.input.focus();
      scene?.focus(true);
    }
    if (el.dataset.object === "lamp") {
      el.setAttribute(
        "aria-pressed",
        String(el.getAttribute("aria-pressed") !== "true"),
      );
      scene?.lamp();
    }
    if (el instanceof HTMLAnchorElement && el.hash) {
      e.preventDefault();
      void select(el.hash.slice(1));
    }
  };
  window.addEventListener("hashchange", route);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (studio.hidden) navigate("portfolio");
      else {
        version++;
        term.reset();
        term.input.blur();
        scene?.focus(false);
      }
    } else if (
      !studio.hidden &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      e.key.length === 1 &&
      e.key !== " " &&
      document.activeElement !== term.input
    )
      term.input.focus();
  });
  term.input.addEventListener("blur", (e) => {
    if (e.relatedTarget !== studio.querySelector("#unzoom"))
      scene?.focus(false);
  });
  let interacted = !!location.hash;
  function skip() {
    interacted = true;
    if (studio.dataset.sequence === "intro") scene?.sync();
  }
  window.addEventListener("pointerdown", skip, true);
  window.addEventListener("keydown", skip, true);
  let loading = false;
  function loadScene() {
    if (loading || studio.hidden) return;
    loading = true;
    void import("./scene")
      .then((m) => m.mount(studio))
      .then((s) => {
        scene = s;
        s.sync();
        if (!interacted && !studio.hidden && body.dataset.motion === "on") {
          try {
            if (sessionStorage.getItem("desk-intro")) return;
            sessionStorage.setItem("desk-intro", "seen");
          } catch {
            /* The page still works in private browsing. */
          }
          s.intro();
        }
      })
      .catch(() => {
        studio.dataset.fallback = "true";
      });
  }
  document.addEventListener("viewchange", loadScene);
  studio.querySelector<HTMLButtonElement>("#unzoom")!.onclick = () => {
    scene?.focus(false);
    term.input.focus();
  };
  route();
}
