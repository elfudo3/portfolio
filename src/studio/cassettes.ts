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
const ease = (t: number) => T.MathUtils.smoothstep(t, 0, 1);
export function cassettes(scene: T.Scene) {
  const rack = add(scene, new T.Group(), -0.45, 0.005, 0.038);
  rack.rotation.y = 0.16;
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
    return { id, item, y };
  });
  box(rack, "#c9b894", 0.398, 0.168, 0.301, 0, 0.085, 0.026, 0.008);
  const door = add(rack, new T.Group(), -0.061, 0.036, 0.18);
  box(door, ink, 0.232, 0.114, 0.015, 0, 0.057, 0);
  box(door, "#49504b", 0.212, 0.09, 0.005, 0, 0.057, 0.009);
  const reels = [-0.055, 0.055].map((x) => {
    const reel = add(door, new T.Group(), x, 0.057, 0.015);
    cylinder(reel, ink, 0.039, 0.006, 0, 0, 0).rotation.x = Math.PI / 2;
    cylinder(reel, cream, 0.021, 0.008, 0, 0, 0).rotation.x = Math.PI / 2;
    box(reel, ink, 0.008, 0.032, 0.004, 0, 0, 0.005);
    return reel;
  });
  const key = box(rack, orange, 0.047, 0.03, 0.021, 0.147, 0.05, 0.18);
  for (let i = 0; i < 3; i++)
    box(rack, ink, 0.014, 0.029, 0.016, 0.072 + i * 0.019, 0.05, 0.18);
  for (let i = 0; i < 6; i++)
    box(rack, ink, 0.099, 0.004, 0.004, 0.122, 0.089 + i * 0.009, 0.179);
  print(rack, label("STEREO", ink, cream), 0.107, 0.023, 0.12, 0.148, 0.179);
  const led = add(
    scene,
    new T.PointLight(0xffaa44, 0, 0.85),
    -0.32,
    0.29,
    0.45,
  );
  function update(index = -1, t = 0, hover = "") {
    door.rotation.x = 0.55 * (ease(t / 0.33) - ease((t - 0.58) / 0.19));
    key.position.z = 0.18 - 0.012 * ease((t - 0.73) / 0.05);
    for (const reel of reels) reel.rotation.z = 10 * Math.max(0, t - 0.65);
    led.intensity = index < 0 ? 0 : 0.22 * ease(t / 0.6);
    if (index >= 0) led.color.set(colors[index]);
    slots.forEach(({ item, y, id }, i) => {
      const play = index === i;
      const out = play ? ease(t / 0.28) : 0;
      const lower = play ? ease((t - 0.27) / 0.33) : 0;
      const enter = play ? ease((t - 0.57) / 0.15) : 0;
      item.position.set(
        -0.06 * lower,
        y + 0.024 * out + (0.09 - y - 0.024) * lower,
        0.031 +
          0.268 * out -
          0.163 * enter +
          (id === hover && index < 0 ? 0.024 : 0),
      );
      item.rotation.x = lower * 1.52;
      item.scale.setScalar(1 - 0.48 * lower);
    });
  }
  return { update };
}
