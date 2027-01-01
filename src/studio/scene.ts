import { cassettes } from "./cassettes";
import { controls } from "./targets";
import { room } from "./room";
import * as T from "three";
import type { Stage } from "./app";
import { computer } from "./crt";
import { add, box, paint } from "./geometry";
export async function mount(
  studio: HTMLElement,
  input: HTMLInputElement,
  status: HTMLElement,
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
  const switchLamp = room(scene);
  const deck = cassettes(scene);
  const align = controls(studio);
  const motion = () => document.body.dataset.motion === "on";
  let anim: { start: number; index: number; done: () => void } | undefined;
  let hover = "",
    progress = 0,
    offset = 0;
  function cancel() {
    anim?.done();
    anim = undefined;
    deck.update();
    renderer.shadowMap.needsUpdate = true;
    roomDirty = true;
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
    if (!motion() || studio.classList.contains("compact")) return;
    const rect = canvas.getBoundingClientRect();
    offset = ((e.clientX - rect.left) / rect.width - 0.5) * 0.084;
    request();
  };
  let roomDirty = true,
    frame = 0,
    zoom = false,
    lit = true,
    dirty = true;
  function request(full = true) {
    roomDirty ||= full;
    if (!frame && !document.hidden && !studio.hidden)
      frame = requestAnimationFrame(render);
  }
  function invalidate() {
    dirty = true;
    request(false);
  }
  const crt = await computer(
    scene,
    studio.dataset.base!,
    input,
    status,
    invalidate,
  );
  function render() {
    frame = 0;
    if (studio.hidden || document.hidden) return;
    if (!roomDirty && dirty && !anim) {
      crt.draw();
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
    const t = anim ? Math.min(1, (performance.now() - anim.start) / 1200) : 0;
    deck.update(anim?.index, t, motion() ? hover : "");
    const target = anim ? T.MathUtils.smoothstep(t, 0.68, 1) : Number(zoom);
    progress =
      motion() && !anim ? T.MathUtils.lerp(progress, target, 0.22) : target;
    if (Math.abs(progress - target) > 0.002 || anim) request();
    if (anim && t === 1) {
      anim.done();
      anim = undefined;
    }
    const span = T.MathUtils.lerp(
      mobile ? Math.max(0.79, (0.61 * h) / w) : Math.max(0.86, (1.58 * h) / w),
      Math.max(0.41, (0.5 * h) / w),
      progress,
    );
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.right = (span * w) / h / 2;
    camera.left = -camera.right;
    camera.position.set(
      (0.16 + (motion() ? offset : 0)) * (1 - progress),
      1.04 - 0.62 * progress,
      2.6,
    );
    camera.lookAt(0, 0.255 + progress * 0.125, 0.04);
    camera.updateProjectionMatrix();
    if (dirty) {
      crt.draw();
      dirty = false;
    }
    renderer.render(scene, camera);
    if (!mobile) align(camera, w, h);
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
    if (!motion()) cancel();
    roomDirty = true;
    invalidate();
  });
  canvas.addEventListener("webglcontextlost", () => {
    cancel();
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
      cancel();
      progress = 0;
      zoom = false;
      studio.classList.remove("zoom");
      crt.avatar.sync();
      resize();
    },
    lamp() {
      lit = !lit;
      switchLamp(lit);
      sky.intensity = lit ? 1.5 : 0.7;
      key.intensity = lit ? 1.65 : 0.35;
      request();
    },
    focus(value) {
      if (studio.dataset.fallback) return;
      if (!value) cancel();
      zoom = value;
      studio.classList.toggle("zoom", value);
      request();
    },
    async play(index) {
      cancel();
      zoom = false;
      studio.classList.remove("zoom");
      if (
        studio.dataset.fallback ||
        !motion() ||
        studio.classList.contains("compact")
      )
        return;
      return new Promise<void>((done) => {
        anim = { start: performance.now(), index, done };
        request();
      });
    },
  };
}
