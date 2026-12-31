// Adapted from React Bits Liquid Drag by David Haz (public/react-bits-license.txt).
// One edge drives both the HTML masks and the transparent full-viewport lens.
import { shaderProgram } from "./gl";
const vertex = `#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 uv=vec2(p.x,1.-p.y);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 fragColor;
uniform vec3 ink;
uniform vec4 wave;
float bell(float x){return exp(-x*x);}
void main(){
 float y=uv.y-wave.z;
 float bow=bell(y*3.5);
 float edge=wave.x+wave.y*(.024*cos(uv.y*6.28-.45)-.14*bow);
 float x=(uv.x-edge)*wave.w;
 float lens=bell(x*14.);
 float ridge=x+.012*sin(uv.y*12.+wave.x*8.);
 float gleam=.55*bell(x*180.)+.22*bell(ridge*56.)+.25*bell((ridge-.038)*135.);
 gleam+=.16*bell((ridge+.045)*90.)+.11*bell((ridge+.079)*140.);
 float a=abs(wave.y)*min(.93,.18*bell(x*5.)+.34*lens+gleam);
 vec3 light=mix(ink,vec3(1.),gleam);
 fragColor=vec4(light*a,a);
}`;

function makeLens() {
  const canvas = document.createElement("canvas");
  canvas.className = "liquid";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
  });
  if (!gl) return;
  const program = shaderProgram(gl, vertex, fragment);
  if (!program) return;
  const wave = gl.getUniformLocation(program, "wave");
  const ink = gl.getUniformLocation(program, "ink");
  canvas.addEventListener("webglcontextlost", () => canvas.remove());
  return {
    mount(color: string) {
      if (gl.isContextLost()) return;
      const scale = Math.min(
        devicePixelRatio,
        1600 / innerWidth,
        1600 / innerHeight,
      );
      canvas.width = Math.round(innerWidth * scale);
      canvas.height = Math.round(innerHeight * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const rgb = parseInt(color.slice(1), 16);
      gl.uniform3f(
        ink,
        (rgb >> 16) / 255,
        ((rgb >> 8) & 255) / 255,
        (rgb & 255) / 255,
      );
      document.body.append(canvas);
    },
    draw(edge: number, amount: number, y: number, dir: number) {
      gl.uniform4f(wave, edge, amount, y, dir);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    clear() {
      canvas.remove();
    },
  };
}

export function lens() {
  const light = makeLens();
  const field = document.querySelector<HTMLElement>(".terminal")!;
  return (from: HTMLElement, to: HTMLElement, dir: number) => {
    const oldHero = from.querySelector<HTMLElement>(".hero")!;
    const newHero = to.querySelector<HTMLElement>(".hero")!;
    const rect = oldHero.getBoundingClientRect();
    const width = innerWidth,
      height = innerHeight;
    to.classList.add("incoming");
    to.inert = true;
    to.style.top = oldHero.offsetTop + "px";
    to.hidden = false;
    const accent = getComputedStyle(to).getPropertyValue("--accent").trim();
    field.style.setProperty("--next", accent);
    light?.mount(accent);
    return {
      draw(progress: number, y: number) {
        const amount = dir * Math.min(1, progress * 7, (1 - progress) * 7);
        const edge = dir > 0 ? 1 - progress : progress;
        const points = Array.from({ length: 49 }, (_, index) => {
          const v = index / 48;
          const x =
            edge +
            amount *
              (0.024 * Math.cos(v * 6.28 - 0.45) -
                0.14 * Math.exp(-(((v - y) * 3.5) ** 2)));
          return [x * width, v * height];
        });
        function mask(right: boolean, local: boolean) {
          const boundary = right ? "100%" : "0%";
          const line = points
            .map(
              ([x, v]) =>
                (x - (local ? rect.left : 0)).toFixed(1) +
                "px " +
                (v - (local ? rect.top : 0)).toFixed(1) +
                "px",
            )
            .join(",");
          return (
            "polygon(" +
            boundary +
            " -200vh," +
            line +
            "," +
            boundary +
            " 300vh)"
          );
        }
        oldHero.style.clipPath = mask(dir < 0, true);
        newHero.style.clipPath = mask(dir > 0, true);
        field.style.setProperty("--sweep", mask(dir > 0, false));
        // Keep selectable HTML crisp while the two tape images bend towards the lens.
        for (const [hero, sign] of [
          [oldHero, -1],
          [newHero, 1],
        ] as const) {
          hero.style.setProperty("--bend", sign * amount * 3 + "%");
          hero.style.setProperty("--tilt", -8 + sign * amount * 6 + "deg");
        }
        light?.draw(edge, amount, y, dir);
      },
      clear() {
        light?.clear();
        to.hidden = true;
        to.inert = false;
        to.classList.remove("incoming");
        to.style.top = "";
        for (const hero of [oldHero, newHero]) {
          hero.style.clipPath = "";
          hero.style.removeProperty("--bend");
          hero.style.removeProperty("--tilt");
        }
        field.style.removeProperty("--next");
        field.style.removeProperty("--sweep");
      },
    };
  };
}
