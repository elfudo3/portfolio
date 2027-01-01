import * as T from "three";
import { rack, notebook, card } from "./layout";
import { disciplines } from "../disciplines";
export function controls(studio: HTMLElement) {
  const positions: Record<string, number[]> = {
    screen: [0, 0.396, 0.13, 0.3, 0.245],
    experience: [notebook.x, 0.04, notebook.z, 0.218, 0.09],
    links: [card.x, 0.008, card.z, 0.19, 0.052],
    lamp: [0.396, 0.404, -0.16, 0.19, 0.14],
  };
  disciplines.forEach(
    (id, i) =>
      (positions[id] = [
        rack.x + Math.sin(rack.yaw) * 0.138,
        0.42 - i * 0.066,
        rack.z + Math.cos(rack.yaw) * 0.138,
        0.33,
        0.065,
      ]),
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
