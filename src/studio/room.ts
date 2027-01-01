import compsoc from "../assets/logos/compsoc.png?url";
import { rack, notebook, card as businessCard, mug } from "./layout";
import * as T from "three";
import {
  add,
  box,
  cylinder,
  paint,
  weather,
  print,
  label,
  ink,
  cream,
  orange,
} from "./geometry";
function lamp(scene: T.Scene) {
  const brass = new T.MeshStandardMaterial({
    color: "#ce9761",
    metalness: 0.4,
    roughness: 0.36,
  });
  const enamel = new T.MeshStandardMaterial({
    color: "#ef5420",
    roughness: 0.35,
  });
  const lamp = add(scene, new T.Group(), 0.58, 0, -0.17);
  cylinder(lamp, ink, 0.096, 0.015, 0, 0.008, 0);
  cylinder(lamp, enamel, 0.069, 0.023, 0, 0.024, 0, 0.094);
  function arm(x: number, y: number, u: number, v: number) {
    for (const i of [-1, 1])
      box(
        lamp,
        ink,
        0.011,
        Math.hypot(u - x, v - y),
        0.012,
        (x + u) / 2,
        (y + v) / 2,
        0.016 * i,
      ).rotation.z = -Math.atan2(u - x, v - y);
    cylinder(lamp, brass, 0.019, 0.058, x, y, 0).rotation.x = Math.PI / 2;
  }
  arm(0, 0.045, 0.086, 0.328);
  arm(0.086, 0.328, -0.14, 0.505);
  const shade = add(lamp, new T.Group(), -0.14, 0.505, 0);
  shade.rotation.z = -0.49;
  shade.rotation.x = -0.19;
  cylinder(shade, brass, 0.021, 0.068, 0, 0, 0).rotation.x = Math.PI / 2;
  cylinder(shade, enamel, 0.042, 0.08, 0, -0.048, 0);
  cylinder(shade, enamel, 0.043, 0.104, 0, -0.137, 0, 0.113);
  cylinder(shade, ink, 0.115, 0.008, 0, -0.189, 0);
  const bulb = new T.MeshBasicMaterial({ color: 0xfff1af });
  cylinder(shade, bulb, 0.109, 0.006, 0, -0.195, 0);
  const light = add(shade, new T.PointLight(0xffbb64, 0.19, 0.85), 0, -0.24, 0);
  const halo = paint(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "#ffdf8a99");
    g.addColorStop(0.24, "#ffb25955");
    g.addColorStop(1, "#ff981200");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  const flare = add(
    shade,
    new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    ),
    0,
    -0.209,
    0.09,
  );
  flare.scale.setScalar(0.52);
  return (on: boolean) => {
    bulb.color.set(on ? 0xfff1af : 0x9f8052);
    light.visible = flare.visible = on;
  };
}
function accessories(scene: T.Scene, refresh: () => void) {
  const book = add(scene, new T.Group(), notebook.x, 0.023, notebook.z);
  book.rotation.order = "YXZ";
  book.rotation.y = -0.14;
  book.rotation.x = -Math.PI / 2;
  const cover = paint(640, 704, (c) => {
    c.fillStyle = "#b34c2e";
    c.fillRect(0, 0, 640, 704);
    // Faded cloth and exposed fibres at the corners.
    for (const x of [0, 640]) {
      for (const y of [0, 704]) {
        const fade = c.createRadialGradient(x, y, 0, x, y, 108);
        fade.addColorStop(0, "#ffe7b9");
        fade.addColorStop(0.25, "#edb27b88");
        fade.addColorStop(1, "#bd6c3900");
        c.fillStyle = fade;
        c.fillRect(0, 0, 640, 704);
      }
    }
    c.fillStyle = "#efdeb7";
    c.fillRect(88, 123, 435, 314);
    c.fillStyle = ink;
    c.font = "900 116px sans-serif";
    c.fillText("MY", 108, 252);
    c.font = "900 102px sans-serif";
    c.fillText("BACKGROUND", 108, 380, 395);
    c.fillRect(108, 403, 395, 6);
    weather(c, 21);
  });
  const cloth = new T.MeshStandardMaterial({
    map: cover,
    roughness: 0.94,
    bumpMap: cover,
    bumpScale: 0.00055,
  });
  const pages = paint(256, 96, (c) => {
    c.fillStyle = "#e3d1a5";
    c.fillRect(0, 0, 256, 96);
    for (let y = 0; y < 96; y += 3) {
      c.fillStyle = y % 12 ? "#aa845650" : "#845f3980";
      c.fillRect(0, y, 256, 1);
    }
    weather(c, 33);
  });
  box(book, "#753928", 0.218, 0.241, 0.004, 0, 0, -0.013);
  box(
    book,
    new T.MeshStandardMaterial({ map: pages }),
    0.212,
    0.235,
    0.022,
    0,
    0,
    0,
  );
  box(book, cloth, 0.218, 0.241, 0.004, 0, 0, 0.013, 0.002);
  box(book, "#352c29", 0.01, 0.244, 0.033, 0.083, 0, 0);
  const coil = new T.TorusGeometry(0.018, 0.0019, 6, 24);
  const wire = new T.MeshStandardMaterial({
    color: "#514c41",
    roughness: 0.38,
    metalness: 0.5,
  });
  for (let i = 0; i < 13; i++) {
    const ring = add(
      book,
      new T.Mesh(coil, wire),
      -0.104,
      0.106 - i * 0.0178,
      0,
    );
    ring.rotation.x = Math.PI / 2;
    ring.castShadow = true;
  }
  const card = add(scene, new T.Group(), businessCard.x, 0.006, businessCard.z);
  card.rotation.order = "YXZ";
  card.rotation.y = 0.105;
  card.rotation.x = -Math.PI / 2;
  box(card, cream, 0.19, 0.098, 0.005, 0, 0, 0);
  print(card, label("JAKUB ZEMAN", ink, cream), 0.162, 0.045, 0, 0.005, 0.003);
  box(card, orange, 0.15, 0.006, 0.001, 0, -0.026, 0.003);
  // A ceramic mug and coffee surface.
  const cup = add(scene, new T.Group(), mug.x, 0, mug.z);
  cylinder(cup, "#d8caa6", 0.054, 0.116, 0, 0.058, 0, 0.046);
  cylinder(cup, "#361e16", 0.048, 0.001, 0, 0.116, 0);
  add(
    cup,
    new T.Mesh(
      new T.TorusGeometry(0.032, 0.009, 12, 32),
      new T.MeshStandardMaterial({ color: cream }),
    ),
    0.056,
    0.058,
    0,
  );
  // Sample a square around the emblem, stopping before the first letter.
  // Match the arc length to the decal height and follow the mug taper.
  const logo = new T.TextureLoader().load(compsoc, refresh);
  logo.colorSpace = T.SRGBColorSpace;
  logo.offset.set(0.04, 0.08);
  logo.repeat.set(0.42, 0.84);
  logo.anisotropy = 4;
  add(
    cup,
    new T.Mesh(
      new T.CylinderGeometry(0.05335, 0.0481, 0.076, 40, 1, true, -0.73, 1.5),
      new T.MeshBasicMaterial({
        map: logo,
        transparent: true,
        depthWrite: false,
      }),
    ),
    0,
    0.062,
    0,
  );
}
function poster(scene: T.Scene) {
  const poster = paint(512, 680, (c) => {
    c.fillStyle = "#e9dcb6";
    c.fillRect(0, 0, 512, 680);
    c.fillStyle = "#233437";
    c.fillRect(23, 23, 466, 634);
    const colors = ["#e95736", "#f97939", "#f69442", "#f9ad55", "#ffcd77"];
    c.save();
    c.beginPath();
    c.arc(256, 242, 176, 0, Math.PI * 2);
    c.clip();
    colors.forEach((v, i) => {
      c.fillStyle = v;
      c.fillRect(50, 66 + i * 70, 415, 67);
    });
    c.restore();
    for (let i = 0; i < 14; i++) {
      c.strokeStyle = "#99c3b0";
      c.lineWidth = 2;
      c.beginPath();
      for (let x = 28; x < 485; x += 3)
        c.lineTo(
          x,
          408 +
            10 * i +
            35 * Math.sin(x * 0.022 + i * 0.09) +
            9 * Math.cos(x * 0.042),
        );
      c.stroke();
    }
    c.font = "bold 40px monospace";
    c.fillStyle = cream;
    c.fillText("GALWAY   53°N", 52, 621);
  });
  box(scene, ink, 0.4, 0.52, 0.025, -0.56, 0.458, -0.56);
  print(scene, poster, 0.38, 0.5, -0.56, 0.458, -0.546);
}
export function room(scene: T.Scene, refresh: () => void) {
  poster(scene);
  accessories(scene, refresh);
  box(scene, "#193639", 1.36, 0.007, 0.5, -0.091, 0, 0.194, 0.008);
  box(scene, "#362a23", 5, 0.039, 0.043, 0, 0.02, -0.56);
  for (let i = -9; i <= 9; i++)
    box(scene, "#203738", 0.006, 2, 0.014, i * 0.23, 0.6, -0.576, 0);
  // Soft contact shadows anchor the props even when the lamp is off.
  const shade = paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 5, 64, 64, 64);
    g.addColorStop(0, "#080506ce");
    g.addColorStop(1, "#00000000");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  for (const [x, z, w, d] of [
    [0, 0, 0.84, 0.68],
    [rack.x, rack.z + 0.04, 0.61, 0.49],
    [notebook.x, notebook.z, 0.37, 0.39],
    [businessCard.x, businessCard.z, 0.29, 0.16],
    [mug.x, mug.z, 0.19, 0.17],
    [0.57, -0.17, 0.36, 0.33],
    [0, 0.3, 0.69, 0.32],
  ]) {
    const shadow = print(scene, shade, w, d, x, 0.004, z);
    shadow.rotation.x = -Math.PI / 2;
    shadow.material.depthWrite = false;
  }
  return lamp(scene);
}
