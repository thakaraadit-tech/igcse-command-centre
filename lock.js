/* The chapter lock plan: reads chapter-lock-plan.json and runs the daily timeline, chapter locks and basketball log.
   Ticks live in the saved plan for that day (plans[day].done); free throws live in their own "hoops" list. */
(() => {
  const { $, esc } = A, st = A.state;
  const SUBS = { Chemistry: 'chem', Physics: 'phys', ICT: 'ict', 'Int Maths': 'imath', Literature: 'lit', FLE: 'fle', 'Add Maths': 'amath', Spanish: 'spa' };
  /* which syllabus topics each plan chapter covers. "4-*" is every topic in chapter 4. */
  const MAP = {
    chem: t => [parseInt(t.slice(3)) + '-*'],
    phys: { '1A': ['1-1', '1-2'], '1B': ['1-3', '1-4', '1-5'], '1C': ['1-6', '1-7', '1-8'], '2': ['2-*'], '3A': ['3-1', '3-2'], '3B': ['3-3', '3-4'], '4A': ['4-2', '4-3', '4-4'], '4B': ['4-1', '4-5'], '5': ['5-*'], '6': ['6-*'] },
    ict: t => /^Ch/.test(t) ? [parseInt(t.slice(3)) + '-*'] : { 11: ['11-*', '12-1', '12-2'], 14: ['12-3', '12-4', '12-5'], 17: ['12-6', '13-*'], 19: ['14-*', '15-*', '16-*'] }[(t.match(/\d+/) || [])[0]],
    imath: { 1: ['1-1', '1-5'], 2: ['1-4', '1-6', '1-13'], 3: ['1-9', '1-10', '1-11', '1-12', '1-14', '1-15'], 4: ['5-1', '5-2', '5-5'], 5: ['5-5'], 6: ['1-3', '1-7', '1-8', '1-17', '2-4'], 7: ['2-1', '2-2'], 8: ['2-5'], 9: ['5-3', '5-4'], 10: ['7-1'], 11: ['4-*'], 12: ['6-*'], 13: ['2-2', '2-3'], 14: ['3-1', '3-3'], 15: ['7-2', '7-3', '7-4', '7-5', '7-6'], 16: ['5-6', '5-7'], 17: ['8-*'], 18: ['1-2'], 19: ['10-1', '10-2', '10-3', '10-4', '10-5', '10-6'], 20: ['10-7', '10-8'], 21: ['9-*'], 22: ['2-7'], 23: ['3-2', '3-4', '3-5', '3-6', '3-7'], 24: ['11-2'] },
    amath: { 1: ['1-*'], 2: ['2-*', '5-1'], 3: ['3-*'], 4: ['4-*'], 5: ['6-*'], 6: ['7-*'], 7: ['8-*'], 8: ['9-1'], 9: ['10-*'], 10: ['11-*'], 11: ['12-*'], 12: ['14-1', '14-2', '14-5', '14-6', '14-7', '14-8', '14-9'], 13: ['13-*'], 14: ['14-3', '14-4'], 15: ['14-10', '14-11', '14-12', '14-13'], 16: ['14-14', '14-15'] },
    lit: t => { const p = t.match(/^Poems (\d+)\D+(\d+)/); if (p) return [...Array(p[2] - p[1] + 1)].map((_, i) => '1-' + (+p[1] + i)); return /characters/.test(t) ? ['2-2'] : /themes/.test(t) ? ['2-3', '2-4'] : /1.2/.test(t) ? ['3-1', '3-2'] : /3/.test(t) ? ['3-3'] : ['3-4', '3-5']; },
    fle: t => /Q1/.test(t) ? ['1-1', '1-2', '1-3'] : /Q2/.test(t) ? ['1-4', '1-5', '1-6', '1-7'] : ['2-*', '3-*']
  };
  const topicsOf = (sub, title) => {
    const m = MAP[sub]; if (!m) return [];
    const list = (typeof m === 'function' ? m(title) : m[(title.match(/^(?:Ch )?(\d+[A-C]?)/) || [])[1]]) || [];
    return A.SUB[sub].topics.map(t => t.id).filter(id => { const n = id.replace(/^[a-z]+-/, ''); return list.some(x => x.endsWith('*') ? n.startsWith(x.slice(0, -1)) : n === x); });
  };

  /* the file writes 12-hour times with no am or pm: each block starts after the one before it */
  const readTimes = blocks => {
    let last = 0;
    const read = (s, first) => { const m = /^(\d+):(\d+)$/.exec(s || ''); if (!m) return null; let v = (m[1] % 12) * 60 + +m[2]; if (first ? +m[1] < 7 || +m[1] === 12 : v < last) v += 720; return v; };
    let first = true;
    blocks.forEach(b => { const a = read(b.start, first); if (a == null) { b.allDay = true; return; } first = false; last = a; b.from = a; b.to = read(b.end, false); last = b.to; });
  };
  const clock = m => { const h = Math.floor(m / 60) % 24; return (h % 12 || 12) + ':' + A.pad(m % 60) + (h < 12 ? ' am' : ' pm'); };
  const RN = { G: 'Green', A: 'Amber', R: 'Red' };

  A.lockReady = fetch('chapter-lock-plan.json').then(r => { if (!r.ok) throw new Error('No plan file'); return r.json(); }).then(P => {
    const L = { plan: P, day: {}, block: {}, chapters: [], hoops: [], topic: {}, dates: P.days.map(d => d.date) };
    P.days.forEach(d => {
      if (P.basketball.endsAfter && d.date > P.basketball.endsAfter) d.blocks = d.blocks.filter(b => b.type !== 'basketball');
      readTimes(d.blocks); L.day[d.date] = d;
      d.blocks.forEach(b => {
        b.day = d.date; b.sub = SUBS[b.subject]; L.block[b.id] = b;
        if (b.type === 'chapter') { b.topics = topicsOf(b.sub, b.title); b.topics.forEach(t => (L.topic[t] ||= []).push(b)); L.chapters.push(b); }
        if (b.type === 'basketball') L.hoops.push(b);
      });
    });
    L.first = L.dates[0]; L.last = L.dates[L.dates.length - 1]; L.papersFrom = P.phases.find(p => p.from)?.from || A.addDays(L.last, 1);
    A.lock = L; match(); seed(); A.dirty();
  }).catch(e => { console.info('Lock plan not loaded:', e.message); });

  /* ---------- state ---------- */
  A.lockDay = d => !!(A.lock && A.lock.day[d] && d < A.lock.papersFrom);
  A.lockDone = b => !!st.plans[b.day]?.done?.includes(b.id);
  A.topicLocked = tid => { const c = A.lock?.topic[tid]; return !!c && c.every(A.lockDone); };
  /* study blocks in the shape the rest of the site uses */
  A.lockItems = d => A.lock.day[d].blocks.filter(b => b.sub).map(b => ({ k: b.id, sub: b.sub, kind: b.type, text: b.title, mins: b.to - b.from }));
  A.lockTick = (id, on) => {
    const b = A.lock.block[id], p = st.plans[b.day] || {}, done = new Set(p.done || []);
    on ??= !done.has(id); on ? done.add(id) : done.delete(id);
    A.put('plans', b.day, { ...p, items: A.lockItems(b.day), done: [...done] }); if (on) A.markActive();
    return on;
  };
  /* today and the time, in the plan's own time zone */
  A.lockNow = () => { const o = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: A.lock.plan.timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value])); return { d: `${o.year}-${o.month}-${o.day}`, m: o.hour * 60 + +o.minute }; };
  const nowBlock = () => { const n = A.lockNow(); return A.lock.day[n.d]?.blocks.find(b => !b.allDay && n.m >= b.from && n.m < b.to) || A.lock.day[n.d]?.blocks.find(b => b.allDay); };
  A.lockFocus = () => { if (!A.lock) return null; const n = A.lockNow(), bs = A.lock.day[n.d]?.blocks.filter(b => b.sub && !A.lockDone(b)) || []; const b = bs.find(x => n.m < x.to) || bs[0]; return b && { sub: b.sub, text: b.title }; };

  /* after a new plan file: keep a tick when its block id is still there with the same chapter title, drop it otherwise.
     Each saved day holds the titles of its study blocks, so a tick with no title there was basketball. Free-throw logs are never deleted. */
  function match() {
    Object.entries(st.plans).forEach(([day, p]) => {
      const was = Object.fromEntries((p.items || []).map(i => [i.k, i.text]));
      const keep = (p.done || []).filter(id => {
        if (!/^\d{4}-\d\d-\d\d-\d+$/.test(id)) return true;
        const b = A.lock.block[id]; if (!b) return false;
        return b.sub ? was[id] === b.title || !(p.items || []).length : !was[id];
      });
      if (keep.length !== (p.done || []).length) A.put('plans', day, { ...p, items: A.lock.day[day] ? A.lockItems(day) : p.items, done: keep });
    });
  }

  /* ratings from the plan fill topics you haven't rated. Any you rated yourself stay, and Syllabus offers the plan's. */
  function seed() {
    if (A.setting('lockSeed')) return;
    const kept = [], at = Date.now(); let n = 0;
    Object.entries(A.lock.topic).forEach(([t, cs]) => { const r = cs.map(c => c.rating).filter(Boolean).sort((a, b) => 'RAG'.indexOf(a) - 'RAG'.indexOf(b))[0]?.toLowerCase(); if (!r) return; const cur = A.rating(t); if (!cur) { st.ratings[t] = { ...st.ratings[t], r, at }; n++; } else if (cur !== r) kept.push([t, r]); });
    if (n) { const t = Object.keys(st.ratings)[0]; A.put('ratings', t, st.ratings[t]); }
    A.setSetting('lockSeed', { at, kept });
  }

  /* ---------- the timeline ---------- */
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const tickBtn = b => { const on = A.lockDone(b); return `<button class="tick ${on ? 'on' : ''}" data-lock="${b.id}" aria-pressed="${on}" aria-label="${esc((on ? 'Undo ' : b.type === 'chapter' ? 'Lock ' : 'Tick off ') + name(b))}">${A.icon('check', '', 14)}</button>`; };
  const sess = b => A.lock.plan.basketball.sessions[b.session];
  const plain = s => String(s || '').replace(/ · /g, ', ');
  const name = b => b.type === 'basketball' ? sess(b).name.replace(' · ', ': ') : b.title;
  const pct = h => Math.round(h.made / h.taken * 100);
  /* the same name in two parts, as Home sets it: where the block belongs, then what it is */
  const parts = b => {
    const S = b.sub ? A.SUB[b.sub].name : ''; let m;
    if (b.type === 'basketball') { const [s, t] = sess(b).name.split(' · '); return { lead: 'Basketball' + (t ? ', ' + s : ''), t: cap(t || s) }; }
    if (b.type === 'chapter' && (m = /^(?:Ch )?(\d+[A-C]?) (.+)$/.exec(b.title))) return { lead: `${S}, Chapter ${m[1]}`, t: m[2] };
    if ((m = /^Practical ch (.+)$/.exec(b.title))) return { lead: S + ', Practical', t: 'Chapters ' + m[1] };
    if (b.sub === 'fle' && (m = /^P(\d) (.+)$/.exec(b.title))) return { lead: `${S}, Paper ${m[1]}`, t: cap(m[2]) };
    return { lead: S, t: b.title };
  };
  const logForm = (b, n) => {
    if (!sess(b).log) return '';
    const h = st.hoops[b.id], over = b.day < n.d || (b.day === n.d && !b.allDay && n.m >= b.to);
    if (h && ui.edit !== b.id) return `<p class="hoop-r"><b>${h.made} of ${h.taken}</b> free throws, ${pct(h)}%. Best streak <b>${h.streak}</b>. <button class="lnk" data-hoop-edit="${b.id}">Edit</button></p>`;
    if (!h && !A.lockDone(b) && !over) return '';
    const f = (k, l) => `<label>${l}<input name="${k}" type="number" inputmode="numeric" min="0" max="999" required value="${h ? h[k] : ''}"></label>`;
    return `<form class="hoop" data-hoop="${b.id}">${f('made', 'Free throws made')}${f('taken', 'Free throws taken')}${f('streak', 'Best streak')}<button class="primary small">Save</button><p class="note" role="alert"></p></form>`;
  };
  /* full is Home, with the drills, the score and the links; the short form is for lists of many days */
  const row = (b, n, cur, full, top) => {
    const t = b.allDay ? '<b>All day</b>' : `<b>${clock(b.from)}</b><span>to ${clock(b.to)}</span>`, isNow = cur === b, cls = `${isNow ? 'now' : ''} ${A.lockDone(b) ? 'done' : ''} ${top ? 'top' : ''}`;
    let meta = '', more = '';
    if (b.type === 'chapter') { meta = `${A.chip(b.sub)}${b.rating ? `<span class="rt ${b.rating.toLowerCase()}">${RN[b.rating]}</span>` : ''}${b.detail ? `<span class="dt">${esc(b.detail)}</span>` : ''}`; }
    else if (b.type === 'basketball') { const s = sess(b); meta = `<span>Basketball${s.minutes ? ', ' + s.minutes + ' min' : ''}</span>`; if (full) more = `<table class="dtab"><thead><tr><th><span class="sr">Number</span></th><th>Drill</th><th>Target</th></tr></thead><tbody class="drills">${s.drills.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.drill)}</td><td>${x.target && x.target !== '—' ? esc(plain(x.target)) : ''}</td></tr>`).join('')}</tbody></table>${s.log ? `<p class="hoop-n">${esc(s.log)}</p>` : ''}${logForm(b, n)}`; }
    else meta = `${b.sub ? A.chip(b.sub) : ''}<span>${esc(b.detail || '')}</span>`;
    return `<li class="${cls}" data-sub="${b.sub || b.type}"><div class="lt">${t}</div>${tickBtn(b)}<div class="lb"><div class="txt">${esc(name(b))}${isNow ? '<em>Now</em>' : ''}</div><div class="pl-meta">${meta}</div>${more}</div>
      ${full && b.type === 'chapter' ? `<div class="pl-act"><a class="lnk" href="#chapters/${b.sub}">Chapter papers</a><a class="lnk strong" href="#focus" data-focus="${b.sub}" data-what="${esc(b.title)}">Focus</a></div>` : ''}</li>`;
  };
  A.lockRows = (d, full) => { const n = A.lockNow(), cur = nowBlock(), D = A.lock.day[d]; return D.blocks.length ? `<ol class="lock ${full ? 'full' : 'lite'}" style="--h:${Math.ceil(D.blocks.length / 2)}">${D.blocks.map((b, i) => row(b, n, cur, full, i === Math.ceil(D.blocks.length / 2))).join('')}</ol>` : `<p class="lock-off">${esc(full ? (D.note || 'Nothing planned.').replace(/^[^:.]+: /, '') : D.note || 'Rest day.')}</p>`; };

  /* ---------- what Home says beside the face ----------
     The hand is on minute m of the day, inside block b (live) or before it. look: the student moved it there, so nothing here is "now". */
  const left = m => m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min';
  /* a block in its timed parts: the four chapter steps, or a session's drills */
  const stepsOf = b => {
    if (b.type === 'chapter') return A.lock.plan.rules.chapterBlock.map(x => { const [, m, t] = /^(\d+) min (.*)$/.exec(x) || [0, 0, x]; return { m: +m, t: cap(t.split(/,| \(/)[0].replace(/^topical | only$/g, '')), tip: cap(t) }; });
    if (b.type === 'basketball') return sess(b).drills.map(x => ({ m: +(/(\d+) min/.exec(x.target || '') || [])[1] || 0, t: x.drill.split(/[,:]| \+ | off | at | vs | with | both | in front| through /)[0], tip: x.drill })).filter((x, i, a) => x.m || a.length !== 5 || i < 4);
    return [];
  };
  /* one line on what is in it: the plan's own words, or else the syllabus topics it covers */
  const about = b => {
    if (b.type === 'basketball') return `${sess(b).drills.length} drills. The targets are in the list below.`;
    if (b.detail && !/^\d+ min$/.test(b.detail)) return b.detail;
    const T = (b.topics || []).map(t => A.TOPIC[t].name.replace(/\s*\(.*\)$/, '')); let s = '', i = 0;
    while (i < T.length && (s + T[i]).length < 84) s += (i ? ', ' : '') + T[i++];
    return s ? s + (i < T.length ? ` and ${T.length - i} more` : '') : `${clock(b.from)} to ${clock(b.to)}`;
  };
  A.nowPanel = (b, m, live, look) => {
    const on = A.lockDone(b), ch = b.type === 'chapter', bb = b.type === 'basketball', len = b.to - b.from, gone = live ? m - b.from : -1, start = b.sub && !bb && !on;
    const S = stepsOf(b), timed = S.length && S.every(s => s.m); let at = 0;
    const steps = S.map(s => { const from = at; at += s.m; return { ...s, cur: timed && !look && gone >= from && gone < at, was: timed && gone >= at }; });
    const acts = [start ? `<button class="primary" data-quickfocus="${b.id}">${ch ? 'Start chapter timer' : 'Start focus timer'}</button>` : '',
      ch ? `<a class="btn ghost" href="#chapters/${b.sub}">Chapter papers</a>` : '',
      on ? `<button class="ghost" data-lock="${b.id}">${ch ? 'Locked. Undo' : 'Done. Undo'}</button>` : live || look ? `<button class="${start ? 'ghost' : 'primary'}" data-lock="${b.id}">${ch ? 'Mark as locked' : 'Mark as done'}</button>` : ''];
    return { ...parts(b), d: about(b), acts: acts.join(''), steps, ring: timed && at === len ? S : [{ m: len }],
      say: `${clock(b.from)} to ${clock(b.to)}. ${look ? '' : live ? `Now, ${left(b.to - m)} left: ` : `Next, in ${left(b.from - m)}: `}${name(b)}` };
  };
  /* and when there is nothing to do: a rest day, or the day is over */
  A.nowRest = (d, look) => {
    const L = A.lock, D = L.day[d], bs = (D?.blocks || []).filter(b => !b.allDay), open = bs.filter(x => !A.lockDone(x)), nd = L.dates.find(x => x > d && L.day[x].blocks.length), f = nd && L.day[nd].blocks[0];
    return { lead: bs.length ? '' : D?.label || 'Rest day', t: !bs.length ? 'Nothing planned today' : look ? `Nothing after ${clock(bs[bs.length - 1].to)}` : open.length ? `${open.length} ${open.length === 1 ? 'block' : 'blocks'} not ticked off` : 'That’s today finished',
      d: f ? `${nd === A.addDays(d, 1) ? 'Tomorrow' : A.fmtDate(nd, { weekday: 'long' })} starts at ${clock(f.from)} with ${name(f)}.` : 'Past papers come next.', open: look ? [] : open };
  };

  const ui = { day: null, edit: '' };
  let seen = '';
  A.lockHome = () => A.lock && A.lockNow().d < A.lock.papersFrom && A.lockNow().d >= A.lock.first;
  const bufs = () => { const d = [...new Set(Object.values(A.lock.block).filter(b => b.type === 'buffer').map(b => b.day))]; return d.length ? `Missed blocks go to the catch-up slots on ${d.map(x => esc(A.fmtDate(x, { day: 'numeric', month: 'long' }))).join(' and ')}.` : ''; };
  const nowKey = () => A.lockNow().d + (nowBlock()?.id || '');
  A.lockTile = () => {
    const L = A.lock, n = A.lockNow(), d = ui.day || n.d, i = L.dates.indexOf(d), D = L.day[d], main = D.blocks.filter(b => b.type === 'chapter'), done = main.filter(A.lockDone).length, isT = d === n.d;
    const late = L.chapters.filter(b => b.day < n.d && !A.lockDone(b)).length; seen = nowKey();
    return `<section class="lock-tile" id="lock-tile" aria-label="The day in full"><div class="th"><h2>${isT ? 'Today' : esc(A.fmtDate(d, { weekday: 'long' }))}</h2><p class="sub">${[esc(A.fmtDate(d, { ...(isT ? { weekday: 'long' } : {}), day: 'numeric', month: 'long' })), D.label ? esc(D.label) : '', main.length ? `${done} of ${main.length} chapters locked` : ''].filter(Boolean).join('. ')}</p>
      <div class="lock-nav"><button class="small" data-lockday="${L.dates[i - 1] || ''}" ${i > 0 ? '' : 'disabled'} aria-label="Previous day">${A.icon('chevron', '', 18)}</button><button class="small" data-lockday="today" ${isT ? 'disabled' : ''}>Today</button><button class="small nx" data-lockday="${L.dates[i + 1] || ''}" ${i < L.dates.length - 1 ? '' : 'disabled'} aria-label="Next day">${A.icon('chevron', '', 18)}</button></div></div>
      ${late && isT ? `<p class="note late">${late} earlier ${late === 1 ? 'chapter isn’t' : 'chapters aren’t'} locked yet. ${bufs()}</p>` : ''}
      ${A.lockRows(d, true)}</section>`;
  };
  const paint = () => { const el = $('#lock-tile'); if (el) el.outerHTML = A.lockTile(); };
  /* Home calls this every second. The list changes only when the block does, and never while a score is being typed. */
  A.lockMove = () => {
    if (!$('#lock-tile')) return; const k = nowKey(); if (k === seen) return;
    if ([...document.querySelectorAll('#lock-tile form')].some(f => f.contains(document.activeElement) || [...f.querySelectorAll('input')].some(i => i.value !== i.defaultValue))) return;
    seen.slice(0, 10) === k.slice(0, 10) ? paint() : A.route();
  };

  document.addEventListener('click', e => {
    const dn = e.target.closest('[data-lockday]'); if (dn) { ui.day = dn.dataset.lockday === 'today' ? null : dn.dataset.lockday; ui.edit = ''; if (ui.day === A.lockNow().d) ui.day = null; const nx = dn.classList.contains('nx'), was = dn.getAttribute('aria-label'); paint(); (was && $(`#lock-tile .lock-nav [aria-label="${nx ? 'Next' : 'Previous'} day"]:not(:disabled)`) || $('#lock-tile .lock-nav button:not(:disabled)'))?.focus({ preventScroll: true }); return; }
    const ed = e.target.closest('[data-hoop-edit]'); if (ed) { ui.edit = ed.dataset.hoopEdit; paint(); $(`[data-hoop="${ui.edit}"] input`)?.focus(); return; }
    const t = e.target.closest('[data-lock]'); if (!t) return;
    const id = t.dataset.lock, on = A.lockTick(id), b = A.lock.block[id], words = t.closest('#nowp,.hlow');
    if (on && b.type === 'chapter') A.toast(`Locked: ${b.title}`);
    A.route(); const el = document.querySelector((words ? '#nowp ' : '.view.on :not(#nowp *)') + `[data-lock="${CSS.escape(id)}"]`) || (words ? $('#h-st [data-lock]') || $('#nowp h1') : null); if (on) document.querySelector(`.view.on .tick[data-lock="${CSS.escape(id)}"]`)?.classList.add('pop'); el?.focus({ preventScroll: true });
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-hoop]'); if (!f) return; e.preventDefault();
    const [made, taken, streak] = ['made', 'taken', 'streak'].map(k => Math.round(+f.elements[k].value)), id = f.dataset.hoop;
    const bad = taken < 1 ? 'Enter how many free throws you took.' : made > taken ? 'Made can’t be more than taken.' : streak > made ? 'Your streak can’t be longer than the shots you made.' : '';
    if (bad) { f.querySelector('.note').textContent = bad; return; }
    A.put('hoops', id, { day: A.lock.block[id].day, made, taken, streak, at: Date.now() }); A.lockTick(id, true); ui.edit = ''; A.toast('Free throws saved'); A.route();
  });

  A.lockKit = { tickBtn, RN, sess, plain, name, pct, clock, left, nowBlock, parts }; /* helpers for the other pages that show the plan */
})();
