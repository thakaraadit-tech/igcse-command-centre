/* Core: helpers, storage in this browser, router, study scheduler. */
const A = window.A = { render: {} };
(() => {
  const $ = A.$ = s => document.querySelector(s);
  A.$$ = s => [...document.querySelectorAll(s)];
  A.esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  A.safeUrl = u => /^https?:\/\//i.test(String(u || '')) ? String(u) : '';
  const pad = A.pad = n => String(n).padStart(2, '0');
  A.ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  A.today = () => A.ymd(new Date());
  A.parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  A.addDays = (s, n) => { const d = A.parseD(s); d.setDate(d.getDate() + n); return A.ymd(d); };
  A.daysBetween = (a, b) => Math.round((A.parseD(b) - A.parseD(a)) / 864e5);
  A.fmtDate = (s, o = { weekday: 'short', day: 'numeric', month: 'short' }) => A.parseD(s).toLocaleDateString('en-GB', o);
  A.hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  A.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  /* Rolling numbers (NumberFlow). Falls back to plain text if the library didn't load. */
  const NF = () => !!(window.customElements && customElements.get('number-flow'));
  A.flow = (el, v, o = {}) => {
    if (!el) return;
    if (!NF()) { el.textContent = (o.prefix || '') + (o.pad ? String(v).padStart(o.pad, '0') : v) + (o.suffix || ''); return; }
    let f = el.querySelector(':scope > number-flow'), fresh = !f;
    if (fresh) {
      el.textContent = ''; f = document.createElement('number-flow');
      f.format = { useGrouping: false, ...(o.pad ? { minimumIntegerDigits: o.pad } : {}) };
      if (o.prefix) f.numberPrefix = o.prefix;
      if (o.suffix) f.numberSuffix = o.suffix;
      if (o.trend != null) f.trend = o.trend;
      if (o.max) f.digits = { 1: { max: o.max } };
      el.append(f);
    }
    if (fresh && o.from != null && o.from !== v) { f.update(o.from); requestAnimationFrame(() => requestAnimationFrame(() => f.update(v))); }
    else f.update(v);
  };
  /* h:mm:ss or m:ss with each unit rolling on its own. */
  A.flowTime = (el, secs, o = {}) => {
    if (!el) return;
    const s = Math.max(0, Math.round(Math.abs(secs))), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60, showH = !!(o.hours || h);
    if (!NF()) { el.textContent = (o.prefix || '') + (o.hours ? pad(h) + ':' + pad(m) + ':' + pad(x) : A.mmss(s)) + (o.suffix || ''); return; }
    let box = el.querySelector(':scope > .nft');
    if (!box || box.dataset.h !== String(showH)) {
      el.textContent = ''; box = document.createElement('span'); box.className = 'nft'; box.dataset.h = showH;
      box.innerHTML = '<span class="nft-x"></span>' + (showH ? '<span data-u="h"></span><span class="nft-c">:</span>' : '') + '<span data-u="m"></span><span class="nft-c">:</span><span data-u="s"></span><span class="nft-y"></span>';
      el.append(box);
    }
    box.firstChild.textContent = o.prefix || ''; box.lastChild.textContent = o.suffix || '';
    const tr = o.trend ?? -1;
    if (showH) A.flow(box.querySelector('[data-u=h]'), h, { pad: o.hours ? 2 : 1, trend: tr });
    A.flow(box.querySelector('[data-u=m]'), m, { pad: showH ? 2 : 1, max: 5, trend: tr });
    A.flow(box.querySelector('[data-u=s]'), x, { pad: 2, max: 5, trend: tr });
  };
  A.mmss = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + pad(m) : m) + ':' + pad(s % 60); };
  A.toast = msg => { const t = $('#toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(A.toast.t); A.toast.t = setTimeout(() => t.style.display = 'none', 2600); };

  const S = A.S = window.SUBJECTS;
  A.SUB = Object.fromEntries(S.map(s => [s.id, s]));
  A.TOPIC = {}; S.forEach(s => s.topics.forEach(t => A.TOPIC[t.id] = { ...t, sub: s.id }));
  A.PAPERS = S.flatMap(s => s.papers.map(p => ({ ...p, sub: s.id, key: s.id + '-' + p.p })))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.s === 'PM') - (b.s === 'PM'));
  A.PAPER = Object.fromEntries(A.PAPERS.map(p => [p.key, p]));
  A.SEASON_START = A.PAPERS[0].date; A.SEASON_END = A.PAPERS[A.PAPERS.length - 1].date;
  A.chip = sid => `<span class="chip" style="--c:${A.SUB[sid].color}">${A.esc(A.SUB[sid].name)}</span>`;
  A.paperName = p => `${A.SUB[p.sub].name} ${A.SUB[p.sub].code}/${p.p}`;

  /* ---------- storage (this browser only) ---------- */
  const COLS = A.COLS = ['ratings', 'mistakes', 'days', 'plans', 'work', 'settings', 'attempts', 'cards', 'sessions', 'speaking', 'essays'];
  const st = A.state = {};
  const KEY = c => 'igcse-cc:' + c;
  COLS.forEach(c => { try { st[c] = JSON.parse(localStorage.getItem(KEY(c)) || '{}'); } catch { st[c] = {}; } });
  let saveFailed = false;
  const flush = c => { try { localStorage.setItem(KEY(c), JSON.stringify(st[c])); } catch { if (!saveFailed) { saveFailed = true; A.toast('Your browser’s storage is full, so changes aren’t saving. Export a backup in Settings.'); } } };
  A.put = (c, id, obj) => { st[c][id] = obj; flush(c); A.dirty(); };
  A.del = (c, id) => { delete st[c][id]; flush(c); A.dirty(); };
  A.replaceAll = data => { COLS.forEach(c => { st[c] = (data && typeof data[c] === 'object' && data[c]) || {}; flush(c); }); A.dirty(); };
  A.setting = (k, d) => st.settings[k]?.v ?? d;
  A.setSetting = (k, v) => A.put('settings', k, { v });
  A.dirty = () => { A._sched = null; };
  addEventListener('storage', e => { if (e.key?.startsWith('igcse-cc:')) { const c = e.key.slice(9); try { st[c] = JSON.parse(e.newValue || '{}'); } catch {} A.dirty(); A.route(); } });

  A.markActive = () => { const d = A.today(); if (!st.days[d]) A.put('days', d, { at: Date.now() }); };
  A.streak = () => { let n = 0, d = A.today(); if (!st.days[d]) d = A.addDays(d, -1); while (st.days[d]) { n++; d = A.addDays(d, -1); } return n; };

  /* ---------- readiness ---------- */
  const RS = { g: 1, a: 0.55, r: 0.15 };
  A.rating = tid => st.ratings[tid]?.r || '';
  A.readiness = sid => { const ts = A.SUB[sid].topics; return ts.reduce((a, t) => a + (RS[A.rating(t.id)] || 0), 0) / ts.length; };
  A.ragCounts = sid => { const c = { r: 0, a: 0, g: 0, none: 0 }; A.SUB[sid].topics.forEach(t => c[A.rating(t.id) || 'none']++); return c; };
  A.setRating = (tid, r) => { const cur = st.ratings[tid] || {}; A.put('ratings', tid, { ...cur, r, at: Date.now() }); A.markActive(); };
  A.nextPaper = (sid, from = A.today()) => A.PAPERS.find(p => p.sub === sid && p.date >= from);
  A.openMistakes = sid => Object.entries(st.mistakes).filter(([, m]) => !m.cleared && (!sid || m.sub === sid)).map(([id, m]) => ({ id, ...m }));

  /* ---------- scheduler: plans every day up to the last paper and replans from what's done ---------- */
  const NEED = { r: 2, '': 2, a: 1, g: 0 };
  A.daySlots = day => {
    const off = A.setting('offDays', {});
    if (off[day]) return 0;
    const wd = A.parseD(day).getDay();
    return (wd === 0 || wd === 6) ? +A.setting('slotsWeekend', 5) : +A.setting('slotsWeekday', 3);
  };
  A.schedule = () => {
    if (A._sched) return A._sched;
    const td = A.today(), out = {};
    const need = {}; // remaining sessions per topic
    S.forEach(s => s.topics.forEach(t => { const n = (NEED[A.rating(t.id)] ?? 2) - (st.work[t.id]?.n || 0); if (n > 0) need[t.id] = n; }));
    const queue = {}; // per subject: topics in priority order
    const ord = { r: 0, '': 1, a: 2, g: 3 };
    S.forEach(s => {
      queue[s.id] = s.topics.filter(t => need[t.id]).sort((x, y) => ord[A.rating(x.id)] - ord[A.rating(y.id)] || (st.ratings[x.id]?.at || 0) - (st.ratings[y.id]?.at || 0) || A.hash(x.id) - A.hash(y.id)).map(t => t.id);
    });
    const paperDone = new Set(Object.values(st.attempts).map(a => a.paper));
    const paperPlanned = new Set();
    // today's plan is frozen once made so ticking items doesn't reshuffle it
    const frozen = st.plans[td]?.items;
    const frozenDone = new Set(st.plans[td]?.done || []);
    if (frozen) frozen.forEach(it => { if (it.paper) paperPlanned.add(it.paper); if (it.topic && need[it.topic] && !frozenDone.has(it.k)) { need[it.topic]--; if (!need[it.topic]) queue[it.sub] = queue[it.sub].filter(x => x !== it.topic); } });
    for (let d = td; d <= A.SEASON_END; d = A.addDays(d, 1)) {
      if (d === td && frozen) { out[d] = frozen; continue; }
      const items = [];
      const exams = A.PAPERS.filter(p => p.date === d), tmr = A.PAPERS.filter(p => p.date === A.addDays(d, 1));
      exams.forEach(p => items.push({ k: 'exam-' + p.key, sub: p.sub, kind: 'exam', paper: p.key, text: `Sit ${A.paperName(p)} ${p.name}${p.s ? ' (' + p.s + ')' : ''}`, mins: 0 }));
      tmr.forEach(p => items.push({ k: 'eve-' + p.key, sub: p.sub, kind: 'eve', paper: p.key, text: `Exam-eve review for tomorrow’s ${A.paperName(p)}: cram sheet, formulas, open mistakes`, mins: 60 }));
      let cap = A.daySlots(d);
      if (exams.length) cap = Math.min(cap, 1);
      cap = Math.max(0, cap - tmr.length);
      // a timed past paper 3 to 6 days before each paper
      A.PAPERS.forEach(p => {
        const dl = A.daysBetween(d, p.date);
        if (cap > 0 && dl >= 3 && dl <= 6 && !paperPlanned.has(p.key) && !paperDone.has(p.key) && A.daySlots(d) > 0 && (A.hash(d + p.key) < 0.5 || dl === 3)) {
          paperPlanned.add(p.key); cap--;
          items.push({ k: 'paper-' + p.key, sub: p.sub, kind: 'paper', paper: p.key, text: `Timed past paper: ${A.paperName(p)} ${p.name}`, mins: p.dur });
        }
      });
      const cands = S.map(s => {
        const np = A.nextPaper(s.id, A.addDays(d, 1)); if (!np || !queue[s.id].length) return null;
        const left = queue[s.id].reduce((a, t) => a + need[t], 0);
        const daysTo = Math.max(1, A.daysBetween(d, np.date));
        return { s, w: (left / daysTo) * (0.85 + 0.3 * A.hash(d + s.id)) };
      }).filter(Boolean).sort((a, b) => b.w - a.w);
      let i = 0;
      while (cap > 0 && cands.length) {
        const c = cands[i % cands.length]; const sid = c.s.id;
        if (!queue[sid].length) { cands.splice(i % cands.length, 1); continue; }
        const tid = queue[sid][0];
        const r = A.rating(tid), kind = r === 'a' ? 'practise' : 'learn';
        items.push({ k: kind + '-' + tid + '-' + d, sub: sid, topic: tid, kind, text: kind === 'learn' ? `Learn and make notes: ${A.TOPIC[tid].name}` : `Exam questions on ${A.TOPIC[tid].name}, marked with the mark scheme`, mins: 45 });
        need[tid]--; if (!need[tid]) queue[sid].shift(); else queue[sid].push(queue[sid].shift());
        cap--; i++;
        if (i >= cands.length * 2) break; // at most two blocks per subject a day
      }
      // spare capacity: mistakes and flashcards
      if (cap > 0 && A.openMistakes().length) { items.push({ k: 'redo-' + d, sub: (A.openMistakes()[0] || {}).sub || S[0].id, kind: 'redo', text: 'Redo open mistakes from your mistake bank', mins: 30 }); cap--; }
      if (cap > 0) items.push({ k: 'cards-' + d, sub: cands[0]?.s.id || S[0].id, kind: 'cards', text: 'Review your due flashcards', mins: 20 });
      out[d] = items;
    }
    A._sched = out;
    return out;
  };
  A.planFor = day => A.schedule()[day] || [];
  A.freezeToday = () => { const td = A.today(); if (!st.plans[td]?.items && A.daySlots(td) >= 0) { const items = A.schedule()[td] || []; st.plans[td] = { items, done: [] }; try { localStorage.setItem(KEY('plans'), JSON.stringify(st.plans)); } catch {} A.dirty(); } };
  A.toggleItem = (day, it) => {
    const p = st.plans[day] || { items: A.planFor(day), done: [] };
    const done = new Set(p.done || []); const on = !done.has(it.k);
    on ? done.add(it.k) : done.delete(it.k);
    if (it.topic) { const w = st.work[it.topic]?.n || 0; A.put('work', it.topic, { n: Math.max(0, w + (on ? 1 : -1)), at: Date.now() }); }
    A.put('plans', day, { ...p, done: [...done] });
    if (on) A.markActive();
    return on;
  };
  A.replanToday = () => { const td = A.today(); const p = st.plans[td]; const done = new Set(p?.done || []); const keep = (p?.items || []).filter(x => done.has(x.k)); delete st.plans[td]; A.dirty(); const fresh = A.schedule()[td].filter(x => !keep.some(k => k.k === x.k)); A.put('plans', td, { items: [...keep, ...fresh], done: [...done] }); };

  /* ---------- modal ---------- */
  A.openModal = (title, html, wide) => { const d = $('#modal'); $('#mt').textContent = title; $('#mb').innerHTML = html; d.classList.toggle('wide', !!wide); if (!d.open) d.showModal(); };
  A.closeModal = () => { const d = $('#modal'); if (d.open) d.close(); };

  /* ---------- router ---------- */
  A.VIEWS = ['home', 'plan', 'syllabus', 'mistakes', 'papers', 'cards', 'focus', 'speak', 'write', 'insights', 'cram', 'settings'];
  A.view = 'home';
  A.route = () => {
    const [v0, arg] = decodeURIComponent(location.hash.slice(1)).split('/');
    const v = A.VIEWS.includes(v0) ? v0 : 'home';
    /* entrance animations run only for a moment after you switch page, not on every re-render */
    if (v !== A.view || !A.routed) { A.routed = 1; document.body.dataset.enter = '1'; clearTimeout(A.enterT); A.enterT = setTimeout(() => delete document.body.dataset.enter, 1300); }
    A.view = v;
    A.$$('section.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
    A.$$('#tabs a, #mtabs a').forEach(a => { const on = a.dataset.v === v || (a.dataset.v === 'more' && !['home', 'plan', 'syllabus', 'cards'].includes(v)); a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    try { A.render[v]?.(arg); } catch (e) { console.error(e); }
  };
  A.go = (v, arg) => { const h = '#' + v + (arg ? '/' + encodeURIComponent(arg) : ''); if (location.hash === h) A.route(); else location.hash = h; };
  addEventListener('hashchange', () => { A.route(); scrollTo(0, 0); });

  /* ---------- small UI pieces ---------- */
  A.subjButtons = (sel, cur, extra = s => '') => { $(sel).innerHTML = S.map(s => `<button data-s="${s.id}" class="${s.id === cur ? 'on' : ''}" style="--c:${s.color}" aria-pressed="${s.id === cur}"><i></i><span>${A.esc(s.name)}</span><b>${A.esc(extra(s))}</b></button>`).join(''); };
  /* A progress ring. p is 0 to 1. Pass grad to stroke it with the violet-to-cyan gradient. */
  let ringN = 0;
  A.ring = (p, { size = 56, w = 7, color = 'var(--accent)', grad = false, track = 'var(--track)', label = '' } = {}) => {
    const r = (size - w) / 2, c = 2 * Math.PI * r, id = 'rg' + (++ringN), off = c * (1 - Math.max(0, Math.min(1, p)));
    return `<svg class="ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${A.esc(label || Math.round(p * 100) + '%')}">${grad ? `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--g1)"/><stop offset="1" stop-color="var(--g2)"/></linearGradient></defs>` : ''}<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${w}"/><circle class="arc" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${grad ? 'var(--blue)' : color}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}" style="--c0:${c.toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`;
  };
  /* A rough grade from readiness, used only until a past paper is logged. */
  A.gradeLetter = sid => { const e = A.estimate(sid); return e.pct !== null ? A.gradeFor(e.pct) : '–'; };
  A.subjOptions = (cur, all) => (all ? `<option value="">${A.esc(all)}</option>` : '') + S.map(s => `<option value="${s.id}" ${s.id === cur ? 'selected' : ''}>${A.esc(s.name)}</option>`).join('');
  A.topicOptions = (sid, cur) => '<option value="">Choose a topic</option>' + (A.SUB[sid]?.topics || []).map(t => `<option value="${t.id}" ${t.id === cur ? 'selected' : ''}>${A.esc(t.group + ' › ' + t.name)}</option>`).join('');
  A.links = sid => {
    const mine = A.setting('links', {})[sid] || [];
    return [{ t: 'Official past papers ↗', u: window.OFFICIAL[sid] }, ...(A.setting('ppFolder', '') ? [{ t: 'My past papers folder ↗', u: A.setting('ppFolder', '') }] : []), ...mine.map(x => ({ t: x.t + ' ↗', u: x.u }))]
      .filter(x => A.safeUrl(x.u)).map(x => `<a href="${A.esc(x.u)}" target="_blank" rel="noopener">${A.esc(x.t)}</a>`).join('');
  };
  A.speak = (text, lang = 'es-ES') => { try { if (!('speechSynthesis' in window)) return false; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = lang; const v = speechSynthesis.getVoices().find(v => v.lang?.startsWith(lang.slice(0, 2))); if (v) u.voice = v; u.rate = lang.startsWith('es') ? 0.92 : 1; speechSynthesis.speak(u); return true; } catch { return false; } };
  A.beep = () => { try { const c = new (window.AudioContext || window.webkitAudioContext)(); [0, 0.25, 0.5].forEach(t => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; o.connect(g); g.connect(c.destination); g.gain.setValueAtTime(0.2, c.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + t + 0.2); o.start(c.currentTime + t); o.stop(c.currentTime + t + 0.22); }); } catch {} };

  /* ---------- predicted grade (rough) ---------- */
  A.GRADES = [['A*', 80], ['A', 68], ['B', 56], ['C', 45], ['D', 35], ['E', 25], ['U', 0]];
  A.gradeFor = pct => A.GRADES.find(([, c]) => pct >= c)[0];
  A.estimate = sid => {
    const at = Object.values(st.attempts).filter(a => a.sub === sid && a.max > 0).sort((a, b) => b.at - a.at).slice(0, 4);
    const rd = A.readiness(sid);
    if (!at.length) return { pct: null, basis: 'none', rd };
    const avg = at.reduce((s, a) => s + a.score / a.max, 0) / at.length * 100;
    return { pct: Math.round(avg), basis: at.length + ' recent paper' + (at.length > 1 ? 's' : ''), rd };
  };
})();
