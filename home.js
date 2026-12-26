/* The Home page. The first window is a watch face with the day on it and, beside it, what to do now.
   Under it: the day in full, the exams, readiness, and the run-up to the last paper. */
(() => {
  const { $, esc } = A, st = A.state, D = A.dial, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const KIND = { check: 'Test yourself', learn: 'Learn and make notes', practise: 'Exam questions', chapter: 'Lock this chapter', spanish: 'Spanish', paper: 'Timed past paper', exam: 'Exam', eve: 'Exam eve', redo: 'Mistakes', cards: 'Flashcards' };
  const title = it => (it.kind === 'exam' || it.kind === 'eve') && A.PAPER[it.paper] ? (it.kind === 'eve' ? 'Review for ' + A.SUB[it.sub].name + ' Paper ' + A.PAPER[it.paper].p : 'Paper ' + A.PAPER[it.paper].p + ': ' + short(A.PAPER[it.paper].name).replace(/^Paper \d /, '')) : it.topic && A.TOPIC[it.topic] ? A.TOPIC[it.topic].name : it.kind === 'paper' && A.PAPER[it.paper] ? 'Paper ' + A.PAPER[it.paper].p + ': ' + short(A.PAPER[it.paper].name).replace(/^Paper \d /, '') : it.text;
  const go = it => it.kind === 'paper' || it.kind === 'exam' ? '#papers' : it.kind === 'eve' ? '#subject/' + it.sub : it.kind === 'redo' ? '#mistakes' : it.kind === 'cards' ? '#cards' : it.topic ? '#topic/' + it.topic : '#syllabus/' + it.sub;
  const hm = m => (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min');
  const SESS = { AM: 'Morning', PM: 'Afternoon' };
  const short = n => n.replace(/\s*\(.*\)\s*$/, '');

  /* A checklist of plan blocks with circle checkboxes. */
  function planList(day, items) {
    const done = new Set(st.plans[day]?.done || []), td = A.today();
    return items.length ? items.map(it => `<li class="${done.has(it.k) ? 'done' : ''}" style="--c:${A.SUB[it.sub]?.color || 'var(--accent)'}">
      ${day > td ? '<span class="tick ghosted" aria-hidden="true"></span>' : `<button class="tick ${done.has(it.k) ? 'on' : ''}" data-k="${esc(it.k)}" data-day="${day}" aria-label="${done.has(it.k) ? 'Done. Press to undo' : 'Mark done'}" aria-pressed="${done.has(it.k)}">${A.icon('check', '', 14)}</button>`}
      <div class="pl-body"><div class="txt">${day > td ? `<a href="${go(it)}"${it.topic ? ` data-hl="${esc(it.topic)}"` : ''}>${esc(title(it))}</a>` : esc(title(it))}</div>
        <div class="pl-meta">${A.chip(it.sub)}<span>${esc(KIND[it.kind] || '')}${it.mins ? `<span class="mins">, ${it.mins} min</span>` : ''}</span></div></div>
      <div class="pl-act"><a class="lnk" href="${go(it)}"${it.topic ? ` data-hl="${esc(it.topic)}"` : ''}>Open</a>${it.mins && day === td && it.kind !== 'exam' ? `<a class="lnk strong" href="#focus" data-focus="${esc(it.sub)}" data-what="${esc(it.text)}">Focus</a>` : ''}</div></li>`).join('')
      : '<li class="rest"><div class="txt">Nothing planned. It’s a rest day.</div></li>';
  }
  document.addEventListener('click', e => {
    const tk = e.target.closest('.tick[data-k],#nowp [data-k][data-day]');
    if (tk) {
      const day = tk.dataset.day, it = A.planFor(day).find(x => x.k === tk.dataset.k) || (st.plans[day]?.items || []).find(x => x.k === tk.dataset.k);
      if (it) {
        const on = A.toggleItem(day, it); if (on && it.topic) A.toast(it.kind === 'check' ? 'Done. Now rate it: choose Open.' : 'Done. Your plan adjusts around it.'); A.route();
        if (on) document.querySelector(`.tick[data-k="${CSS.escape(it.k)}"][data-day="${day}"]`)?.classList.add('pop');
      }
    }
    const hl = e.target.closest('.plan [data-hl]'); if (hl?.hash.startsWith('#syllabus')) A.syl.highlight = hl.dataset.hl;
    const fz = e.target.closest('[data-focus]');
    if (fz) { A.focusPreset = { sub: fz.dataset.focus, what: fz.dataset.what }; }
  });

  /* ---------- the date window, and the flip clock it opens ----------
     One element for the whole visit, so redrawing Home never restarts it: a small window on the page, the whole clock in full screen. */
  const clock = document.createElement('section'), UNITS = ['days', 'hours', 'minutes']; let nextExam = null;
  clock.className = 'fclock'; clock.setAttribute('role', 'timer');
  clock.innerHTML = `<button class="win" type="button" aria-label="Open the full screen clock" data-tip="Full screen clock"></button><div class="fc-body"><p class="fc-t"></p><div class="fc-win" aria-hidden="true">${UNITS.map(n => `<div><div class="fl"><span class="fl-t"></span><span class="fl-b"></span></div><small>${n}</small></div>`).join('')}</div><div class="fc-sec" aria-hidden="true"><i></i></div><button class="fc-x ghost" type="button">Leave full screen</button></div>`;
  const [winB, outB] = clock.querySelectorAll('button'), leaf0 = v => '<b>' + v + '</b>';
  if (!document.fullscreenEnabled) { winB.disabled = true; winB.removeAttribute('data-tip'); }
  winB.addEventListener('click', () => document.fullscreenElement ? document.exitFullscreen() : clock.requestFullscreen?.().catch(() => {}));
  outB.addEventListener('click', () => document.exitFullscreen());
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement === clock) { clock.dataset.on = 1; outB.focus({ preventScroll: true }); return; }
    if (!clock.dataset.on) return; delete clock.dataset.on; winB.focus({ preventScroll: true });
    if (clock.dataset.late) { delete clock.dataset.late; if (A.view === 'home') A.render.home(); }
  });
  const setDigit = (el, v, quiet) => {
    const was = el.dataset.v; if (was === v) return; el.dataset.v = v;
    const top = el.children[0], low = el.children[1]; el.querySelector('.fl-leaf')?.remove(); top.innerHTML = leaf0(v);
    if (was == null || quiet || calm.matches || !el.animate) { low.innerHTML = leaf0(v); return; }
    /* one leaf, two faces: the old top on the front, the new bottom on the back */
    low.innerHTML = leaf0(was); const leaf = document.createElement('span'); leaf.className = 'fl-leaf';
    leaf.innerHTML = '<i class="fl-t">' + leaf0(was) + '</i><i class="fl-b">' + leaf0(v) + '</i>'; el.append(leaf);
    const t = { duration: 640, easing: 'cubic-bezier(.5,.02,.28,1)', fill: 'forwards' }, dim = (x, k) => x.animate(k.map(o => ({ '--sh': o })), t);
    dim(leaf.children[0], [0, .5, .5]); dim(leaf.children[1], [.45, .45, 0]); dim(low, [0, .45, .2]); dim(top, [.45, 0, 0]);
    leaf.animate([{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(-180deg)' }], t).onfinish = () => { if (!leaf.isConnected) return; low.innerHTML = leaf0(v); [top, low].forEach(x => x.getAnimations().forEach(a => a.cancel())); leaf.remove(); };
  };
  const clockTick = () => {
    if (!nextExam || !clock.isConnected) return;
    const left = Math.max(0, Math.ceil((A.parseD(nextExam.date) - Date.now()) / 1000)), d = Math.floor(left / 86400), h = Math.floor(left / 3600) % 24, m = Math.floor(left / 60) % 60, nm = A.SUB[nextExam.sub].name;
    clock.querySelectorAll('.fl').forEach((el, i) => setDigit(el, A.pad([d, h, m][i]), document.hidden || document.fullscreenElement !== clock));
    clock.querySelector('.fc-sec').style.setProperty('--s', left ? (60 - left % 60) % 60 : 0);
    /* the small window counts calendar days, like every other list of exams. In the last week the hours are said too, and on the last day they take its place. */
    const n = (v, w) => (v === 1 ? w : w + 's'), [fig, word] = !left ? ['Today', nm + ' exam'] : d ? [d, `${n(d, 'day')}${d < 7 ? ` ${h} h` : ''} until ${nm}`] : h ? [h, `${n(h, 'hour')} until ${nm}`] : [m, `${n(m, 'minute')} until ${nm}`];
    put(winB, String(d >= 7 ? A.daysBetween(A.today(), nextExam.date) : fig)); put($('#h-until'), esc(word)); clock.setAttribute('aria-label', left ? `${fig} ${word}` : word + ' today');
  };
  const mountClock = next => {
    const mood = A.moods && A.moods.id() !== 'dial', host = $(mood ? '#h-cl' : '#h-win'); nextExam = next || null; host.hidden = !next; if (!next) { clock.remove(); return; }
    if (clock.parentNode !== host) host.prepend(clock);
    const today = next.date === A.today();
    put($('#h-on'), esc(today ? SESS[next.s] || 'Time set by your school' : A.fmtDate(next.date, { weekday: innerWidth < 1500 ? 'short' : 'long', day: 'numeric', month: 'long' })));
    put(clock.querySelector('.fc-t'), `<b>${esc(A.SUB[next.sub].name)} ${esc(short(next.name))}</b><span>${today ? 'Today. Good luck' : esc(A.fmtDate(next.date, { weekday: 'long', day: 'numeric', month: 'long' }))}</span>`); clockTick();
  };

  /* ---------- the day, as the face reads it ----------
     Days in the lock plan have times, so their blocks sit against the hours and the hand is the time.
     Days after it have lengths but no times. The scale is then hours of work, never the time of day, and the hand is on the next block to do. */
  const put = (el, h) => { if (!el || el._h === h) return false; el._h = h; el.innerHTML = h; return true; };
  const clk = m => { m = Math.floor(m + 1e-6); return (Math.floor(m / 60) % 12 || 12) + ':' + A.pad(m % 60); };
  const lower = s => s[0].toLowerCase() + s.slice(1);
  let look = null, G = null, M = null, drag = 0, anim = 0;
  const itemWords = it => {
    const p = A.PAPER[it.paper], S = A.SUB[it.sub]?.name || '', T = A.TOPIC[it.topic], nm = p && (/^P(aper|ractical)/.test(p.name) ? '' : 'Paper ' + p.p[0] + ' ') + short(p.name), facts = p && `${A.SUB[p.sub].code}/${p.p}, ${hm(p.dur)}, ${p.marks} marks.`;
    if (p && it.kind === 'exam') return { lead: S + ', exam today', t: nm, on: S + ' exam', d: `${{ AM: 'This morning.', PM: 'This afternoon.' }[p.s] || 'Time set by your school.'} ${facts}` };
    if (p && it.kind === 'eve') return { lead: S + ', exam tomorrow', t: 'Review for ' + nm, on: S + ' review', d: `Formulas and open mistakes, ${hm(it.mins)}.` };
    if (p) return { lead: S + ', timed past paper', t: nm, on: S + ' ' + nm, d: facts };
    if (T) return { lead: `${S}, ${lower(KIND[it.kind] || '')}`, t: T.name, on: T.name, d: `${T.group}, ${hm(it.mins)}.` };
    return { lead: it.kind === 'cards' ? 'Flashcards' : `${S}, ${lower(KIND[it.kind] || 'study')}`, t: it.text, on: it.kind === 'cards' ? 'Flashcards' : it.kind === 'redo' ? S + ' mistakes' : it.text, d: it.mins ? hm(it.mins) + '.' : '' };
  };
  const model = () => {
    const lock = !!A.lockHome?.(), t = new Date(), n = lock ? A.lockNow() : { d: A.today(), m: t.getHours() * 60 + t.getMinutes() }, x = { lock, d: n.d, m: n.m, s: n.m * 60 + t.getSeconds(), timed: true, sum: 0 };
    if (lock) x.bl = (A.lock.day[n.d]?.blocks || []).filter(b => !b.allDay).map(b => { const w = A.lockKit.parts(b); return { a: b.from, z: b.to, b, done: A.lockDone(b), wide: b.type === 'chapter', on: w.t }; });
    else {
      const items = A.planFor(n.d), done = new Set(st.plans[n.d]?.done || []);
      x.bl = items.map(it => { const a = x.sum, len = it.mins || A.PAPER[it.paper]?.dur || 30; x.sum += len; return { a, z: a + len, it, done: done.has(it.k), wide: it.kind !== 'cards', ...itemWords(it) }; });
      x.timed = !items.length;
    }
    const B = x.bl, open = B.find(b => !b.done);
    if (x.timed) {
      x.lo = Math.floor(Math.min(B[0]?.a ?? 420, x.m) / 30) * 30; x.hi = Math.ceil(Math.max(B[B.length - 1]?.z ?? 1320, x.m + 1) / 30) * 30;
      if (x.hi - x.lo < 360) { x.hi = Math.min(1440, x.lo + 360); x.lo = Math.min(x.lo, x.hi - 360); }
    } else { x.lo = 0; x.hi = Math.max(180, Math.ceil(x.sum / 30) * 30); }
    x.at = look ?? (x.timed ? x.s / 60 : open ? open.a + Math.min(4, (open.z - open.a) / 6) : x.sum);
    const i = B.findIndex(b => x.at >= b.a && x.at < b.z); x.in = i;
    x.live = i >= 0 && (look != null || !B[i].done); x.b = x.live ? B[i] : x.timed ? B.find(b => b.a > x.at && (look != null || !b.done)) : undefined;
    return x;
  };
  const mmss = s => s >= 6000 ? hm(Math.ceil(s / 60)) : Math.floor(s / 60) + ':' + A.pad(Math.floor(s) % 60);
  const share = (k, n, cap) => ({ share: n ? k / n : 0, fig: `${k} of ${n}`, cap });
  /* the words beside the face: title, one line, what you can press, and what the small dial counts */
  const words = x => {
    const { b, bl } = x, moved = look != null, tally = cap => ({ parts: bl.map(q => [q.z - q.a, q.done]), fig: `${bl.filter(q => q.done).length} of ${bl.length}`, cap });
    if (b && x.lock) {
      const m = Math.floor(x.at + 1e-6), w = A.nowPanel(b.b, m, x.live, moved), to = x.live ? b.z : b.a, len = b.z - b.a;
      return { ...w, lead: (x.live || moved ? '' : 'Next: ') + (w.lead || 'Catch-up'), c: { n: len, big: len >= 60 ? 15 : 5, steps: w.ring, gone: x.live ? (moved ? m : x.at) - b.a : 0, fig: mmss(to * 60 - (moved ? m * 60 : x.s)), cap: 'until ' + clk(to) } };
    }
    if (b) {
      const it = b.it, k = `data-k="${esc(it.k)}" data-day="${x.d}"`, sit = it.kind === 'paper' && !b.done, timer = it.mins && it.kind !== 'exam' && !b.done;
      return { ...b, say: `${b.on}, ${hm(b.z - b.a)}`, c: tally('done'), note: `${hm(x.sum)} of work today. These blocks have no set times.`, acts: `${sit ? `<button class="primary" data-sheet="${it.paper}">Sit a past paper</button>` : ''}${timer ? `<button class="${sit ? 'ghost' : 'primary'}" data-quickfocus="${esc(it.k)}">Start focus timer</button>` : ''}<a class="btn ghost" href="${go(it)}">Open</a><button class="ghost" ${k}>${b.done ? 'Done. Undo' : 'Mark as done'}</button>` };
    }
    const cards = '<a class="btn" href="#cards">Review flashcards</a>', past = A.PAPERS.filter(p => p.date < x.d).length;
    if (past === A.PAPERS.length) return { lead: '', t: 'Every paper is finished', d: 'Well done. Your progress stays here.', acts: '<a class="btn" href="#insights/stats">Stats</a>', c: share(past, past, 'papers done') };
    if (x.lock) { const w = A.nowRest(x.d, moved), L = A.lock.chapters; return { ...w, acts: w.open.length || moved ? '' : cards, c: bl.length ? tally('ticked off') : share(L.filter(A.lockDone).length, L.length, 'locked') }; }
    return bl.length ? { lead: '', t: 'That’s today finished', d: 'Anything more is a bonus.', acts: cards, c: tally('done') } : { lead: 'Rest day', t: 'Nothing planned today', d: 'It’s a good day for cards or a past paper.', acts: cards, c: share(past, A.PAPERS.length, 'papers done') };
  };

  /* ---------- the face ---------- */
  const pt = (r, a) => [+(G.cx + r * Math.cos(a)).toFixed(2), +(G.cy + r * Math.sin(a)).toFixed(2)], ang = m => -G.A + Math.max(0, Math.min(1, (m - M.lo) / (M.hi - M.lo))) * 2 * G.A, deg = a => (a * 180 / Math.PI).toFixed(3);
  const seg = (r, w, a, z) => `M${pt(r + w, a)}A${r + w} ${r + w} 0 0 1 ${pt(r + w, z)}L${pt(r - w, z)}A${r - w} ${r - w} 0 0 0 ${pt(r - w, a)}Z`;
  const ink = document.createElement('canvas').getContext('2d'), wide = (t, s) => { ink.font = `400 ${s}px Jost, sans-serif`; return ink.measureText(t).width; };
  const measure = () => {
    const f = $('#hdial .wface'); if (!f?.offsetWidth) { G = null; return; } const R = f.offsetWidth / 2, H = $('#hw').offsetHeight;
    G = { R, H, cx: f.offsetLeft + R, cy: f.offsetTop + R, A: Math.asin(Math.min(.98, (H / 2 - 44) / (R - 14))) };
    const { cx, cy } = G, L = R - 40; put($('#h-hand'), `<rect class="hhit" x="${cx + 30}" y="${cy - 20}" width="${L - 20}" height="40" rx="20"/>${D.hand(cx, cy, L, 0)}`); put($('#h-cap'), D.cap(cx, cy, 17));
  };
  /* the hours and the minute track, or the hours of work */
  const scale = () => {
    const { R } = G, px = 2 * G.A * (R - 20) / (M.hi - M.lo), step = [5, 10, 15, 30].find(s => s * px >= 5) || 60, big = 60 * px >= 34 ? 60 : 120; let o = `<path class="htrack" d="${seg(R - 72, 62, -G.A, G.A)}"/>`;
    for (let m = Math.ceil(M.lo / step) * step; m <= M.hi; m += step) {
      const h = m % 60 === 0, q = m % (step === 5 ? 15 : 30) === 0, a = ang(m); o += `<path d="M${pt(R - 13, a)}L${pt(R - (h ? 35 : q ? 28 : 22), a)}" stroke-width="${h ? 4 : q ? 1.8 : 1}" opacity="${h ? 1 : q ? .9 : .62}"/>`;
      if (h && m % big === 0 && (M.timed || m)) { const [x, y] = pt(R - 60, a); o += `<text class="num" x="${x}" y="${y + 11.5}">${M.timed ? m / 60 % 12 || 12 : m / 60 + '<tspan dx="4">h</tspan>'}</text>`; }
    }
    let on = ''; for (let i = 1, da = 2 * G.A * step / (M.hi - M.lo); G.A + i * da < 1.75; i++) on += `M${pt(R - 13, G.A + i * da)}L${pt(R - (i % 6 ? 22 : 28), G.A + i * da)}`;
    return o + `<path d="${on}" opacity=".4"/>`;
  };
  /* each block is an applied marker with its name running in to the centre. Dimmed: ticked off. Hollow: its time has passed and it isn't. */
  let labels = [];
  const marks = () => {
    const { R } = G, r = R - 98, B = M.bl; let shade = '', o = '';
    labels = B.map((b, i) => {
      const tail = b.done ? b.b?.type === 'chapter' ? 'locked' : 'done' : M.timed ? clk(b.a) : hm(b.z - b.a), room = R * .5; let t = b.on; while (wide(t, 18.5) > room && t.includes(' ')) t = t.slice(0, t.lastIndexOf(' ')); if (t !== b.on) t += '…';
      const a = (ang(b.a) + ang(b.z)) / 2; return { i, a, t, tail, y: G.cy + (r - 24) * Math.sin(a), w: wide(t, 19) + wide(tail, 17) + 12 };
    });
    /* the names sit level, each beside its marker, and never closer than a line apart */
    for (let k = 0; k < 60; k++) for (let i = 1; i < labels.length; i++) { const p = labels[i - 1], q = labels[i], miss = 30 - (q.y - p.y); if (miss > .05) { p.y -= miss / 2; q.y += miss / 2; } }
    labels.forEach(l => l.x = G.cx + Math.sqrt(Math.max(0, (r - 24) ** 2 - (l.y - G.cy) ** 2)));
    B.forEach((b, i) => {
      const a = ang(b.a) + .0035, z = ang(b.z) - .0035, w = b.wide ? 6 : 3, l = labels[i], now = M.timed && !b.done && M.m >= b.a && M.m < b.z, gone = M.timed && !b.done && M.m >= b.z;
      const tip = b.b ? `${A.lockKit.clock(b.a)} to ${A.lockKit.clock(b.z)}|${A.lockKit.name(b.b)}` : `${b.on}|${hm(b.z - b.a)}`; let mk = '';
      if (!gone) shade += seg(r, w, a, z);
      if (now) { /* the block you are in, in its steps, filled as far as the time gone */
        const S = b.b ? A.nowPanel(b.b, M.m, true, false).ring : [{ m: 1 }], all = S.reduce((n, s) => n + s.m, 0), k = (z - a) / all; let f = a;
        for (const s of S) { const e = f + s.m * k, x = S.length > 1 ? .0028 : 0, p = Math.max(0, Math.min(1, (a + (M.m - b.a) / (b.z - b.a) * (z - a) - f) / (e - f))); mk += `<path class="mk rest" d="${seg(r, 8, f + x, e - x)}"/>${p ? `<path class="mk hot" d="${seg(r, 8, f + x, f + x + (e - f - 2 * x) * p)}"/>` : ''}`; f = e; }
      } else mk = `<path class="mk ${b.done ? 'was' : gone ? 'open' : ''}" d="${seg(r, gone ? w - .75 : w, a, z)}"/>`;
      o += `<g data-jump="${i}" class="${b.done ? 'past' : ''}"><g data-tip="${esc(tip)}">${mk}<path class="hpad" d="${seg(r, 14, a, z)}"/></g><text class="lb" x="${l.x.toFixed(1)}" y="${(l.y + 6.5).toFixed(1)}">${esc(l.t)}<tspan dx="10">${l.tail}</tspan></text></g>`;
    });
    const n = ang(M.m); return `<path class="mshade" d="${shade}"/>${o}${M.timed && look != null ? `<path class="hnowm" d="M${pt(R - 9, n)}L${pt(R - 37, n)}"/>` : ''}`;
  };
  const turn = at => {
    const a = ang(at), hd = $('#hd'); hd.setAttribute('transform', `rotate(${deg(a)} ${G.cx} ${G.cy})`);
    const T = $('#h-marks').querySelectorAll('.lb'); labels.forEach((l, i) => { const b = M.bl[i], in_ = at >= b.a && at < b.z; const t = Math.tan(a), d0 = G.cy + t * (l.x - G.cx) - l.y, d1 = G.cy + t * (l.x - l.w - G.cx) - l.y, near = d0 * d1 < 0 ? 0 : Math.min(Math.abs(d0), Math.abs(d1)); if (T[i]) T[i].style.opacity = in_ ? 0 : Math.max(0, Math.min(1, (near - 13) / 9)).toFixed(2); });
  };

  /* ---------- keeping it all to the second ---------- */
  const fit = () => {
    const h = $('#h-h'), w = h?.parentNode.clientWidth; if (!w || !h.textContent) return; const max = Math.min(112, $('#hw').offsetHeight * .152), s = h.style, r = document.createRange(); r.selectNodeContents(h);
    s.whiteSpace = 'nowrap'; s.fontSize = '100px'; const one = Math.floor(Math.min(max, w / r.getBoundingClientRect().width * 99)); if (one >= 62) { s.fontSize = one + 'px'; return; }
    s.whiteSpace = ''; let lo = 32, hi = Math.min(76, max); while (hi - lo > 1) { const m = (lo + hi) / 2; s.fontSize = m + 'px'; h.offsetHeight <= m * 2.1 && h.scrollWidth <= w + 1 ? lo = m : hi = m; } s.fontSize = Math.floor(lo) + 'px';
  };
  const refresh = () => {
    if (!$('#hw')) return; M = model(); const x = M, W = words(x), moved = look != null, c = W.c;
    $('#hw').classList.toggle('moved', moved); $('#hw').classList.toggle('work', !x.timed);
    put($('#h-t'), clk(moved && x.timed ? x.at : x.m)); $('#h-t').className = moved && x.timed ? '' : 'now'; put($('#h-l'), esc(W.lead || '')); $('#h-back').hidden = !moved;
    if (put($('#h-h'), esc(W.t))) fit();
    put($('#h-d'), esc(W.d || '')); put($('#h-a'), W.acts || ''); put($('#h-s'), esc(W.say || ''));
    put($('#h-date'), esc(A.fmtDate(x.d, { weekday: 'long' })) + '<br>' + esc(A.fmtDate(x.d, { day: 'numeric', month: 'long' })));
    /* the small dial: the block's minutes, or how much is ticked off */
    const all = c.parts?.reduce((n, p) => n + p[0], 0); let at = 0;
    put($('#h-ring'), c.steps ? D.ticks(c.n, c.big) + D.ring(c.steps, +c.gone.toFixed(1), { hot: moved ? 'currentColor' : 'var(--hot)' })
      : D.ticks(60, 5) + (c.parts ? c.parts.map(([m, on]) => { const g = c.parts.length > 1 ? .006 : 0, a = at / all + g, z = (at += m) / all - g; return `<path d="${D.arc(78, a, z)}" fill="none" stroke="currentColor" stroke-width="7" stroke-opacity="${on ? 1 : .2}"/>`; }).join('') : `<path d="${D.arc(78, 0, 1)}" fill="none" stroke="currentColor" stroke-width="7" stroke-opacity=".2"/>${c.share ? `<path d="${D.arc(78, 0, c.share)}" fill="none" stroke="currentColor" stroke-width="7"/>` : ''}`));
    const [dx, dy] = D.P(78, x.s % 60 / 60), dot = $('#h-sec'); dot.setAttribute('cx', dx); dot.setAttribute('cy', dy); dot.style.display = c.steps && !moved ? '' : 'none';
    put($('#h-fig'), esc(c.fig)); $('#h-fig').className = c.fig.length > 5 ? 'lg' : ''; put($('#h-cap2'), esc(c.cap));
    const more = (W.open || []).length > 4 ? 3 : 4;
    put($('#h-st'), W.open ? W.open.slice(0, more).map(b => `<li class="tk">${A.lockKit.tickBtn(b)}<span>${esc(A.lockKit.parts(b).t)}</span></li>`).join('') + (W.open.length > 4 ? `<li>and ${W.open.length - 3} more in the list below</li>` : '') : W.note ? `<li>${esc(W.note)}</li>` : (W.steps || []).map(s => `<li class="${s.cur ? 'cur' : s.was ? 'was' : ''}"${s.cur ? ' aria-current="step"' : ''} data-tip="${esc(s.tip)}"><i>${s.m || ''}</i><span>${esc(s.t)}</span></li>`).join(''));
    if (!G) return; if (!drag) put($('#h-scale'), scale()); if (!drag || !labels.length) put($('#h-marks'), marks()); if (!anim) turn(x.at);
    const hd = $('#hd'), say = x.timed ? `${A.lockKit ? clk(x.at) + (x.at % 1440 < 720 ? ' am' : ' pm') : clk(x.at)}, ${W.t}` : W.say || W.t;
    for (const [k, v] of [['min', x.lo], ['max', x.timed ? x.hi : x.sum], ['now', Math.round(x.at)], ['text', say]]) hd.setAttribute('aria-value' + k, v);
  };
  /* move the hand: to a minute of the scale, or back to now. It sweeps there, and the words change at once. */
  const swing = to => {
    const from = M.at; cancelAnimationFrame(anim); look = to; anim = 1; refresh(); if (calm.matches || !G) { anim = 0; if (G) turn(M.at); return; }
    const t0 = performance.now(), step = t => { const k = Math.min(1, Math.max(0, t - t0) / 420); if (k < 1) { turn(from + (M.at - from) * (1 - (1 - k) ** 3)); anim = requestAnimationFrame(step); } else { anim = 0; turn(M.at); } }; anim = requestAnimationFrame(step);
  };
  const limit = m => Math.max(M.lo, Math.min(M.timed ? M.hi - 1 : Math.max(0, M.sum - 1), m));
  const wire = () => {
    const svg = $('#h-svg'), hd = $('#hd'); D.tilt($('#hdial')); let raf = 0, off = 0, from = 0;
    const read = e => { const r = svg.getBoundingClientRect(), a = Math.atan2(e.clientY - r.top - G.cy, e.clientX - r.left - G.cx); return M.lo + (a + G.A) / (2 * G.A) * (M.hi - M.lo); };
    const follow = e => { look = limit(Math.round(read(e) + off)); raf ||= requestAnimationFrame(() => { raf = 0; refresh(); }); };
    svg.addEventListener('pointerdown', e => { const on = e.target.closest('#hd'); if (e.button || !G || !M.bl.length && !M.timed || !(on || e.target.closest('.htrack'))) return; drag = 1; from = [e.clientX, e.clientY]; off = on ? M.at - read(e) : 0; svg.setPointerCapture(e.pointerId); if (!on) { drag = 2; follow(e); } });
    svg.addEventListener('pointermove', e => { if (!drag) return; if (drag === 1 && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 3) return; drag = 2; follow(e); });
    for (const n of ['pointerup', 'pointercancel']) svg.addEventListener(n, () => { if (!drag) return; drag = 0; hd.focus({ preventScroll: true }); });
    svg.addEventListener('click', e => { const j = e.target.closest('[data-jump]'); if (!j) return; const b = M.bl[+j.dataset.jump]; swing(M.timed ? M.m >= b.a && M.m < b.z && !b.done ? null : b.a : limit(b.a + Math.min(4, (b.z - b.a) / 6))); });
    hd.addEventListener('keydown', e => {
      const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, PageDown: 2, PageUp: -2, Home: -3, End: 3, Escape: 0 }[e.key]; if (dir === undefined || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (!dir) return look != null && swing(null);
      const at = Math.round(M.at), B = M.bl, hop = !M.timed || Math.abs(dir) === 2, s = Math.sign(dir), t = B.map(b => M.timed ? b.a : b.a + Math.min(4, (b.z - b.a) / 6)), to = Math.abs(dir) === 3 ? (s < 0 ? M.lo : M.hi) : hop ? (s > 0 ? t.find(v => v > M.at + .5) : t.filter(v => v < M.at - .5).pop()) ?? M.at : (s > 0 ? Math.floor(at / 5) + 1 : Math.ceil(at / 5) - 1) * 5;
      cancelAnimationFrame(anim); anim = 0; look = limit(to); refresh();
    });
    new ResizeObserver(() => { measure(); refresh(); fit(); settle(); }).observe($('#hw')); document.fonts?.ready.then(() => { if (!$('#hw')) return; ['h-marks', 'h-scale'].forEach(i => $('#' + i)._h = null); measure(); refresh(); fit(); settle(); });
  };
  /* the shorter column stays in view while the longer one scrolls */
  const settle = () => { const l = $('#h-left'); if (l) l.style.top = Math.min(104, innerHeight - l.offsetHeight - 40) + 'px'; };

  /* ---------- under the first window ---------- */
  const exams = td => {
    const L = A.PAPERS.filter(p => p.date >= td).slice(0, 5); if (!L.length) return '';
    const p = L[0], S = A.SUB[p.sub], extra = (p.name.match(/\(([^)]*,[^)]*)\)/) || [])[1], day = q => q.date === td ? 'Today' : A.fmtDate(q.date, { day: 'numeric', month: 'long' });
    return `<h2>Next exams</h2><ol><li class="first" data-sub="${S.id}"><div class="lt"><b>${esc(day(p))}</b><span>${esc(A.fmtDate(p.date, { weekday: 'long' }))}</span></div><div class="lb"><h3><a href="#subject/${S.id}">${esc(S.name)} ${esc(short(p.name))}</a></h3>
        <p>${SESS[p.s] || 'Time set by your school'}. ${esc(S.code + '/' + p.p)}, ${esc(hm(p.dur))}, ${p.marks} marks.${extra ? ` Covers ${esc(extra)}.` : ''}</p><button data-sheet="${p.key}">Sit a past paper</button></div></li>
      ${L.slice(1).map(q => { const n = A.daysBetween(td, q.date); return `<li data-sub="${q.sub}"><div class="lt"><b>${esc(day(q))}</b></div><div class="lb" data-tip="${n ? n + (n === 1 ? ' day' : ' days') + ' away' : 'Today'}">${A.chip(q.sub)}<span>${esc(short(q.name))}</span></div></li>`; }).join('')}</ol>`;
  };
  /* one small dial for each subject: its topics by rating round the edge, readiness in the middle */
  const ready = () => {
    const rated = Object.values(st.ratings).filter(r => r.r).length;
    return `<div class="th"><h2>Readiness</h2><a class="lnk" href="#insights/stats">Stats</a></div><div class="hgs">${A.S.map(s => {
      const c = A.ragCounts(s.id), n = s.topics.length, gl = A.gradeLetter(s.id); let at = 0;
      const arcs = ['g', 'a', 'r'].map(k => { if (!c[k]) return ''; const a = at / n, z = (at += c[k]) / n, g = Math.min(.007, (z - a) / 5); return `<path d="${D.arc(78, a + g, z - g)}" fill="none" stroke="var(--${k})" stroke-width="9"/>`; }).join('');
      return `<a class="hg" href="#subject/${s.id}" data-tip="${esc(s.full)}|${c.g} green, ${c.a} amber, ${c.r} red, ${c.none} unrated"><span class="wsub"><svg viewBox="-100 -100 200 200" aria-hidden="true">${D.ticks(20, 5, { r: 95, len: [5, 9], w: [1, 2], o: [.4, .8] })}<path d="${D.arc(78, 0, 1)}" fill="none" stroke="currentColor" stroke-opacity=".16" stroke-width="9"/>${arcs}</svg><b>${Math.round(A.readiness(s.id) * 100)}<small>%</small></b></span><span class="hg-n">${esc(s.name)}</span><span class="hg-g">${gl === '–' ? 'No grade yet' : 'Grade ' + esc(gl)}</span></a>`;
    }).join('')}</div><p class="note">${rated} of ${Object.keys(A.TOPIC).length} topics rated. Grades come from logged papers.</p>`;
  };
  /* every day from today to the last paper: exams stand on the scale, and the line under each day is as long as its work */
  const runUp = td => {
    const sch = A.schedule(), n = A.daysBetween(td, A.SEASON_END) + 1; if (n < 2) return '';
    const days = [...Array(n)].map((_, i) => { const d = A.addDays(td, i); return { d, i, m: (sch[d] || []).reduce((a, x) => a + (x.mins || 0), 0), ex: A.PAPERS.filter(p => p.date === d) }; }), max = Math.max(60, ...days.map(x => x.m)), hours = Math.round(days.reduce((a, x) => a + x.m, 0) / 60);
    const lab = days.filter(x => x.i / n > .055 && (n - 1 - x.i) / n > .065 && (n > 21 ? A.parseD(x.d).getDay() === 1 : n < 9 || x.i % 2 === 0)), at = i => ((i + .5) / n * 100).toFixed(2) + '%', day = d => esc(A.fmtDate(d, { day: 'numeric', month: 'long' }));
    return `<h2>Your run-up</h2><p class="sub">${hours} hours planned over ${n} days. The longer the line, the longer the day.</p>
      <div class="rs" style="--n:${n}" role="img" aria-label="${hours} hours of study planned between today and ${esc(A.fmtDate(A.SEASON_END))}, with ${A.PAPERS.filter(p => p.date >= td).length} papers">${days.map(x => `<a tabindex="-1" aria-hidden="true" href="#plan/${x.d}" class="${x.i ? '' : 'now'}" style="--m:${(x.m / max).toFixed(3)}" data-tip="${esc(A.fmtDate(x.d))}|${x.ex.length ? esc(x.ex.map(p => A.SUB[p.sub].name + ' Paper ' + p.p).join(', ')) + (x.m ? ', ' : '') : ''}${x.m ? esc(hm(x.m)) + ' planned' : x.ex.length ? '' : 'Nothing planned'}">${x.ex.length ? `<span>${esc([...new Set(x.ex.map(p => A.SUB[p.sub].name))].join(', '))}</span><b>${x.ex.map(p => `<i style="--c:${A.SUB[p.sub].color}"></i>`).join('')}</b>` : ''}<u></u></a>`).join('')}</div>
      <div class="rs-l" aria-hidden="true"><span class="a">Today</span>${lab.map(x => `<span style="left:${at(x.i)}">${day(x.d)}</span>`).join('')}<span class="z">${day(A.SEASON_END)}</span></div>`;
  };
  const allPapers = td => `<details class="all"><summary>All ${A.PAPERS.length} papers, ${esc(A.fmtDate(A.SEASON_START, { day: 'numeric', month: 'long' }))} to ${esc(A.fmtDate(A.SEASON_END, { day: 'numeric', month: 'long' }))}</summary><div class="scroll"><table class="stack"><thead><tr><th>Date</th><th>Subject</th><th>Paper</th><th>Session</th><th>Days left</th></tr></thead><tbody>${A.PAPERS.map(p => { const dl = A.daysBetween(td, p.date);
    return `<tr class="${dl < 0 ? 'past' : ''}"><td>${esc(A.fmtDate(p.date))}</td><td>${A.chip(p.sub)}</td><td><a href="#subject/${p.sub}">${esc(A.SUB[p.sub].code + '/' + p.p + ' ' + p.name)}</a></td><td>${esc(SESS[p.s] || 'School sets')}</td><td class="num">${dl < 0 ? 'Done' : dl === 0 ? '<b>Today</b>' : dl}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="note">ICT practical sessions and the Spanish and English speaking dates are set by your school.</p></details>`;
  const todayList = td => {
    const items = A.planFor(td), done = new Set(st.plans[td]?.done || []), left = items.filter(i => !done.has(i.k)).length, y = A.addDays(td, -1), yp = st.plans[y], missed = yp?.items ? yp.items.filter(i => !(yp.done || []).includes(i.k) && i.topic).length : 0;
    return `<section class="plan-tile" aria-label="The day in full"><div class="th"><h2>Today</h2><p class="sub">${esc(A.fmtDate(td, { weekday: 'long', day: 'numeric', month: 'long' }))}. ${items.length ? !left ? 'All done' : `${items.length - left} of ${items.length} done` : 'Rest day'}</p><a class="lnk" href="#plan">Full plan</a></div>
      ${missed ? `<p class="note late">${missed} ${missed === 1 ? 'block' : 'blocks'} from yesterday moved into the coming days.</p>` : ''}
      <div class="seg-bar" aria-hidden="true">${items.map(i => `<i class="${done.has(i.k) ? 'on' : ''}"></i>`).join('')}</div><ul class="plan">${planList(td, items)}</ul></section>`;
  };

  const SKEL = `<section class="hw" id="hw" aria-label="Now">
      <div class="hdial scroll" id="hdial"><div class="wface"></div><div class="wrim"></div>
        <svg id="h-svg" role="group" aria-label="The day on a watch face"><defs><linearGradient id="hmk" x1="0" x2="1"><stop class="k1" offset="0"/><stop class="k2" offset=".55"/><stop class="k3" offset="1"/></linearGradient></defs><g id="h-scale"></g><g id="h-marks"></g><g id="hd" role="slider" tabindex="0" aria-orientation="vertical" aria-label="Move the hand to look through your day"><g id="h-hand"></g></g><g id="h-cap"></g></svg></div>
      <p class="hdate" id="h-date"></p>
      <div class="hside"><div class="hnow" id="nowp"><p class="hl"><b id="h-t"></b><span id="h-l"></span><button class="small" id="h-back" type="button" hidden>Back to now</button></p><h1 id="h-h" tabindex="-1"></h1><p class="hd" id="h-d"></p><div class="ha" id="h-a"></div><p class="sr" id="h-s"></p></div>
        <div class="hlow"><div class="wsub hsub"><svg viewBox="-100 -100 200 200" aria-hidden="true"><g id="h-ring"></g><circle id="h-sec" r="3.4"/></svg><p><span id="h-fig"></span><small id="h-cap2"></small></p></div><ol class="hsteps" id="h-st"></ol>
          <div class="hcount"><div class="hwin" id="h-win"><p><b id="h-until"></b><span id="h-on"></span></p></div><p class="hdue" id="h-due"></p></div></div></div></section>
    <div class="h2nd"><div class="hright" id="h-right"><div id="h-day"></div><div id="h-tot"></div><div class="hclk" id="h-cl"><p><b>Countdown to your next exam</b><span>Press the number for the full screen clock</span></p></div></div><div class="hleft"><div class="hstick" id="h-left"><section class="hex" id="h-ex"></section><section class="hready" id="h-ready"></section></div></div></div>
    <section class="hrun"><div id="h-run"></div><div id="h-all"></div></section>`;

  A.render.home = () => {
    /* a redraw would close the full-screen clock, so it waits until you leave */
    if (document.fullscreenElement === clock) { clock.dataset.late = 1; return; }
    A.freezeToday();
    const td = A.today(), next = A.PAPERS.find(p => p.date >= td), held = $('#h-a')?.contains(document.activeElement);
    if (!A.setting('since')) A.setSetting('since', td);
    if (!$('#hw')) { $('#home-root').innerHTML = SKEL; wire(); }
    const due = A.dueCards ? A.dueCards().length : 0, open = A.openMistakes().length, streak = A.streak(), focused = Object.values(st.sessions).filter(s => s.day === td).reduce((a, s) => a + s.mins, 0);
    put($('#h-due'), `<a href="#cards"><b>${due}</b> ${due === 1 ? 'card' : 'cards'} due</a><a href="#mistakes"><b>${open}</b> open ${open === 1 ? 'mistake' : 'mistakes'}</a>`);
    mountClock(next); measure(); refresh();

    /* the day in full, beside the exams and readiness. On a short day the exams go under it, so the two columns end near each other. */
    const lock = A.lockHome?.(), tall = lock ? (A.lock.day[A.lockNow().d]?.blocks || []).reduce((h, b) => h + (b.type === 'basketball' ? 150 + 36 * A.lockKit.sess(b).drills.length : 100), 0) : next ? A.planFor(td).length * 84 : 0;
    const day = $('#h-day'); if (lock) { const h = A.lockTile(); day._h = null; put(day, h); } else put(day, next ? todayList(td) : '');
    put($('#h-tot'), `<p class="htot"><a href="#focus"><b>${focused ? hm(focused) : '0 min'}</b> focused today</a><a href="#insights/stats"><b>${streak}</b> ${streak === 1 ? 'day' : 'days'} in a row</a></p>`);
    const ex = $('#h-ex'), host = tall > 600 ? $('#h-left') : $('#h-right'); put(ex, exams(td)); if (ex.parentNode !== host) host === $('#h-left') ? host.prepend(ex) : host.append(ex);
    put($('#h-ready'), ready()); put($('#h-run'), runUp(td)); put($('#h-all'), allPapers(td)); settle();
    if (held && document.activeElement === document.body) $('#h-h').focus({ preventScroll: true });
  };
  /* called every second while Home is open: the hand, the minutes and the clock move, and nothing else is redrawn */
  A.tickHome = () => { clockTick(); A.moods?.tick(); if (document.fullscreenElement === clock || !$('#hw')) return; if (!drag) refresh(); A.lockMove?.(); };
  addEventListener('hashchange', () => { if (A.view !== 'home') look = null; });

  document.addEventListener('click', e => {
    if (e.target.closest('#h-back')) { swing(null); $('#hd').focus({ preventScroll: true }); }
    const sp = e.target.closest('#home-root [data-sheet]'); if (sp) A.paperSheet(sp.dataset.sheet);
    const q = e.target.closest('[data-quickfocus]');
    if (q) { const td = A.today(), k = q.dataset.quickfocus, b = A.lock?.block[k], it = b ? { sub: b.sub, text: b.title } : A.planFor(td).find(i => i.k === k) || A.lockFocus?.() || A.planFor(td).find(i => i.mins && i.kind !== 'exam' && !(st.plans[td]?.done || []).includes(i.k)); A.startFocus(undefined, it?.sub, it?.text || ''); }
  });
  A.homeKit = { planList }; /* shared with the Plan page */
})();
