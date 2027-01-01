import * as T from "three";
import { disciplines } from "../disciplines";
export function controls(studio: HTMLElement) {
  const positions: Record<string, number[]> = {
    screen: [0, 0.396, 0.13, 0.3, 0.245],
    experience: [0.46, 0.098, 0.16, 0.218, 0.204],
    links: [0.47, 0.012, 0.34, 0.19, 0.063],
    lamp: [0.396, 0.404, -0.16, 0.19, 0.14],
  };
  disciplines.forEach(
    (id, i) => (positions[id] = [-0.43, 0.42 - i * 0.066, 0.176, 0.33, 0.065]),
  );
  const nodes = Array.from(
    studio.querySelectorAll<HTMLElement>("[data-object]"),
  );
  return (
    camera: T.OrthographicCamera,
    width: number,
    height: number,
    top: number,
  ) => {
    const scale = width / (camera.right - camera.left);
    for (const node of nodes) {
      const [x, y, z, w, h] = positions[node.dataset.object!];
      const p = new T.Vector3(x, y, z).project(camera);
      node.style.setProperty("--hit-left", ((1 + p.x) * width) / 2 + "px");
      node.style.setProperty(
        "--hit-top",
        top + ((1 - p.y) * height) / 2 + "px",
      );
      node.style.setProperty("--hit-width", w * scale + "px");
      node.style.setProperty("--hit-height", h * scale * 0.96 + "px");
    }
  };
}
