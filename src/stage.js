// Draws cars as light 3D shapes: the real photo on the front, a drawn flank down each side,
// a contact shadow and a floor reflection. One WebGL2 canvas, no libraries, drawn only when something changes.
import SHAPES from './shapes.json';
export const EYE = .72;        // camera height above the floor, in car widths
const DIST = 4.6, PIVOT = .75, LONG = 2.35, ROWS = 40, COLS = 28, STEPS = 14;
export const MAX = 52 * Math.PI / 180;
const VS = `#version 300 es
in vec3 p; in vec3 t; uniform vec2 res; uniform vec3 at; uniform float yaw, flip, mode; out vec3 v; out float h, facing;
void main(){ float c=cos(yaw), s=sin(yaw), z=p.z-${PIVOT}; vec2 r=vec2(p.x*c+z*s, -p.x*s+z*c+${PIVOT});
 float k=${DIST}/(${DIST}+r.y), hy=at.y-${EYE}*at.z; float Y=p.y*flip;
 vec2 q=vec2(at.x+r.x*k*at.z, hy+(${EYE}-Y)*k*at.z);
 if(mode>1.5) q+=vec2(t.x,-t.y)*at.z*.17*k;
 gl_Position=vec4(q.x/res.x*2.-1., 1.-q.y/res.y*2., clamp((r.y+2.)/8.,0.,1.)*2.-1., 1.); v=t; h=p.y; facing=s; }`;
const FS = `#version 300 es
precision highp float; in vec3 v; in float h, facing; uniform sampler2D front, flank; uniform highp float flip, mode; uniform float dim, alpha, glow; out vec4 o;
void main(){
 if(mode>1.5){ float d=length(v.xy), g=exp(-d*d*42.)*1.1+exp(-d*d*7.)*.34*(1.-smoothstep(.7,1.,d))+exp(-abs(v.y)*34.)*exp(-v.x*v.x*7.)*.30*(1.-smoothstep(.6,1.,abs(v.x))); vec3 c= v.z>1.5? vec3(1.,.66,.18) : vec3(.86,.94,1.); o=vec4(c*g*glow*alpha,0.); return; }
 if(mode>.5){ vec2 q=abs(v.xy); float a=(1.-smoothstep(.62,1.,q.x))*(1.-smoothstep(.70,1.,q.y)); a=pow(a,1.25)*.93; o=vec4(0.,0.,0.,a*alpha); return; }
 bool side=abs(v.z)>.5; vec4 c= side? texture(flank,v.xy,flip<0.?2.:0.) : texture(front,v.xy,flip<0.?2.2:-.9);
 if(c.a<.03) discard; vec3 m=c.rgb/max(c.a,.001);
 if(side) m*= .62+.62*abs(facing); else { m*=1.+facing*(v.x-.5)*.45; float b=(v.x-.5-facing*1.1)/.16; m+=m*exp(-b*b)*.30*(1.-smoothstep(.55,.8,v.y)); }
 float a=c.a; if(flip<0.){ a*=.52*pow(max(0.,1.-h/.66),1.6); m*=.85; }
 m*=dim; a*=alpha; o=vec4(m*a,a); }`;
const lerp = (a, b, t) => a + (b - a) * t, ease = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
function build(s) {
  const V = [], I = [], a = s.asp, at = (arr, v) => { const f = v * (ROWS - 1), i = Math.min(ROWS - 2, f | 0); return lerp(arr[i], arr[i + 1], f - i); };
  // how far back each height of the car sits: grille, bonnet, windscreen, roof
  const back = v => v > s.nose ? .05 * ease(v, .8, 1) : v > s.foot ? lerp(.56, 0, Math.pow((v - s.foot) / (s.nose - s.foot), .8)) : lerp(.98, .56, v / s.foot);
  const put = (x, y, z, tu, tv, k) => { V.push(x * (DIST + z) / DIST, EYE - (EYE - y) * (DIST + z) / DIST, z, tu, tv, k); };
  const round = c => .15 * Math.pow(Math.min(1, c), 5);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const v = r / (ROWS - 1), u = c / (COLS - 1), L = at(s.l, v), R = at(s.r, v), e = Math.abs(u - (L + R) / 2) / ((R - L) / 2);
    put(u - .5, (1 - v) * a, back(v) + round(e), u, v, 0);
  }
  const quads = (o, rows, cols) => { for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) { const i = o + r * cols + c; I.push(i, i + 1, i + cols, i + 1, i + cols + 1, i + cols); } };
  quads(0, ROWS, COLS); const nFront = I.length;
  for (const sgn of [-1, 1]) {
    const o = V.length / 6;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < STEPS; c++) {
      const v = r / (ROWS - 1), z0 = back(v) + round(1) - .02, q = c / (STEPS - 1), z = lerp(z0, LONG, q), x = (sgn < 0 ? at(s.l, v) + .006 : at(s.r, v) - .006) - .5, w = 1 + .035 * Math.sin(q * 2.4) - .07 * q * q;
      // true width stays constant along the car, so undo only the start depth
      V.push(x * (DIST + z0) / DIST * w, EYE - (EYE - (1 - v) * a) * (DIST + z0) / DIST, z, z / LONG, v, sgn);
    }
    quads(o, ROWS, STEPS);
  }
  const o = V.length / 6; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) V.push(x * .66, .001, z < 0 ? -.13 : 2.55, x, z, 0);
  const nAll = I.length; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  // a soft light on each headlamp
  for (const x of s.lamps[0]) { const n = V.length / 6, v = s.lamps[1], z = back(v) + .02; for (const [q, w] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(x - .5, (1 - v) * a, z + .06, q, w, s.lamps[2]); I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
  return { V: new Float32Array(V), I: new Uint16Array(I), nFront, nAll };
}
export class Stage {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) throw new Error('no webgl2');
    this.canvas = canvas; this.cars = {};
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const P = this.P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P);
    this.u = Object.fromEntries(['res', 'at', 'yaw', 'flip', 'dim', 'mode', 'alpha', 'glow', 'front', 'flank'].map(n => [n, gl.getUniformLocation(P, n)]));
    gl.uniform1i(this.u.front, 0); gl.uniform1i(this.u.flank, 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);
  }
  tex(img) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); { const x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  async load(id, base) {
    if (this.cars[id]) return; const gl = this.gl;
    const [f, s] = await Promise.all(['show', 'side'].map(async n => { const i = new Image(); i.src = `${base}${id}-${n}.webp`; await i.decode(); return i; }));
    const m = build(SHAPES[id]), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, m.V, gl.STATIC_DRAW);
    for (const [n, o] of [['p', 0], ['t', 12]]) { const l = gl.getAttribLocation(this.P, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, o); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.I, gl.STATIC_DRAW);
    this.cars[id] = { vao, m, f: this.tex(f), s: this.tex(s) };
  }
  size(w, h) { const d = Math.min(devicePixelRatio || 1, 2); this.w = w; this.h = h; const W = Math.round(w * d), H = Math.round(h * d); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; } this.gl.viewport(0, 0, W, H); }
  // list, back to front: { id, x, y: floor line, w: car width, yaw, dim }
  draw(list) {
    const { gl, u } = this; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(u.res, this.w, this.h);
    const run = (c, k, flip) => {
      const g = this.cars[c.id]; if (!g || c.x + c.w * 2 < 0 || c.x - c.w * 2 > this.w) return;
      gl.bindVertexArray(g.vao); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.f); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, g.s);
      gl.uniform3f(u.at, c.x, c.y, c.w); gl.uniform1f(u.yaw, c.yaw); gl.uniform1f(u.flip, flip); gl.uniform1f(u.dim, c.dim ?? 1); gl.uniform1f(u.alpha, c.alpha ?? 1); gl.uniform1f(u.mode, k === 2 ? 1 : k === 3 ? 2 : 0); gl.uniform1f(u.glow, c.glow ?? 0);
      const n = g.m;
      if (k === 2) { gl.disable(gl.DEPTH_TEST); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, n.nAll * 2); return; }
      if (k === 3) { if (!c.glow) return; gl.disable(gl.DEPTH_TEST); gl.drawElements(gl.TRIANGLES, 12, gl.UNSIGNED_SHORT, (n.nAll + 6) * 2); return; }
      gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, n.nAll - n.nFront, gl.UNSIGNED_SHORT, n.nFront * 2); gl.drawElements(gl.TRIANGLES, n.nFront, gl.UNSIGNED_SHORT, 0);
    };
    for (const c of list) run(c, 0, -1);
    for (const c of list) run(c, 2, 1);
    for (const c of list) { run(c, 0, 1); run(c, 3, 1); }
  }
}
