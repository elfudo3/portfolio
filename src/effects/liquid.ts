// Adapted from React Bits Liquid Drag by David Haz (public/react-bits-license.txt).
// Only the cassette cutouts are composited. Type and links stay in the document.
import { shaderProgram } from "./gl";
const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = vec2(p.x, 1.0 - p.y);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 fragColor;
uniform sampler2D imageA, imageB;
uniform float progress,velocity,pointerY;
const vec3 effects=vec3(1.,.75,.9);
float bell(float x){return exp(-x*x);}
vec4 sampleTape(sampler2D tex,vec2 p,float offset,float split) {
 vec2 q=(p-.5)*1.28;
 float a=offset*.16;
 q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
 q.x+=offset*.10;
 q+=.5;
 if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))return vec4(0.);
 vec4 c=texture(tex,q);
 c.r=texture(tex,q-vec2(split,0.)).r;
 c.b=texture(tex,q+vec2(split,0.)).b;
 return c;
}
void main() {
  float amount = smoothstep(0.0, 0.18, min(progress, 1.0 - progress));
  float speed = clamp(velocity, -3.0, 3.0);
  float y = uv.y - pointerY;
  float bow = bell(y * 3.45);
  float curl = cos(uv.y * 6.28 - 0.45) * 0.017;
  float edge = 1.125 - 1.25 * progress + amount * (curl + 0.035 * speed - 0.185 * tanh(speed * 0.62) * bow);
  float d = uv.x - edge;
  float w = 1.0 + 0.08 * sin(uv.y * 5.4 - progress * 4.0) - 0.16 * bow;
  float x = d / w;
  float lens = bell(x * (14.0 + 2.0 * bow));
  float band = bell(x * 6.2);
  vec2 p = uv;
  p.x += (x * 1.22 * lens - 0.004 * sin(x * 48.0) * band + 0.012 * speed * band) * amount * effects.x;
  p.y += (y * 0.023 * lens + 0.013 * sin(uv.y * 7.5 + x * 21.0) * band) * amount * effects.x;
  float split = (0.006 * lens + 0.0018 * band) * effects.y * amount;
  float mixEdge = smoothstep(-0.014, 0.014, d);
  vec4 scene=mix(sampleTape(imageA,p,progress,split),sampleTape(imageB,p,progress-1.0,split),mixEdge);
  vec3 color=scene.rgb;
  float ridge = x + 0.023 * cos(uv.y * 6.28) + 0.008 + 0.008 * sin(uv.y * 14.0);
  float glint = smoothstep(-1.25, 1.25, speed);
  float gleam = 0.19 * bell(ridge * 63.0) + 0.095 * bell(ridge * 34.0);
  gleam += mix(0.23, 0.035, glint) * bell((ridge + 0.083) * 90.0);
  gleam += mix(0.052, 0.223, glint) * bell((ridge - 0.134) * 92.0);
  gleam += 0.075 * bell((ridge - 0.207) * 52.0) + 0.061 * bell((ridge + 0.174) * 44.0);
  color += amount * effects.z * (gleam * (1.0 - color * 0.62) + 0.13 * band * (0.53 - color));
  fragColor = vec4(min(color,vec3(scene.a)),scene.a);
}`;

export function lens() {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
  });
  if (!gl) return;
  const program = shaderProgram(gl, vertex, fragment);
  if (!program) return;
  canvas.setAttribute("aria-hidden", "true");
  const uniforms = ["progress", "velocity", "pointerY"].map((n) =>
    gl.getUniformLocation(program, n),
  );
  const textures = [gl.createTexture(), gl.createTexture()];
  gl.uniform1i(gl.getUniformLocation(program, "imageB"), 1);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  canvas.addEventListener("webglcontextlost", () => canvas.remove());
  return {
    canvas,
    prepare(
      host: HTMLElement,
      first: HTMLImageElement,
      second: HTMLImageElement,
    ) {
      const unready = [first, second].some(
        (img) => !img.complete || !img.naturalWidth,
      );
      if (gl.isContextLost() || unready) return false;
      canvas.width = Math.min(
        1200,
        Math.round(host.clientWidth * 1.17 * devicePixelRatio),
      );
      canvas.height = Math.round(canvas.width / 1.5);
      gl.viewport(0, 0, canvas.width, canvas.height);
      [first, second].forEach((img, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, textures[i]);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          img,
        );
      });
      host.append(canvas);
      return true;
    },
    render(progress: number, speed: number, y: number) {
      gl.uniform1f(uniforms[0], progress);
      gl.uniform1f(uniforms[1], speed);
      gl.uniform1f(uniforms[2], y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
