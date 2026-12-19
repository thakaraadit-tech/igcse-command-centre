/* Home and Plan pages. */
(() => {
  const { $, esc, st } = { $: A.$, esc: A.esc, st: A.state };
  let clockTimer;
  const KIND = { learn: 'Learn', practise: 'Practise', paper: 'Past paper', exam: 'Exam', eve: 'Exam eve', redo: 'Mistakes', cards: 'Flashcards' };
  const go = it => it.kind === 'paper' || it.kind === 'exam' ? '#papers' : it.kind === 'eve' ? '#cram/' + it.paper : it.kind === 'redo' ? '#mistakes' : it.kind === 'cards' ? '#cards' : '#syllabus/' + it.sub;

  function planList(day, items) {
    const done = new Set(st.plans[day]?.done || []);
    return items.length ? items.map(it => `<li class="${done.has(it.k) ? 'done' : ''}">
      ${day > A.today() ? '<span class="tick ghosted" aria-hidden="true"></span>' : `<button class="tick ${done.has(it.k) ? 'on' : ''}" data-k="${esc(it.k)}" data-day="${day}" aria-label="Mark done">${done.has(it.k) ? '✓' : ''}</button>`}
      <div style="flex:1"><div class="txt">${esc(it.text)}</div><div class="sub" style="margin-top:4px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">${A.chip(it.sub)}<span>${esc(KIND[it.kind] || '')}${it.mins ? ', ' + it.mins + ' min' : ''}</span><a href="${go(it)}">Open</a>${it.mins && day === A.today() && it.kind !== 'exam' ? `<a href="#focus" data-focus="${esc(it.sub)}" data-what="${esc(it.text)}">Start focus</a>` : ''}</div></div></li>`).join('')
      : '<li><div class="txt">Nothing planned. Rest day.</div></li>';
  }
  document.addEventListener('click', e => {
    const tk = e.target.closest('.tick[data-k]');
    if (tk) {
      const day = tk.dataset.day, it = A.planFor(day).find(x => x.k === tk.dataset.k) || (st.plans[day]?.items || []).find(x => x.k === tk.dataset.k);
      if (it) { const on = A.toggleItem(day, it); if (on && it.topic) A.toast('Done. Your plan adjusts around it.'); A.route(); }
    }
    const fz = e.target.closest('[data-focus]');
    if (fz) { A.focusPreset = { sub: fz.dataset.focus, what: fz.dataset.what }; }
  });

  A.render.home = () => {
    A.freezeToday();
    const td = A.today(), next = A.PAPERS.find(p => p.date >= td);
    clearInterval(clockTimer);
    const SESS = { AM: 'morning session', PM: 'afternoon session' };
    const hm = m => (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min');
    const cells = (n, w) => String(n).padStart(w, '0').split('').map(c => `<span>${c}</span>`).join('');
    if (next) {
      const target = A.parseD(next.date);
      const tick = () => {
        const ms = Math.max(0, target - new Date());
        const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
        $('#h-days').innerHTML = next.date === td ? '<span class="word">Today</span>'
          : [[d, 2, d === 1 ? 'day' : 'days', ''], [h, 2, 'hours', ''], [m, 2, 'minutes', ''], [s, 2, 'seconds', 'sec']]
            .map(([n, w, l, c]) => `<div class="cg ${c}"><div class="cells">${cells(n, w)}</div><small>${l}</small></div>`).join('');
        $('#h-days').setAttribute('aria-label', next.date === td ? 'Today' : `${d} days, ${h} hours and ${m} minutes to go`);
      };
      tick(); clockTimer = setInterval(() => A.view === 'home' ? tick() : clearInterval(clockTimer), 1000);
      const S = A.SUB[next.sub];
      const [nm, extra] = [next.name.replace(/\s*\(.*\)\s*$/, ''), (next.name.match(/\(([^)]*)\)/) || [])[1]];
      $('#h-paper').textContent = `${S.name}, ${nm}`;
      $('#h-clock').textContent = next.date === td ? 'Good luck. You’ve prepared for this.'
        : `${S.code}/${next.p}${extra ? ' covers ' + extra : ''}. ${A.fmtDate(next.date, { weekday: 'long', day: 'numeric', month: 'long' })}, ${SESS[next.s] || 'at a time your school sets'}. ${hm(next.dur)}, ${next.marks} marks.`;
    } else { $('#h-days').innerHTML = '<span class="word">Done</span>'; $('#h-clock').textContent = ''; $('#h-paper').textContent = 'Every paper is finished. Well done.'; }
    const after = A.PAPERS.filter(p => p.date >= td && p !== next).slice(0, 5);
    $('#h-upnext').innerHTML = after.length ? `<h2>After that</h2><ol>${after.map(p => {
      const n = A.daysBetween(td, p.date);
      return `<li><span>${A.chip(p.sub)} <span>${esc(p.name.replace(/\s*\(.*\)\s*$/, ''))}</span></span><b>${n} ${n === 1 ? 'day' : 'days'}</b><span class="sub">${esc(A.SUB[p.sub].code + '/' + p.p)}, ${esc(A.fmtDate(p.date))}</span></li>`;
    }).join('')}</ol>` : '';
    const span = A.daysBetween(A.SEASON_START, A.SEASON_END) || 1;
    const pos = d => Math.min(100, Math.max(0, A.daysBetween(A.SEASON_START, d) / span * 100));
    const days = [...Array(span + 1)].map((_, i) => A.addDays(A.SEASON_START, i));
    const seen = {};
    $('#h-season').innerHTML = '<div class="base"></div>' +
      days.map(d => `<i class="tk ${A.parseD(d).getDay() === 1 ? 'wk' : ''}" style="left:${pos(d)}%"></i>`).join('') +
      A.PAPERS.map(p => { const st = seen[p.date] ? ' stack' : ''; seen[p.date] = 1;
        return `<span class="pp${p.date < td ? ' past' : ''}${st}" title="${esc(A.paperName(p) + ', ' + A.fmtDate(p.date))}" style="left:${pos(p.date)}%;--c:${A.SUB[p.sub].color}"></span>`; }).join('') +
      (td >= A.SEASON_START && td <= A.SEASON_END ? `<span class="now" style="left:${pos(td)}%"></span>` : '') +
      days.filter((d, i) => i === 0 || i === span || (A.parseD(d).getDay() === 1 && i > 3 && i < span - 3))
        .map((d, i, arr) => `<span class="lab ${i === 0 ? 'start' : i === arr.length - 1 ? 'end' : ''}" style="left:${pos(d)}%">${esc(A.fmtDate(d, { day: 'numeric', month: 'short' }))}</span>`).join('');

    const items = A.planFor(td), done = new Set(st.plans[td]?.done || []);
    $('#plan-title').textContent = `Plan for ${A.fmtDate(td)}`;
    const y = A.addDays(td, -1), yp = st.plans[y], missed = yp?.items ? yp.items.filter(i => !(yp.done || []).includes(i.k) && i.topic).length : 0;
    $('#plan-alert').innerHTML = missed ? `<div class="alert" style="margin:0 0 10px">${missed} ${missed === 1 ? 'block' : 'blocks'} from yesterday didn’t get ticked, so they’ve been moved into the coming days.</div>` : '';
    $('#plan').innerHTML = planList(td, items);
    const left = items.filter(i => !done.has(i.k)).length;
    $('#plan-note').innerHTML = left ? `Built from your nearest papers and weakest topics. <a href="#plan">See every day to 3 Mar</a>.` : 'All done for today. Nice work.';
    $('#ready').innerHTML = A.S.map(s => {
      const c = A.ragCounts(s.id), n = s.topics.length;
      return `<a class="row" href="#syllabus/${s.id}"><span>${esc(s.name)}</span><span class="track"><i style="width:${c.g / n * 100}%;background:var(--g)"></i><i style="width:${c.a / n * 100}%;background:var(--a)"></i><i style="width:${c.r / n * 100}%;background:var(--r)"></i></span><span class="pct">${Math.round(A.readiness(s.id) * 100)}%</span></a>`;
    }).join('');
    const streak = A.streak(), rated = Object.values(st.ratings).filter(r => r.r).length, total = Object.keys(A.TOPIC).length;
    const wk = [...Array(7)].map((_, i) => A.addDays(td, i - 6));
    const hoursToday = Object.values(st.sessions).filter(s => s.day === td).reduce((a, s) => a + s.mins, 0);
    const due = A.dueCards ? A.dueCards().length : 0;
    $('#streak').innerHTML = `<h2>Streak</h2>
      <div class="stat"><div class="big">${streak}</div><div class="sub">${streak === 1 ? 'day' : 'days'} in a row</div>
      <div class="week">${wk.map(x => `<span class="${st.days[x] ? 'on' : ''}" title="${esc(A.fmtDate(x))}">${esc(A.fmtDate(x, { weekday: 'narrow' }))}</span>`).join('')}</div></div>
      <div class="stat"><b class="mid">${Math.floor(hoursToday / 60)}h ${hoursToday % 60}m</b> <span class="sub">focused today</span></div>
      <div class="stat"><b class="mid">${rated}</b><span class="sub"> / ${total} topics rated</span></div>
      <div class="stat"><b class="mid">${A.openMistakes().length}</b> <a class="sub" href="#mistakes">open mistakes</a></div>
      <div class="stat"><b class="mid">${due}</b> <a class="sub" href="#cards">flashcards due</a></div>`;
    $('#papers-t tbody').innerHTML = A.PAPERS.map(p => {
      const dl = A.daysBetween(td, p.date);
      return `<tr class="${dl < 0 ? 'past' : ''}"><td>${esc(A.fmtDate(p.date))}</td><td>${A.chip(p.sub)}</td><td><a href="#cram/${p.key}">${esc(A.SUB[p.sub].code + '/' + p.p + ' ' + p.name)}</a></td><td>${esc(p.s || 'School sets')}</td><td class="num">${dl < 0 ? 'Done' : dl === 0 ? 'Today' : dl}</td></tr>`;
    }).join('');
  };

  /* ---------- Plan: every day to the last paper ---------- */
  const root = () => $('#plan-root');
  A.render.plan = arg => {
    const td = A.today(), sch = A.schedule();
    const days = Object.keys(sch).sort();
    const off = A.setting('offDays', {});
    const total = days.reduce((a, d) => a + sch[d].filter(i => i.topic).length, 0);
    root().innerHTML = `<h1>Plan to ${esc(A.fmtDate(A.SEASON_END, { day: 'numeric', month: 'short' }))}</h1>
      <p class="sub">Every day from today to your last paper. It replans itself whenever you tick a block, skip a day or change a rating, so falling behind never breaks it.</p>
      <div class="card" style="margin-top:18px"><div class="two">
        <div><label for="pl-wd">Study blocks on school days</label><select id="pl-wd">${[1, 2, 3, 4, 5, 6].map(n => `<option ${n == A.setting('slotsWeekday', 3) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div><label for="pl-we">Study blocks on weekends</label><select id="pl-we">${[2, 3, 4, 5, 6, 7, 8].map(n => `<option ${n == A.setting('slotsWeekend', 5) ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
        <div class="row"><button id="pl-replan">Rebuild today’s plan</button></div>
        <p class="note">${total} topic blocks are planned before your papers. Mark a day off if you can’t study, and the rest spreads out. A block is about 45 minutes.</p></div>
      <div id="pl-days">${days.map(d => {
        const items = sch[d], wd = A.parseD(d).getDay(), isOff = !!off[d];
        const exam = A.PAPERS.filter(p => p.date === d);
        return `<div class="pday ${d === td ? 'today' : ''} ${exam.length ? 'examday' : ''}" id="d-${d}">
          <div class="pdh"><b>${esc(A.fmtDate(d, { weekday: 'long', day: 'numeric', month: 'short' }))}</b>${d === td ? '<span class="chip today">Today</span>' : ''}${exam.map(p => A.chip(p.sub)).join('')}
          <span style="flex:1"></span>${d === td ? '' : `<button class="small" data-off="${d}">${isOff ? 'Make it a study day' : 'Day off'}</button>`}</div>
          <ul class="plan">${isOff ? '<li><div class="txt sub">Day off. Its work is spread over other days.</div></li>' : planList(d, items)}</ul></div>`;
      }).join('')}</div>`;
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
