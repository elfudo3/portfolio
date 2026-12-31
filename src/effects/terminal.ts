// Font and noise field adapted from React Bits Faulty Terminal, David Haz.
// See public/react-bits-license.txt. Render one point per glyph to cap GPU work.
import { shaderProgram } from "./gl";
const FONT = [
  [".###.", "#..##", "#.#.#", "##..#", ".###."],
  ["..#..", ".##..", "..#..", "..#..", ".###."],
  ["####.", "....#", ".###.", "#....", "#####"],
  ["####.", "....#", ".###.", "....#", "####."],
  ["#..#.", "#..#.", "#####", "...#.", "...#."],
  ["#####", "#....", "####.", "....#", "####."],
  [".###.", "#....", "####.", "#...#", ".###."],
  ["#####", "....#", "...#.", "..#..", "..#.."],
  [".###.", "#...#", ".###.", "#...#", ".###."],
  [".###.", "#...#", ".####", "....#", ".###."],
  [".###.", "#...#", "#####", "#...#", "#...#"],
  ["####.", "#...#", "####.", "#...#", "####."],
  [".####", "#....", "#....", "#....", ".####"],
  ["####.", "#...#", "#...#", "#...#", "####."],
  ["#####", "#....", "####.", "#....", "#####"],
  ["#####", "#....", "####.", "#....", "#...."],
  [".....", "..#..", ".###.", "..#..", "....."],
  [".....", ".....", ".###.", ".....", "....."],
  [".#...", "..#..", "...#.", "..#..", ".#..."],
  ["....#", "...#.", "..#..", ".#...", "#...."],
  [".....", "#.#.#", ".###.", "#.#.#", "....."],
  [".....", "#####", ".....", "#####", "....."],
  [".....", ".....", ".....", ".....", "#####"],
];

const FONT_BITS = FONT.map((rows) =>
  rows.reduce((bits, row, r) => {
    let value = bits;
    for (let c = 0; c < 5; c++) if (row[c] === "#") value += 2 ** (r * 5 + c);
    return value;
  }, 0),
);

const PATTERN = `
float time;

float noise(vec2 p) {
  return sin(p.x * 10.0) * sin(p.y * (3.0 + sin(time * 0.090909))) + 0.2;
}

mat2 rotate(float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, -s, s, c);
}

float fbm(vec2 p) {
  p *= 1.1;
  float f = 0.0;
  float amp = 0.5 * uNoiseAmp;
  mat2 modify0 = rotate(time * 0.02);
  f += amp * noise(p);
  p = modify0 * p * 2.0;
  amp *= 0.454545;
  mat2 modify1 = rotate(time * 0.02);
  f += amp * noise(p);
  p = modify1 * p * 2.0;
  amp *= 0.454545;
  f += amp * noise(p);
  return f;
}

float pattern(vec2 p) {
  vec2 offset1 = vec2(1.0);
  vec2 offset0 = vec2(0.0);
  mat2 rot01 = rotate(0.1 * time);
  mat2 rot1 = rotate(0.1);
  vec2 q = vec2(fbm(p + offset1), fbm(rot01 * p + offset1));
  vec2 r = vec2(fbm(rot1 * q + offset0), fbm(q + offset0));
  return fbm(p + r);
}
`;

const vertex = `#version 300 es
uniform vec2 size, pointer;
uniform float tick, spacing;
const float uNoiseAmp=1.0;
${PATTERN}
flat out uint bits;
out float level;
const uint glyphs[${FONT_BITS.length}]=uint[](${FONT_BITS.map((b) => b + "u").join(",")});
void main(){
 int cols=int(ceil(size.x/spacing));
 vec2 cell=vec2(gl_VertexID%cols,gl_VertexID/cols);
 vec2 p=(cell+.5)*spacing/size;
 time=3.+tick*.08;
 float field=pattern(cell*.012+vec2(.1,.8));
 float seed=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
 float hover=exp(-length((pointer-p)*size)/105.);
 level=(.06+smoothstep(.06,.68,field)*.87)*(.22+.78*seed)+hover*.76;
 bits=glyphs[int(mod(floor(field*9.+seed*23.),23.))];
 gl_PointSize=spacing*.72;
 gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
precision highp int;
flat in uint bits;
in float level;
out vec4 color;
void main(){
 ivec2 pixel=ivec2(gl_PointCoord*5.);
 uint mask=1u<<uint(pixel.y*5+pixel.x);
 color=vec4((bits&mask)==0u?0.:level);
}`;

// The host tints the monochrome field with a CSS blend layer.
export function startTerminal(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) return;
  const program = shaderProgram(gl, vertex, fragment);
  if (!program) return;
  const uniform = (key: string) => gl.getUniformLocation(program, key);
  const size = uniform("size"),
    spacing = uniform("spacing"),
    tick = uniform("tick"),
    pointer = uniform("pointer");
  let x = -1,
    y = -1,
    px = -1,
    py = -1,
    last = 0,
    frame = 0,
    count = 0;
  function resize() {
    const density = Math.min(1, 1600 / innerWidth);
    canvas.width = Math.round(innerWidth * density);
    canvas.height = Math.round(innerHeight * density);
    const step = Math.max(3, Math.round(15 * density));
    count = Math.ceil(canvas.width / step) * Math.ceil(canvas.height / step);
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.uniform2f(size, canvas.width, canvas.height);
    gl!.uniform1f(spacing, step);
  }
  function paint(now: number) {
    frame = requestAnimationFrame(paint);
    if (now - last < 65) return;
    last = now;
    px += (x - px) * 0.35;
    py += (y - py) * 0.35;
    gl!.uniform1f(tick, now / 1000);
    gl!.uniform2f(pointer, px, py);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.drawArrays(gl!.POINTS, 0, count);
  }
  function sync() {
    cancelAnimationFrame(frame);
    const on = document.body.dataset.motion === "on" && !gl!.isContextLost();
    canvas.hidden = !on;
    if (on && !document.hidden) frame = requestAnimationFrame(paint);
  }
  window.addEventListener(
    "pointermove",
    (e) => {
      x = e.clientX / innerWidth;
      y = e.clientY / innerHeight;
    },
    { passive: true },
  );
  document.documentElement.addEventListener("pointerleave", () => {
    x = y = -1;
  });
  document.addEventListener("visibilitychange", sync);
  document.addEventListener("motionchange", sync);
  canvas.addEventListener("webglcontextlost", () => {
    cancelAnimationFrame(frame);
    canvas.hidden = true;
  });
  window.addEventListener("resize", resize);
  resize();
  sync();
}
