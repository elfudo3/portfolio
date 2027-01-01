import { rack as placement } from "./layout";
import type { Carry } from "./drag";
import { ramp } from "./timing";
import * as T from "three";
import { disciplines, tapes } from "../disciplines";
import {
  add,
  box,
  cylinder,
  paint,
  print,
  label,
  ink,
  cream,
  orange,
} from "./geometry";
const colors = ["#7defc0", "#6ec5ff", "#ffbc49", "#ff7560"];

export function cassettes(scene: T.Scene) {
  const rack = add(scene, new T.Group(), placement.x, 0.005, placement.z);
  rack.rotation.y = placement.yaw;
  box(rack, ink, 0.374, 0.314, 0.204, 0, 0.323, 0, 0.009);
  box(rack, "#13191a", 0.35, 0.27, 0.005, 0, 0.316, 0.104);
  print(rack, label("SELECT A TAPE", cream, ink), 0.21, 0.026, 0, 0.464, 0.104);
  const slots = disciplines.map((id, i) => {
    const y = 0.415 - i * 0.066;
    const item = add(rack, new T.Group(), 0, y, 0.031);
    box(item, "#35322f", 0.336, 0.059, 0.213, 0, 0, 0, 0.006);
    const spine = paint(864, 144, (c) => {
      c.fillStyle = colors[i];
      c.fillRect(0, 0, 864, 144);
      c.fillStyle = ink;
      c.fillRect(14, 12, 120, 120);
      c.font = "bold 70px monospace";
      c.fillStyle = colors[i];
      c.fillText("0" + (i + 1), 31, 96);
      c.fillStyle = ink;
      c.font = "900 74px sans-serif";
      c.fillText(tapes[id].label.toUpperCase(), 164, 99, 518);
      for (let j = 0; j < 4; j++) {
        c.beginPath();
        const x = 702 + j * 34;
        c.moveTo(x, 114);
        c.lineTo(x + 32, 30);
        c.lineTo(x + 51, 30);
        c.lineTo(x + 19, 114);
        c.fill();
      }
    });
    print(item, spine, 0.324, 0.052, 0, 0, 0.107);
    // The face of each cassette appears as it slides out and tilts.
    box(item, colors[i], 0.307, 0.002, 0.146, 0, 0.03, 0);
    box(item, ink, 0.211, 0.005, 0.069, 0, 0.032, 0);
    for (const x of [-0.067, 0.067]) {
      cylinder(item, cream, 0.027, 0.005, x, 0.036, 0);
      cylinder(item, ink, 0.015, 0.006, x, 0.039, 0);
    }
    const rim = box(
      item,
      new T.MeshBasicMaterial({ color: colors[i] }),
      0.345,
      0.063,
      0.008,
      0,
      0,
      0.087,
    );
    rim.visible = false;
    return { id, item, y, rim };
  });
  // The player has a full-width horizontal tray with space for the unscaled tape.
  for (const x of [-0.19, 0.19])
    box(rack, cream, 0.018, 0.17, 0.3, x, 0.085, 0.026);
  for (const y of [0.023, 0.16])
    box(rack, cream, 0.365, y < 0.1 ? 0.046 : 0.02, 0.3, 0, y, 0.026);
  box(rack, ink, 0.364, 0.105, 0.009, 0, 0.097, -0.118);
  const drawer = add(rack, new T.Group(), 0, 0, 0);
  box(drawer, ink, 0.356, 0.012, 0.246, 0, 0.057, 0.048);
  box(drawer, ink, 0.355, 0.092, 0.012, 0, 0.098, 0.18);
  box(drawer, "#404846", 0.33, 0.077, 0.004, 0, 0.098, 0.187);
  const reels = [-0.067, 0.067].map((x) => {
    const wheel = add(drawer, new T.Group(), x, 0.098, 0.19);
    cylinder(wheel, ink, 0.033, 0.004, 0, 0, 0).rotation.x = Math.PI / 2;
    cylinder(wheel, cream, 0.017, 0.007, 0, 0, 0).rotation.x = Math.PI / 2;
    box(wheel, ink, 0.007, 0.026, 0.004, 0, 0, 0.004);
    return wheel;
  });
  const key = box(rack, orange, 0.047, 0.022, 0.021, 0.145, 0.024, 0.18);
  for (let i = 0; i < 3; i++)
    box(rack, ink, 0.014, 0.022, 0.016, 0.063 + i * 0.019, 0.024, 0.18);
  print(rack, label("STEREO", ink, cream), 0.107, 0.023, -0.113, 0.025, 0.179);
  const led = add(
    scene,
    new T.PointLight(0xffaa44, 0, 0.85),
    placement.x + 0.13,
    0.29,
    0.45,
  );
  function update(index = -1, ms = 0, hover = "", hint = "") {
    const tray = ramp(ms, 260, 850) - ramp(ms, 1820, 700);
    drawer.position.z = 0.274 * tray;
    key.position.z = 0.18 - 0.012 * ramp(ms, 2490, 200);
    const spin = Math.max(0, ms - 2560) / 1000;
    for (const reel of reels)
      reel.rotation.z = (10 * spin * spin) / (spin + 0.45);
    led.intensity = index < 0 ? 0 : 0.26 * ramp(ms, 2370, 580);
    if (index >= 0) led.color.set(colors[index]);
    slots.forEach(({ item, y, id, rim }, i) => {
      const play = index === i;
      const out = play ? ramp(ms, 0, 700) : 0;
      const lower = play ? ramp(ms, 700, 1100) : 0;
      const slide = play ? ramp(ms, 1820, 700) : 0;
      const arc = Math.sin(lower * Math.PI);
      rim.visible = hint === id && index < 0;
      item.position.set(
        -0.023 * arc,
        y + (0.093 - y) * lower + 0.028 * arc,
        0.031 +
          0.291 * out -
          0.274 * slide +
          0.04 * arc +
          (index < 0 ? (hint === id ? 0.046 : hover === id ? 0.018 : 0) : 0),
      );
      item.rotation.x = 0.39 * arc;
      item.rotation.z = -0.065 * arc;
    });
  }
  // Intersect the pointer ray with a plane in front of the equipment.
  // Keep the grab independent of the camera angle and viewport scale.
  const ray = new T.Raycaster();
  const plane = new T.Plane(new T.Vector3(0, 0, 1), -1.08);
  const point = new T.Vector3();
  function positionGuide(
    camera: T.OrthographicCamera,
    canvas: HTMLCanvasElement,
    guide: HTMLElement,
  ) {
    const bounds = canvas.getBoundingClientRect();
    const scale = bounds.height / (camera.top - camera.bottom);
    const player = rack
      .localToWorld(new T.Vector3(0, 0.085, 0.29))
      .project(camera);
    guide.style.left =
      canvas.offsetLeft + ((1 + player.x) * bounds.width) / 2 + "px";
    guide.style.top =
      canvas.offsetTop + ((1 - player.y) * bounds.height) / 2 + "px";
    guide.style.width = 0.396 * scale + "px";
    guide.style.height = 0.187 * scale + "px";
  }
  function carry(
    state: Carry,
    camera: T.OrthographicCamera,
    canvas: HTMLCanvasElement,
  ) {
    const bounds = canvas.getBoundingClientRect();
    drawer.position.z = 0.274 * state.tray;
    const { item, rim } = slots[state.index];
    rim.visible = false;
    const x = (state.x - bounds.left) / bounds.width;
    const y = Math.min(0.91, (state.y - bounds.top) / bounds.height);
    ray.setFromCamera(new T.Vector2(2 * x - 1, 1 - 2 * y), camera);
    ray.ray.intersectPlane(plane, point);
    rack.worldToLocal(point);
    item.position.lerp(point, state.weight);
    item.rotation.x = 0.52 * state.weight;
    item.rotation.z = -0.035 * state.weight;
  }
  return { update, carry, positionGuide };
}
