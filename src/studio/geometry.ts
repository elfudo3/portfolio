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
