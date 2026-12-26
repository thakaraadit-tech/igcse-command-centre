/* Motion: small movements that show what just changed. Nothing loops and nothing is hidden while it waits.
   It only watches clicks and page changes, so every page works the same without this file. */
(() => {
  const A = window.A, calm = matchMedia('(prefers-reduced-motion: reduce)'), OUT = 'cubic-bezier(.22,.8,.3,1)';
  const $$ = s => [...document.querySelectorAll(s)];
  const go = (el, frames, duration = 320, more = {}) => calm.matches ? null : el?.animate(frames, { duration, easing: OUT, ...more });
  const shown = el => el.offsetParent !== null;

  /* the highlight slides from the old choice to the new one */
  const GROUPS = '.seg,.rag,#tabs,.qnav,.gp-list,#s-subjects';
  const thumb = g => { const on = g?.querySelector('.on'); if (!on || getComputedStyle(on, '::before').content !== '""') return null; const a = g.getBoundingClientRect(), b = on.getBoundingClientRect(); return { on, t: b.top - a.top, l: b.left - a.left, r: a.right - b.right, b: a.bottom - b.bottom, w: b.width, h: b.height }; };
  const slide = (was, g) => {
    const now = thumb(g); if (!was || !now || !shown(now.on) || (Math.abs(was.t - now.t) < 1 && Math.abs(was.l - now.l) < 1)) return;
    const px = n => n.toFixed(1) + 'px';
    go(now.on, [{ inset: [was.t - now.t, now.l + now.w - was.l - was.w, now.t + now.h - was.t - was.h, was.l - now.l].map(px).join(' ') }, { inset: '0px' }], 320, { pseudoElement: '::before' });
  };

  /* what each control changes: that part settles in, the rest stays still */
  const PARTS = [['#in-tab', '#insights-root > :not(.phead)'], ['.gp-list', '#gp-main'], ['#sb-subs', '#subject-root > :not(.pills)'], ['.qnav,#q-subs', '#q-main'], ['[data-qf]', '#q-list'], ['#s-subjects', '#s-head,#s-list'], ['#s-filter', '#s-list'], ['#sp-mode', '#speak-root .tile']];
  const settle = sel => $$(sel).filter(shown).forEach(el => go(el, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], 300));

  let was = null;
  const BARS = '.view.on .bar i,.view.on .gs-t i', SEGS = '.view.on .seg-bar';
  const look = e => {
    if (calm.matches || !e.target.closest) return;
    const g = e.target.closest(GROUPS);
    was = { at: performance.now(), view: A.view, from: e.target, i: g ? $$(GROUPS).indexOf(g) : -1, cls: g?.className, thumb: g && thumb(g), bars: $$(BARS).map(i => i.style.width), segs: $$(SEGS).map(s => [...s.children].map(i => i.className)), run: document.querySelector('#qr-h')?.textContent, done: !!document.querySelector('[data-qnext].primary'), open: !!document.querySelector('.qr-in'), nav: thumb(document.querySelector('#tabs')) };
  };
  const after = () => {
    const w = was; if (!w || performance.now() - w.at > 800) return;
    const nav = document.querySelector('#tabs');
    if (w.view !== A.view) { was = null; slide(w.nav, nav); return; }
    if (w.i >= 0 && w.cls === $$(GROUPS)[w.i]?.className) { const g = $$(GROUPS)[w.i], n = thumb(g); if (n && w.thumb && (n.l !== w.thumb.l || n.t !== w.thumb.t)) { slide(w.thumb, g); w.i = -1; } }
    /* progress bars move to their new length */
    const bars = $$(BARS);
    if (bars.length === w.bars.length) bars.forEach((el, i) => { if (el.style.width !== w.bars[i] && w.bars[i]) go(el, [{ width: w.bars[i] }, { width: el.style.width }], 500); });
    w.bars = bars.map(i => i.style.width);
    const segs = $$(SEGS);
    if (segs.length === w.segs.length) segs.forEach((s, n) => [...s.children].forEach((i, k) => { if (i.className === 'on' && w.segs[n][k] === '') go(i, [{ transform: 'scaleX(0)', transformOrigin: 'left' }, { transform: 'none', transformOrigin: 'left' }], 400); }));
    w.segs = segs.map(s => [...s.children].map(i => i.className));
    /* a practice set: the next question comes in from the right, the result from below */
    const h = document.querySelector('#qr-h')?.textContent, done = !!document.querySelector('[data-qnext].primary');
    if (h !== w.run) { w.run === undefined || h === undefined ? settle('#questions-root > :not(.phead)') : $$('.qrun > :not(.seg-bar)').forEach(el => go(el, [{ opacity: 0, transform: 'translateX(20px)' }, { opacity: 1, transform: 'none' }], 340)); }
    else if (h && done !== w.done) $$('.qr-m > *').forEach(el => go(el, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], 280));
    w.run = h; w.done = done;
    const q = document.querySelector('.qr-in');
    if (q && !w.open) go(q, [{ height: 0, opacity: 0, overflow: 'clip' }, { height: q.offsetHeight + 'px', opacity: 1, overflow: 'clip' }], 260);
    w.open = !!q;
  };
  /* a tap on a switch settles its part in once, when the new content is there */
  const part = () => { const w = was; if (!w?.from || w.view !== A.view || document.body.dataset.enter) return; const p = PARTS.find(([s]) => w.hit?.includes(s)); if (p) settle(p[1]); w.from = null; };
  addEventListener('click', e => { look(e); if (was) was.hit = PARTS.filter(([s]) => e.target.closest?.(s) && e.target.closest('button')).map(([s]) => s); }, true);
  addEventListener('click', () => { const w = was; after(); if (w?.hit?.length && !w.hit.some(s => ['.qnav,#q-subs', '#sb-subs', '#s-subjects', '#in-tab'].includes(s))) part(); });

  /* charts further down the page draw when you reach them */
  const CHARTS = '.bar i,.hbars .hb i,.days i,.ring .arc,.chart polyline';
  const draw = el => {
    if (el.matches('polyline')) { const L = el.getTotalLength(); go(el, [{ strokeDasharray: `0 ${L}` }, { strokeDasharray: `${L} 0` }], 900); el.parentNode.querySelectorAll('circle').forEach((c, i, a) => go(c, [{ opacity: 0 }, { opacity: 1 }], 250, { delay: 700 * i / Math.max(1, a.length - 1), fill: 'backwards' })); }
    else if (el.matches('.arc')) go(el, [{ strokeDashoffset: 'var(--c0)' }, {}], 900);
    else { const up = el.closest('.days'); go(el, [{ transform: up ? 'scaleY(0)' : 'scaleX(0)', transformOrigin: up ? 'bottom' : 'left' }, { transform: 'none', transformOrigin: up ? 'bottom' : 'left' }], 800); }
  };
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); draw(e.target); }));
  /* needles sweep up from zero to your score, once, when you arrive */
  const sweep = () => $$('.view.on [data-sw]').forEach((el, i) => { const [a, b] = el.dataset.sw.split(' '); go(el, [{ transform: `rotate(${a}deg)` }, { transform: `rotate(${b}deg)` }], 1100, { delay: i * 45, fill: 'backwards' }); });
  const watch = () => {
    io.disconnect(); if (calm.matches) return; sweep();
    $$('.view.on :is(' + CHARTS + ')').forEach(el => { const r = el.getBoundingClientRect(); if (!r.width && !r.height) return; if (r.top > innerHeight) io.observe(el); else if (el.matches('polyline')) draw(el); });
  };
  const route = A.route;
  A.route = () => { const v = A.view, first = !A.routed; route(); const moved = first || v !== A.view; after(); if (!moved) part(); if (moved || was?.hit?.includes('#in-tab')) watch(); };
})();
