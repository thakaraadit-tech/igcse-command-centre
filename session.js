/* Study session: one button that runs your due cards, your mistakes and the exam questions worth most to you. */
(() => {
  const { $, esc } = A, st = A.state, root = $('#session-root');
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const ext = (u, t, c = '') => u ? `<a${c ? ` class="${c}"` : ''} href="${esc(u)}" target="_blank" rel="noopener">${t}\u00a0↗</a>` : '';
  const PH = { c: ['Warm up', 'Card'], m: ['Fix mistakes', 'Mistake'], q: ['Exam questions', 'Question'] };
  const COST = { c: .5, m: 4 }, qMins = q => Math.max(1, q.m * A.PAPER[q.key].dur / A.PAPER[q.key].marks);
  const pickd = { mins: 45, sub: '' };
  const cardOf = id => A.allCards().find(c => c.id === id);

  /* ---------- choosing what goes in: 25% cards, 20% mistakes, the rest exam questions ---------- */
  const topicsFor = sub => {
    const td = A.today(), done = new Set(st.plans[td]?.done || []), has = t => A.topicQuestions(t).length > 0, out = [];
    A.planFor(td).filter(i => i.topic && !done.has(i.k) && (!sub || i.sub === sub) && has(i.topic)).forEach(i => out.push(i.topic));
    /* then the biggest gains, with the nearest exams counting for more */
    A.S.filter(s => !sub || s.id === sub).flatMap(s => { const p = A.nextPaper(s.id); return p ? A.gains(s.id).filter(g => has(g.id)).slice(0, 4).map(g => ({ ...g, w: g.gain / Math.sqrt(Math.max(3, A.daysBetween(td, p.date))) })) : []; })
      .sort((a, b) => b.w - a.w).forEach(g => out.includes(g.id) || out.push(g.id));
    return out;
  };
  A.buildSession = (mins, sub) => {
    const cards = A.dueCards(sub).slice(0, Math.min(40, Math.round(mins * .25 / COST.c)));
    const mist = A.openMistakes(sub).sort((a, b) => (b.marks || 0) - (a.marks || 0)).slice(0, Math.round(mins * .2 / COST.m));
    let left = mins - cards.length * COST.c - mist.length * COST.m, nt = 0; const qs = [], seen = new Set(), most = mins < 40 ? 2 : mins < 80 ? 3 : 5;
    /* the ICT practicals need their files opened in order, so they stay out of a session */
    const free = t => A.topicQuestions(t).filter(q => !seen.has(q.id) && !/^ict-[23]/.test(q.key));
    for (const t of topicsFor(sub).slice(0, 20)) {
      /* a few topics is plenty, unless they leave a real gap */
      if (left < 3 || (nt >= most && left < mins * .2)) break;
      let n = 0; const share = Math.max(4, left / Math.max(1, Math.min(2, most - nt)));
      for (const q of A.buildSet(free(t), Math.max(3, Math.round(share * .8)))) { const c = qMins(q); if (c > left + 2) continue; seen.add(q.id); qs.push(q); n++; left -= c; if (left < 2) break; }
      if (n) nt++;
    }
    return [...cards.map(c => ({ t: 'c', id: c.id, sub: c.sub })), ...mist.map(m => ({ t: 'm', id: m.id, sub: m.sub })), ...qs.map(q => ({ t: 'q', id: q.id, sub: q.sub }))];
  };
  const est = s => s.t === 'q' ? (q => q ? qMins(q) : 1)(A.question(s.id)) : COST[s.t];
  const there = s => !!A.SUB[s.sub] && (s.t === 'c' ? !!cardOf(s.id) : s.t === 'm' ? !!st.mistakes[s.id] : !!A.question(s.id));

  /* ---------- the session itself ---------- */
  const get = () => { const x = A.setting('session', null); return x?.steps?.length ? x : null; };
  const save = (x, o) => { const n = { ...x, ...o }; A.setSetting('session', n); return n; };
  A.sessionOn = () => { const x = get(); return !!x && x.i < x.steps.length; };
  /* time counts while you work. A long gap counts only up to what the step could take. */
  const gap = x => Math.max(0, Math.min((Date.now() - x.last) / 1000, x.steps[x.i]?.t === 'q' ? 1200 : 240));
  const bank = x => { const s = x.steps[x.i]?.sub, g = gap(x); return { secs: x.secs + g, last: Date.now(), by: s ? { ...x.by, [s]: (x.by[s] || 0) + g } : x.by }; };
  const clock = x => `${Math.floor((x.secs + gap(x)) / 60)} of ${x.mins} min`;

  const chooser = () => {
    const steps = A.buildSession(pickd.mins, pickd.sub), of = t => steps.filter(s => s.t === t);
    const full = Math.round(steps.reduce((a, s) => a + est(s), 0));
    const ts = [...new Set(of('q').map(s => A.question(s.id).topics[0]))];
    const line = t => { const l = of(t); if (!l.length) return ''; return `<li><div><b>${PH[t][0]}</b><small>${t === 'c' ? `${plural(l.length, 'flashcard')} due today` : t === 'm' ? `${plural(l.length, 'mistake')} to get right this time` : ts.map(x => `${esc(A.SUB[A.TOPIC[x].sub].name)}: ${esc(A.TOPIC[x].name)}`).join('<br>')}</small></div><span>${Math.max(1, Math.round(l.reduce((a, s) => a + est(s), 0)))} min</span></li>`; };
    return `<div class="phead"><div><h1>Study session</h1><p class="sub">Choose how long you have. It picks what’s worth most to you right now and takes you through it.</p></div></div>
      <div class="tile ink sspick tint" data-hue="${A.sky()}"><div><div class="ss-m" role="group" aria-label="How long">${[25, 45, 90].map(m => `<button data-mins="${m}" class="${pickd.mins === m ? 'on' : ''}" aria-pressed="${pickd.mins === m}"><b>${m}</b><span>min</span></button>`).join('')}</div>
          <label for="ss-sub">Subject</label><select id="ss-sub">${A.subjOptions(pickd.sub, 'A mix of everything')}</select>
          <button class="primary big" data-ssgo ${steps.length ? '' : 'disabled'}>Start</button></div>
        <div class="ss-r"><h2>What you’ll do</h2>${steps.length ? `<ol>${['c', 'm', 'q'].map(line).join('')}</ol>${full < pickd.mins * .7 ? `<p class="ss-k">That’s about ${full} minutes. ${pickd.sub === 'fle' || pickd.sub === 'lit' ? 'Most questions here are long essays, so use the <a href="#write">writing room</a> for the rest.' : 'There’s nothing else short enough to fit.'}</p>` : ''}` : '<p class="sub">Nothing is due here. Pick another subject.</p>'}</div></div>
      <p class="note">Exam questions come from today’s plan first, then from your biggest gains. Your time is added to your hours at the end.</p>`;
  };

  const strip = x => `<div class="ssbar" aria-hidden="true">${['c', 'm', 'q'].map(t => { const l = x.steps.map((s, i) => ({ s, i })).filter(y => y.s.t === t); if (!l.length) return ''; const w = l.reduce((a, y) => a + est(y.s), 0), d = l.filter(y => y.i < x.i).length; return `<div class="${x.steps[x.i]?.t === t ? 'on' : ''}" style="flex-grow:${Math.max(w, 8).toFixed(1)}"><i><u style="width:${(d / l.length * 100).toFixed(1)}%"></u></i><span>${PH[t][0]}</span></div>`; }).join('')}</div>`;
  const stage = x => {
    const s = x.steps[x.i], all = x.steps.filter(y => y.t === s.t).length, k = x.steps.slice(0, x.i + 1).filter(y => y.t === s.t).length;
    let body = '';
    if (s.t === 'c') {
      const c = cardOf(s.id);
      body = `${x.open ? `<div class="ss-card open"><span class="ss-f" id="ss-h">${esc(c.f)}</span><span class="ss-b" aria-live="polite">${esc(c.b)}</span></div>` : `<button class="ss-card" data-ssflip><span class="ss-f" id="ss-h">${esc(c.f)}</span><span class="ss-k">Say it, then turn it over</span></button>`}
        <div class="row ss-a">${x.open ? ['Again', 'Hard', 'Good', 'Easy'].map((l, g) => `<button data-ssg="${g}" class="${g === 2 ? 'primary' : ''}">${l}<small>${A.cardGap(c, g)}</small></button>`).join('') : `<button class="primary" data-ssflip>Show answer</button>${c.sub === 'spa' ? '<button data-sssay>Hear it</button>' : ''}`}</div>`;
    } else if (s.t === 'm') {
      const m = st.mistakes[s.id], q = m.qid && A.question(m.qid);
      body = `<div class="ss-q"><h2 id="ss-h" tabindex="-1">${esc(m.q)}</h2><p class="sub">${esc([A.TOPIC[m.topic]?.name, m.src, m.marks ? plural(m.marks, 'mark') + ' lost last time' : ''].filter(Boolean).join(', '))}</p>${q?.qp ? `<div class="links">${ext(q.qp, 'Open the question')}${ext(q.ms, 'Mark scheme')}</div>` : ''}${x.open ? `<div class="ss-b">${esc(m.fix || 'You didn’t save an answer. Check it against the mark scheme or your notes.')}</div>` : '<p class="ss-k">Work it out again on paper first.</p>'}</div>
        <div class="row ss-a">${x.open ? '<button class="primary" data-ssm="1">I got it right</button><button data-ssm="0">Still wrong</button>' : '<button class="primary" data-ssflip>Show the answer</button><button class="ghost" data-ssskip>Skip</button>'}</div>`;
    } else {
      const q = A.question(s.id), r = x.res[q.id], lost = r ? q.m - r.got : 0;
      body = `<div class="ss-q"><h2 id="ss-h" tabindex="-1">${esc(q.label)}</h2><p class="sub">${esc(`${q.when ? q.when + ' ' : ''}Paper ${q.pn || A.PAPER[q.key].p} question ${q.n}`)}. ${plural(q.m, 'mark')}, about ${plural(Math.round(qMins(q)), 'minute')}.</p>
        <div class="row">${ext(q.qp, 'Open the question' + (q.p ? `, page ${q.p}` : ''), 'btn primary')}${ext(q.ms, `Mark scheme, page ${q.mp}`, 'btn')}${q.more.map(([t, u]) => ext(u, t, 'btn')).join('')}</div></div>
        <div class="ss-a">${r ? `<p aria-live="polite"><b>${q.ans ? (r.got ? `${q.ans} is right.` : `You chose ${r.ans}. The answer is ${q.ans}.`) : `${r.got} out of ${q.m}.`}</b></p><div class="row"><button class="primary" data-ssnext>Next</button>${lost && !Object.values(st.mistakes).some(m => m.qid === q.id && !m.cleared) ? `<button data-ssmist="${lost}">Log a mistake</button>` : ''}</div>`
          : `<p><b>${q.ans ? 'What did you choose?' : 'What did you get?'}</b></p>${A.qMarker(q)}<button class="ghost small" data-ssskip>Skip this one</button>`}</div>`;
    }
    return `<div class="tile ink ssrun tint" data-hue="${A.SUB[s.sub].id}">${strip(x)}<div class="ss-top"><p>${A.chip(s.sub)}<span class="sub">${PH[s.t][1]} ${k} of ${all}</span></p><p class="sub" id="ss-t">${clock(x)}</p></div><div class="ss-body">${body}</div></div>
      <div class="row ss-end"><button class="ghost" data-ssend>End session</button>${s.t === 'c' ? '<span class="note">Space turns a card over, then 1 to 4.</span>' : ''}</div>`;
  };
  const summary = x => {
    const L = x.log, qs = x.steps.filter(s => s.t === 'q' && x.res[s.id]).map(s => A.question(s.id)).filter(Boolean), got = qs.reduce((a, q) => a + x.res[q.id].got, 0), max = qs.reduce((a, q) => a + q.m, 0), by = {};
    qs.forEach(q => { const y = by[q.topics[0]] ??= { got: 0, max: 0 }; y.got += x.res[q.id].got; y.max += q.m; });
    const td = A.today(), dn = new Set(st.plans[td]?.done || []), plan = A.planFor(td).filter(i => !dn.has(i.k) && ((i.topic && by[i.topic]) || (i.kind === 'cards' && L.cn >= 10))), fig = (a, b, t) => `<div><b>${a}<small>${b}</small></b><span>${t}</span></div>`;
    return `<div class="tile ink exres tint" data-hue="${A.sky()}"><h1 id="ss-h" tabindex="-1">${L.cn || L.mn || max ? 'Session done' : 'Session ended'}</h1><div class="exfig">${fig(x.added, ' min', x.added ? 'added to your hours' : 'too short to add to your hours')}${L.cn ? fig(L.cr, '/' + L.cn, 'cards remembered') : ''}${L.mn ? fig(L.mr, '/' + L.mn, 'mistakes put right') : ''}${max ? fig(got, '/' + max, 'exam marks') : ''}</div></div>
      ${qs.length || plan.length ? `<div class="ex2">${qs.length ? `<div class="tile"><div class="th"><h2>Rate these again</h2></div>${Object.entries(by).map(([t, y]) => `<div class="topic"><div class="tn"><a href="#topic/${t}">${esc(A.TOPIC[t].name)}</a><small>${y.got} of ${y.max}</small></div>${A.ragButtons(t)}</div>`).join('')}</div>` : ''}${plan.length ? `<div class="tile"><div class="th"><h2>On today’s plan</h2></div>${plan.map(i => `<div class="exl plain"><div>${esc(i.topic ? A.TOPIC[i.topic].name : 'Review your due flashcards')}<small>${esc(A.SUB[i.sub].name)}</small></div><button class="small" data-sstick="${esc(i.k)}">Mark done</button></div>`).join('')}</div>` : ''}</div>` : ''}
      <div class="row"><button class="primary" data-ssclose="home">Done</button><button data-ssclose="session">Start another</button></div>`;
  };

  let moved = false;
  A.render.session = arg => {
    let x = get();
    if (arg && A.SUB[arg] && !x) pickd.sub = arg;
    /* something in it may have been deleted since */
    if (x && x.i < x.steps.length && !there(x.steps[x.i])) { x = save(x, { steps: x.steps.filter((s, i) => i < x.i || there(s)), open: 0 }); if (x.i >= x.steps.length) return finish(x); }
    root.innerHTML = !x ? chooser() : x.i >= x.steps.length ? summary(x) : stage(x);
    root.classList.toggle('mv', moved); moved = false;
  };
  const draw = sel => { A.render.session(); if (sel) root.querySelector(sel)?.focus({ preventScroll: true }); };
  /* whole minutes only: spare seconds go to the subject with the most time */
  function finish(x) {
    const l = Object.entries(x.by).sort((a, b) => b[1] - a[1]), tot = Math.round(x.secs / 60), part = l.map(([s, v]) => [s, Math.floor(v / 60)]);
    if (part.length) part[0][1] += Math.max(0, tot - part.reduce((a, p) => a + p[1], 0));
    part.forEach(([s, m]) => A.logTime(s, m, 'Study session'));
    save(x, { i: x.steps.length, added: tot }); moved = true; draw('#ss-h'); scrollTo(0, 0);
  }
  const next = (x, o = {}) => { const y = save(x, { ...bank(x), open: 0, ...o, i: x.i + 1 }); if (y.i >= y.steps.length) return finish(y); moved = true; draw(y.steps[y.i].t === 'c' ? '.ss-a .primary' : '#ss-h'); };
  setInterval(() => { const x = A.view === 'session' && get(), el = $('#ss-t'); if (x && el && x.i < x.steps.length) { const t = clock(x); if (el.textContent !== t) el.textContent = t; } }, 5000);

  const marked = (x, q, got, ans) => { A.markQuestion(q.id, got, ans); save(x, { ...bank(x), res: { ...x.res, [q.id]: { got, ...(ans ? { ans } : {}) } } }); draw('[data-ssnext]'); };
  root.addEventListener('submit', e => { const f = e.target.closest('[data-qform]'), x = get(); if (!f || !x) return; e.preventDefault(); const q = A.question(f.dataset.qform), v = Math.round(+f.querySelector('input').value); if (v >= 0 && v <= q.m) marked(x, q, v); });
  root.addEventListener('change', e => { if (e.target.id === 'ss-sub') { pickd.sub = e.target.value; draw('#ss-sub'); } });
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, x = get();
    if (d.mins) { pickd.mins = +d.mins; return draw(`[data-mins="${d.mins}"]`); }
    if ('ssgo' in d) return A.confirmReplaceTimer(() => { const steps = A.buildSession(pickd.mins, pickd.sub); if (!steps.length) return; A.setSetting('session', { mins: pickd.mins, steps, i: 0, open: 0, secs: 0, last: Date.now(), by: {}, res: {}, log: { cn: 0, cr: 0, mn: 0, mr: 0 } }); A.markActive(); moved = true; draw('.ss-a .primary'); scrollTo(0, 0); });
    if (!x) return; const s = x.steps[x.i], L = x.log;
    if ('ssflip' in d) { save(x, { ...bank(x), open: 1 }); return draw('.ss-a .primary'); }
    if ('sssay' in d) return A.speak(cardOf(s.id).f.split('(')[0]);
    /* a card you miss comes back once, at the end of the warm up */
    if (d.ssg !== undefined) { const g = +d.ssg, steps = [...x.steps]; A.gradeCard(cardOf(s.id), g); if (!g && !s.again) steps.splice(steps.filter(y => y.t === 'c').length, 0, { ...s, again: 1 }); return next(x, { steps, log: { ...L, cn: L.cn + 1, cr: L.cr + (g > 0 ? 1 : 0) } }); }
    if (d.ssm !== undefined) { const ok = d.ssm === '1'; A.redoOne(s.id, ok); return next(x, { log: { ...L, mn: L.mn + 1, mr: L.mr + (ok ? 1 : 0) } }); }
    if ('ssskip' in d || 'ssnext' in d) return next(x);
    if (d.got !== undefined) return marked(x, A.question(d.q), +d.got);
    if (d.ans) { const q = A.question(d.q); return marked(x, q, q.ans === d.ans ? q.m : 0, d.ans); }
    if (d.ssmist) { const q = A.question(s.id); return A.mistakeForm(null, { sub: q.sub, topic: q.topics[0], src: `${q.when ? q.when + ' ' : ''}Paper ${q.pn || A.PAPER[q.key].p} Q${q.n}`, q: q.label, marks: +d.ssmist, qid: q.id }); }
    if ('ssend' in d) return finish(save(x, bank(x)));
    if (d.rate) { A.setRating(d.t, A.rating(d.t) === d.rate ? '' : d.rate); return draw(`[data-rate="${d.rate}"][data-t="${d.t}"]`); }
    if (d.sstick) { const it = A.planFor(A.today()).find(i => i.k === d.sstick); if (it) A.toggleItem(A.today(), it); return draw('[data-ssclose]'); }
    if (d.ssclose) { A.del('settings', 'session'); d.ssclose === 'home' ? A.go('home') : draw('[data-ssgo]'); scrollTo(0, 0); }
  });
  addEventListener('keydown', e => {
    if (A.view !== 'session' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || $('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const x = get(); if (!x || x.steps[x.i]?.t !== 'c') return;
    if (e.key === ' ' && !x.open) { e.preventDefault(); root.querySelector('[data-ssflip]').click(); }
    else if (/^[1-4]$/.test(e.key) && x.open) root.querySelector(`[data-ssg="${+e.key - 1}"]`).click();
  });
})();
