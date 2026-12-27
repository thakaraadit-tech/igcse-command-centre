/* poster: one of the Home designs you choose by mood. moods.js draws it on today's real blocks. */
A.moodPages.poster = { css: `*{box-sizing:border-box;margin:0}

.page{-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;font-kerning:normal;font-synthesis:none}
ol,ul{list-style:none;padding:0}
button{font:inherit;color:inherit;letter-spacing:inherit;border:0;background:none;padding:0;cursor:pointer;text-align:inherit}
a{color:inherit;text-decoration:none}
nav{display:flex}
canvas,svg{display:block}
table{border-collapse:collapse;border-spacing:0}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}

.page{font:500 18px/26px 'Roboto Flex',sans-serif;letter-spacing:-.008em;color:#1b0b06;--g:#ff5033;background:var(--g);transition:background-color .5s}
#num{position:absolute;inset:0;width:100%;height:100%}#num .a{fill:#1b0b06;fill-opacity:.17}#num .b{fill:#fff}
.now{position:absolute;left:0;height:0;border-top:1.5px solid #1b0b06;width:calc(var(--x) - 40px)}.now p{position:absolute;left:var(--sx);bottom:12px;font-size:48px;font-weight:700;font-stretch:78%;letter-spacing:-.025em;line-height:.9;font-variant-numeric:tabular-nums}.now small{display:block;font-size:17px;font-weight:500;font-stretch:100%;letter-spacing:0;line-height:1.3;margin-bottom:7px;white-space:nowrap}.now.low p{bottom:auto;top:14px}
header{position:absolute;left:var(--x);right:56px;top:30px;display:flex;justify-content:space-between}header b{font-weight:800;white-space:nowrap}nav{gap:clamp(11px,1.17vw,18px)}nav a{opacity:.86}nav a:hover{opacity:1;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:5px}nav .on{opacity:1;font-weight:700}
main{position:absolute;left:var(--x);right:56px;top:112px}h1{font-weight:850;letter-spacing:-.024em;margin:0 0 26px -.012em}h1 span{display:block;width:max-content;white-space:nowrap;line-height:.94}.d{font-size:20px;line-height:28px;letter-spacing:0;text-wrap:balance}
.act{display:flex;gap:4px;margin-top:26px;font-weight:600}.act>*{height:50px;padding:0 18px;display:flex;align-items:center;transition:background-color .15s,color .15s}.act>:not(.go):hover{background:rgb(27 11 6/.12)}.act .go{background:#1b0b06;color:#fff;padding:0 26px;margin-right:6px}.act .go:hover{background:#fff;color:#1b0b06}
.ls{position:absolute;left:var(--x);right:56px;bottom:32px;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:0 40px}.ls time{font-variant-numeric:tabular-nums}.ls li>*{display:grid;grid-template-columns:3.4em minmax(0,1fr);width:100%;line-height:28px;white-space:nowrap}.ls button:hover span{text-decoration:underline;text-underline-offset:4px}.ls .on>*{font-weight:800}.ls li span{overflow:hidden;text-overflow:ellipsis}.ls .past{color:rgb(27 11 6/.84)}
.ex{text-align:right;line-height:24px;margin-right:.02em}.ex b{display:block;font-size:104px;line-height:.8;font-weight:850;font-stretch:84%;letter-spacing:-.04em;margin-bottom:16px;font-variant-numeric:tabular-nums}
#back{position:absolute;left:28px;top:26px;background:#1b0b06;color:#fff;font-weight:700;padding:8px 16px}:focus-visible{outline:3px solid #1b0b06;outline-offset:3px}
`, html: `<svg id="num" data-art aria-hidden="true"></svg><div class="now"></div><header><b>Command centre</b><span id="n"></span></header><main></main><section class="ls"></section>
`, attr: "", run(P) { const { D,$,$$,BL,EX,WK,CH,DAY0,DAY1,TOTAL,STILL,CALM,Q,TODAY,sec,min,at,up,cur,done,locked,clk,ap,mmss,say,date,steps,lead,goLabel,lockLabel,state,nav,fit,box,rng,hx,rgba,lab,mixc,jump,lock } = P; {
P.fonts = ['900 100px "Roboto Flex"']; $('#n').outerHTML = nav(); const GR = P.ground, cx = document.createElement('canvas').getContext('2d'); let top0, tall;
/* the title fills its column exactly: each line gets its own size, then its letters widen or narrow to reach the edge */
const vary = (e, k, wt) => { e.style.fontVariationSettings = `"wdth" ${k},"wght" ${wt}`; };
function set(h, text, w, room) {
  const T = text.split(' '), WT = 800, cuts = []; const go = (i, L) => { if (i === T.length) return cuts.push(L); if (L.length === 3) return; for (let j = i + 1; j <= T.length; j++) go(j, [...L, T.slice(i, j).join(' ')]); }; go(0, []);
  h.innerHTML = '<span></span>'; const e = h.firstChild, seen = {}, wide = t => { if (seen[t]) return seen[t]; e.textContent = t; e.style.fontSize = '100px'; vary(e, 92, WT); return seen[t] = e.getBoundingClientRect().width / 100; };
  let best; for (const L of cuts) { let z = L.map(t => w / wide(t)); const sum = z.reduce((a, b) => a + b, 0) * .9, f = room / sum, lo = Math.min(...z), hi = Math.max(...z), cost = Math.abs(Math.log(f)) * (f < 1 ? 1 : 1.5) + Math.log(hi / lo) * .55; if (!best || cost < best.cost) best = { L, z: z.map(x => x * Math.min(f, 1.34)), cost }; }
  h.innerHTML = best.L.map(t => `<span>${t}</span>`).join('');[...h.children].forEach((e, i) => { let s = best.z[i]; const at = k => { e.style.fontSize = s + 'px'; vary(e, k, WT); return e.getBoundingClientRect().width; }; if (at(58) > w) { s *= w / at(58); at(58); return; } let lo = 58, hi = 138; if (at(hi) <= w) return; while (hi - lo > .3) { const k = (lo + hi) / 2; at(k) <= w ? lo = k : hi = k; } at(lo); });
}
function draw() {
  const W = P.w || innerWidth, H = P.h || innerHeight, s = state(), [k, b] = P.pick(s), st = P.page.style, t = String(b.n || b.z - b.a); st.setProperty('--g', GR[b.sub]);
  /* the number is measured from its real edges, so it can bleed off three sides of the poster and fill exactly with the time */
  const ls = t.length > 1 ? -.03 : 0, room = W * (t.length > 1 ? .425 : .445), HI = 1.085; cx.font = '900 1000px "Roboto Flex"'; const q = cx.measureText(t); let gh = q.actualBoundingBoxAscent + q.actualBoundingBoxDescent, z = H * HI / gh, fs = 122, gw = 0; const pr = document.createElement('span'); pr.textContent = t; pr.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font:900 1000px 'Roboto Flex';letter-spacing:${ls}em`; P.page.append(pr);
  for (; fs >= 26; fs -= 4) { vary(pr, fs, 900); gw = pr.getBoundingClientRect().width - 30 - ls * 1000; if (gw * z <= room) break; } pr.remove(); fs = Math.max(26, fs); z = Math.min(z, room / gw); const left = t.length > 1 ? W * .014 : -H * .02; tall = gh * z; top0 = (H - tall) / 2;
  const base1 = top0 + q.actualBoundingBoxAscent * z, x0 = left - 30 * z, right = left + gw * z, tx = `x="${x0}" y="${base1}" style="font:900 ${1000 * z}px 'Roboto Flex';font-variation-settings:'wdth' ${fs},'wght' 900;letter-spacing:${ls * 1000 * z}px"`;
  $('#num').innerHTML = `<defs><clipPath id="c"><rect id="cr" x="0" y="-60" width="${W}" height="60"/></clipPath></defs><text class="a" ${tx}>${t}</text><g clip-path="url(#c)"><text class="b" ${tx}>${t}</text></g>`;
  const sx = right + 28, X = Math.max(W * .54, sx + 212); Object.entries({ sx, x: X }).forEach(([a, v]) => st.setProperty('--' + a, v + 'px'));
  $('main').innerHTML = `<h1>${b.t}</h1><p class="d">${b.next ? b.soon + '. ' : ''}${b.d}</p><div class="act"><button class="go" data-go>${goLabel(b)}</button>${b.ch ? `<a href="#chapters/${b.sid}">Chapter papers</a>` : ''}<button data-lock="${k}">${lockLabel(b, k)}</button></div>`; set($('h1'), b.t, W - X - 56, Math.max(120, Math.min(250, H - 520)));
  let rows = BL.map((x, i) => [x, i]); while (rows.length > 7 && rows[1][0].z <= s.m) rows.shift(); rows = rows.slice(0, 7);
  $('.ls').innerHTML = `<ol aria-label="Today">` + rows.map(([x, i]) => `<li class="${i === s.i ? 'on' : x.z <= s.m ? 'past' : ''}"><button data-jump="${i}"><time>${clk(x.a)}</time><span>${x.t}</span></button></li>`).join('') + `</ol><p class="ex"><b>${EX[0].left}</b>days until ${EX[0].sub}<br>${locked()} of ${TOTAL} locked</p>`;
  $('#back')?.remove(); if (P.moved) P.page.insertAdjacentHTML('beforeend', '<button id="back" data-now>Back to now</button>'); tick();
}
function tick() { const s = state(), p = s.live ? s.p : 0, y = top0 + p * tall, n = $('.now'), q = s.live && steps(s.b).find(q => q.on); $('#cr').setAttribute('height', Math.max(0, y + 60)); n.style.top = y + 'px'; n.hidden = !s.live; n.innerHTML = s.live ? `<p>${q && s.b.st.length > 1 ? `<small>${q.t}</small>` : ''}${mmss(s.left)}</p>` : ''; n.classList.toggle('low', y < 100); }
return { draw, tick: typeof tick === 'undefined' ? null : tick };
} } };
