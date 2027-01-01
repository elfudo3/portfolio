import { disciplines, tapes } from "../disciplines";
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
  const bar = archive.querySelector<HTMLElement>(".reading-bar")!;
  const eject = document.getElementById("eject")!;
  const keyLabel = eject.querySelector(".key-label")!;
  const title = bar.querySelector(".reading-title")!;
  const serial = bar.querySelector(".serial")!;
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
  const announcement = studio.querySelector<HTMLElement>("#location")!;
  let pending = "";
  let loaded = -1;
  const term = terminal(studio, (action) => scene?.react(action), locate);
  function clearHint() {
    pending = "";
    delete studio.dataset.tape;
    delete studio.dataset.project;
    delete studio.dataset.hint;
    announcement.textContent = "";
  }
  function leaveMonitor(duration = 1600) {
    studio.classList.remove("zoom");
    term.input.blur();
    scene?.focus(false, duration);
  }
  function locate(id: string) {
    const target = document.getElementById(id);
    const tape = target?.closest(".tape")?.id;
    const index = disciplines.findIndex((d) => d === tape);
    if (!tape || index < 0) {
      clearHint();
      leaveMonitor();
      if (id !== "portfolio") navigate(id);
      return;
    }
    const project = target?.matches(".project");
    pending = project ? id : "";
    studio.dataset.tape = tape;
    studio.dataset.project = project
      ? target.querySelector(".project-title")!.textContent!.trim()
      : target!.getAttribute("aria-label")!;
    studio.dataset.hint = "Insert tape 0" + (index + 1);
    announcement.textContent =
      studio.dataset.project + ". " + studio.dataset.hint + " to continue.";
    leaveMonitor(1500);
    studio
      .querySelector<HTMLElement>('[data-object="' + tape + '"]')!
      .focus({ preventScroll: true });
  }
  function enterMonitor() {
    version++;
    clearHint();
    studio.classList.add("zoom");
    scene?.focus(true);
  }
  term.input.addEventListener("focus", enterMonitor);
  function route() {
    ++version;
    const previous = loaded;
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
    loaded = disciplines.findIndex((d) => d === tape?.id);
    clearHint();
    term.reset();
    studio.classList.remove("zoom");
    if (desk) delete body.dataset.reading;
    else body.dataset.reading = mode;
    studio.hidden = !desk;
    archive.hidden = desk;
    document.dispatchEvent(new Event("viewchange"));
    bar.hidden = desk;
    scene?.sync();
    if (desk) {
      window.scrollTo(0, 0);
      const restore = last;
      last = null;
      const ticket = version;
      function restoreFocus() {
        if (ticket === version && !studio.hidden)
          restore?.focus({ preventScroll: true });
      }
      if (previous >= 0 && scene)
        void scene.play(previous, true).then(restoreFocus);
      else if (restore && !scene) {
        // A direct link loads the desk for the first time on return.
        void loading?.then(() => {
          if (document.activeElement === body) restoreFocus();
        });
      } else restoreFocus();
      return;
    }
    const playing = mode === "tape";
    const discipline = disciplines[loaded] ?? "software";
    const object = playing
      ? discipline
      : mode === "book"
        ? "experience"
        : "links";
    last = studio.querySelector<HTMLElement>('[data-object="' + object + '"]');
    title.textContent = playing
      ? "Now playing"
      : mode === "book"
        ? "My background"
        : "Contact";
    serial.textContent = playing ? tapes[discipline].serial : "";
    keyLabel.textContent = playing ? "Eject" : "Back to desk";
    eject.setAttribute(
      "aria-label",
      playing ? "Eject tape and return to desk" : "Back to desk",
    );
    if (body.dataset.motion === "on")
      archive.animate(
        [
          { opacity: 0, transform: "scale(.985)" },
          { opacity: 1, transform: "scale(1)" },
        ],
        { duration: 480, easing: "ease-out" },
      );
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
    const index = disciplines.findIndex((d) => d === id);
    const destination = id === studio.dataset.tape && pending ? pending : id;
    clearHint();
    if (scene && index >= 0) await scene.play(index);
    if (key === version) navigate(destination);
  }
  studio.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("button,a");
    if (!el || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    click();
    if (el.dataset.object === "screen") {
      term.input.focus({ preventScroll: true });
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
        clearHint();
        leaveMonitor();
        studio
          .querySelector<HTMLElement>('[data-object="screen"]')!
          .focus({ preventScroll: true });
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
  studio.querySelector(".console")!.addEventListener("focusout", (event) => {
    const next = (event as FocusEvent).relatedTarget;
    if (
      next !== studio.querySelector("#unzoom") &&
      next instanceof Node &&
      !studio.querySelector(".console")!.contains(next) &&
      studio.classList.contains("zoom")
    )
      leaveMonitor();
  });
  let interacted = !!location.hash;
  function skip() {
    interacted = true;
    if (studio.dataset.sequence === "intro") scene?.sync();
  }
  studio.querySelector<HTMLButtonElement>("#skip-intro")!.onclick = skip;
  window.addEventListener("pointerdown", skip, true);
  window.addEventListener("keydown", skip, true);
  let loading: Promise<void> | undefined;
  function loadScene() {
    if (loading || studio.hidden) return;
    loading = import("./scene")
      .then((m) =>
        m.mount(studio, (button) => {
          click();
          void select(button.hash.slice(1));
        }),
      )
      .then((s) => {
        scene = s;
        s.sync();
        if (document.activeElement === term.input) {
          s.focus(true);
          return;
        }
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
    term.reset();
    leaveMonitor();
    studio
      .querySelector<HTMLElement>('[data-object="screen"]')!
      .focus({ preventScroll: true });
  };
  route();
}
