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
  const tickBtn = b => { const on = A.lockDone(b); return `<button class="tick ${on ? 'on' : ''}" data-lock="${b.id}" aria-pressed="${on}" aria-label="${esc((on ? 'Undo ' : b.type === 'chapter' ? 'Lock ' : 'Tick off ') + name(b))}">${A.icon('check', '', 14)}</button>`; };
  const sess = b => A.lock.plan.basketball.sessions[b.session];
  const name = b => b.type === 'basketball' ? sess(b).name : b.title;
  const pct = h => Math.round(h.made / h.taken * 100);
  const logForm = (b, n) => {
    if (!sess(b).log) return '';
    const h = st.hoops[b.id], over = b.day < n.d || (b.day === n.d && !b.allDay && n.m >= b.to);
    if (h && ui.edit !== b.id) return `<p class="hoop-r"><b>${h.made} of ${h.taken}</b> free throws, ${pct(h)}%. Best streak <b>${h.streak}</b>. <button class="lnk" data-hoop-edit="${b.id}">Edit</button></p>`;
    if (!h && !A.lockDone(b) && !over) return '';
    const f = (k, l) => `<label>${l}<input name="${k}" type="number" inputmode="numeric" min="0" max="999" required value="${h ? h[k] : ''}"></label>`;
    return `<form class="hoop" data-hoop="${b.id}">${f('made', 'Free throws made')}${f('taken', 'Free throws taken')}${f('streak', 'Best streak')}<button class="primary small">Save</button><p class="note" role="alert"></p></form>`;
  };
  const row = (b, n, cur, full) => {
    const t = b.allDay ? '<b>All day</b>' : `<b>${clock(b.from)}</b><span>to ${clock(b.to)}</span>`, isNow = cur === b, cls = `${isNow ? 'now' : ''} ${A.lockDone(b) ? 'done' : ''}`;
    let meta = '', more = '';
    if (b.type === 'chapter') { meta = `${A.chip(b.sub)}${b.rating ? `<span class="rt ${b.rating.toLowerCase()}">${RN[b.rating]}</span>` : ''}${b.detail ? `<span>${esc(b.detail)}</span>` : ''}`; if (full && isNow) more = `<ol class="steps">${A.lock.plan.rules.chapterBlock.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`; }
    else if (b.type === 'basketball') { const s = sess(b); meta = `<span>Basketball${s.minutes ? ', ' + s.minutes + ' min' : ''}</span>`; if (full) more = `<ol class="drills">${s.drills.map(x => `<li><span>${esc(x.drill)}</span>${x.target && x.target !== '—' ? `<small>${esc(x.target)}</small>` : ''}</li>`).join('')}</ol>${s.log ? `<p class="hoop-n">${esc(s.log)}</p>` : ''}${logForm(b, n)}`; }
    else meta = `${b.sub ? A.chip(b.sub) : ''}<span>${esc(b.detail || '')}</span>`;
    return `<li class="${cls}"><div class="lt">${t}</div>${tickBtn(b)}<div class="lb"><div class="txt">${esc(name(b))}${isNow ? '<em>Now</em>' : ''}</div><div class="pl-meta">${meta}</div>${more}</div>
      ${full && b.type === 'chapter' ? `<div class="pl-act"><a class="lnk" href="#chapters/${b.sub}">Chapter papers</a><a class="lnk strong" href="#focus" data-focus="${b.sub}" data-what="${esc(b.title)}">Focus</a></div>` : ''}</li>`;
  };
  A.lockRows = (d, full) => { const n = A.lockNow(), cur = nowBlock(), D = A.lock.day[d]; return D.blocks.length ? `<ol class="lock ${full ? 'full' : 'lite'}">${D.blocks.map(b => row(b, n, cur, full)).join('')}</ol>` : `<p class="lock-off">${esc(D.note || 'Rest day.')}</p>`; };

  const ui = { day: null, edit: '' };
  A.lockHome = () => A.lock && A.lockNow().d < A.lock.papersFrom && A.lockNow().d >= A.lock.first;
  const bufs = () => { const d = [...new Set(Object.values(A.lock.block).filter(b => b.type === 'buffer').map(b => b.day))]; return d.length ? `Missed blocks go to the catch-up slots on ${d.map(x => esc(A.fmtDate(x, { day: 'numeric', month: 'long' }))).join(' and ')}.` : ''; };
  A.lockTile = () => {
    const L = A.lock, n = A.lockNow(), d = ui.day || n.d, i = L.dates.indexOf(d), D = L.day[d], main = D.blocks.filter(b => b.type === 'chapter'), done = main.filter(A.lockDone).length, isT = d === n.d;
    const cur = nowBlock(), next = isT && !cur && D.blocks.find(b => !b.allDay && b.from > n.m), late = L.chapters.filter(b => b.day < n.d && !A.lockDone(b)).length;
    return `<article class="tile plan-tile lock-tile" id="lock-tile"><div class="th"><div><h2>${isT ? 'Today' : esc(A.fmtDate(d, { weekday: 'long' }))}</h2><p class="sub">${esc(A.fmtDate(d, { day: 'numeric', month: 'long' }))}${D.label ? '. ' + esc(D.label) : ''}${main.length ? `. ${done} of ${main.length} chapters locked` : ''}</p></div>
      <div class="lock-nav"><button class="small" data-lockday="${L.dates[i - 1] || ''}" ${i > 0 ? '' : 'disabled'} aria-label="Previous day">${A.icon('chevron', '', 16)}</button><button class="small" data-lockday="today" ${isT ? 'disabled' : ''}>Today</button><button class="small nx" data-lockday="${L.dates[i + 1] || ''}" ${i < L.dates.length - 1 ? '' : 'disabled'} aria-label="Next day">${A.icon('chevron', '', 16)}</button></div></div>
      ${late && isT ? `<p class="note info">${late} earlier ${late === 1 ? 'chapter isn’t' : 'chapters aren’t'} locked yet. ${bufs()}</p>` : ''}
      ${next ? `<p class="sub lock-next">Next: ${esc(name(next))} at ${clock(next.from)}</p>` : ''}
      ${A.lockRows(d, true)}</article>`;
  };
  const paint = () => { const el = $('#lock-tile'); if (el) el.outerHTML = A.lockTile(); };
  /* move the highlight along as the day goes on, but never while you are typing a score */
  let seen = '';
  setInterval(() => { if (!A.lock || A.view !== 'home' || !$('#lock-tile') || $('#lock-tile form')?.contains(document.activeElement)) return; const n = A.lockNow(), k = n.d + (nowBlock()?.id || ''); if (seen && k !== seen) { if (seen.slice(0, 10) !== n.d) { seen = k; return A.route(); } paint(); } seen = k; }, 15000);

  document.addEventListener('click', e => {
    const dn = e.target.closest('[data-lockday]'); if (dn) { ui.day = dn.dataset.lockday === 'today' ? null : dn.dataset.lockday; ui.edit = ''; if (ui.day === A.lockNow().d) ui.day = null; const nx = dn.classList.contains('nx'), was = dn.getAttribute('aria-label'); paint(); (was && $(`#lock-tile .lock-nav [aria-label="${nx ? 'Next' : 'Previous'} day"]`))?.focus(); return; }
    const ed = e.target.closest('[data-hoop-edit]'); if (ed) { ui.edit = ed.dataset.hoopEdit; paint(); $(`[data-hoop="${ui.edit}"] input`)?.focus(); return; }
    const t = e.target.closest('[data-lock]'); if (!t) return;
    const id = t.dataset.lock, on = A.lockTick(id), b = A.lock.block[id];
    if (on && b.type === 'chapter') A.toast(`Locked: ${b.title}`);
    A.route(); const el = document.querySelector(`.view.on [data-lock="${CSS.escape(id)}"]`); if (on) el?.classList.add('pop'); el?.focus({ preventScroll: true });
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-hoop]'); if (!f) return; e.preventDefault();
    const [made, taken, streak] = ['made', 'taken', 'streak'].map(k => Math.round(+f.elements[k].value)), id = f.dataset.hoop;
    const bad = taken < 1 ? 'Enter how many free throws you took.' : made > taken ? 'Made can’t be more than taken.' : streak > made ? 'Your streak can’t be longer than the shots you made.' : '';
    if (bad) { f.querySelector('.note').textContent = bad; return; }
    A.put('hoops', id, { day: A.lock.block[id].day, made, taken, streak, at: Date.now() }); A.lockTick(id, true); ui.edit = ''; A.toast('Free throws saved'); A.route();
  });

  /* ---------- Syllabus: the plan's chapters for one subject ---------- */
  A.lockList = sid => {
    const cs = A.lock?.chapters.filter(b => b.sub === sid); if (!cs?.length) return '';
    const n = cs.filter(A.lockDone).length, kept = (A.setting('lockSeed')?.kept || []).filter(([t, r]) => A.TOPIC[t]?.sub === sid && A.rating(t) !== r);
    return `<div class="tile lock-list"><div class="th"><h2>Chapters to lock</h2><span class="sub">${n} of ${cs.length} locked</span></div>
      ${kept.length ? `<p class="note info">You had already rated ${kept.length} ${kept.length === 1 ? 'topic' : 'topics'} differently from your plan, so your ratings were kept. <button class="lnk" data-kept="plan">Use the plan’s</button> <button class="lnk" data-kept="mine">Keep mine</button></p>` : ''}
      <ul>${cs.map(b => { const on = A.lockDone(b); return `<li class="${on ? 'done' : ''}">${tickBtn(b)}<span class="txt">${esc(b.title)}</span>${b.rating ? `<span class="rt ${b.rating.toLowerCase()}">${RN[b.rating]}</span>` : '<span></span>'}<span class="sub">${on ? 'Locked' : esc(A.fmtDate(b.day, { day: 'numeric', month: 'short' }))}</span></li>`; }).join('')}</ul></div>`;
  };
  document.addEventListener('click', e => {
    const k = e.target.closest('[data-kept]'); if (!k) return;
    const sid = A.syl.sub, s = A.setting('lockSeed'), mine = s.kept.filter(([t]) => A.TOPIC[t]?.sub === sid);
    if (k.dataset.kept === 'plan') mine.forEach(([t, r]) => A.setRating(t, r));
    A.setSetting('lockSeed', { ...s, kept: s.kept.filter(x => !mine.includes(x)) }); A.route();
  });

  /* ---------- Stats: chapters locked and free throws by week ---------- */
  A.lockStats = () => {
    if (!A.lock) return '';
    const L = A.lock, B = L.plan.basketball, on = !B.endsAfter || A.lockNow().d <= B.endsAfter, n = L.chapters.filter(A.lockDone).length, hd = L.hoops.filter(A.lockDone).length;
    const logs = Object.values(st.hoops).filter(h => h.taken > 0), mon = d => A.addDays(d, -((A.parseD(d).getDay() + 6) % 7)), wk = [];
    for (let w = mon(L.first); w <= (B.endsAfter || L.last); w = A.addDays(w, 7)) { const x = logs.filter(h => mon(h.day) === w), made = x.reduce((a, h) => a + h.made, 0), taken = x.reduce((a, h) => a + h.taken, 0); wk.push({ w, made, taken, p: taken ? Math.round(made / taken * 100) : null, s: x.length ? Math.max(...x.map(h => h.streak)) : null }); }
    const [a, b] = B.targets.freeThrows.split('/'), goal = Math.round(a / b * 100), sGoal = B.streakLadder.find(x => /free throws/i.test(x.drill))?.goal || 7;
    const range = w => { const e = A.addDays(w, 6), f = { day: 'numeric', month: 'short' }; return A.fmtDate(w, f) + ' to ' + A.fmtDate(e, f); };
    const chart = (title, key, max, target, unit, tip) => `<article class="tile"><div class="th"><h3>${title}</h3><span class="sub">Target ${target}${unit}</span></div>
      <div class="wkc" role="img" aria-label="${esc(title + ' by week, target ' + target + unit + '. ' + wk.map(x => range(x.w) + ': ' + (x[key] == null ? 'nothing logged' : x[key] + unit)).join('. '))}"><i class="goal" style="bottom:${target / max * 100}%"></i>${wk.map(x => `<div data-tip="${esc(range(x.w))}|${x[key] == null ? 'Nothing logged' : esc(tip(x))}"><span>${x[key] == null ? '' : `<b style="bottom:${x[key] / max * 100}%">${x[key]}${unit}</b><i style="height:${x[key] / max * 100}%"></i>`}</span></div>`).join('')}</div>
      <div class="wkl" aria-hidden="true">${wk.map(x => `<span>${esc(A.fmtDate(x.w, { day: 'numeric', month: 'short' }))}</span>`).join('')}</div></article>`;
    const all = logs.reduce((q, h) => [q[0] + h.made, q[1] + h.taken], [0, 0]), best = logs.length ? Math.max(...logs.map(h => h.streak)) : 0;
    return `<div class="sh"><h2>Lock plan</h2><span class="sub">${esc(A.fmtDate(L.chapters[0].day, { day: 'numeric', month: 'long' }))} to ${esc(A.fmtDate(A.addDays(L.papersFrom, -1), { day: 'numeric', month: 'long' }))}</span></div>
      <div class="tile nums lock-n${on ? '' : ' solo'}"><div><b>${Math.round(n / L.chapters.length * 100)}%</b><span>chapters locked, ${n} of ${L.chapters.length}</span></div>${!on ? '</div>' : `<div><b>${hd}</b><span>of ${L.hoops.length} basketball sessions done</span></div><div><b>${all[1] ? Math.round(all[0] / all[1] * 100) + '%' : '–'}</b><span>${all[1] ? `free throws, ${all[0]} of ${all[1]}` : 'free throws, none logged yet'}</span></div><div><b>${best || '–'}</b><span>best streak</span></div></div>
      <div class="bento b2 lock-c">${chart('Free throws', 'p', 100, goal, '%', x => `${x.made} of ${x.taken} made, ${x.p}%`)}${chart('Best streak', 's', Math.max(10, ...wk.map(x => x.s || 0)), sGoal, '', x => `${x.s} in a row`)}</div>
      <p class="note">Targets are for ${esc(A.fmtDate(B.targetsBy, { day: 'numeric', month: 'long' }))}. You started at ${esc(B.baseline.freeThrows)} free throws. Other targets: mid-range ${esc(B.targets.midRange)}, threes ${esc(B.targets.threes)}, left-hand finishes ${esc(B.targets.leftHandFinish)}.</p>`}`;
  };
})();
