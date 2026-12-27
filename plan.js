/* The Plan page: the season as a perpetual calendar, then every week drawn to scale.
   Days in the lock plan have real times. Days after it have lengths only, so their blocks are stacked, never timed. */
(() => {
  const { $, esc } = A, st = A.state, root = $('#plan-root');
  const KIND = { check: 'Test yourself', learn: 'Learn and make notes', practise: 'Exam questions', paper: 'Timed past paper', eve: 'Exam eve', redo: 'Mistakes', cards: 'Flashcards' };
  const SHORT = { ict: 'ICT', imath: 'Maths', phys: 'Phys', chem: 'Chem', fle: 'Eng', lit: 'Lit', spa: 'Spa', amath: 'Add' };
  const SESS = { AM: 'Morning', PM: 'Afternoon' }, D = (d, o) => esc(A.fmtDate(d, o)), LONG = { day: 'numeric', month: 'long' }, FULL = { weekday: 'long', ...LONG };
  const bare = n => n.replace(/\s*\(.*\)\s*$/, '').replace(/^Paper \d /, ''), count = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const hm = m => m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min';
  const monday = d => A.addDays(d, -((A.parseD(d).getDay() + 6) % 7)), wday = d => (A.parseD(d).getDay() + 6) % 7;
  const hue = x => x.ball ? 'su-ball' : x.sub ? 'su-' + x.sub : 'nu', papersOn = d => A.PAPERS.filter(p => p.date === d);

  /* one shape for every block, from the lock plan or from the schedule */
  const blocks = d => {
    if (A.lockDay?.(d)) return A.lock.day[d].blocks.map(b => ({ b, id: b.id, sub: b.sub, kind: b.type, ball: b.type === 'basketball', done: A.lockDone(b), from: b.from, mins: b.allDay ? 0 : b.to - b.from }));
    const p = st.plans[d], done = new Set(p?.done || []);
    return ((d < A.today() ? p?.items : A.schedule()[d]) || []).map(i => ({ i, id: i.k, sub: i.sub, kind: i.kind, done: done.has(i.k), mins: i.kind === 'exam' ? A.PAPER[i.paper]?.dur || 60 : i.mins || 0 }));
  };
  const go = i => i.kind === 'paper' || i.kind === 'exam' ? '#papers' : i.kind === 'eve' ? '#subject/' + i.sub : i.kind === 'redo' ? '#mistakes' : i.kind === 'cards' ? '#cards' : i.topic ? '#topic/' + i.topic : '#syllabus/' + i.sub;
  const when = b => { const c = A.lockKit.clock, a = c(b.from), z = c(b.to); return (a.slice(-2) === z.slice(-2) ? a.slice(0, -3) : a) + ' to ' + z; };
  /* what a block says: n its name, d the detail under it, tip everything */
  const words = (x, today) => { const w = said(x, today); w.n = w.n.replace(/(\d)–(\d)/g, '$1\u2060–\u2060$2'); if (!today) w.n = w.n.replace(/(electro|communi|simul|transfor|experi|differen|trigono|permu|combi|polyno|inequa|quadri|stoichio|coordi|expo|environ)(?=[a-z]{4})/gi, '$1\u00ad'); return w; };
  const said = (x, today) => {
    if (x.b) {
      const b = x.b, K = A.lockKit, t = b.allDay ? 'All day' : when(b), s = x.ball ? 'Basketball' : b.sub ? A.SUB[b.sub].name : '';
      if (x.ball) { const nm = K.name(b); return { n: today ? 'Basketball ' + nm[0].toLowerCase() + nm.slice(1) : 'Basketball', d: '', t, tip: `${nm}|Basketball, ${t}` }; }
      const d = /^\d+ min$/.test(b.detail || '') ? '' : b.detail || '';
      return { n: today ? b.title : b.title.replace(/^Ch (?=\d)/, ''), d, r: b.rating, t, tip: `${b.title}|${[s, b.rating ? K.RN[b.rating].toLowerCase() : '', t].filter(Boolean).join(', ')}${d ? '. ' + d : ''}` };
    }
    const i = x.i, P = A.PAPER[i.paper], s = A.SUB[i.sub]?.name || '', paper = P && `${s} Paper ${P.p}`, len = i.mins ? hm(i.mins) : '';
    if (i.kind === 'exam' && P) return { n: paper, d: `${bare(P.name)}. ${SESS[P.s] || 'Time set by your school'}, ${hm(P.dur)}`, t: '', tip: `${A.paperName(P)}|${P.name}. ${SESS[P.s] || 'Time set by your school'}, ${hm(P.dur)}, ${P.marks} marks` };
    if (i.kind === 'paper' && P) return { n: paper, d: today ? `${/^Last/.test(i.text) ? 'Last timed paper' : 'Timed past paper'}: ${bare(P.name)}` : `${bare(P.name)}, ${len}`, t: len, tip: `${i.text}|${len}` };
    if (i.kind === 'eve' && P) return { n: 'Review for ' + paper, d: today ? 'Formulas and open mistakes' : `Exam eve, ${len}`, t: len, tip: `${i.text}|${len}` };
    const T = i.topic && A.TOPIC[i.topic]; return { n: T ? T.name : i.kind === 'redo' && !today && s ? `Redo ${s} mistakes` : i.text, d: T ? `${s}. ${KIND[i.kind] || ''}${today ? '' : ', ' + len}` : today ? '' : len, t: len, tip: `${T ? T.name : i.text}|${[s, KIND[i.kind], len].filter(Boolean).join(', ')}` };
  };

  /* ---------- the season: a column for each week, a mark for each block, an ivory window for each exam day ---------- */
  const HAND = '<svg class="cres" viewBox="-18 0 58 44" aria-hidden="true"><path fill="currentColor" d="M12.5 7A17 17 0 0 0 12.5 37A25 25 0 0 1 12.5 7ZM5.5 20.2L-16 21.1V22.9L5.5 23.8Z"/></svg>';
  const season = (sch, off, pick) => {
    const td = A.today(), first = A.lock && A.lock.first < td ? A.lock.first : td < A.SEASON_END ? td : A.SEASON_END, mon = monday(first), n = Math.ceil((A.daysBetween(mon, A.SEASON_END) + 1) / 7), wk = [...Array(n).keys()].map(w => A.addDays(mon, w * 7));
    const busy = new Set(A.PAPERS.map(p => monday(p.date))), mins = {}; Object.values(sch).flat().forEach(i => mins[i.sub] = (mins[i.sub] || 0) + (i.mins || 0));
    const cell = (d, w, r) => {
      if (d < first || d > A.SEASON_END) return '';
      const ex = papersOn(d), past = d < td, bl = off[d] && !past ? [] : blocks(d).filter(x => x.kind !== 'exam'), done = bl.filter(x => x.done).length, last = A.addDays(d, -7);
      const names = [...new Set(bl.map(x => x.ball ? 'basketball' : x.sub ? A.SUB[x.sub].name : 'catch-up'))];
      const say = ex.length ? ex.map(p => `${A.SUB[p.sub].name} Paper ${p.p}${SESS[p.s] ? ', ' + SESS[p.s].toLowerCase() : ''}`).join('; ') : off[d] && !past ? 'Day off' : bl.length ? `${count(bl.length, 'block')}: ${names.join(', ')}${done ? `. ${done} done` : ''}` : past ? 'Nothing saved' : 'Nothing planned';
      const cls = ['cd', past && 'past', d === td && 'now', d === pick && 'sel', ex.length && 'ex', !ex.length && !bl.length && 'off', w > 0 && last >= first && last.slice(0, 7) !== d.slice(0, 7) && 'ml', r > 0 && d.slice(8) === '01' && 'mt'].filter(Boolean).join(' ');
      const inner = `${d === td && !ex.length ? HAND : ''}<b>${A.parseD(d).getDate()}</b><em>${ex.length ? [...new Set(ex.map(p => p.sub))].map(s => `<span><u>${esc(A.SUB[s].name)}</u><u class="sm">${SHORT[s]}</u> ${ex.filter(p => p.sub === s).map(p => p.p[0]).join(', ')}</span>`).join('') : bl.map(x => `<i class="${hue(x)}${x.done ? ' on' : past ? ' miss' : ''}"></i>`).join('')}</em>`;
      const at = `class="${cls}" style="grid-area:${r + 2}/${w + 2}" data-tip="${D(d)}|${esc(say)}"`;
      return past ? `<span ${at}>${inner}</span>` : `<a ${at} href="#plan/${d}" tabindex="${d === td ? 0 : -1}" aria-label="${D(d, FULL)}. ${esc(say)}">${inner}</a>`;
    };
    const months = wk.map((d, w) => w && d.slice(0, 7) === wk[w - 1].slice(0, 7) ? '' : `<span class="cm" style="grid-area:1/${w + 2}/2/${w + 2 + wk.filter(x => x.slice(0, 7) === d.slice(0, 7)).length}">${D(d, { month: 'long' })}</span>`).join('');
    const hours = A.S.filter(s => Math.round((mins[s.id] || 0) / 60)).sort((a, b) => mins[b.id] - mins[a.id]);
    return `<section class="cal" aria-label="Your season"><div class="scroll"><div class="cal-g" role="group" aria-label="Every day to ${D(A.SEASON_END, LONG)}. Arrow keys move between days." style="grid-template-columns:var(--wd) ${wk.map(d => busy.has(d) ? 'minmax(0,var(--xw))' : 'minmax(0,1fr)').join(' ')}">${months}${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((l, r) => `<span class="wd" style="grid-area:${r + 2}/1">${l}</span>`).join('')}${wk.flatMap((d, w) => [0, 1, 2, 3, 4, 5, 6].map(r => cell(A.addDays(d, r), w, r))).join('')}</div></div>
      ${hours.length ? `<div class="cal-l"><span class="t">Hours planned from today</span>${hours.map(s => `<span class="su-${s.id}"><i></i>${esc(s.name)} <b>${Math.round(mins[s.id] / 60)}</b></span>`).join('')}</div><p class="cal-k">Each mark is a block, and it lights up when you tick it off. Boxed days are exams.</p>` : ''}</section>`;
  };

  /* ---------- a week drawn to scale ---------- */
  const tickOf = (x, d, n) => x.b ? A.lockKit.tickBtn(x.b) : d === A.today() ? `<button class="tick ${x.done ? 'on' : ''}" data-k="${esc(x.id)}" data-day="${d}" aria-label="${x.done ? 'Undo' : 'Mark done'}: ${esc(n)}" aria-pressed="${x.done}">${A.icon('check', '', 14)}</button>` : '';
  const block = (x, d, today) => {
    const w = words(x, today), mk = x.ball || (x.mins < 40 && x.kind !== 'exam'), tick = tickOf(x, d, w.n), timed = x.from != null, link = !x.b && !today;
    const cls = ['tb', hue(x), mk && 'mk', x.kind === 'exam' && 'exam', x.done && 'lk'].filter(Boolean).join(' ');
    const at = `style="${timed ? `--f:${x.from};` : ''}--m:${x.mins || 30}" data-b="${esc(x.id)}" data-tip="${esc(w.tip)}"`, vh = x.b ? `<span class="vh">${esc(w.tip.split('|')[1])}</span>` : '';
    if (!today) return `<li class="${cls}" ${at}><div class="tb-l">${mk || !tick ? '' : '<i></i>' + tick}${link ? `<a class="tb-n" href="${go(x.i)}"${x.i.topic ? ` data-hl="${esc(x.i.topic)}"` : ''}>${esc(w.n)}</a>` : `<span class="tb-n">${esc(w.n)}</span>`}${x.b || !w.d || mk ? '' : `<span class="tb-d">${esc(w.d)}</span>`}${vh}${mk ? tick : ''}</div></li>`;
    const what = x.b ? x.b.title : x.i.text, act = [x.kind === 'chapter' ? `<a class="lnk" href="#chapters/${x.sub}">Chapter papers</a>` : x.i ? `<a class="lnk" href="${go(x.i)}"${x.i.topic ? ` data-hl="${esc(x.i.topic)}"` : ''}>Open</a>` : '', x.sub && x.kind !== 'exam' && x.mins ? `<a class="lnk" href="#focus" data-focus="${esc(x.sub)}" data-what="${esc(what)}">Focus</a>` : ''].join('');
    return `<li class="${cls}" ${at}><div class="tb-l">${tick}<div class="tb-m"><span class="tb-n">${esc(w.n)}</span>${w.r || w.d ? `<span class="tb-d">${w.r ? `<span class="rt ${w.r.toLowerCase()}">${A.lockKit.RN[w.r]}</span>` : ''}${esc(w.d)}</span>` : ''}</div><div class="tb-x">${w.t ? `<span class="tb-t">${esc(w.t)}</span>` : ''}${act}</div></div></li>`;
  };
  const dayCol = (d, col, off, pick, mixed) => {
    const td = A.today(), today = d === td, lock = !!A.lockDay?.(d), isOff = !!off[d] && !lock, xs = isOff ? [] : blocks(d), ex = papersOn(d).length > 0, n = xs.length, done = xs.filter(x => x.done).length, all = xs.filter(x => x.b?.allDay), rows = xs.filter(x => !x.b?.allDay);
    const head = today ? `<h2>Today</h2><p>${D(d, FULL)}${ex ? '. <b>Exam day</b>' : ''}${n ? `. ${done} of ${n} done` : ''}</p>${lock ? '' : '<button class="ghost" id="pl-replan">Rebuild today’s plan</button>'}`
      : `<h3 aria-label="${D(d, FULL)}${ex ? ', exam day' : ''}"><span>${D(d, { weekday: 'short' })}</span><b>${A.parseD(d).getDate()}</b></h3>${mixed && !lock ? '<p class="nt">No set times</p>' : `<p>${n ? count(n, 'block') : ''}</p>`}${lock ? '' : `<button class="ghost" data-off="${d}">${isOff ? 'Study this day' : 'Take the day off'}</button>`}`;
    const rest = isOff ? 'Day off. Its work is spread over other days.' : lock ? A.lock.day[d].note || 'Rest day.' : 'Nothing planned. It’s a rest day.';
    return `<article class="tc-d${today ? ' today' : ''}${ex ? ' ex' : ''}${d === pick ? ' sel' : ''}${wday(d) > 4 ? ' we' : ''}" id="d-${d}" tabindex="-1" style="--col:${col}"><header class="tc-h">${head}${all.map(x => `<p class="tc-all">All day: ${esc(words(x).n)} ${tickOf(x, d, '')}</p>`).join('')}</header>${rows.length ? `<ol class="tc-o ${lock ? 'timed' : 'free'}">${rows.map(x => block(x, d, today)).join('')}</ol>` : n ? '' : `<p class="tc-r">${esc(rest)}</p>`}</article>`;
  };
  const week = (ds, off, pick, note) => {
    const td = A.today(), cur = ds[0] === td, bs = ds.filter(d => A.lockDay?.(d)).flatMap(d => A.lock.day[d].blocks.filter(b => !b.allDay)), free = !bs.length, c = A.lockKit?.clock;
    const load = d => off[d] && !A.lockDay?.(d) ? 0 : blocks(d).reduce((a, x) => a + (x.mins || 30), 0);
    const from = free ? 0 : Math.floor(Math.min(...bs.map(b => b.from)) / 30) * 30, to = free ? Math.max(60, Math.ceil(Math.max(...ds.map(load)) / 60) * 60) : Math.ceil(Math.max(...bs.map(b => b.to)) / 30) * 30;
    const marks = [...Array(Math.floor(to / 60) - Math.ceil(from / 60) + 1).keys()].map(i => (Math.ceil(from / 60) + i) * 60).filter(m => !free || m).map(m => `<span style="--t:${m}">${free ? m / 60 + ' h' : c(m).replace(':00', '')}</span>`).join('');
    const span = (a, b) => a === b ? A.fmtDate(a, LONG) : (a.slice(0, 7) === b.slice(0, 7) ? A.parseD(a).getDate() : A.fmtDate(a, LONG)) + ' to ' + A.fmtDate(b, LONG), mixed = !free && ds.some(d => !A.lockDay?.(d));
    return `<section class="tc${cur ? ' cur' : ''}${free ? ' free' : ''}${cur && ds.length === 1 ? ' solo' : cur && ds.length > 4 ? ' slim' : ''}">${cur ? '' : `<h2 class="tc-t">${esc(span(ds[0], ds[ds.length - 1]))}</h2>`}${note ? `<p class="note">${note}</p>` : ''}
      <div class="tc-g" style="--from:${from};--to:${to};--o:${(60 - from % 60) % 60};--n:${cur ? ds.length - 1 : 7}"><div class="tc-s" aria-hidden="true">${marks}${cur && !free && A.lockDay(td) ? '<i class="tc-now" hidden></i>' : ''}</div>${ds.map((d, i) => dayCol(d, cur ? i + 2 : wday(d) + 2, off, pick, mixed)).join('')}</div></section>`;
  };
  /* the hand on today's scale, and which block it is on */
  const place = () => {
    const el = root.querySelector('.tc-now'); if (!el) return; const m = A.lockNow().m, g = el.closest('.tc-g').style, id = A.lockKit.nowBlock()?.id;
    el.style.setProperty('--t', m); el.hidden = m < +g.getPropertyValue('--from') || m > +g.getPropertyValue('--to');
    el.parentNode.querySelectorAll('span').forEach(x => x.classList.toggle('off', !el.hidden && Math.abs(x.style.getPropertyValue('--t') - m) < 13));
    root.querySelectorAll('.today .tb').forEach(x => x.classList.toggle('now', x.dataset.b === id));
  };
  /* short blocks sit at their true time; if a label would touch the one above or the block below, only the label moves */
  const nudge = () => { trim(); shift(); };
  /* a detail its plate has no room for is left out whole; the tip still has it */
  const trim = () => { const ds = [...root.querySelectorAll('.tb:not(.mk) .tb-d')]; ds.forEach(x => { x.style.display = ''; }); ds.filter(x => x.getBoundingClientRect().left >= x.closest('.tb-m,.tb-l').getBoundingClientRect().right - 1).forEach(x => { x.style.display = 'none'; }); };
  const shift = () => root.querySelectorAll('.tc-o.timed').forEach(o => {
    const top = o.getBoundingClientRect().top, L = [...o.children]; let low = -40;
    L.forEach((li, k) => {
      const box = li.getBoundingClientRect(); if (!li.classList.contains('mk')) { low = box.bottom - top; return; }
      const l = li.firstElementChild; l.style.translate = ''; const q = l.getBoundingClientRect(), nx = L[k + 1], lim = nx && !nx.classList.contains('mk') ? nx.getBoundingClientRect().top - top : 1e4; let dy = 0;
      if (q.bottom - top > lim - 1) dy = lim - 1 - (q.bottom - top); if (q.top - top + dy < low + 2) dy = low + 2 - (q.top - top);
      if (Math.abs(dy) > .5) l.style.translate = `0 ${dy.toFixed(1)}px`; low = q.bottom - top + dy;
    });
  });

  let went = '';
  A.render.plan = arg => {
    const td = A.today(), sch = A.schedule(), days = Object.keys(sch).sort(), off = A.setting('offDays', {}), lock = !!A.lockDay?.(td), cv = A.coverage, end = D(A.SEASON_END, LONG), over = td > A.SEASON_END, by = {};
    days.forEach(d => (by[monday(d)] ||= []).push(d)); const weeks = Object.values(by), firstFree = weeks.findIndex(ds => ds[0] !== td && !ds.some(d => A.lockDay?.(d)));
    const intro = over ? 'Every paper is finished. Well done. Your progress stays here.'
      : lock ? `${A.lock.chapters.filter(A.lockDone).length} of ${A.lock.chapters.length} chapters locked. The lock plan runs to ${D(A.addDays(A.lock.papersFrom, -1), LONG)}, then it’s past papers only until ${end}.`
      : `Every day from today to your last paper on ${end}. It replans itself when you tick a block, skip a day or change a rating.${A.lock || !cv.wanted ? '' : ` ${cv.reached} of ${cv.wanted} topics get their own block before their papers.`}`;
    const pick = (id, label, list, key, d) => `<div><label for="${id}">${label}</label><select id="${id}">${list.map(n => `<option ${n == A.setting(key, d) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`;
    root.innerHTML = `<div class="phead"><div><h1>Plan</h1><p class="sub">${intro}</p></div>${over ? '' : `<div class="pl-set">${pick('pl-wd', 'Study blocks on school days', [1, 2, 3, 4, 5, 6], 'slotsWeekday', 3)}${pick('pl-we', 'Study blocks on weekends', [2, 3, 4, 5, 6, 7, 8], 'slotsWeekend', 5)}${lock ? `<p>For the past paper weeks, from ${D(A.lock.papersFrom, LONG)}</p>` : ''}</div>`}</div>
      ${season(sch, off, arg)}<div id="pl-days">${weeks.map((ds, i) => week(ds, off, arg, i === firstFree ? 'These blocks have lengths but no set times, so each day is stacked by length. Do them in any order.' : '')).join('')}</div>`;
    place(); nudge();
    if (arg && arg !== went) jump(arg); went = arg || '';
  };
  const jump = d => { const el = document.getElementById('d-' + d); if (!el) return; el.scrollIntoView({ block: 'start' }); el.focus({ preventScroll: true }); };
  addEventListener('hashchange', () => { if (A.view !== 'plan') went = ''; });
  setInterval(() => { if (A.view === 'plan') place(); }, 15000);
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => A.view === 'plan' && nudge(), 120); });
  document.fonts?.ready.then(() => { if (A.view === 'plan') nudge(); });
  root.addEventListener('change', e => {
    const id = e.target.id; if (id !== 'pl-wd' && id !== 'pl-we') return;
    A.setSetting(id === 'pl-wd' ? 'slotsWeekday' : 'slotsWeekend', +e.target.value); A.render.plan(); $('#' + id).focus();
  });
  root.addEventListener('click', e => {
    const o = e.target.closest('[data-off]');
    if (o) { const d = o.dataset.off, off = { ...A.setting('offDays', {}) }; off[d] ? delete off[d] : off[d] = 1; A.setSetting('offDays', off); A.render.plan(); root.querySelector(`[data-off="${d}"]`)?.focus({ preventScroll: true }); }
    if (e.target.id === 'pl-replan') { A.replanToday(); A.toast('Today’s plan rebuilt from your latest ratings'); A.render.plan(); $('#pl-replan')?.focus(); }
    const a = e.target.closest('.cal-g a'); if (a && a.hash === location.hash) jump(a.hash.split('/')[1]);
  });
  /* the calendar is one stop for the Tab key; arrows move inside it */
  root.addEventListener('keydown', e => {
    const a = e.target.closest?.('.cal-g a'), n = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!a || !n || e.ctrlKey || e.metaKey || e.altKey) return;
    const to = root.querySelector(`.cal-g a[href="#plan/${A.addDays(a.hash.split('/')[1], n)}"]`); e.preventDefault(); if (to) { a.tabIndex = -1; to.tabIndex = 0; to.focus(); }
  });
})();
