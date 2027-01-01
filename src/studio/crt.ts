import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createAvatar } from "./avatar";
import { paint, add } from "./geometry";
export async function computer(
  scene: T.Scene,
  base: string,
  input: HTMLInputElement,
  status: HTMLElement,
  invalidate: () => void,
) {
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
  const glow = add(
    scene,
    new T.PointLight(0x54fcd2, 0.016, 0.43),
    0,
    0.38,
    0.23,
  );
  function draw() {
    c.fillStyle = glass;
    c.fillRect(0, 0, 1024, 848);
    const message = status.parentElement!.hidden ? "" : status.textContent!;
    const engaged = input.value || message;
    avatar.draw(c, engaged ? 372 : 236, engaged ? 8 : 16, engaged ? 280 : 552);
    c.textAlign = "center";
    c.fillStyle = "#a5ffde";
    c.shadowColor = "#48e7b5";
    c.shadowBlur = 14;
    c.font = "bold 76px monospace";
    if (!engaged) {
      c.fillText("Hi, I’m Jakub.", 512, 545);
      c.font = "48px monospace";
      c.fillText("Pick a tape or type", 512, 648);
      c.fillText("below to explore.", 512, 712);
    } else {
      c.font = "bold 54px monospace";
      c.fillText(
        "> " + (input.value.slice(-22) || "elfudo") + "_",
        512,
        335,
        900,
      );
      c.font = "40px monospace";
      let line = "",
        y = 420;
      const rows = [
        message,
        ...Array.from(
          status.nextElementSibling!.children,
          (a) => "· " + a.textContent,
        ),
      ];
      for (const row of rows) {
        for (const word of row.split(" ")) {
          if (c.measureText(line + word).width > 902) {
            c.fillText(line, 512, y);
            y += 52;
            line = "";
          }
          line += word + " ";
        }
        if (y < 782) c.fillText(line, 512, y, 900);
        line = "";
        y += 52;
      }
    }
    c.shadowBlur = 0;
    c.fillStyle = "#00141832";
    for (let y = 0; y < 848; y += 6) c.fillRect(0, y, 1024, 2);
    map.needsUpdate = true;
  }
  return { avatar, draw, glow };
}
