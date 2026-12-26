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
  const dayNo = {}, noOf = s => dayNo[s] ??= Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5;
  A.daysBetween = (a, b) => noOf(b) - noOf(a);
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
  /* the sky outside right now, for panels that cover every subject */
  A.sky = () => { const h = new Date().getHours(); return h < 5 || h > 20 ? 'night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'; };
  A.chip = sid => `<span class="chip" style="--c:${A.SUB[sid].color}">${A.esc(A.SUB[sid].name)}</span>`;
  A.paperName = p => `${A.SUB[p.sub].name} ${A.SUB[p.sub].code}/${p.p}`;

  /* ---------- storage (this browser only) ---------- */
  const COLS = A.COLS = ['ratings', 'mistakes', 'days', 'plans', 'work', 'settings', 'attempts', 'cards', 'sessions', 'speaking', 'essays', 'qs', 'bank', 'hoops'];
  const st = A.state = {};
  const KEY = c => 'igcse-cc:' + c;
  COLS.forEach(c => { try { st[c] = JSON.parse(localStorage.getItem(KEY(c)) || '{}'); } catch { st[c] = {}; } });
  let saveFailed = false;
  const flush = c => { try { localStorage.setItem(KEY(c), JSON.stringify(st[c])); } catch { if (!saveFailed) { saveFailed = true; A.toast('Your browser’s storage is full, so changes aren’t saving. Export a backup in Settings.'); } } };
  A.put = (c, id, obj) => { st[c][id] = obj; flush(c); A.dirty(); };
  A.del = (c, id) => { delete st[c][id]; flush(c); A.dirty(); };
  A.replaceAll = data => { COLS.forEach(c => { st[c] = (data && typeof data[c] === 'object' && data[c]) || {}; flush(c); }); A.dirty(); };
  A.setting = (k, d) => st.settings[k]?.v ?? d;
  A.novel = () => A.setting('prose') || 'Things Fall Apart';
  A.setSetting = (k, v) => A.put('settings', k, { v });
  A.dirty = () => { A._sched = null; };
  addEventListener('storage', e => { if (e.key?.startsWith('igcse-cc:')) { const c = e.key.slice(9); try { st[c] = JSON.parse(e.newValue || '{}'); } catch {} A.dirty(); A.route(); } });

  A.markActive = () => { const d = A.today(); if (!st.days[d]) A.put('days', d, { at: Date.now() }); };
  A.streak = () => { let n = 0, d = A.today(); if (!st.days[d]) d = A.addDays(d, -1); while (st.days[d]) { n++; d = A.addDays(d, -1); } return n; };

  /* ---------- what each paper tests ---------- */
  const SC = window.PAPER_SCOPE || {}, under = (id, p) => id === p || id.startsWith(p + '-');
  A.paperTopics = {}; A.topicPapers = {};
  A.PAPERS.forEach(p => {
    const c = SC[p.key], all = A.SUB[p.sub].topics.map(t => t.id);
    const ids = c ? [...new Set(c.t.flatMap(x => all.filter(id => under(id, x))))].filter(id => !(c.not || []).some(x => under(id, x))) : all;
    A.paperTopics[p.key] = ids; ids.forEach(id => (A.topicPapers[id] = A.topicPapers[id] || []).push(p));
  });
  A.scope = key => SC[key] || {};
  /* Cards for one paper, the ones you miss most first. Your own cards always count. */
  A.paperCards = key => {
    const p = A.PAPER[key], c = A.scope(key).cards, at = id => c ? c.indexOf(+id.split('-').pop()) : 0;
    return A.allCards().filter(x => x.sub === p.sub && !x.suspended && (x.custom || !c || at(x.id) >= 0))
      .sort((a, b) => (b.lapses || 0) - (a.lapses || 0) || (a.reps || 0) - (b.reps || 0) || (b.custom ? 1 : 0) - (a.custom ? 1 : 0) || (a.custom ? 0 : at(a.id) - at(b.id)));
  };
  /* Mistakes that matter for one paper: by topic, or by the paper you wrote down when there is no topic. */
  A.paperMistakes = key => {
    const p = A.PAPER[key], ids = new Set(A.paperTopics[key]), sc = k => JSON.stringify([SC[k]?.t, SC[k]?.not]);
    return A.openMistakes(p.sub).filter(m => {
      if (m.topic && A.TOPIC[m.topic]) return ids.has(m.topic);
      const n = (m.src || '').match(/\bP(?:aper)?\s*(\d)/i)?.[1];
      return !n || A.PAPERS.some(x => x.sub === p.sub && x.p[0] === n && (x.key === key || sc(x.key) === sc(key)));
    }).sort((a, b) => (b.marks || 0) - (a.marks || 0));
  };

  /* ---------- readiness ---------- */
  const RS = { g: 1, a: 0.55, r: 0.15 };
  A.rating = tid => st.ratings[tid]?.r || '';
  A.readiness = sid => { const ts = A.SUB[sid].topics; return ts.reduce((a, t) => a + (RS[A.rating(t.id)] || 0), 0) / ts.length; };
  A.ragCounts = sid => { const c = { r: 0, a: 0, g: 0, none: 0 }; A.SUB[sid].topics.forEach(t => c[A.rating(t.id) || 'none']++); return c; };
  A.setRating = (tid, r) => { const cur = st.ratings[tid] || {}; A.put('ratings', tid, { ...cur, r, at: Date.now() }); A.markActive(); };
  A.nextPaper = (sid, from = A.today()) => A.PAPERS.find(p => p.sub === sid && p.date >= from);
  A.openMistakes = sid => Object.entries(st.mistakes).filter(([, m]) => !m.cleared && (!sid || m.sub === sid)).map(([id, m]) => ({ id, ...m }));

  /* ---------- scheduler: plans every day up to the last paper and replans from what's done ---------- */
  const NEED = { r: 2, '': 1, a: 1, g: 0 };
  /* blocks ticked since the topic was last rated: a new rating starts the count again */
  const doneSince = tid => { const w = st.work[tid]; return w && (w.at || 0) >= (st.ratings[tid]?.at || 0) ? w.n || 0 : 0; };
  A.daySlots = day => {
    const off = A.setting('offDays', {});
    if (off[day]) return 0;
    const wd = A.parseD(day).getDay();
    return (wd === 0 || wd === 6) ? +A.setting('slotsWeekend', 5) : +A.setting('slotsWeekday', 3);
  };
  A.schedule = () => {
    if (A._sched) return A._sched;
    const td = A.today(), out = {}, ord = { r: 0, '': 1, a: 2, g: 3 };
    const need = {}, last = {}, reached = new Set(); // blocks left per topic, the day it was last planned
    S.forEach(s => s.topics.forEach(t => { const n = NEED[A.rating(t.id)] - doneSince(t.id); if (n > 0) need[t.id] = n; }));
    // a topic is due by the next paper that tests it; topics no paper tests (speaking) go by the subject's next paper
    const bySub = {}; A.PAPERS.forEach(p => (bySub[p.sub] = bySub[p.sub] || []).push(p));
    const dueBy = (tid, d) => (A.topicPapers[tid] || bySub[A.TOPIC[tid].sub]).find(p => p.date > d)?.date;
    // chapters in the lock plan have their own blocks, so their topics aren't planned again
    if (A.lock) Object.keys(A.lock.topic).forEach(t => { if (!need[t]) return; delete need[t]; });
    const wanted = Object.keys(need).filter(t => dueBy(t, A.addDays(td, -1))).length;
    // each paper gets two timed sittings: one 8 to 14 days before, one 2 to 6 days before
    const WIN = [[14, 8], [6, 2]], winOf = (p, d) => { const n = A.daysBetween(d, p.date); return WIN.findIndex(([a, b]) => n <= a && n >= b); };
    const sat = new Set();
    Object.values(st.attempts).forEach(a => { const p = A.PAPER[a.paper]; if (!p || !a.at) return; const w = winOf(p, A.ymd(new Date(a.at))); if (w >= 0) sat.add(p.key + w); });
    const open = {}; A.openMistakes().forEach(m => { open[m.sub] = (open[m.sub] || 0) + 1; });
    const redone = {}, extra = {}, credit = {}, rank = {}; // rank: red, then unrated, then amber, mixed within each
    S.forEach(s => s.topics.forEach(t => rank[t.id] = ord[A.rating(t.id)] * 4 + A.hash(t.id)));
    // today's plan is frozen once made so ticking items doesn't reshuffle it
    const frozen = !A.lockDay?.(td) && st.plans[td]?.items, frozenDone = new Set(st.plans[td]?.done || []);
    if (frozen) frozen.forEach(it => {
      if (it.kind === 'paper' && A.PAPER[it.paper]) { const w = winOf(A.PAPER[it.paper], td); if (w >= 0) sat.add(it.paper + w); }
      if (it.kind === 'redo') redone[it.sub] = (redone[it.sub] || 0) + 1;
      if (it.topic) { last[it.topic] = td; if (need[it.topic] && !frozenDone.has(it.k)) { reached.add(it.topic); if (!--need[it.topic]) delete need[it.topic]; } }
    });
    for (let d = td; d <= A.SEASON_END; d = A.addDays(d, 1)) {
      if (d === td && frozen) { out[d] = frozen; continue; }
      if (A.lockDay?.(d)) { out[d] = A.lockItems(d); continue; }
      const items = [], papersOnly = A.lock && d >= A.lock.papersFrom;
      const exams = A.PAPERS.filter(p => p.date === d), tmr = A.PAPERS.filter(p => p.date === A.addDays(d, 1));
      exams.forEach(p => items.push({ k: 'exam-' + p.key, sub: p.sub, kind: 'exam', paper: p.key, text: `Sit ${A.paperName(p)} ${p.name}${p.s ? ' (' + p.s + ')' : ''}`, mins: 0 }));
      tmr.forEach(p => items.push({ k: 'eve-' + p.key, sub: p.sub, kind: 'eve', paper: p.key, text: `Exam-eve review for tomorrow’s ${A.paperName(p)}: formulas and open mistakes`, mins: 60 }));
      let cap = A.daySlots(d);
      if (exams.length) cap = Math.min(cap, 1);
      cap = Math.max(0, cap - tmr.length);
      // timed papers: one a day, two at weekends, the one running out of days first. A long paper takes two blocks.
      const wd = A.parseD(d).getDay(); let sittings = wd === 0 || wd === 6 ? 2 : 1;
      A.PAPERS.map(p => ({ p, w: winOf(p, d) })).filter(x => x.w >= 0 && !sat.has(x.p.key + x.w))
        .map(x => ({ ...x, spare: A.daysBetween(d, x.p.date) - WIN[x.w][1] })).sort((a, b) => (sat.has(a.p.key + 0) || sat.has(a.p.key + 1)) - (sat.has(b.p.key + 0) || sat.has(b.p.key + 1)) || a.spare - b.spare || b.w - a.w)
        .forEach(({ p, w, spare }) => {
          const cost = p.dur > 75 ? 2 : 1;
          if (!sittings || cap < 1 || (cap < cost && spare > 1) || (tmr.length && spare > 2)) return;
          sat.add(p.key + w); sittings--; cap = Math.max(0, cap - cost);
          items.push({ k: 'paper-' + p.key + '-' + (w + 1), sub: p.sub, kind: 'paper', paper: p.key, text: `${w ? 'Last timed paper' : 'Timed past paper'}: ${A.paperName(p)} ${p.name}`, mins: p.dur });
        });
      // mistakes come back every third day, nearest exam first
      if (cap > 0 && !exams.length && Math.round(A.parseD(d) / 864e5) % 3 === 0) {
        const s = Object.keys(open).filter(x => (redone[x] || 0) < Math.ceil(open[x] / 4) * 2 && A.nextPaper(x, A.addDays(d, 1)))
          .sort((a, b) => (redone[a] || 0) - (redone[b] || 0) || A.nextPaper(a, A.addDays(d, 1)).date.localeCompare(A.nextPaper(b, A.addDays(d, 1)).date))[0];
        if (s) { redone[s] = (redone[s] || 0) + 1; cap--; items.push({ k: 'redo-' + d, sub: s, kind: 'redo', text: `Redo your open ${A.SUB[s].name} mistakes`, mins: 30 }); }
      }
      // after the lock plan it is past papers only: the paper sat least so far, then the one coming soonest
      if (papersOnly) {
        const subs = new Set(items.map(i => i.sub));
        while (cap > 0) {
          const p = A.PAPERS.filter(x => x.date > d && !subs.has(x.sub)).sort((a, b) => (extra[a.key] || 0) - (extra[b.key] || 0) || a.date.localeCompare(b.date))[0]; if (!p) break;
          extra[p.key] = (extra[p.key] || 0) + 1; subs.add(p.sub); cap = Math.max(0, cap - (p.dur > 75 ? 2 : 1));
          items.push({ k: 'paper-' + p.key + '-' + d, sub: p.sub, kind: 'paper', paper: p.key, text: `Timed past paper: ${A.paperName(p)} ${p.name}`, mins: p.dur });
        }
      }
      // topics: every subject earns time from how much is left and how soon its papers are, so none waits until the last week
      const used = {}, by = {};
      if (cap > 0) S.forEach(s => { const m = {}; s.topics.forEach(t => { if (need[t.id]) { const u = dueBy(t.id, d); if (u) (m[u] = m[u] || []).push(t.id); } }); by[s.id] = m; });
      while (cap > 0 && !papersOnly) {
        const cand = [];
        S.forEach(s => {
          if ((used[s.id] || 0) >= 2) return;
          let left = 0, best = null; const pool = [];
          Object.keys(by[s.id]).sort().forEach(u => {
            by[s.id][u].forEach(id => { if (need[id]) { left += need[id]; pool.push(id); } });
            const n = A.daysBetween(d, u), w = Math.sqrt(left) / n;
            if (best && w <= best.w) return;
            const ready = pool.filter(id => !last[id] || A.daysBetween(last[id], d) >= Math.min(3, n));
            if (ready.length) best = { w, s: s.id, ids: ready };
          });
          if (best) cand.push(best);
        });
        if (!cand.length) break;
        const sum = cand.reduce((a, c) => a + c.w, 0);
        cand.forEach(c => credit[c.s] = (credit[c.s] || 0) + c.w / sum);
        const best = cand.sort((a, b) => (used[a.s] || 0) - (used[b.s] || 0) || credit[b.s] - credit[a.s])[0];
        credit[best.s]--;
        const at = id => rank[id] + (last[id] ? 2 : 0), tid = best.ids.reduce((a, b) => at(b) < at(a) ? b : a);
        const rt = A.rating(tid), nm = A.TOPIC[tid].name, kind = rt === '' ? 'check' : rt === 'r' && need[tid] > 1 ? 'learn' : 'practise';
        items.push({ k: kind + '-' + tid + '-' + d, sub: best.s, topic: tid, kind, mins: 45,
          text: kind === 'check' ? `Test yourself, then rate it: ${nm}` : kind === 'learn' ? `Learn and make notes: ${nm}` : `Exam questions: ${nm}` });
        last[tid] = d; reached.add(tid); if (!--need[tid]) delete need[tid];
        used[best.s] = (used[best.s] || 0) + 1; cap--;
      }
      // spare time goes to flashcards
      if (cap > 0 && d < A.SEASON_END) { const np = A.PAPERS.find(p => p.date > d); items.push({ k: 'cards-' + d, sub: np.sub, kind: 'cards', text: 'Review your due flashcards', mins: 20 }); }
      out[d] = items;
    }
    A.coverage = { wanted, reached: reached.size };
    A._sched = out;
    return out;
  };
  A.planFor = day => A.schedule()[day] || [];
  A.freezeToday = () => { const td = A.today(); if (!A.lockDay?.(td) && !st.plans[td]?.items && A.daySlots(td) >= 0) { const items = A.schedule()[td] || []; st.plans[td] = { items, done: [] }; try { localStorage.setItem(KEY('plans'), JSON.stringify(st.plans)); } catch {} A.dirty(); } };
  A.toggleItem = (day, it) => {
    const p = st.plans[day] || { items: A.planFor(day), done: [] };
    const done = new Set(p.done || []); const on = !done.has(it.k);
    on ? done.add(it.k) : done.delete(it.k);
    if (it.topic) { const w = on ? doneSince(it.topic) : st.work[it.topic]?.n || 0; A.put('work', it.topic, { n: Math.max(0, w + (on ? 1 : -1)), at: Date.now() }); }
    A.put('plans', day, { ...p, done: [...done] });
    if (on) A.markActive();
    return on;
  };
  A.replanToday = () => { const td = A.today(); if (A.lockDay?.(td)) return; const p = st.plans[td]; const done = new Set(p?.done || []); const keep = (p?.items || []).filter(x => done.has(x.k)); delete st.plans[td]; A.dirty(); const fresh = A.schedule()[td].filter(x => !keep.some(k => k.k === x.k)); A.put('plans', td, { items: [...keep, ...fresh], done: [...done] }); };

  /* ---------- modal ---------- */
  A.openModal = (title, html, wide) => { const d = $('#modal'); $('#mt').textContent = title; $('#mb').innerHTML = html; d.classList.toggle('wide', !!wide); if (!d.open) d.showModal(); };
  A.closeModal = () => { const d = $('#modal'); if (d.open) d.close(); };

  /* ---------- router ---------- */
  A.PRACTISE = ['chapters', 'questions', 'papers', 'cards', 'mistakes', 'gains', 'speak'];
  A.VIEWS = ['home', 'plan', 'syllabus', 'subject', 'topic', 'gains', 'mistakes', 'papers', 'questions', 'chapters', 'cards', 'focus', 'speak', 'insights', 'settings'];
  A.view = 'home';
  /* a page about one subject takes that subject's dial colour; every other page is green */
  A.hue = id => { const c = document.documentElement.classList; [...c].filter(x => x.startsWith('su-')).forEach(x => c.remove(x)); if (A.SUB[id]) c.add('su-' + id); };
  A.route = () => {
    const [v0, arg] = decodeURIComponent(location.hash.slice(1)).split('/');
    const v = A.VIEWS.includes(v0) ? v0 : 'home';
    /* entrance animations run only for a moment after you switch page, not on every re-render */
    if (v !== A.view || !A.routed) { A.routed = 1; document.body.dataset.enter = '1'; clearTimeout(A.enterT); A.enterT = setTimeout(() => delete document.body.dataset.enter, 1300); }
    A.view = v;
    A.$$('section.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
    A.$('#prac')?.classList.toggle('on', A.PRACTISE.includes(v));
    const nv = v === 'subject' || v === 'topic' ? 'syllabus' : v;
    A.$$('a[data-v]').forEach(a => { const on = a.dataset.v === nv || (a.dataset.v === 'more' && !['home', 'plan', 'syllabus', 'cards'].includes(nv)); a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    A.hue(v === 'subject' || v === 'syllabus' || v === 'chapters' ? arg : v === 'topic' ? A.TOPIC[arg]?.sub : v === 'speak' ? 'spa' : '');
    try { A.render[v]?.(arg); } catch (e) { console.error(e); }
  };
  A.go = (v, arg) => { const h = '#' + v + (arg ? '/' + encodeURIComponent(arg) : ''); if (location.hash === h) A.route(); else location.hash = h; };
  addEventListener('hashchange', () => { scrollTo(0, 0); A.route(); });

  /* ---------- small UI pieces ---------- */
  A.subjButtons = (sel, cur, extra = s => '') => { $(sel).innerHTML = S.map(s => `<button data-s="${s.id}" class="${s.id === cur ? 'on' : ''}" style="--c:${s.color}" aria-pressed="${s.id === cur}"><i></i><span>${A.esc(s.name)}</span><b>${A.esc(extra(s))}</b></button>`).join(''); };
  /* A progress ring. p is 0 to 1. */
  A.ring = (p, { size = 56, w = 7, color = 'var(--accent)', track = 'var(--track)', label = '' } = {}) => {
    const r = (size - w) / 2, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(1, p)));
    return `<svg class="ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${A.esc(label || Math.round(p * 100) + '%')}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${w}"/><circle class="arc" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}" style="--c0:${c.toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`;
  };
  A.gradeLetter = sid => A.predict(sid).g || '–';
  A.subjOptions = (cur, all) => (all ? `<option value="">${A.esc(all)}</option>` : '') + S.map(s => `<option value="${s.id}" ${s.id === cur ? 'selected' : ''}>${A.esc(s.name)}</option>`).join('');
  A.topicOptions = (sid, cur) => '<option value="">Choose a topic</option>' + (A.SUB[sid]?.topics || []).map(t => `<option value="${t.id}" ${t.id === cur ? 'selected' : ''}>${A.esc(t.group + ' › ' + t.name)}</option>`).join('');
  A.links = sid => {
    const mine = A.setting('links', {})[sid] || [];
    return [{ t: 'Official past papers', u: window.OFFICIAL[sid] }, ...(A.setting('ppFolder', '') ? [{ t: 'My past papers folder', u: A.setting('ppFolder', '') }] : []), ...mine.map(x => ({ t: x.t + '', u: x.u }))]
      .filter(x => A.safeUrl(x.u)).map(x => `<a href="${A.esc(x.u)}" target="_blank" rel="noopener">${A.esc(x.t)}</a>`).join('');
  };
  A.speak = (text, lang = 'es-ES') => { try { if (!('speechSynthesis' in window)) return false; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = lang; const v = speechSynthesis.getVoices().find(v => v.lang?.startsWith(lang.slice(0, 2))); if (v) u.voice = v; u.rate = lang.startsWith('es') ? 0.92 : 1; speechSynthesis.speak(u); return true; } catch { return false; } };
  A.beep = () => { try { const c = new (window.AudioContext || window.webkitAudioContext)(); [0, 0.25, 0.5].forEach(t => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; o.connect(g); g.connect(c.destination); g.gain.setValueAtTime(0.2, c.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + t + 0.2); o.start(c.currentTime + t); o.stop(c.currentTime + t + 0.22); }); } catch {} };

  /* ---------- predicted grade: worked out in grades.js from Cambridge's boundaries ---------- */
  A.estimate = sid => ({ ...A.predict(sid), rd: A.readiness(sid) });
})();
