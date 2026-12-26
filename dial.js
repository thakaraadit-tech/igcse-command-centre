/* Watch parts shared by Home and Focus: chronograph rings, hands, and light that moves over a brushed face.
   The face and its steel rim are the .wface and .wrim styles in look.css; everything here returns SVG text in currentColor.
   Angles are turns, clockwise from the top: 0 is 12 o'clock, .25 is 3 o'clock. */
(() => {
  const P = (r, t) => [+(r * Math.sin(t * 2 * Math.PI)).toFixed(3), +(-r * Math.cos(t * 2 * Math.PI)).toFixed(3)];
  const arc = (r, a, z) => { z = Math.min(z, a + .9999); return `M${P(r, a)}A${r} ${r} 0 ${z - a > .5 ? 1 : 0} 1 ${P(r, z)}`; };
  /* n marks round the edge, every big-th one longer and heavier */
  const ticks = (n, big, { r = 96, len = [5, 9], w = [.7, 1.8], o = [.5, 1] } = {}) => [...Array(n).keys()].map(i => { const b = i % big ? 0 : 1, [x1, y1] = P(r, i / n), [x2, y2] = P(r - len[b], i / n); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="${w[b]}" opacity="${o[b]}"/>`; }).join('');
  /* figures round the edge: list of [turn, text] */
  const nums = (list, r = 66, size = 11) => list.map(([t, s]) => { const [x, y] = P(r, t); return `<text x="${x}" y="${+(y + size * .35).toFixed(2)}" text-anchor="middle" font-size="${size}" fill="currentColor">${s}</text>`; }).join('');
  /* one arc for each step of a block, filled as far as the time gone. steps [{ m: minutes }], gone in minutes */
  const ring = (steps, gone = 0, { r = 78, w = 7, gap = .006, hot = 'var(--hot)' } = {}) => {
    const all = steps.reduce((a, s) => a + s.m, 0) || 1, g = steps.length > 1 ? gap : 0; let s = 0, o = '';
    for (const q of steps) { const a = s / all + g, z = (s + q.m) / all - g, f = Math.max(0, Math.min(1, (gone - s) / q.m)); o += `<path d="${arc(r, a, z)}" fill="none" stroke="currentColor" stroke-opacity=".2" stroke-width="${w}"/>`; if (f > 0) o += `<path d="${arc(r, a, a + (z - a) * f)}" fill="none" stroke="${hot}" stroke-width="${w}"/>`; s += q.m; }
    return o;
  };
  /* a two-faceted hand lying along 3 o'clock, turned by deg about (cx, cy); its last third is lacquered orange */
  const hand = (cx, cy, L, deg, { w = 8.5, tail = 74, tip = .62, attr = '' } = {}) => `<g class="whand" ${attr} transform="rotate(${deg} ${cx} ${cy})"><path class="wsh" d="M${cx - tail * .95} ${cy + w * .8}L${cx + L} ${cy + w}L${cx + w * 4.6} ${cy + w * 2.3}Z"/><path fill="var(--hand-1)" d="M${cx - tail} ${cy}L${cx + w * 4} ${cy - w}L${cx + L} ${cy}Z"/><path fill="var(--hand-2)" d="M${cx - tail} ${cy}L${cx + w * 4} ${cy + w}L${cx + L} ${cy}Z"/><path fill="var(--hot)" d="M${cx + L * tip} ${cy - w * .19}L${cx + L - 3} ${cy}L${cx + L * tip} ${cy + w * .19}Z"/></g>`;
  let caps = 0; const cap = (cx, cy, r = 17) => { const id = 'wcap' + ++caps; return `<defs><radialGradient id="${id}" cx=".38" cy=".32"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#b9c4bd"/><stop offset="1" stop-color="#5b6a62"/></radialGradient></defs><circle class="wsh" cx="${cx + r * .18}" cy="${cy + r * .36}" r="${r * 1.12}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id})"/><circle cx="${cx}" cy="${cy}" r="${r * .32}" fill="var(--hand-3)"/>`; };
  const defs = '';
  /* the light on a brushed face follows the pointer, as when you tilt a watch. Stops by itself when the face leaves the page. */
  const tilt = el => {
    if (!el || matchMedia('(prefers-reduced-motion:reduce)').matches) return; let at = -32, to = -32, on = 0;
    const step = () => { on = 0; if (!el.isConnected) return; at += (to - at) * .08; el.style.setProperty('--a', at.toFixed(2) + 'deg'); if (Math.abs(to - at) > .05) on = requestAnimationFrame(step); };
    const move = e => { if (!el.isConnected) return removeEventListener('pointermove', move); to = -32 + (e.clientX / innerWidth - .5) * 34 + (e.clientY / innerHeight - .5) * 20; on ||= requestAnimationFrame(step); };
    addEventListener('pointermove', move, { passive: true });
  };
  A.dial = { P, arc, ticks, nums, ring, hand, cap, defs, tilt };
})();
