import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createAvatar } from "./avatar";
import { paint, add } from "./geometry";
import { introFrame } from "./timing";

export async function computer(
  scene: T.Scene,
  studio: HTMLElement,
  invalidate: () => void,
) {
  const base = studio.dataset.base!;
  const { scene: model } = await new GLTFLoader().loadAsync(
    base + "workstation.glb",
  );
  model.rotation.y = -Math.PI / 2;
  scene.add(model);
  model.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  const screen = model.getObjectByName("CRT_Screen") as T.Mesh;
  const map = paint(1024, 848, () => {});
  map.flipY = false;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  screen.material = new T.MeshBasicMaterial({ map });
  const c = (map.image as HTMLCanvasElement).getContext("2d")!;
  const avatar = createAvatar(base, invalidate);
  const glass = c.createRadialGradient(512, 424, 50, 512, 424, 630);
  glass.addColorStop(0, "#133535");
  glass.addColorStop(1, "#041213");
  add(scene, new T.PointLight(0x54fcd2, 0.016, 0.43), 0, 0.38, 0.23);
  function draw(intro?: number) {
    const opening = intro === undefined ? null : introFrame(intro);
    c.fillStyle = glass;
    c.fillRect(0, 0, 1024, 848);
    c.textAlign = "center";
    c.fillStyle = "#a5ffde";
    c.shadowColor = "#48e7b5";
    c.shadowBlur = 10;
    if (opening) {
      c.save();
      c.globalAlpha = Math.max(0, 1 - 2 * opening.face);
      c.font = "bold 54px monospace";
      c.textAlign = "left";
      const lines = opening.text.split("\n");
      lines.forEach((line, i) => {
        const y = 393 + 78 * i;
        c.fillText(line, 112, y);
        if (i === lines.length - 1 && opening.cursor)
          c.fillRect(115 + c.measureText(line).width, y - 42, 28, 48);
      });
      c.globalAlpha = 1;
      c.fillStyle = "rgba(0,0,0," + (1 - opening.power) + ")";
      c.fillRect(0, 0, 1024, 848);
      c.restore();
    }
    if (!opening && studio.classList.contains("zoom")) {
      avatar.draw(c, 372, 5, 280);
    } else if (!opening || opening.face > 0.5) {
      c.globalAlpha = opening ? 2 * opening.face - 1 : 1;
      avatar.draw(c, 236, 16, 552);
      c.font = "bold 76px monospace";
      c.fillText(studio.dataset.project || "Hi, I’m Jakub.", 512, 545, 910);
      c.font = "bold 51px monospace";
      c.fillText(studio.dataset.hint || "Pick a tape or type", 512, 648, 900);
      c.fillText(
        studio.dataset.hint ? "to continue." : "help to explore.",
        512,
        716,
      );
    }
    c.globalAlpha = 1;
    c.shadowBlur = 0;
    c.fillStyle = "#00141832";
    for (let y = 0; y < 848; y += 6) c.fillRect(0, y, 1024, 2);
    map.needsUpdate = true;
  }
  return { avatar, draw, screen };
}
