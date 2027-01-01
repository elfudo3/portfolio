function e(){let e=function(){let e=document.createElement(`canvas`);e.className=`liquid`,e.setAttribute(`aria-hidden`,`true`);let t=e.getContext(`webgl2`,{alpha:!0,antialias:!1,depth:!1});if(!t)return;let n=function(e,t,n){let r=e.createProgram();if(!r)return null;for(let[i,a]of[[e.VERTEX_SHADER,t],[e.FRAGMENT_SHADER,n]]){let t=e.createShader(i);if(!t)return e.deleteProgram(r),null;e.shaderSource(t,a),e.compileShader(t),e.attachShader(r,t),e.deleteShader(t)}return e.linkProgram(r),e.getProgramParameter(r,e.LINK_STATUS)?(e.useProgram(r),r):(e.deleteProgram(r),null)}(t,`#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 uv=vec2(p.x,1.-p.y);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`,`#version 300 es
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
}`);if(!n)return;let r=t.getUniformLocation(n,`wave`),i=t.getUniformLocation(n,`ink`);return e.addEventListener(`webglcontextlost`,()=>e.remove()),{mount(n){if(t.isContextLost())return;let r=Math.min(devicePixelRatio,1600/innerWidth,1600/innerHeight);e.width=Math.round(innerWidth*r),e.height=Math.round(innerHeight*r),t.viewport(0,0,e.width,e.height);let a=parseInt(n.slice(1),16);t.uniform3f(i,(a>>16)/255,(a>>8&255)/255,(a&255)/255),document.body.append(e)},draw(e,n,i,a){t.uniform4f(r,e,n,i,a),t.drawArrays(t.TRIANGLES,0,3)},clear(){e.remove()}}}(),t=document.querySelector(`.terminal`);return(n,r,i)=>{let a=n.querySelector(`.hero`),o=r.querySelector(`.hero`),s=a.getBoundingClientRect(),c=innerWidth,l=innerHeight;r.classList.add(`incoming`),r.inert=!0,r.style.top=a.offsetTop+`px`,r.hidden=!1;let u=getComputedStyle(r).getPropertyValue(`--accent`).trim();return t.style.setProperty(`--next`,u),e?.mount(u),{draw(n,r){let u=i*Math.min(1,n*7,(1-n)*7),d=i>0?1-n:n,f=Array.from({length:49},(e,t)=>{let n=t/48;return[(d+u*(.024*Math.cos(n*6.28-.45)-.14*Math.exp(-(((n-r)*3.5)**2))))*c,n*l]});function p(e,t){let n=e?`100%`:`0%`,r=f.map(([e,n])=>(e-(t?s.left:0)).toFixed(1)+`px `+(n-(t?s.top:0)).toFixed(1)+`px`).join(`,`);return`polygon(`+n+` -200vh,`+r+`,`+n+` 300vh)`}a.style.clipPath=p(i<0,!0),o.style.clipPath=p(i>0,!0),t.style.setProperty(`--sweep`,p(i>0,!1));for(let[e,t]of[[a,-1],[o,1]])e.style.setProperty(`--bend`,t*u*3+`%`),e.style.setProperty(`--tilt`,-8+t*u*6+`deg`);e?.draw(d,u,r,i)},clear(){e?.clear(),r.hidden=!0,r.inert=!1,r.classList.remove(`incoming`),r.style.top=``;for(let e of[a,o])e.style.clipPath=``,e.style.removeProperty(`--bend`),e.style.removeProperty(`--tilt`);t.style.removeProperty(`--next`),t.style.removeProperty(`--sweep`)}}}}export{e as lens};