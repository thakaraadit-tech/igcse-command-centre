/* Home and Plan pages. */
(() => {
  const { $, esc, st } = { $: A.$, esc: A.esc, st: A.state };
  let clockTimer;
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
    const tk = e.target.closest('.tick[data-k]');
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

  A.render.home = () => {
    A.freezeToday();
    const td = A.today(), next = A.PAPERS.find(p => p.date >= td);
    clearInterval(clockTimer);
    if (!A.setting('since')) A.setSetting('since', td);

    /* hero: the next paper */
    let hero;
    if (next) {
      const S = A.SUB[next.sub];
      const nm = short(next.name), extra = (next.name.match(/\(([^)]*)\)/) || [])[1], isToday = next.date === td;
      hero = `<section class="nexam"><p class="sub">Next exam</p>
        <div class="cd"><div class="cd-in"><div class="cd-days${isToday ? ' word' : ''}" id="cd-days">${isToday ? 'Today' : ''}</div><div class="cd-unit" id="cd-unit">${isToday ? '' : 'days'}</div><div class="cd-clock" id="cd-clock">${isToday ? 'Good luck' : ''}</div></div></div>
        <div class="nexam-n"><h2><a href="#subject/${S.id}">${esc(S.name)} ${esc(nm)}</a></h2>
          <p class="sub">${esc(A.fmtDate(next.date, { weekday: 'long', day: 'numeric', month: 'long' }))}${SESS[next.s] ? ', ' + esc(SESS[next.s].toLowerCase()) : ', time set by your school'}. ${esc(S.code + '/' + next.p)}, ${esc(hm(next.dur))}, ${next.marks} marks.${extra ? ` Covers ${esc(extra)}.` : ''}</p>
          <div class="row"><button data-sheet="${next.key}">Sit a past paper</button></div></div>
        ${A.runUp()}</section>`;
    } else hero = `<section class="nexam"><div class="nexam-n"><h2>Every paper is finished</h2><p class="sub">Well done. Your progress stays here.</p></div></section>`;

    /* the papers after that, shown above the season track */
    const after = A.PAPERS.filter(p => p.date >= td && p !== next).slice(0, 4);
    const afterT = after.length ? `<ol class="nextup">${after.map(p => { const n = A.daysBetween(td, p.date); return `<li style="--c:${A.SUB[p.sub].color}" data-tip="${n} ${n === 1 ? 'day' : 'days'} away"><b>${esc(A.fmtDate(p.date, { day: 'numeric', month: 'short' }))}</b><span>${A.chip(p.sub)}<small>${esc(short(p.name))}</small></span></li>`; }).join('')}</ol>` : '';

    /* today's plan */
    const items = A.planFor(td), done = new Set(st.plans[td]?.done || []), left = items.filter(i => !done.has(i.k)).length;
    const y = A.addDays(td, -1), yp = st.plans[y], missed = yp?.items ? yp.items.filter(i => !(yp.done || []).includes(i.k) && i.topic).length : 0;
    const planT = `<article class="tile plan-tile">
      <div class="th"><h2>Today</h2><span class="sub">${items.length ? !left ? 'All done' : `${items.length - left} of ${items.length} done` : 'Rest day'}</span><a class="lnk" href="#plan">Full plan</a></div>
      <div class="seg-bar" aria-hidden="true">${items.map(i => `<i class="${done.has(i.k) ? 'on' : ''}"></i>`).join('')}</div>
      ${missed ? `<p class="note info">${missed} ${missed === 1 ? 'block' : 'blocks'} from yesterday moved into the coming days.</p>` : ''}
      <ul class="plan">${planList(td, items)}</ul></article>`;

    /* quick numbers */
    const streak = A.streak();
    const due = A.dueCards ? A.dueCards().length : 0, open = A.openMistakes().length;
    const focusToday = Object.values(st.sessions).filter(s => s.day === td).reduce((a, s) => a + s.mins, 0);
    const rated = Object.values(st.ratings).filter(r => r.r).length;
    const quick = `<section class="quick">${[['cards', '#cards', due, due === 1 ? 'flashcard due' : 'flashcards due'], ['mistakes', '#mistakes', open, open === 1 ? 'open mistake' : 'open mistakes'], ['focus', '#focus', focusToday ? hm(focusToday) : '0 min', 'focused today'], ['streak', '#insights/stats', streak, streak === 1 ? 'day in a row' : 'days in a row']]
      .map(([ic, href, v, l]) => `<a href="${href}"><b ${typeof v === 'number' ? `class="countup" data-k="${ic}" data-to="${v}"` : ''}>${esc(v)}</b><span>${l}</span></a>`).join('')}</section>`;

    /* readiness: bar, % and grade for each subject */
    const readyT = `<section class="readyt"><div class="th"><h2>Readiness</h2><a class="lnk" href="#insights/stats">Stats</a></div>
      <div class="ready">${A.S.map(s => { const c = A.ragCounts(s.id), n = s.topics.length, r = A.readiness(s.id), gl = A.gradeLetter(s.id);
        return `<a class="rd" href="#subject/${s.id}" style="--c:${s.color}" data-tip="${esc(s.full)}|${c.g} green, ${c.a} amber, ${c.r} red, ${c.none} unrated"><i class="dot"></i><span class="rd-n">${esc(s.name)}</span><span class="bar"><i style="width:${c.g / n * 100}%;background:var(--g)"></i><i style="width:${c.a / n * 100}%;background:var(--a)"></i><i style="width:${c.r / n * 100}%;background:var(--r)"></i></span>
          <b class="rd-p countup" data-k="rd${s.id}" data-to="${Math.round(r * 100)}" data-suffix="%">${Math.round(r * 100)}%</b><span class="gbadge ${gl === '–' ? 'none' : ''}">${gl}</span></a>`; }).join('')}</div><p class="note">${rated} of ${Object.keys(A.TOPIC).length} topics rated. Grades come from logged papers.</p></section>`;

    const soonT = afterT ? `<section><div class="th"><h2>After that</h2></div>${afterT}</section>` : '';
    const seasonT = `<article class="tile seas">
      <details class="all"><summary>All ${A.PAPERS.length} papers, ${esc(A.fmtDate(A.SEASON_START, { day: 'numeric', month: 'long' }))} to ${esc(A.fmtDate(A.SEASON_END, { day: 'numeric', month: 'long' }))}</summary><div class="scroll"><table class="stack"><thead><tr><th>Date</th><th>Subject</th><th>Paper</th><th>Session</th><th>Days left</th></tr></thead><tbody>${A.PAPERS.map(p => { const dl = A.daysBetween(td, p.date);
        return `<tr class="${dl < 0 ? 'past' : ''}"><td>${esc(A.fmtDate(p.date))}</td><td>${A.chip(p.sub)}</td><td><a href="#subject/${p.sub}">${esc(A.SUB[p.sub].code + '/' + p.p + ' ' + p.name)}</a></td><td>${esc(SESS[p.s] || 'School sets')}</td><td class="num">${dl < 0 ? 'Done' : dl === 0 ? '<b>Today</b>' : dl}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="note">ICT practical sessions and the Spanish and English speaking dates are set by your school.</p></details></article>`;

        const pl = n => n + (n === 1 ? ' block' : ' blocks');
    const intro = `<p class="sub intro">${!items.length ? 'Nothing planned today, so it’s a good day for cards or a past paper.' : !left ? 'Today’s plan is done. Anything more is a bonus.' : `${pl(left)} left on today’s plan${due ? `, and ${due} ${due === 1 ? 'card' : 'cards'} to review` : ''}.`}</p>`;
    /* on a short day readiness sits under the plan, so the two columns end near each other */
    const few = items.length < 5;
    /* outside the lock plan the panel shows the first block still to do */
    const td1 = items.find(i => !done.has(i.k)), nowT = A.lockHome?.() ? A.nowPanel() : `<article class="tile ink tint nowp" id="nowp" data-hue="${td1 && A.SUB[td1.sub] ? td1.sub : A.sky()}"><div class="np-t"><p>${td1 ? 'Up next' : items.length ? 'Done for today' : 'Rest day'}</p>${td1?.mins ? `<p class="np-l">${esc(hm(td1.mins))}</p>` : ''}</div>
      ${td1 ? `<p class="np-s">${esc(A.SUB[td1.sub]?.name || '')}</p>` : ''}<h2>${td1 ? esc(title(td1)) : items.length ? 'That’s today finished' : 'Nothing planned today'}</h2><p class="np-d">${td1 ? esc(KIND[td1.kind] || '') : 'Anything more is a bonus.'}</p>
      <div class="row">${td1 && td1.mins && td1.kind !== 'exam' ? '<button class="primary" data-quickfocus>Start focus timer</button>' : ''}${td1 ? `<a class="btn" href="${go(td1)}">Open</a>` : '<a class="btn" href="#cards">Review flashcards</a>'}</div></article>`;
    $('#home-root').innerHTML = `<div class="phead"><div><h1>${esc(A.fmtDate(td, { weekday: 'long', day: 'numeric', month: 'long' }))}</h1>${intro}</div></div>
      <div class="hm"><div class="hm-l">${nowT}${A.lockHome?.() ? A.lockTile() : planT}${few ? `<article class="tile">${readyT}</article>` : ''}</div><aside class="tile hm-r">${hero}${soonT}${quick}${few ? '' : readyT}</aside></div>
      ${seasonT}`;

    /* live clock */
    if (next && next.date !== td) {
      const target = A.parseD(next.date), cdDays = $('#cd-days');
      cdDays.classList.add('countup'); cdDays.dataset.k = 'cd'; cdDays.dataset.to = Math.floor(Math.max(0, target - new Date()) / 864e5);
      const tick = () => {
        if (!$('#cd-clock')) return clearInterval(clockTimer);
        const ms = Math.max(0, target - new Date()), d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
        A.flowTime($('#cd-clock'), ms / 1000 - d * 86400, { hours: true, suffix: ' more' });
        if (!cdDays.dataset.counting && +cdDays.dataset.to !== d) { cdDays.dataset.to = d; A.flow(cdDays, d, { trend: -1 }); }
        $('#cd-unit').textContent = d === 1 ? 'day' : 'days';
      };
      tick(); clockTimer = setInterval(() => A.view === 'home' ? tick() : clearInterval(clockTimer), 1000);
    }
    A.countUp?.('#home-root');
  };
  document.addEventListener('click', e => {
    const sp = e.target.closest('#home-root [data-sheet]'); if (sp) A.paperSheet(sp.dataset.sheet);
    if (e.target.closest('[data-quickfocus]')) { const it = A.lockFocus?.() || A.planFor(A.today()).find(i => i.mins && i.kind !== 'exam' && !(st.plans[A.today()]?.done || []).includes(i.k)); A.startFocus(undefined, it?.sub, it?.text || ''); }
  });

  /* ---------- the season as a calendar: a column for each week, a mark for each block ---------- */
  const SHORT = { ict: 'ICT', imath: 'Maths', phys: 'Phys', chem: 'Chem', fle: 'Eng', lit: 'Lit', spa: 'Spa', amath: 'Add' };
  const calendar = (sch, off) => {
    const td = A.today(), mon = A.addDays(td, -((A.parseD(td).getDay() + 6) % 7)), n = Math.ceil((A.daysBetween(mon, A.SEASON_END) + 1) / 7), wk = [...Array(Math.max(0, n)).keys()], mins = {}; let last = ''; if (!wk.length) return '';
    Object.values(sch).flat().forEach(i => mins[i.sub] = (mins[i.sub] || 0) + (i.mins || 0));
    const months = wk.map(w => { const a = A.addDays(mon, w * 7), m = A.fmtDate(a < td ? td : a, { month: 'short' }), x = m === last ? '' : m; last = m; return `<span class="m">${x}</span>`; }).join('');
    const cell = d => {
      if (d < td || d > A.SEASON_END) return '<span></span>';
      const ex = A.PAPERS.filter(p => p.date === d), it = off[d] ? [] : (sch[d] || []).filter(i => i.kind !== 'exam'), show = ex.length ? ex : it;
      const say = ex.length ? ex.map(p => A.SUB[p.sub].name + ' Paper ' + p.p).join(', ') : off[d] ? 'Day off' : it.length ? it.map(i => A.SUB[i.sub].name).join(', ') : 'Nothing planned', subs = [...new Set(ex.map(p => p.sub))];
      return `<a tabindex="-1" aria-hidden="true" href="#plan/${d}" class="${d === td ? 'now' : ''} ${ex.length ? 'ex' : ''} ${show.length ? '' : 'off'}" data-tip="${esc(A.fmtDate(d))}|${esc(say)}"><b>${A.parseD(d).getDate()}</b><em>${ex.length ? subs.map(x => `<s style="--c:${A.SUB[x].color}"></s><span>${SHORT[x]}</span>`).join('') : it.slice(0, 6).map(() => '<i></i>').join('')}</em></a>`;
    };
    return `<article class="tile pale cal"><div class="th"><h2>Your season</h2><span class="sub">Filled days are exams. The small marks are study blocks.</span></div>
      <div class="cal-g" style="--w:${n}" role="img" aria-label="Calendar from today to ${esc(A.fmtDate(A.SEASON_END))}. Each day is listed below."><span class="d"></span>${months}${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((l, r) => `<span class="d">${l}</span>${wk.map(w => cell(A.addDays(mon, w * 7 + r))).join('')}`).join('')}</div>
      <div class="cal-l">${A.S.filter(s => mins[s.id]).sort((a, b) => mins[b.id] - mins[a.id]).map(s => `<span style="--c:${s.color}"><i></i>${esc(s.name)} <b>${Math.round(mins[s.id] / 60)} h</b></span>`).join('')}</div></article>`;
  };

  /* ---------- Plan: every day to the last paper ---------- */
  const root = () => $('#plan-root');
  A.render.plan = arg => {
    const td = A.today(), sch = A.schedule();
    const days = Object.keys(sch).sort();
    const off = A.setting('offDays', {});
    /* today stands alone, then one group per week, Monday first */
    const by = {}; days.filter(d => d !== td).forEach(d => (by[A.addDays(d, -((A.parseD(d).getDay() + 6) % 7))] ||= []).push(d));
    const weeks = [...(sch[td] ? [['', [td]]] : []), ...Object.entries(by)];
    const span = (a, b) => { const f = { day: 'numeric', month: 'long' }, same = a.slice(0, 7) === b.slice(0, 7); return a === b ? A.fmtDate(a, f) : (same ? A.parseD(a).getDate() : A.fmtDate(a, f)) + ' to ' + A.fmtDate(b, f); };
    const cv = A.coverage, miss = cv.wanted - cv.reached;
    root().innerHTML = `<div class="phead"><div><h1>Plan</h1><p class="sub">${A.lockDay?.(td) ? `Your chapter lock plan runs to ${esc(A.fmtDate(A.addDays(A.lock.papersFrom, -1), { day: 'numeric', month: 'long' }))}, then it’s past papers only until` : 'Every day from today to your last paper on'} ${esc(A.fmtDate(A.SEASON_END, { day: 'numeric', month: 'long' }))}.${A.lockDay?.(td) ? '' : ' It replans itself when you tick a block, skip a day or change a rating.'}</p></div>
      ${A.lockDay?.(td) ? '' : '<div class="row"><button id="pl-replan">Rebuild today’s plan</button></div>'}</div>
      <div class="tile nums set">
        ${A.lockDay?.(td) ? `<div><b>${A.lock.chapters.filter(A.lockDone).length}<small> of ${A.lock.chapters.length}</small></b><span>chapters locked. The two choices here are for the past paper weeks after the lock plan.</span></div>` : `<div><b>${cv.reached}<small> of ${cv.wanted}</small></b><span>${miss > 0 ? 'topics get their own block, and timed papers cover more. Rate the ones you know green to make room.' : 'topics get their own block before their papers.'}</span></div>`}
        <div><label for="pl-wd">Study blocks on school days</label><select id="pl-wd">${[1, 2, 3, 4, 5, 6].map(n => `<option ${n == A.setting('slotsWeekday', 3) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div><label for="pl-we">Study blocks on weekends</label><select id="pl-we">${[2, 3, 4, 5, 6, 7, 8].map(n => `<option ${n == A.setting('slotsWeekend', 5) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      </div>
      <div id="pl-days">${weeks.map(([mon, ds]) => `${mon ? `<h2 class="wk-h">${esc(span(ds[0], ds[ds.length - 1]))}</h2>` : ''}<div class="${mon ? 'pweek tile' : 'wk-now'}"${mon && ds[0] !== mon ? ` style="--n:${ds.length}"` : ''}>${ds.map((d, di) => {
        const items = sch[d], isOff = !!off[d], exam = A.PAPERS.filter(p => p.date === d), dn = new Set(st.plans[d]?.done || []);
        return `<div style="--col:${mon && ds[0] !== mon ? di + 1 : (A.parseD(d).getDay() + 6) % 7 + 1}" class="pday tile ${d === td ? 'today' : ''} ${exam.length ? 'examday' : ''}" id="d-${d}">
          <div class="pdh"><h3>${d === td ? 'Today' : `<span class="lg">${esc(A.fmtDate(d, { weekday: 'long' }))}</span><span class="sm">${esc(A.fmtDate(d, { weekday: 'short' }))}</span>`}</h3><p class="sub">${d === td ? esc(A.fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' })) : `<span class="lg">${esc(A.fmtDate(d, { day: 'numeric', month: 'long' }))}</span><span class="sm">${A.parseD(d).getDate()}</span>`}</p>
            <div class="pl-meta">${exam.length ? '<b>Exam day</b>' + exam.map(p => A.chip(p.sub)).join('') : items.length && !isOff ? `<span>${d === td ? items.filter(i => dn.has(i.k)).length + ' of ' + items.length + ' done' : items.length + (items.length === 1 ? ' block' : ' blocks')}</span>` : ''}</div>
            ${d === td || A.lockDay?.(d) ? '' : `<button class="small ghost" data-off="${d}">${isOff ? 'Study this day' : 'Take the day off'}</button>`}</div>
          ${A.lockDay?.(d) ? A.lockRows(d) : `<ul class="plan">${isOff ? '<li class="rest"><div class="txt">Day off. Its work is spread over other days.</div></li>' : planList(d, items)}</ul>`}</div>`;
      }).join('')}</div>`).join('')}</div>`;
    $('#plan-root .phead').insertAdjacentHTML('afterend', calendar(sch, off));
    if (arg) document.getElementById('d-' + arg)?.scrollIntoView({ block: 'start' });
  };
  document.addEventListener('change', e => {
    if (e.target.id === 'pl-wd') { A.setSetting('slotsWeekday', +e.target.value); A.render.plan(); }
    if (e.target.id === 'pl-we') { A.setSetting('slotsWeekend', +e.target.value); A.render.plan(); }
  });
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-off]');
    if (o) { const off = { ...A.setting('offDays', {}) }; off[o.dataset.off] ? delete off[o.dataset.off] : off[o.dataset.off] = 1; A.setSetting('offDays', off); A.render.plan(); }
    if (e.target.id === 'pl-replan') { A.replanToday(); A.toast('Today’s plan rebuilt from your latest ratings'); A.render.plan(); }
  });
})();
