(function(){function e(e,t,n){let r=e.createProgram();if(!r)return null;for(let[i,a]of[[e.VERTEX_SHADER,t],[e.FRAGMENT_SHADER,n]]){let t=e.createShader(i);if(!t)return e.deleteProgram(r),null;e.shaderSource(t,a),e.compileShader(t),e.attachShader(r,t),e.deleteShader(t)}return e.linkProgram(r),e.getProgramParameter(r,e.LINK_STATUS)?(e.useProgram(r),r):(e.deleteProgram(r),null)}let t=[[`.###.`,`#..##`,`#.#.#`,`##..#`,`.###.`],[`..#..`,`.##..`,`..#..`,`..#..`,`.###.`],[`####.`,`....#`,`.###.`,`#....`,`#####`],[`####.`,`....#`,`.###.`,`....#`,`####.`],[`#..#.`,`#..#.`,`#####`,`...#.`,`...#.`],[`#####`,`#....`,`####.`,`....#`,`####.`],[`.###.`,`#....`,`####.`,`#...#`,`.###.`],[`#####`,`....#`,`...#.`,`..#..`,`..#..`],[`.###.`,`#...#`,`.###.`,`#...#`,`.###.`],[`.###.`,`#...#`,`.####`,`....#`,`.###.`],[`.###.`,`#...#`,`#####`,`#...#`,`#...#`],[`####.`,`#...#`,`####.`,`#...#`,`####.`],[`.####`,`#....`,`#....`,`#....`,`.####`],[`####.`,`#...#`,`#...#`,`#...#`,`####.`],[`#####`,`#....`,`####.`,`#....`,`#####`],[`#####`,`#....`,`####.`,`#....`,`#....`],[`.....`,`..#..`,`.###.`,`..#..`,`.....`],[`.....`,`.....`,`.###.`,`.....`,`.....`],[`.#...`,`..#..`,`...#.`,`..#..`,`.#...`],[`....#`,`...#.`,`..#..`,`.#...`,`#....`],[`.....`,`#.#.#`,`.###.`,`#.#.#`,`.....`],[`.....`,`#####`,`.....`,`#####`,`.....`],[`.....`,`.....`,`.....`,`.....`,`#####`]].map(e=>e.reduce((e,t,n)=>{let r=e;for(let e=0;e<5;e++)t[e]===`#`&&(r+=2**(n*5+e));return r},0)),n=`#version 300 es
uniform vec2 size, pointer;
uniform float tick, spacing;
const float uNoiseAmp=1.0;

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

flat out uint bits;
out float level;
const uint glyphs[${t.length}]=uint[](${t.map(e=>e+`u`).join(`,`)});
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
}`;function r(t){let r=t.getContext(`webgl2`,{alpha:!0,antialias:!1,depth:!1,preserveDrawingBuffer:!1});if(!r)return;let i=e(r,n,`#version 300 es
precision highp float;
precision highp int;
flat in uint bits;
in float level;
out vec4 color;
void main(){
 ivec2 pixel=ivec2(gl_PointCoord*5.);
 uint mask=1u<<uint(pixel.y*5+pixel.x);
 color=vec4((bits&mask)==0u?0.:level);
}`);if(!i)return;let a=e=>r.getUniformLocation(i,e),o=a(`size`),s=a(`spacing`),c=a(`tick`),l=a(`pointer`),u=-1,d=-1,f=-1,p=-1,m=0,h=0,g=0;function _(e,n){let i=Math.min(1,1600/e);t.width=Math.round(e*i),t.height=Math.round(n*i);let a=Math.max(3,Math.round(15*i));g=Math.ceil(t.width/a)*Math.ceil(t.height/a),r.viewport(0,0,t.width,t.height),r.uniform2f(o,t.width,t.height),r.uniform1f(s,a)}function v(e){h=requestAnimationFrame(v),e-m<65||(m=e,f+=(u-f)*.35,p+=(d-p)*.35,r.uniform1f(c,e/1e3),r.uniform2f(l,f,p),r.clear(r.COLOR_BUFFER_BIT),r.drawArrays(r.POINTS,0,g))}t.addEventListener(`webglcontextlost`,()=>{cancelAnimationFrame(h),postMessage(`lost`)}),self.onmessage=({data:e})=>{e.width&&_(e.width,e.height),`x`in e&&(u=e.x,d=e.y),`run`in e&&(cancelAnimationFrame(h),e.run&&!r.isContextLost()&&(h=requestAnimationFrame(v)))},postMessage(`ready`)}self.onmessage=({data:e})=>r(e.canvas)})();