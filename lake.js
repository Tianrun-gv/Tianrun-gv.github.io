'use strict';
/* 湖面。每个 .lake 是一片湖：data-sky 选天色，里面 .ring 的每个 li 是立在水上的一件东西。
   没有显卡加速，或开了“减少动态效果”时，只在换作品时画一张静止的画面。 */
{
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
/* 天色：horizon 地平线，low、mid 往上，top 天顶（和页面底色接上），sun 光晕，cloud 云的亮处，deep 水的颜色 */
const SKY = {
  dusk: { horizon: [.99, .78, .62], low: [.82, .70, .67], mid: [.44, .56, .62], top: [.16, .28, .36], sun: [.36, .17, .07], cloudA: [1, .80, .66], cloudB: [.60, .70, .76], hill: [.52, .53, .55], deep: [.045, .105, .135], star: 0, moon: [0, 0, 0] },
  night: { horizon: [.30, .44, .52], low: [.17, .29, .37], mid: [.085, .165, .225], top: [.039, .086, .114], sun: [.10, .15, .17], cloudA: [.34, .46, .54], cloudB: [.15, .25, .32], hill: [.07, .13, .17], deep: [.020, .055, .078], star: 1, moon: [-.46, .64, .030] },
  dawn: { horizon: [1, .87, .78], low: [.97, .86, .82], mid: [.84, .88, .90], top: [.765, .839, .871], sun: [.10, .05, .01], cloudA: [1, .95, .90], cloudB: [.93, .96, .97], hill: [.66, .72, .75], deep: [.36, .50, .56], star: 0, moon: [0, 0, 0] },
};
const FULL = `#version 300 es
in vec2 a; out vec2 uv; void main(){ uv=a*.5+.5; gl_Position=vec4(a,0.,1.); }`;
const CARD_V = `#version 300 es
in vec2 a; uniform mat4 vp; uniform vec4 box; uniform vec3 pos; uniform float flip; out vec2 t;
void main(){ t=a*.5+.5; vec3 q=vec3(a.x*box.x*cos(box.z),a.y*box.y,-a.x*box.x*sin(box.z))+pos; q.y*=flip; gl_Position=vp*vec4(q,1.); }`;
const CARD_F = `#version 300 es
precision highp float; in vec2 t; uniform sampler2D tex; uniform vec2 size; uniform float dim,rad; out vec4 o;
void main(){ vec2 p=(t-.5)*size*2.; float d=length(max(abs(p)-size+rad,0.))-rad; float a=1.-smoothstep(-fwidth(d),fwidth(d),d);
 vec4 c=texture(tex,t); a*=c.a; if(a<.01)discard; o=vec4(c.rgb*dim,a); }`;
const AIR = `
uniform vec3 horizon,low,mid,top,sun,cloudA,cloudB,hill,moon; uniform float star;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 sky(float x,float y,float time,float wide){
 y=max(y,0.);
 vec3 c=mix(horizon,low,smoothstep(0.,.13,y));c=mix(c,mid,smoothstep(.08,.38,y));c=mix(c,top,smoothstep(.3,.97,y));
 c+=sun*exp(-(x*x*2.2+y*y*26.));
 if(star>0.){vec2 g=vec2(x,y)*46.;vec2 id=floor(g);float h=hash(id);vec2 q=fract(g)-.5-(vec2(hash(id+3.1),hash(id+7.7))-.5)*.7;
  c+=star*step(.86,h)*exp(-dot(q,q)*mix(900.,260.,hash(id+1.3)))*(.55+.45*sin(time*1.3+h*90.))*smoothstep(.12,.5,y);
  vec2 m=vec2(x-moon.x*wide,(y-moon.y)*.68);float l=length(m);c=mix(c,vec3(.95,.95,.90)*(.86+.14*fbm(m*60.)),smoothstep(moon.z,moon.z*.93,l));c+=vec3(.34,.44,.50)*exp(-l*l*60.)*.5;}
 float py=.09/(y+.07);float n=fbm(vec2(x*3.2*py+time*.012,py*9.));float m=smoothstep(.46,.78,n)*smoothstep(.02,.16,y)*smoothstep(1.02,.75,y);
 c=mix(c,mix(cloudA,cloudB,smoothstep(.05,.6,y)),m*.55);
 float hl=.018+.020*fbm(vec2(x*4.+3.,1.))+.028*pow(fbm(vec2(x*1.7+9.,2.)),2.);c=mix(c,hill,smoothstep(.003,-.003,y-hl)*.62);
 return c;}`;
const BACK = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform vec2 res; uniform float hz,time,yaw;${AIR}
void main(){ o=vec4(sky((uv.x-.5)*res.x/res.y+yaw,abs((uv.y-hz)/(1.-hz)),time,.5*res.x/res.y*1.35),1.); }`;
const WATER = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D tex; uniform vec2 res; uniform float hz,time; uniform vec4 rip[8]; uniform vec3 cam,deep,glint; uniform vec2 tanf;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float wave(vec2 q,float t){return noise(q*vec2(.8,2.2)+t*vec2(.25,.5))*.6+noise(q*vec2(1.9,4.6)-t*vec2(.3,.7))*.28;}
void main(){ if(uv.y>hz)discard;
 vec2 n=uv*2.-1.; vec3 dir=normalize(vec3(n.x*tanf.x,(n.y-(hz*2.-1.))*tanf.y,-1.)); float k=cam.y/max(-dir.y,1e-4); vec2 w=cam.xz+dir.xz*k; float t=time*.32,e=.05; vec2 q=w*.9;
 vec2 g=vec2(wave(q+vec2(e,0),t)-wave(q-vec2(e,0),t),wave(q+vec2(0,e),t)-wave(q-vec2(0,e),t))/(2.*e)*.0042/(1.+k*.03);
 for(int i=0;i<8;i++){vec4 r=rip[i];if(r.w<=0.)continue;vec2 d=w-r.xy;float l=length(d)+1e-3,x=(l-r.z*1.5)/.22;g+=d/l*sin(x*2.6)*exp(-x*x*.22)*r.w*exp(-r.z*.85)*.030/(1.+l*.5);}
 float dn=hz-uv.y; vec2 s=uv+vec2(g.x*.9,g.y*1.25)*(.10+.90*smoothstep(0.,.22,dn)); s.y=min(s.y,hz-.001);
 float bl=mix(0.,1.5,smoothstep(.03,.36,dn))*.8; vec3 c=vec3(0);float ws=0.;for(int i=-3;i<=3;i++){float f=exp(-float(i*i)*.18);c+=textureLod(tex,s+vec2(0,float(i)*.0052*bl),bl).rgb*f;ws+=f;}c/=ws;
 float fr=mix(.30,.95,pow(1.-clamp(-dir.y,0.,1.),5.)); c=mix(deep,c*vec3(.88,.93,.96),clamp(fr*.25+.72-smoothstep(.10,.37,dn)*.50,0.,1.));
 c+=glint*pow(clamp(g.y*16.,0.,1.),2.)*.30; o=vec4(c,1.); }`;

const picture = src => new Promise((ok, no) => {
  const i = new Image(); let n = 0;
  i.onload = () => ok(i); i.onerror = () => ++n > 3 ? no(Error(src)) : setTimeout(() => { i.src = src + '?' + n; }, 300 * n);
  i.src = location.protocol === 'file:' && window.PACKED && PACKED[src] || src;
});
const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };

function lake(box) {
  const canvas = box.querySelector('canvas'), items = [...box.querySelectorAll('.ring>li')], N = items.length, tone = SKY[box.dataset.sky], sign = box.dataset.sign && box.querySelector(box.dataset.sign);
  const certs = box.dataset.kind === 'certs';
  let cur = +box.dataset.start || 0, target = cur, ang = cur, open = 0, push = 0, rips = [], drag = null, onOpen = null;
  const now = i => ((Math.round(i) % N) + N) % N;
  const mark = () => { if (!N) return; cur = now(target); items.forEach((li, i) => li.classList.toggle('on', i === cur)); };
  const api = {
    turn(d) { target = Math.round(target) + d; mark(); splash(0, -.1); wake(); },
    to(i) { let d = now(i - target); if (d > N / 2) d -= N; if (d) api.turn(d); },
    show(v) { open = v ? 1 : 0; box.classList.toggle('open', !!v); wake(); },
    set onOpen(f) { onOpen = f; }, get cur() { return cur; }, get live() { return !!gl; }, box,
  };
  const splash = (x, y, s = 1) => { if (!frozen) rips = [...rips, { x, y, s, t: performance.now() }].slice(-8); };
  let W, H, D = Math.min(devicePixelRatio || 1, 1.75), frozen = calm, wake = () => {};
  const HZ = () => +box.dataset.horizon || (W < 760 ? .62 : .635), F = 1 / Math.tan(.30), cam = { x: 0, y: .5, z: 5 }, look = { x: 0, s: 0 };

  /* 鼠标在水面上的位置 */
  const ground = e => {
    const r = canvas.getBoundingClientRect(), y = (1 - (e.clientY - r.top) / H * 2 - 1 + 2 * HZ()) / F, x = ((e.clientX - r.left) / W * 2 - 1) / F * W / H;
    return y > -.004 ? null : [cam.x - x * cam.y / y, cam.z + cam.y / y];
  };
  let last = 0;
  box.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect(); look.x = (e.clientX - r.left) / W * 2 - 1;
    if (performance.now() - last > 110) { const p = ground(e); if (p) { last = performance.now(); splash(p[0], p[1], .45); } }
  });
  box.addEventListener('pointerdown', e => { if (!e.button && !e.target.closest('a,button,li,input') && e.clientY < canvas.getBoundingClientRect().bottom) drag = { x: e.clientX, from: target, far: 0 }; });
  addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - drag.x; drag.far = Math.max(drag.far, Math.abs(d)); if (!open && N) { target = drag.from - d / (W * (certs ? .25 : .42)); wake(); } });
  addEventListener('pointercancel', () => { if (drag) { target = Math.round(target); drag = null; mark(); wake(); } });
  addEventListener('pointerup', e => {
    if (!drag) return; const far = drag.far; drag = null; target = Math.round(target); mark(); wake();
    if (far > 6) return;
    const p = ground(e); if (p) splash(p[0], p[1], 1.3);
    if (open) return api.show(0);
    if (!N) return;
    const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / W, y = (e.clientY - r.top) / H, side = certs ? .13 : .22;
    if (y < .30 || y > .80) return;
    if (x < .5 - side) api.turn(-1); else if (x > .5 + side) api.turn(1); else onOpen ? onOpen(cur) : api.show(1);
  });

  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  mark();
  if (!gl) { box.classList.add('plain'); return api; }
  const build = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const seen = {}; return { p, u: n => n in seen ? seen[n] : seen[n] = gl.getUniformLocation(p, n) };
  };
  const card = build(CARD_V, CARD_F), back = build(FULL, BACK), water = build(FULL, WATER);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const fill = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4), sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  const smooth = () => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); };
  const upload = (src, t = gl.createTexture()) => {
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); smooth();
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t;
  };
  const mirror = gl.createTexture(), frame = gl.createFramebuffer(), cards = items.map(() => null);
  let word = null;
  /* 立在水上的字，直接取自网页里的标题，所以改了标题这里也会变 */
  function letters() {
    if (!sign) return;
    const c = document.createElement('canvas'), x = c.getContext('2d'), text = sign.textContent.trim(), font = '300 300px Se,"Noto Serif SC",serif', gap = 70;
    x.font = font; const w = [...text].reduce((s, t) => s + x.measureText(t).width + gap, -gap);
    c.width = w + 40; c.height = 350; x.font = font; x.fillStyle = getComputedStyle(box).color; x.textBaseline = 'alphabetic';
    let at = 20; for (const t of text) { x.fillText(t, at, 288); at += x.measureText(t).width + gap; }
    word = { t: upload(c, word?.t), ar: c.width / c.height };
  }
  function size() {
    W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = Math.round(W * D); canvas.height = Math.round(H * D);
    gl.bindTexture(gl.TEXTURE_2D, mirror); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.width >> 1, canvas.height >> 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); smooth();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mirror, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function draw(t) {
    const small = W < 760, h = 1 - 2 * HZ(), a = W / H, near = .05, far = 100, e = push;
    cam.z = (small ? 5.6 : certs ? 4.35 : 4.75) - e * (small ? .3 : .75); cam.x = e * (small ? 0 : .62) + look.s * .07; cam.y = .5 + e * .12;
    const vp = mul(new Float32Array([F / a, 0, 0, 0, 0, F, 0, 0, 0, -h, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]), new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -cam.x, -cam.y, -cam.z, 1]));
    const list = cards.map((c, i) => {
      if (!c) return null;
      let d = ((i - ang) % N + N) % N; if (d > N / 2) d -= N;
      const m = Math.abs(d), s = Math.sign(d) * Math.min(m, 1), tall = c.ar < 1, hh = certs ? (tall ? .47 : .385) : (tall ? .60 : .50) * (small ? .92 : 1);
      if (m > 4.5) return null;
      return { c, m, hh, ww: hh * c.ar, x: s * (small ? 1.35 : certs ? 1.28 : 1.72) + (d - s) * (certs ? .92 : 1) + (m > .01 ? Math.sign(d) * e * Math.min(m, 1) * 1.5 : 0), z: -Math.min(m, 1) * .95 - Math.max(m - 1, 0) * (certs ? .75 : 1.25), r: -s * .62, y: hh + .05 + .012 * Math.sin(t * .9 + i * 1.7) };
    }).filter(Boolean);
    if (word) { const hh = Math.min(small ? .10 : .145, 1.25 * W / H / word.ar); list.push({ c: word, m: 0, hh, ww: hh * word.ar, x: 0, z: 0, r: 0, y: hh + .03 + .010 * Math.sin(t * .8), flat: 1 }); }
    list.sort((p, q) => p.z - q.z);
    const heaven = () => {
      gl.disable(gl.BLEND); gl.useProgram(back.p); gl.uniform2f(back.u('res'), canvas.width, canvas.height); gl.uniform1f(back.u('hz'), 1 - HZ()); gl.uniform1f(back.u('time'), t); gl.uniform1f(back.u('yaw'), ang * (certs ? .012 : N ? .05 : 0)); gl.uniform1f(back.u('star'), tone.star);
      for (const k of ['horizon', 'low', 'mid', 'top', 'sun', 'cloudA', 'cloudB', 'hill', 'moon']) gl.uniform3fv(back.u(k), tone[k]); fill();
    };
    const things = flip => {
      gl.enable(gl.BLEND); gl.useProgram(card.p); gl.uniformMatrix4fv(card.u('vp'), false, vp); gl.uniform1f(card.u('flip'), flip);
      for (const c of list) { gl.bindTexture(gl.TEXTURE_2D, c.c.t); gl.uniform4f(card.u('box'), c.ww, c.hh, c.r, 0); gl.uniform3f(card.u('pos'), c.x, c.y, c.z); gl.uniform2f(card.u('size'), c.ww, c.hh); gl.uniform1f(card.u('rad'), c.flat ? 0 : certs ? .008 : c.c.ar < 1 ? .05 : .022); gl.uniform1f(card.u('dim'), c.flat ? 1 : 1 - .34 * Math.min(c.m, 1.4) * (certs ? 1.15 : 1) - (c.m > .4 ? e * .25 : 0)); fill(); }
    };
    /* 倒影本来就是模糊的，用一半的分辨率画，省显卡 */
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, canvas.width >> 1, canvas.height >> 1); heaven(); things(-1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, Math.floor(canvas.height * (1 - HZ())) - 2, canvas.width, canvas.height); heaven(); gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.BLEND); gl.useProgram(water.p); gl.bindTexture(gl.TEXTURE_2D, mirror); gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform2f(water.u('res'), canvas.width, canvas.height); gl.uniform1f(water.u('hz'), 1 - HZ()); gl.uniform1f(water.u('time'), t); gl.uniform3f(water.u('cam'), cam.x, cam.y, cam.z); gl.uniform2f(water.u('tanf'), a / F, 1 / F); gl.uniform3fv(water.u('deep'), tone.deep); gl.uniform3fv(water.u('glint'), tone.star ? [.45, .55, .60] : [1, .86, .70]);
    const n = performance.now(); gl.uniform4fv(water.u('rip'), Array.from({ length: 8 }, (_, i) => { const r = rips[i]; return r && n - r.t < 5000 ? [r.x, r.y, (n - r.t) / 1000, r.s] : [0, 0, 0, 0]; }).flat()); fill(); things(1);
  }
  let id = 0, visible = false, before = 0, slow = 0, count = 0;
  const step = ms => {
    id = 0; if (!visible || document.hidden) { before = 0; return; }
    const dt = before ? (ms - before) / 1000 : .016; before = ms; const s = Math.min(dt, .04), ease = k => frozen ? 1 : 1 - Math.exp(-s * k);
    ang += (target - ang) * ease(5); push += (open - push) * ease(4.2); look.s += (look.x - look.s) * ease(2.5);
    draw(frozen ? 12 : ms / 1000 % 4000);
    if (frozen) { before = 0; return; }
    /* 太慢就先降清晰度，再不行就停在静止画面 */
    if (dt < .5) { slow += dt; if (++count === 40) { if (slow / 40 > .042) { if (D > 1) { D = 1; size(); } else frozen = true; } slow = count = 0; } }
    id = requestAnimationFrame(step);
  };
  wake = () => { if (!id && visible) id = requestAnimationFrame(step); };
  const load = async () => {
    size();
    await Promise.race([document.fonts.load('300 100px Se', sign ? sign.textContent : '余'), new Promise(ok => setTimeout(ok, 1500))]).catch(() => {});
    letters(); wake();
    /* 先放中间几张，再放远处的 */
    items.map((li, i) => [Math.min(now(i - cur), now(cur - i)), li, i]).sort((a, b) => a[0] - b[0]).forEach(async ([, li, i]) => {
      try { const p = await picture(li.querySelector('img').getAttribute('src')); cards[i] = { t: upload(p), ar: p.naturalWidth / p.naturalHeight }; wake(); } catch { /* 少一张图不影响其他的 */ }
    });
  };
  let ready = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !ready) { ready = true; load(); } wake(); }, { rootMargin: '300px' }).observe(canvas);
  document.addEventListener('visibilitychange', () => wake());
  new ResizeObserver(() => { if (ready && (canvas.clientWidth !== W || canvas.clientHeight !== H)) { size(); draw(frozen ? 12 : performance.now() / 1000 % 4000); wake(); } }).observe(canvas);
  if (sign) new MutationObserver(() => { if (ready) { letters(); wake(); } }).observe(sign, { characterData: true, subtree: true, childList: true });
  canvas.addEventListener('webglcontextlost', () => box.classList.add('plain'));
  return api;
}
window.LAKES = Object.fromEntries([...document.querySelectorAll('.lake')].map(b => [b.id, lake(b)]));
}
