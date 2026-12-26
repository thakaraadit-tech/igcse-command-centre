/* horizon: one of the Home designs you choose by mood. moods.js draws it on today's real blocks. */
A.moodPages.horizon = { css: `*{box-sizing:border-box;margin:0}

.page{-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;font-kerning:normal;font-synthesis:none}
ol,ul{list-style:none;padding:0}
button{font:inherit;color:inherit;letter-spacing:inherit;border:0;background:none;padding:0;cursor:pointer;text-align:inherit}
a{color:inherit;text-decoration:none}
nav{display:flex}
canvas,svg{display:block}
table{border-collapse:collapse;border-spacing:0}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}

.page{font:500 19px/1.3 'Ysabeau Office','Albert Sans',sans-serif;color:#fff;background:#1d5792;letter-spacing:.002em;--sun:#ffe3a1}
#sky,#arc{position:absolute;inset:0;width:100%;height:100%}#arc text{font:500 16px 'Ysabeau Office';fill:#fff}
header{position:absolute;inset:30px 48px auto;display:flex;justify-content:space-between;align-items:center;font-size:18px}header b{font-weight:650;font-size:20px;letter-spacing:-.004em}
nav{gap:4px;margin-right:-14px}nav a{padding:8px 14px;border-radius:99px;color:rgb(255 255 255/.88);transition:background-color .2s,color .2s}nav a:hover{color:#fff;background:rgb(255 255 255/.13)}nav .on{color:#fff;font-weight:700}
main{position:absolute;left:0;right:0;top:var(--mt);display:flex;flex-direction:column;align-items:center;text-align:center}
.when{font-size:22px}.when b{font-weight:700;font-variant-numeric:tabular-nums}
h1{font-weight:300;letter-spacing:-.034em;line-height:.96;margin:2px 0 0;width:min(74vw,1240px);text-wrap:balance}
.what{font-size:22px;line-height:1.3;margin-top:14px;max-width:46ch;text-wrap:balance}
.act{display:flex;align-items:center;gap:8px;margin-top:22px;font-weight:650;font-size:19px}.act>*{min-height:50px;display:flex;align-items:center;padding:0 20px;border-radius:99px;transition:background-color .2s,transform .12s}.act>*:active{transform:scale(.98)}
.go{background:#fff;color:#0f2f52;padding:0 28px!important}.go:hover{background:#e6f0f8}.act>:not(.go):hover{background:rgb(255 255 255/.16)}
.day{position:absolute;inset:0;pointer-events:none}.day li{position:absolute;top:var(--h)}
.day button{pointer-events:auto;position:absolute;left:0;top:16px;line-height:1.12;font-size:20px;letter-spacing:-.004em;border-radius:6px}.day small{display:block;font-size:16.5px;letter-spacing:0;margin-bottom:3px;font-variant-numeric:tabular-nums;color:rgb(255 255 255/.95)}.day em{display:block;font-style:normal;font-weight:500;font-size:17px;letter-spacing:0;margin-top:4px;color:rgb(255 255 255/.92)}
.day i{position:absolute;top:-1px;height:3px;border-radius:3px;background:#fff}.day .past i{background:rgb(255 255 255/.45)}.day .past button{color:rgb(255 255 255/.8)}.day .on i{background:rgb(255 227 161/.5);height:5px;top:-2px}.day .on i.f{background:var(--sun)}.day .on button{font-weight:700}
.day .low button{top:var(--lo,88px);white-space:nowrap}.day .low::before{content:"";position:absolute;left:0;top:6px;height:calc(var(--lo,88px) - 8px);width:1px;background:rgb(255 255 255/.45)}.day button:hover span{text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}
footer{position:absolute;inset:auto 48px 28px;display:flex;align-items:baseline;gap:32px;color:rgb(255 255 255/.88)}footer b{color:#fff;font-weight:600}footer .big{font-size:36px;font-weight:300;line-height:1;letter-spacing:-.02em;color:#fff;margin-right:auto}footer .big span{font-size:19px;font-weight:500;letter-spacing:.002em;color:rgb(255 255 255/.88);margin-left:10px}footer a:hover{color:#fff;text-decoration:underline;text-underline-offset:4px}
#sun{position:absolute;width:76px;height:76px;margin:-38px 0 0 -38px;border-radius:50%;cursor:grab;touch-action:none}#sun:active{cursor:grabbing}
#back{position:absolute;left:204px;top:30px;font-size:15px;font-weight:600;padding:9px 18px;border-radius:99px;background:rgb(255 255 255/.2)}#back:hover{background:rgb(255 255 255/.3)}
:focus-visible{outline:2px solid #fff;outline-offset:3px}
`, html: `<canvas id="sky" data-art></canvas><svg id="arc" aria-hidden="true"></svg><header><b>Command centre</b><span id="n"></span></header><main></main><ol class="day" aria-label="Today"></ol><footer></footer><button id="sun" role="slider" aria-label="Move the sun to look through your day" aria-valuemin="465" aria-valuemax="975"></button>
`, attr: "", run(P) { const { D,$,$$,BL,EX,WK,CH,DAY0,DAY1,TOTAL,STILL,CALM,Q,TODAY,sec,min,at,up,cur,done,locked,clk,ap,mmss,say,date,steps,lead,goLabel,lockLabel,state,nav,fit,box,rng,hx,rgba,lab,mixc,jump,lock } = P; {
$('#n').outerHTML = nav();
/* the sky and sea on the graphics chip: thin cloud, a far coast, and a swell that carries the sun's light. Without one, the drawn version below is used. */
function sky3(cv) {
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false }); if (!gl) return null;
  const FS = `precision highp float;
uniform vec2 R;uniform float Y,T,N,A,D;uniform vec2 S;uniform vec3 C[7];uniform vec4 B[12];
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*1.7);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.62,1.17,-1.17,1.62)*p+7.3;a*=.5;}return s;}
vec3 lin(vec3 c){return c*c;}
vec3 air(float u){vec3 c=mix(lin(C[0]),lin(C[1]),smoothstep(0.,.56,u));c=mix(c,lin(C[2]),smoothstep(.42,.86,u));float k=smoothstep(.8,1.,u);return mix(c,lin(C[3]),k*k*(.55+.45*k));}
float ridge(float x,float s,float hgt){float e=abs(x-.5)*2.,w=smoothstep(.34,1.05,e);return hgt*w*(.35+.95*fb(vec2(x*s,s)));}
vec3 sky(vec2 p){
 float u=clamp(p.y/Y,0.,1.),e=1.-u;vec3 c=air(u);vec2 d=p-S;float r=length(d*vec2(1.,1.08));
 float day=1.-N;c+=lin(C[6])*(.5*exp(-r/64.)+.17*exp(-r/210.)+.09*(1.-A)*exp(-r/520.))*(day*.95+.12);
 vec2 q=vec2((p.x-R.x*.5)/R.x*1.7,1.)/(e+.16);vec2 w=q*vec2(1.05,2.7)+vec2(T*.006,3.);
 float f=fb(w+fb(w*1.7)*1.1),v=smoothstep(.5,.86,f)*smoothstep(0.,.14,e);
 vec2 m=(p-vec2(R.x*.5,Y*.56))/vec2(R.x*.43,Y*.4);v*=mix(.2,1.,smoothstep(.62,1.15,length(m)));
 vec3 lit=mix(lin(C[3]),vec3(1.),.35)*(.5+.6*exp(-r/420.));c=mix(c,lit,v*(.42*day+.09));
 if(N>.5){vec2 g=floor(p/3.);float s=h(g);vec2 o=fract(p/3.)-.5;c+=vec3(.9,.94,1.)*step(.9965,s)*smoothstep(.5,.05,length(o))*(.35+.65*fract(s*977.))*(.75+.25*sin(T*1.3+s*999.))*smoothstep(1.,.75,u);}
 float x=p.x/R.x,a=(Y-p.y);vec3 far=mix(air(.9),lin(C[4]),.5),nr=mix(lin(C[4]),lin(C[5]),.55);
 c=mix(c,far,smoothstep(-.8,.8,ridge(x,3.1,R.y*.062)-a)*.62);c=mix(c,nr,smoothstep(-.8,.8,ridge(x+.13*sign(x-.5),5.3,R.y*.034)-a)*.8);
 return c;}
float wv(vec2 p){return n(p+vec2(T*.22,T*.31))*.55+n(p*2.3+vec2(-T*.34,T*.42))*.28+n(p*5.1+vec2(T*.5,-T*.6))*.17;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,R.y*D-gl_FragCoord.y)/D;vec3 c;
 if(p.y<Y){c=sky(p);float r=length(p-S),rd=mix(34.+(1.-A)*4.,17.,N);vec3 disc=N>.5?vec3(.93,.95,1.):mix(vec3(1.,.985,.93),lin(C[6]),.25*smoothstep(.4,1.,r/rd));c=mix(c,disc,smoothstep(.9,-.9,r-rd));}
 else{
  float d=(p.y-Y)/(R.y-Y),z=1./(d*.92+.03);vec2 w=vec2((p.x-R.x*.5)/R.x*z*3.4,z*2.6);
  float e=.02/z*3.+.004,a=wv(w),bx=wv(w+vec2(e*6.,0.))-a,by=wv(w+vec2(0.,e*6.))-a;float sl=(by*2.2+a*.55-.28)*(.35+d*.9);
  float up=clamp(.05+d*.42+sl*.9,.0,.95);vec3 rf=air(1.-up*.8);float fr=clamp(.86-d*.98+sl*.55,.07,.9);
  c=mix(lin(C[5])*(.72+.5*a),rf,fr*.62);c=mix(c,lin(C[4]),smoothstep(.16,0.,d)*.55);
  float dx=(p.x-S.x+bx*90.)/((10.+d*118.)*mix(.7+A*.5,.6,N));float g=n(vec2(p.x*(.055-.03*d)+bx*3.,(z*17.))+vec2(T*.35,-T*.9))*.6+n(vec2(p.x*(.13-.07*d),z*41.)+vec2(-T*.6,T*1.1))*.4;
  float k=smoothstep(.56-.1*exp(-d*9.),.78,g)*exp(-dx*dx)*(1.-d*.62);float hush=1.;for(int i=0;i<12;i++){vec4 b=B[i];vec2 o=max(max(b.xy-p,p-b.zw),0.);if(b.z>0.)hush=min(hush,.1+.9*smoothstep(0.,16.,length(o)));}
  c+=lin(C[6])*k*hush*(N>.5?.5:1.05);c*=1.-.16*d;c=mix(c,lin(C[3]),exp(-d*70.)*.35);
 }
 c=sqrt(max(c,0.));c+=(h(gl_FragCoord.xy)-.5)*.011;gl_FragColor=vec4(c,1.);}`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('sky', gl.getProgramInfoLog(pr)); return null; }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = n => gl.getUniformLocation(pr, n), U = Object.fromEntries(['R', 'Y', 'T', 'N', 'A', 'D', 'S', 'C', 'B'].map(k => [k, u(k)]));
  return s => {
    gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.R, s.W, s.H); gl.uniform1f(U.Y, s.Y); gl.uniform1f(U.T, s.t % 4000); gl.uniform1f(U.N, s.night ? 1 : 0); gl.uniform1f(U.A, s.alt); gl.uniform1f(U.D, s.dpr); gl.uniform2f(U.S, s.sx, s.sy);
    gl.uniform3fv(U.C, new Float32Array(s.c.flatMap(c => { const q = hx(c); return [q.r / 255, q.g / 255, q.b / 255]; }))); const b = new Float32Array(48); s.LB.slice(0, 12).forEach((r, i) => b.set(r, i * 4)); gl.uniform4fv(U.B, b); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
/* the sky at different points of the day: zenith, middle, low, horizon, near sea, deep sea, sun */
const K = [[-.2, '#0a1130', '#141f49', '#2b3868', '#55557f', '#26315a', '#060b1f', '#dfe6ff'], [-.02, '#1c2f63', '#3f4c86', '#8d5f80', '#f3b591', '#8d7588', '#141f42', '#ffd9a8'], [.1, '#1a417e', '#2f629c', '#46789f', '#f3e2c6', '#6f8fa3', '#0f304f', '#fff0cf'], [.34, '#173f78', '#245f99', '#3b719c', '#f4e3c8', '#5b8fa6', '#0a3049', '#fff3d2'], [.55, '#114787', '#1d63a2', '#3071a3', '#d9eff2', '#4688a8', '#093450', '#fffbe9'], [.8, '#22477d', '#426897', '#7f6d85', '#ffdca0', '#9a8a80', '#12324b', '#ffedc0'], [.97, '#20275b', '#573f77', '#a8484f', '#ffb765', '#a85e58', '#171f45', '#ffd08a'], [1.12, '#0b1231', '#1a2350', '#3a3a68', '#74587a', '#2a2f58', '#070c22', '#dfe6ff']];
const mx = (a, b, t) => rgba(mixc(a, b, t));
const pal = p => { let i = K.findIndex(k => k[0] > p); if (i < 0) return K.at(-1).slice(1); if (!i) return K[0].slice(1); const a = K[i - 1], b = K[i], t = (p - a[0]) / (b[0] - a[0]); return a.slice(1).map((c, j) => mixc(c, b[j + 1], t)); };
const cv = $('#sky'), GPU = sky3(cv), g = GPU ? null : cv.getContext('2d'), r0 = rng(11), many = (n, f) => [...Array(n)].map(f);
const GL = many(560, () => ({ d: r0(), x: (r0() + r0() + r0() - 1.5) / 1.5, l: r0(), f: r0() * 6.28, s: .6 + r0() * 1.8 })), WV = many(1100, () => [r0(), r0(), r0(), r0()]), CL = many(18, () => [r0(), r0(), r0(), r0()]), SR = many(180, () => [r0(), r0(), r0(), r0()]);
const grain = (() => { const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'), d = x.createImageData(160, 160); for (let i = 0; i < d.data.length; i += 4) { const v = r0() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 7; } x.putImageData(d, 0, 0); return c; })();
let W, H, Y, MX = 72, PK, LB = [], TB = [];
const px = m => MX + (m - DAY0) / (DAY1 - DAY0) * (W - 2 * MX), py = p => Y - Math.sin(Math.max(0, Math.min(1, p)) * Math.PI) * (Y - PK) + (p < 0 ? -p : p > 1 ? p - 1 : 0) * 520;
function paint(ts = 0) {
  const m = min(), p = (m - DAY0) / (DAY1 - DAY0), c = pal(p), dpr = Math.min(devicePixelRatio || 1, 2); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } if (g) g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const night = p > 1.02 || p < -.05, sx = night ? W * .74 : px(m), sy = night ? Y * .34 : py(p), alt = Math.max(0, Math.sin(Math.max(0, Math.min(1, p)) * Math.PI)), moving = !CALM && !STILL;
  const mark = () => { const s = $('#sun'), tl = $('#tl'); s.style.left = sx + 'px'; s.style.top = sy + 'px'; s.hidden = night; if (tl) { tl.setAttribute('x', sx); tl.setAttribute('y', sy + 7); tl.textContent = clk(m); tl.style.display = night ? 'none' : ''; } };
  if (GPU) { GPU({ W, H, Y, sx, sy, c, night, alt, t: moving ? ts / 1000 : 40, dpr, LB }); return mark(); }
  let q = g.createLinearGradient(0, 0, 0, Y); q.addColorStop(0, rgba(c[0])); q.addColorStop(.5, rgba(c[1])); q.addColorStop(.88, rgba(c[2])); q.addColorStop(.965, mx(c[2], c[3], .62)); q.addColorStop(1, rgba(c[3])); g.fillStyle = q; g.fillRect(0, 0, W, Y);
  if (night) SR.forEach(s => { g.globalAlpha = (.25 + s[2] * .7) * (moving ? .75 + .25 * Math.sin(ts / 900 + s[3] * 6) : 1); g.fillStyle = '#fff'; g.beginPath(); g.arc(s[0] * W, s[1] ** 1.3 * Y * .92, .5 + s[3] * .9, 0, 7); g.fill(); }); g.globalAlpha = 1;
  /* light around the sun, then thin cloud near the horizon */
  g.save(); g.beginPath(); g.rect(0, 0, W, Y); g.clip(); g.globalCompositeOperation = 'screen';
  const big = night ? 150 : 200 + (1 - alt) * 440; q = g.createRadialGradient(sx, sy, 0, sx, sy, big); [[0, .8, .4], [.14, .27, .12], [.3, .11, .05], [.55, .04, .02], [1, 0, 0]].forEach(s => q.addColorStop(s[0], rgba(c[6], night ? s[2] : s[1]))); g.fillStyle = q; g.fillRect(0, 0, W, Y);
  g.filter = 'blur(7px)'; CL.forEach(k => { const y = Y * (.925 + k[1] * .07), w = 160 + k[2] * 640, x = k[0] * (W + 400) - 200 + (moving ? (ts / 1000 * (1 + k[3])) % 60 : 0); g.globalAlpha = night ? .05 : .08 + k[3] * .15; g.fillStyle = mx('#ffffff', c[3], .45); g.beginPath(); g.ellipse(x, y, w / 2, 1.5 + k[3] * 5, 0, 0, 7); g.fill(); }); g.filter = 'none'; g.globalAlpha = 1; g.restore();
  /* the sun itself */
  g.save(); g.beginPath(); g.rect(0, 0, W, Y); g.clip(); const R = night ? 17 : 34 + (1 - alt) * 4, rim = night ? hx('#e3e8fb') : mixc('#fffdf4', c[6], .5); q = g.createRadialGradient(sx, sy, R * .4, sx, sy, R * 1.05); q.addColorStop(0, night ? '#f4f6ff' : '#fffef8'); q.addColorStop(.86, rgba(rim)); q.addColorStop(1, rgba(rim, 0)); g.fillStyle = q; g.beginPath(); g.arc(sx, sy, R * 1.05, 0, 7); g.fill(); g.restore();
  /* the sea: a gradient, a fine swell, then the reflection falling on the time it is now */
  q = g.createLinearGradient(0, Y, 0, H); q.addColorStop(0, rgba(c[4])); q.addColorStop(.12, mx(c[4], c[5], .56)); q.addColorStop(.5, mx(c[4], c[5], .9)); q.addColorStop(1, rgba(c[5])); g.fillStyle = q; g.fillRect(0, Y, W, H - Y); g.fillStyle = rgba(c[5], .5); g.fillRect(0, Y, W, 1);
  WV.forEach((k, i) => { const d = k[1], y = Y + 2 + d ** 1.8 * (H - Y), l = 5 + d * 84 * k[2]; g.globalAlpha = .02 + k[3] * .042; g.fillStyle = i % 3 ? '#fff' : '#001522'; g.fillRect(k[0] * (W + 100) - 50, y, l, .6 + d * 1.2); }); g.globalAlpha = 1;
  g.globalCompositeOperation = 'screen'; g.fillStyle = rgba(c[6]); const wide = night ? .55 : .6 + alt * .5;
  GL.forEach(k => { const d = k.d, y = Y + 1 + d ** 1.55 * (H - Y) * .98, w = (9 + d * 118) * wide, l = 3 + d * 44 * k.l + 2, x = sx + k.x * w, hush = LB.some(r => x + l / 2 > r[0] && x - l / 2 < r[2] && y > r[1] && y < r[3]) ? .1 : 1, fl = moving ? .5 + .5 * Math.sin(ts / 1000 * k.s + k.f) : .55 + .45 * Math.sin(k.f); g.globalAlpha = hush * Math.max(0, fl) * (1 - d * .8) * (night ? .5 : .95) * (1 - Math.abs(k.x) * .5); g.fillRect(x - l / 2, y, l, .9 + d * 1.7); }); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W, H);
  mark();
}
function draw() {
  W = P.w; H = P.h; Y = Math.round(H * .69); PK = 92; const s = state(), b = s.b; P.page.style.setProperty('--h', Y + 'px');
  $('main').innerHTML = s.over ? `<p class="when">The sun has set on today’s plan</p><h1>Rest well</h1><p class="what">${locked()} of ${TOTAL} chapters locked. ${P.night().d}</p>` : `<p class="when"><b id="lf"></b> ${lead(b)}</p><h1>${b.t}</h1><p class="what">${b.d}</p><div class="act"><button class="go" data-go>${goLabel(b)}</button>${b.ch ? `<a href="#chapters/${b.sid}">Chapter papers</a>` : ''}<button data-lock>${lockLabel(b, s.k)}</button></div>`;
  const h1 = $('h1'); fit(h1, Math.min(164, H * .205, H * .47 - 186), 58, 1); if (parseFloat(h1.style.fontSize) < 88) fit(h1, 88, 44, 2);
  const free = Y - 156 - 62 - $('main').offsetHeight; P.page.style.setProperty('--mt', 156 + (free < 0 ? Math.max(-34, free) : free * .3) + 'px');
  $('.day').innerHTML = BL.map((x, i) => { const l = px(x.a), w = px(x.z) - l, low = x.z - x.a < 25, on = i === s.i; return `<li class="${on ? 'on' : x.z <= s.m ? 'past' : ''} ${low ? 'low' : ''}" style="left:${l}px;width:${w}px">${on ? steps(x).map(q => { const a = (q.a - x.a) / (x.z - x.a) * w, z = (q.z - x.a) / (x.z - x.a) * w; return `<i style="left:${a}px;width:${z - a - 3}px"></i>${q.p ? `<i class="f" style="left:${a}px;width:${(z - a - 3) * q.p}px"></i>` : ''}`; }).join('') : `<i style="left:0;right:5px"></i>`}<button data-jump="${i}" style="${low ? '' : `width:${Math.min(Math.max(w - 8, 116), W - l - 14)}px`}"><small>${clk(x.a)}${done.has(i) ? x.n ? ', locked' : ', done' : ''}</small><span>${x.t}</span>${on && x.st.length > 1 && w > 150 ? '<em id="st"></em>' : ''}</button></li>`; }).join('');
  $('footer').innerHTML = `<p class="big">${EX[0].left} days<span>until ${EX[0].sub}, ${date(EX[0].d, { weekday: 'long', day: 'numeric', month: 'long' })}</span></p><a href="#cards"><b>${P.due}</b> cards to review</a><a href="#mistakes"><b>${P.open}</b> open mistakes</a><span><b>${A.streak()}</b> days in a row</span>`;
  /* a short block's name hangs below whatever is written above it */
  $$('.day .low').forEach(l => { const q = l.querySelector('button'), x = q.getBoundingClientRect(); let y = 72; $$('.day li:not(.low) button').forEach(e => { const r = e.getBoundingClientRect(); if (r.left < x.right + 10 && r.right > x.left - 10) y = Math.max(y, r.bottom - P.page.getBoundingClientRect().top - Y + 10); }); l.style.setProperty('--lo', y + 'px'); });
  /* the arc and the glitter keep clear of the words */
  tick(); TB = $$('main > *').map(e => box(e, 22, e.matches('h1') ? -6 : 12)); LB = [...$$('.day button'), ...$$('footer > *')].map(e => box(e, 9, 4));
  let o = ''; for (let m = DAY0 + 15; m < DAY1; m += 15) { const p = (m - DAY0) / (DAY1 - DAY0), x = px(m), y = py(p), hr = m % 60 === 0; if (Math.abs(m - s.m) < 17 || TB.some(r => x > r[0] && x < r[2] && y > r[1] && y < r[3])) continue; o += `<circle cx="${x}" cy="${y}" r="${hr ? 2.3 : 1.2}" fill="#fff" opacity="${hr ? 1 : .65}"/>`; const tx = x - Math.cos(p * Math.PI) * 15, ty = y - 12; if (hr && Math.abs(m - s.m) > 28 && ty < Y - H * .1 && !TB.some(r => tx > r[0] - 12 && tx < r[2] + 12 && ty > r[1] - 4 && ty < r[3] + 22)) o += `<text x="${tx}" y="${ty}" text-anchor="middle">${m / 60 % 12 || 12}</text>`; }
  $('#arc').innerHTML = s.over ? '' : o + '<text id="tl" text-anchor="middle" style="font-weight:700;font-size:21px;letter-spacing:-.02em;fill:#5a3903"></text>';
  $('#back')?.remove(); if (P.moved) P.page.insertAdjacentHTML('beforeend', '<button id="back" data-now>Back to now</button>'); tick(); paint(performance.now());
}
function tick() { const s = state(), e = $('#lf'), st = $('#st'); if (e) e.textContent = s.live ? say(s.left / 60) + ' left.' : 'In ' + say(s.left / 60) + '.'; if (st) { const q = steps(s.b).find(q => q.on); if (q) st.textContent = q.t + ' until ' + clk(q.z); } if (CALM || STILL) paint(0); }
/* drag the sun to any time of day */
const sun = $('#sun'); let drag = false; const to = x => { const k = cur(), a = at(); base = Math.max(DAY0, Math.min(DAY1 - .02, DAY0 + (x - MX) / (W - 2 * MX) * (DAY1 - DAY0))) * 60; t0 = performance.now(); if (!P.moved || cur() !== k || at() !== a) { P.moved = true; draw(); } else { paint(performance.now()); tick(); } };
sun.addEventListener('pointerdown', e => { drag = true; sun.setPointerCapture(e.pointerId); }); sun.addEventListener('pointermove', e => drag && to(e.clientX)); sun.addEventListener('pointerup', () => { drag = false; draw(); }); sun.addEventListener('keydown', e => { const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key]; if (d) { e.preventDefault(); to(px(min() + d)); } });
if (!CALM && !STILL) { let l = 0; const f = ts => { if (!cv.isConnected) return; if (ts - l > 40 && W && scrollY < H) { l = ts; paint(ts); } requestAnimationFrame(f); }; requestAnimationFrame(f); }
return { draw, tick: typeof tick === 'undefined' ? null : tick };
} } };
