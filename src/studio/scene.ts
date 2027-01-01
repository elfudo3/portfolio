import { tapeDrag, type Carry } from "./drag";
import {
  cameraFrame,
  introFrame,
  INTRO_MS,
  PULLBACK_MS,
  TAPE_MS,
  playback,
  ramp,
} from "./timing";
import { cassettes } from "./cassettes";
import { rack } from "./layout";
import { controls } from "./targets";
import { room } from "./room";
import * as T from "three";
import type { Stage } from "./app";
import { computer } from "./crt";
import { add, box, paint } from "./geometry";
export async function mount(
  studio: HTMLElement,
  drop: (button: HTMLAnchorElement) => void,
): Promise<Stage> {
  const canvas = studio.querySelector("canvas")!;
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    // Keep the room between video frames. Only the curved display changes at idle.
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(1.65, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 12);
  T.MathUtils.seededRandom(17);
  const wood = paint(1024, 512, (c) => {
    c.fillStyle = "#935435";
    c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 3500; i++) {
      const y = T.MathUtils.seededRandom() * 512;
      c.fillStyle = i % 2 ? "#2214141a" : "#ffcb8212";
      c.fillRect(
        T.MathUtils.seededRandom() * 1250 - 450,
        y,
        T.MathUtils.seededRandom() * 700,
        T.MathUtils.seededRandom() * 1.7,
      );
    }
  });
  wood.wrapS = wood.wrapT = T.RepeatWrapping;
  wood.repeat.set(3, 3);
  box(
    scene,
    new T.MeshStandardMaterial({ map: wood }),
    6,
    0.086,
    1.3,
    0,
    -0.043,
    0.05,
  );
  box(scene, "#203738", 6, 3, 0.04, 0, 1, -0.6);
  const sky = add(
    scene,
    new T.HemisphereLight(0xfff8ef, 0x829499, 1.5),
    0,
    1,
    0,
  );
  const key = add(scene, new T.DirectionalLight(0xffe6c1, 1.65), 1.2, 1.6, 0.6);
  key.castShadow = true;
  Object.assign(key.shadow.camera, {
    top: 1,
    bottom: -0.8,
    left: -1,
    right: 1,
    near: 0.1,
    far: 4,
  });
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.normalBias = 0.001;
  key.shadow.bias = -0.00015;
  key.shadow.radius = 4;
  add(scene, new T.DirectionalLight(0x88e8ff, 1.1), -1, 1, -1);

  const deck = cassettes(scene);
  const align = controls(studio);
  const motion = () => document.body.dataset.motion === "on";
  let transition:
    | {
        start: number;
        duration: number;
        step: (ms: number) => void;
        finish: () => void;
      }
    | undefined;
  let hover = "",
    progress = 0,
    offset = 0,
    tape = -1,
    tapeTime = 0;
  let intro: number | undefined;
  const overlay = studio.querySelector<HTMLElement>(".console")!;
  let settling: Carry | undefined;
  let dropped: Carry | undefined;
  function stop() {
    settling = undefined;
    const old = transition;
    transition = undefined;
    old?.finish();
    delete studio.dataset.sequence;
    intro = undefined;
    tape = -1;
    tapeTime = 0;
    dirty = true;
    roomDirty = true;
  }
  function animate(name: string, duration: number, step: (ms: number) => void) {
    stop();
    if (!motion() || studio.dataset.fallback) {
      step(duration);
      request();
      return Promise.resolve();
    }
    studio.dataset.sequence = name;
    return new Promise<void>((finish) => {
      transition = { start: performance.now(), duration, step, finish };
      step(0);
      request();
    });
  }
  function focus(value: boolean, duration = value ? 1800 : 1600) {
    if (studio.dataset.fallback) return;

    studio.classList.toggle("zoom", value);
    const start = progress;
    const end = Number(value);
    const time = Math.max(1, duration * Math.abs(end - start));
    void animate("camera", time, (ms) => {
      progress = cameraFrame(start, end, ms, time);
    });
  }
  for (const button of studio.querySelectorAll<HTMLElement>("[data-object]")) {
    button.onpointerenter = () => {
      hover = button.dataset.object!;
      request();
    };
    button.onpointerleave = () => {
      hover = "";
      request();
    };
  }
  canvas.parentElement!.onpointermove = (e) => {
    if (
      !motion() ||
      studio.dataset.holding ||
      studio.classList.contains("compact")
    )
      return;
    const rect = canvas.getBoundingClientRect();
    offset = ((e.clientX - rect.left) / rect.width - 0.5) * 0.084;
    request();
  };
  let roomDirty = true,
    frame = 0,
    lit = true,
    dirty = true;
  function request(full = true) {
    roomDirty ||= full;
    if (studio.dataset.ready && !frame && !document.hidden && !studio.hidden)
      frame = requestAnimationFrame(render);
  }
  function invalidate() {
    dirty = true;
    request(false);
  }
  const crt = await computer(scene, studio, invalidate);
  const switchLamp = room(scene, () => request());
  const drag = tapeDrag(
    studio,
    canvas,
    () => request(),
    (guide) => deck.positionGuide(camera, canvas, guide),
    (carry, accepted, button) => {
      if (accepted) {
        dropped = carry;
        drop(button);
      } else {
        void animate("return", 380, (ms) => {
          const remaining = 1 - ramp(ms, 0, 380);
          settling = remaining
            ? {
                ...carry,
                weight: carry.weight * remaining,
                tray: carry.tray * remaining,
              }
            : undefined;
        });
      }
    },
  );
  function render() {
    frame = 0;
    if (!studio.dataset.ready || studio.hidden || document.hidden) return;
    if (transition) {
      const ms = Math.min(
        transition.duration,
        performance.now() - transition.start,
      );
      transition.step(ms);
      if (ms === transition.duration) {
        const ended = transition;
        transition = undefined;
        delete studio.dataset.sequence;
        ended.finish();
      } else request(intro === undefined || intro >= PULLBACK_MS - 50);
    }
    if (!roomDirty && dirty) {
      crt.draw(intro);
      dirty = false;
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(crt.screen, camera);
      renderer.autoClear = true;
      return;
    }
    roomDirty = false;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const mobile = w < 760 || w / studio.clientHeight < 1.16;
    studio.classList.toggle("compact", mobile);
    deck.update(tape, tapeTime, motion() ? hover : "", studio.dataset.tape);
    if (drag.current) {
      drag.current.weight = motion() ? ramp(drag.age, 0, 170) : 1;
      drag.current.tray = motion() ? ramp(drag.age, 0, 310) : 1;
      if (drag.current.tray < 1) request();
    }
    const held = drag.current ?? settling;
    const pan =
      mobile && held && tape < 0
        ? held.tray
        : mobile && tape >= 0
          ? ramp(tapeTime, 0, 500) * (1 - ramp(tapeTime, 1800, 800))
          : 0;
    const deskSpan = mobile
      ? Math.max(0.79, (0.61 * h) / w)
      : Math.max(0.86, (1.58 * h) / w);
    const span = T.MathUtils.lerp(
      deskSpan,
      Math.max(0.39, ((mobile ? 0.34 : 0.49) * h) / w),
      progress,
    );
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.right = (span * w) / h / 2;
    camera.left = -camera.right;
    camera.position.set(
      (0.16 + (motion() ? offset : 0)) * (1 - progress) + rack.x * pan,
      1.04 - 0.62 * progress,
      2.6,
    );
    camera.lookAt(rack.x * pan, 0.255 + progress * 0.14, 0.04);
    camera.updateProjectionMatrix();
    if (held) {
      camera.updateMatrixWorld();
      deck.carry(held, camera, canvas);
      drag.refresh();
    }
    if (dirty) {
      crt.draw(intro);
      dirty = false;
    }
    renderer.render(scene, camera);
    align(camera, w, h, canvas.offsetTop);
    // Keep the native caret, selection, links and touch input inside the glass.
    const center = new T.Vector3(0, 0.396, 0.13).project(camera);
    const scale = h / span;
    overlay.style.width = 0.269 * scale + "px";
    overlay.style.height = 0.222 * scale + "px";
    overlay.style.left = ((1 + center.x) * w) / 2 + "px";
    overlay.style.top = canvas.offsetTop + ((1 - center.y) * h) / 2 + "px";
    overlay.style.opacity = studio.classList.contains("zoom")
      ? String(ramp(progress, 0.38, 0.55))
      : "0";
    studio.style.setProperty(
      "--fade",
      String(tape >= 0 ? ramp(tapeTime, 3420, 380) : 0),
    );
  }
  function resize() {
    if (studio.hidden) return;
    roomDirty = true;
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    invalidate();
  }
  new ResizeObserver(resize).observe(canvas);
  document.addEventListener("visibilitychange", invalidate);
  document.addEventListener("motionchange", () => {
    if (!motion() && transition) {
      transition.step(transition.duration);
      stop();
    }
    request();
  });
  canvas.addEventListener("webglcontextlost", () => {
    stop();
    studio.classList.remove("zoom");
    delete studio.dataset.ready;
    studio.dataset.fallback = "true";
  });
  studio.classList.toggle(
    "compact",
    innerWidth < 760 || innerWidth / innerHeight < 1.16,
  );
  studio.dataset.ready = "true";
  resize();
  return {
    react(state) {
      crt.avatar.react(state);
      invalidate();
    },
    sync() {
      stop();
      progress = 0;
      hover = "";
      studio.classList.remove("zoom");
      crt.avatar.sync();
      resize();
    },
    intro() {
      void animate("intro", INTRO_MS, (ms) => {
        intro = ms < INTRO_MS ? ms : undefined;
        progress = introFrame(ms).zoom;
        dirty = true;
      });
    },
    lamp() {
      lit = !lit;
      switchLamp(lit);
      sky.intensity = lit ? 1.5 : 0.7;
      key.intensity = lit ? 1.65 : 0.35;
      request();
    },
    focus,
    async play(index, reverse = false) {
      studio.classList.remove("zoom");
      const from = dropped;
      dropped = undefined;
      if (!motion() || studio.dataset.fallback) {
        request();
        return;
      }
      const lead = from ? 340 : 0;
      const skip = from ? 1800 : 0;
      await animate(
        reverse ? "eject" : "insert",
        TAPE_MS - skip + lead,
        (elapsed) => {
          if (from) {
            const t = ramp(elapsed, 0, lead);
            settling =
              t < 1
                ? {
                    ...from,
                    weight: from.weight * (1 - t),
                    tray: from.tray + (1 - from.tray) * t,
                  }
                : undefined;
          }
          const state = playback(skip + Math.max(0, elapsed - lead), reverse);
          tape = index;
          tapeTime = state.ms;
          progress = state.zoom;
        },
      );
      if (reverse && !transition) {
        tape = -1;
        request();
      }
    },
  };
}
