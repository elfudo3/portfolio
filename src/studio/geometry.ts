import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
type Surface = string | T.Material;
export const ink = "#202628",
  cream = "#ead9b5",
  orange = "#ff6926";
export function add<O extends T.Object3D>(
  group: T.Object3D,
  object: O,
  x: number,
  y: number,
  z: number,
) {
  group.add(object);
  object.position.set(x, y, z);
  return object;
}
function mesh(
  g: T.Object3D,
  shape: T.BufferGeometry,
  c: Surface,
  x: number,
  y: number,
  z: number,
) {
  const m = add(
    g,
    new T.Mesh(
      shape,
      typeof c === "string"
        ? new T.MeshStandardMaterial({ color: c, roughness: 0.72 })
        : c,
    ),
    x,
    y,
    z,
  );
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
export function box(
  g: T.Object3D,
  c: Surface,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  r = 0.003,
) {
  return mesh(
    g,
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
    c,
    x,
    y,
    z,
  );
}
export function cylinder(
  g: T.Object3D,
  c: Surface,
  r: number,
  h: number,
  x: number,
  y: number,
  z: number,
  r2 = r,
) {
  return mesh(g, new T.CylinderGeometry(r, r2, h, 40), c, x, y, z);
}
export function paint(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
// Bake small variations into the canvas once. Keep wear stable across reloads.
export function weather(c: CanvasRenderingContext2D, seed = 1) {
  const { width, height } = c.canvas;
  const pixels = c.getImageData(0, 0, width, height);
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const edge = Math.min(x, y, width - x - 1, height - y - 1);
      const patina =
        5 * Math.sin(x / 54 + Math.sin(y / 31)) + 3 * Math.cos(y / 17);
      const grain = 36 * (random() - 0.5) + patina - Math.max(0, 12 - edge) * 2;
      const i = 4 * (y * width + x);
      for (let channel = 0; channel < 3; channel++)
        pixels.data[i + channel] += grain;
    }
  }
  c.putImageData(pixels, 0, 0);
  c.save();
  for (let i = 0; i < width / 2; i++) {
    const y = random() ** 3 * height * 0.45;
    c.fillStyle = i % 3 ? "#fff0c644" : "#462f1c33";
    c.fillRect(
      random() * width,
      i % 2 ? height - y : y,
      1 + random() ** 4 * 19,
      1 + random() * 2,
    );
  }
  c.restore();
}

export function print(
  g: T.Object3D,
  map: T.Texture,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
) {
  const face = add(
    g,
    new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: true }),
    ),
    x,
    y,
    z,
  );
  return face;
}
export function label(text: string, color = cream, bg = ink) {
  return paint(640, 128, (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, 640, 128);
    c.fillStyle = color;
    c.font = "bold 80px monospace";
    c.textAlign = "center";
    c.fillText(text, 320, 92, 580);
  });
}
