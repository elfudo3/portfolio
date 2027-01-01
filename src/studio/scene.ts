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
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(1.65, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 12);
  const wood = paint(1024, 512, (c) => {
    c.fillStyle = "#935435";
    c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 3500; i++) {
      const y = Math.random() * 512;
      c.fillStyle = i % 2 ? "#2214141a" : "#ffcb8212";
      c.fillRect(
        Math.random() * 1250 - 450,
        y,
        Math.random() * 700,
        Math.random() * 1.7,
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
  let frame = 0,
    zoom = false,
    lit = true,
    dirty = true;
  function request() {
    if (!frame && !document.hidden && !studio.hidden)
      frame = requestAnimationFrame(render);
  }
  function invalidate() {
    dirty = true;
    request();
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
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const span = zoom
      ? Math.max(0.44, (0.55 * h) / w)
      : Math.max(0.82, (1.54 * h) / w);
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.right = (span * w) / h / 2;
    camera.left = -camera.right;
    camera.position.set(zoom ? 0 : 0.18, zoom ? 0.42 : 1.04, 2.6);
    camera.lookAt(0, zoom ? 0.38 : 0.255, 0.04);
    camera.updateProjectionMatrix();
    if (dirty) {
      crt.draw();
      dirty = false;
    }
    renderer.render(scene, camera);
  }
  function resize() {
    if (studio.hidden) return;
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    invalidate();
  }
  new ResizeObserver(resize).observe(canvas);
  document.addEventListener("visibilitychange", invalidate);
  document.addEventListener("motionchange", invalidate);
  canvas.addEventListener("webglcontextlost", () => {
    delete studio.dataset.ready;
    studio.dataset.fallback = "true";
  });
  studio.dataset.ready = "true";
  resize();
  return {
    react(state) {
      crt.avatar.react(state);
      invalidate();
    },
    sync() {
      zoom = false;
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
      zoom = value;
      request();
    },
    async play() {
      zoom = true;
      request();
    },
  };
}
