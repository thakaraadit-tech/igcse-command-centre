/* scoreboard: one of the Home designs you choose by mood. moods.js draws it on today's real blocks. */
A.moodPages.scoreboard = { css: `*{box-sizing:border-box;margin:0}

.page{-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;font-kerning:normal;font-synthesis:none}
ol,ul{list-style:none;padding:0}
button{font:inherit;color:inherit;letter-spacing:inherit;border:0;background:none;padding:0;cursor:pointer;text-align:inherit}
a{color:inherit;text-decoration:none}
nav{display:flex}
canvas,svg{display:block}
table{border-collapse:collapse;border-spacing:0}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}

.page{font:500 17px/1.3 Barlow,sans-serif;color:#fff;--a:#ffb02e;--q:rgb(255 255 255/.66);background:radial-gradient(76% 88% at 50% 4%,#1d3068,#101b3f 46%,#080d1f 86%)}
header{position:absolute;top:22px;left:56px;right:56px;height:36px;display:flex;align-items:center;gap:22px;font-size:16.5px}header b{font:700 22px 'Big Shoulders'}nav{gap:2px;margin-right:auto}nav a{padding:5px 11px;border-radius:5px;color:var(--q);transition:color .15s}nav a:hover{color:#fff}nav .on{color:#fff;font-weight:600}#cd{color:var(--q);white-space:nowrap}#cd a{margin-right:22px}#cd a:hover{color:#fff}header #cd b{font:600 16.5px Barlow;color:#fff}
main{position:absolute;left:56px;right:56px;top:84px;height:var(--th);display:flex;align-items:flex-end;justify-content:space-between;gap:40px}.l{color:var(--q)}h1{font:700 76px/1 'Big Shoulders';letter-spacing:-.006em;margin:4px 0 0 -.02em;white-space:nowrap}
.tb{flex:none;display:flex;gap:4px;align-items:center;font-size:17px;padding-bottom:6px}.tb>*{height:48px;padding:0 18px;display:flex;align-items:center;border-radius:6px;white-space:nowrap;transition:background-color .15s}.tb>:not(.go):hover{background:rgb(255 255 255/.1)}.tb .go{background:var(--a);color:#1d1202;padding:0 26px;font-weight:600}.tb .go:hover{background:#ffc25c}
.bd{position:absolute;left:56px;right:56px;top:calc(84px + var(--th) + 24px);height:var(--bh);border-radius:8px;background:#04060c;display:grid;grid-template-columns:1fr 2.3fr 1fr;padding:18px 26px;box-shadow:0 40px 80px -30px #000}
.led{position:relative;overflow:hidden;min-width:0;min-height:0}.led canvas{position:absolute;inset:0;width:100%;height:100%}.led span{position:absolute;inset:0;opacity:0;overflow:hidden}
.un{position:absolute;left:56px;right:56px;top:calc(84px + var(--th) + 24px + var(--bh) + 14px);display:grid;grid-template-columns:1fr 2.3fr 1fr;padding:0 26px;color:var(--q);text-align:center;align-items:start}.un a:hover{color:#fff}.per{display:flex;gap:5px;text-align:left;padding:7px 8px 0}.per div{flex:var(--n);min-width:0}.per i{display:block;height:3px;background:rgb(255 255 255/.2);overflow:hidden}.per i::before{content:"";display:block;height:100%;background:var(--a);transform:scaleX(var(--p));transform-origin:left}.per p{margin-top:8px;white-space:nowrap;font-size:16px}.per .on p{color:#fff}
.line{position:absolute;left:56px;right:56px;bottom:36px;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:0 24px}.line button{width:100%;display:block}.line small{display:block;font-size:15.5px;color:var(--q);font-variant-numeric:tabular-nums}.line b{display:block;font:600 22px/1.12 'Big Shoulders';letter-spacing:.004em;margin-top:5px;min-height:2.24em;text-wrap:balance}.line button:hover b{color:var(--a)}.line .past b{color:var(--q)}.line .on :is(b,small){color:var(--a)}.many .line{gap:0 16px}.many .line b{font-size:19px}
#back{position:absolute;left:50%;transform:translateX(-50%);top:13px;font-weight:600;padding:7px 14px;border-radius:6px;background:#ffb62e;color:#1d1202}:focus-visible{outline:3px solid #ffc95e;outline-offset:2px}
`, html: `<header><b>Command centre</b><span id="n"></span><p id="cd"></p></header><main></main><section class="bd"></section><div class="un"></div><ol class="line" aria-label="Today"></ol>
`, attr: "", run(P) { const { D,$,$$,BL,EX,WK,CH,DAY0,DAY1,TOTAL,STILL,CALM,Q,TODAY,sec,min,at,up,cur,done,locked,clk,ap,mmss,say,date,steps,lead,goLabel,lockLabel,state,nav,fit,box,rng,hx,rgba,lab,mixc,jump,lock } = P; {
P.fonts = ['700 48px "Big Shoulders"', '800 48px "Big Shoulders"', '900 48px "Big Shoulders"']; $('#n').outerHTML = nav(); $('#cd').innerHTML = `<a href="#cards">${P.due} cards due</a><a href="#mistakes">${P.open} mistakes</a><b>${EX[0].left} days</b> until ${EX[0].sub}, ${date(EX[0].d)}`;
const dpr = Math.min(devicePixelRatio || 1, 2), off = document.createElement('canvas'), ox = off.getContext('2d', { willReadFrequently: true });
const lay = document.createElement('canvas'), lx = lay.getContext('2d', { willReadFrequently: true }), layer = (w, h) => { lay.width = w; lay.height = h; return lx; };
/* real lamps: the words are drawn tiny, then every point of them becomes a lamp */
function led(el, text, o) {
  const w = el.clientWidth, h = el.clientHeight, c = el.querySelector('canvas'), g = c.getContext('2d', { willReadFrequently: true }), rows = o.rows, p = h / rows, cols = Math.floor(w / p); if (!w) return; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); el.querySelector('span').textContent = text;
  off.width = cols; off.height = rows; ox.clearRect(0, 0, cols, rows); let fs = o.size || rows * 1.12; const f = () => ox.font = `${o.wt || 700} ${fs}px "Big Shoulders","Arial Narrow",sans-serif`; f(); if ('letterSpacing' in ox) ox.letterSpacing = (o.ls || 0) + 'px'; while (ox.measureText(text).width > cols - 4 && fs > 6) { fs -= .5; f(); } const m = ox.measureText(text), tw = m.width, asc = m.actualBoundingBoxAscent, ds = o.base ? 0 : m.actualBoundingBoxDescent, x0 = o.left ? 3 : Math.round((cols - tw) / 2), y0 = Math.round((rows + (o.base ? asc * .94 : asc - ds)) / 2); ox.fillStyle = '#fff'; ox.textBaseline = 'alphabetic'; ox.fillText(text, x0, y0);
  const d = ox.getImageData(0, 0, cols, rows).data, mx = (w - cols * p) / 2, on = []; g.fillStyle = 'rgb(255 255 255/.05)'; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const z = d[(y * cols + x) * 4 + 3] / 255, a = Math.max(0, Math.min(1, (z - .3) / .34)); if (a > .12) on.push([mx + (x + .5) * p, (y + .5) * p, a]); else { g.beginPath(); g.arc(mx + (x + .5) * p, (y + .5) * p, p * .3, 0, 7); g.fill(); } }
  const y1 = layer(c.width, c.height); y1.scale(dpr, dpr); y1.fillStyle = o.c; on.forEach(q => { if (q[2] > .4) y1.fillRect(q[0] - p / 2, q[1] - p / 2, p, p); }); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.filter = `blur(${p * 1.9 * dpr}px)`; g.globalAlpha = o.gl || .5; g.drawImage(lay, 0, 0); g.restore();
  on.forEach(q => { g.globalAlpha = Math.min(1, .16 + q[2] * .9); g.fillStyle = o.c; g.beginPath(); g.arc(q[0], q[1], p * .44, 0, 7); g.fill(); }); g.globalAlpha = .5; g.fillStyle = '#fff'; on.forEach(q => { if (q[2] > .8) { g.beginPath(); g.arc(q[0], q[1], p * .17, 0, 7); g.fill(); } }); g.globalAlpha = 1;
}

function draw() {
  const W = P.w, H = P.h, s = state(), [k, b] = P.pick(s), th = 108, bh = Math.min(330, H - 84 - th - 24 - 14 - 62 - 34 - 128), st = P.page.style; st.setProperty('--bh', bh + 'px'); st.setProperty('--th', th + 'px');
  const L = id => `<div class="led" id="${id}"><canvas data-art></canvas><span></span></div>`;
  $('main').innerHTML = `<div><p class="l">${lead(b)}</p><h1>${b.t}</h1></div><div class="tb"><button class="go" data-go>${goLabel(b)}</button>${b.ch ? `<a href="#chapters/${b.sid}">Chapter papers</a>` : ''}<button data-lock="${k}">${lockLabel(b, k)}</button></div>`;
  const h1 = $('h1'), room = W - 112 - $('.tb').offsetWidth - 48; let z = Math.min(80, H * .11); do h1.style.fontSize = z + 'px'; while (h1.scrollWidth > room && (z -= 1) > 30);
  $('.bd').innerHTML = L('l1') + L('l4') + L('l5');
  $('.un').innerHTML = `<p>chapters locked</p><div class="per"></div><p>still to lock</p>`;
  P.page.classList.toggle('many', BL.length > 7); $('.line').innerHTML = BL.map((x, i) => `<li class="${i === s.i ? 'on' : x.z <= s.m ? 'past' : ''}"><button data-jump="${i}"><small>${clk(x.a)}${done.has(i) ? ', locked' : ''}</small><b>${x.t}</b></button></li>`).join('');
  const w = '#eef2ff'; led($('#l1'), String(locked()), { rows: 38, c: w, size: 42, wt: 700, gl: .22 }); led($('#l5'), String(TOTAL - locked()), { rows: 38, c: w, size: 42, wt: 700, gl: .22 });
  $('#back')?.remove(); if (P.moved) P.page.insertAdjacentHTML('beforeend', '<button id="back" data-now>Back to now</button>'); tick();
}
function tick() { const s = state(); if (!s.b) { led($('#l4'), clk(s.m), { rows: 38, c: '#ff9d1c', size: 44, wt: 800, ls: 1.2 }); return; } led($('#l4'), mmss(s.left), { rows: 38, c: '#ff9d1c', size: 44, wt: 800, ls: 1.2 }); $('.per').innerHTML = steps(s.b).slice(0, 4).map(q => `<div class="${s.live && q.on ? 'on' : ''}" style="--n:${q.m}"><i style="--p:${s.live ? q.p : 0}"></i><p>${q.t}</p></div>`).join(''); }
return { draw, tick: typeof tick === 'undefined' ? null : tick };
} } };
