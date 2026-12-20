/* Home and Plan pages. */
(() => {
  const { $, esc, st } = { $: A.$, esc: A.esc, st: A.state };
  let clockTimer;
  const KIND = { learn: 'Learn', practise: 'Practise', paper: 'Past paper', exam: 'Exam', eve: 'Exam eve', redo: 'Mistakes', cards: 'Flashcards' };
  const go = it => it.kind === 'paper' || it.kind === 'exam' ? '#papers' : it.kind === 'eve' ? '#cram/' + it.paper : it.kind === 'redo' ? '#mistakes' : it.kind === 'cards' ? '#cards' : '#syllabus/' + it.sub;
  const hm = m => (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min');
  const SESS = { AM: 'Morning', PM: 'Afternoon' };
  const short = n => n.replace(/\s*\(.*\)\s*$/, '');

  /* A checklist of plan blocks with circle checkboxes. */
  function planList(day, items) {
    const done = new Set(st.plans[day]?.done || []), td = A.today();
    return items.length ? items.map(it => `<li class="${done.has(it.k) ? 'done' : ''}" style="--c:${A.SUB[it.sub]?.color || 'var(--accent)'}">
      ${day > td ? '<span class="tick ghosted" aria-hidden="true"></span>' : `<button class="tick ${done.has(it.k) ? 'on' : ''}" data-k="${esc(it.k)}" data-day="${day}" aria-label="${done.has(it.k) ? 'Done. Press to undo' : 'Mark done'}" aria-pressed="${done.has(it.k)}">${A.icon('check', '', 14)}</button>`}
      <div class="pl-body"><div class="txt">${esc(it.text)}</div>
        <div class="pl-meta">${A.chip(it.sub)}<span>${esc(KIND[it.kind] || '')}${it.mins ? ', ' + it.mins + ' min' : ''}</span></div></div>
      <div class="pl-act"><a class="lnk" href="${go(it)}">Open</a>${it.mins && day === td && it.kind !== 'exam' ? `<a class="lnk strong" href="#focus" data-focus="${esc(it.sub)}" data-what="${esc(it.text)}">Focus</a>` : ''}</div></li>`).join('')
      : '<li class="rest"><div class="txt">Nothing planned. It’s a rest day.</div></li>';
  }
  document.addEventListener('click', e => {
    const tk = e.target.closest('.tick[data-k]');
    if (tk) {
      const day = tk.dataset.day, it = A.planFor(day).find(x => x.k === tk.dataset.k) || (st.plans[day]?.items || []).find(x => x.k === tk.dataset.k);
      if (it) {
        const on = A.toggleItem(day, it); if (on && it.topic) A.toast('Done. Your plan adjusts around it.'); A.route();
        if (on) document.querySelector(`.tick[data-k="${CSS.escape(it.k)}"][data-day="${day}"]`)?.classList.add('pop');
      }
    }
    const fz = e.target.closest('[data-focus]');
    if (fz) { A.focusPreset = { sub: fz.dataset.focus, what: fz.dataset.what }; }
  });

  /* The countdown ring: the thick arc is how much of your revision run is used up, the thin one sweeps once a minute. */
  const ringHTML = (p, sec) => {
    const S = 232, c = S / 2, r1 = 104, r2 = 88, C1 = 2 * Math.PI * r1, C2 = 2 * Math.PI * r2;
    return `<svg class="cd-ring" viewBox="0 0 ${S} ${S}" aria-hidden="true">
      <circle cx="${c}" cy="${c}" r="${r1}" fill="none" stroke="var(--track)" stroke-width="14"/>
      <circle class="arc" cx="${c}" cy="${c}" r="${r1}" fill="none" stroke="var(--blue)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${C1.toFixed(1)}" stroke-dashoffset="${(C1 * (1 - p)).toFixed(1)}" style="--c0:${C1.toFixed(1)}" transform="rotate(-90 ${c} ${c})"/>
      <circle cx="${c}" cy="${c}" r="${r2}" fill="none" stroke="var(--track)" stroke-width="3"/>
      <circle id="cd-sec" cx="${c}" cy="${c}" r="${r2}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-dasharray="${C2.toFixed(1)}" stroke-dashoffset="${(C2 * (1 - sec / 60)).toFixed(1)}" data-c="${C2.toFixed(1)}" transform="rotate(-90 ${c} ${c})"/>
    </svg>`;
  };

  A.render.home = () => {
    A.freezeToday();
    const td = A.today(), next = A.PAPERS.find(p => p.date >= td);
    clearInterval(clockTimer);
    if (!A.setting('since')) A.setSetting('since', td);
    const since = A.setting('since', td) < td ? A.setting('since', td) : A.addDays(td, -1);

    /* hero: the next paper */
    let hero;
    if (next) {
      const S = A.SUB[next.sub], span = Math.max(1, A.daysBetween(since, next.date)), used = Math.min(1, Math.max(0.03, A.daysBetween(since, td) / span));
      const nm = short(next.name), extra = (next.name.match(/\(([^)]*)\)/) || [])[1], isToday = next.date === td;
      hero = `<article class="tile hero s3" style="--c:${S.color}">
        <div class="cd">${ringHTML(used, new Date().getSeconds())}
          <div class="cd-in"><div class="cd-days" id="cd-days">${isToday ? 'Today' : ''}</div><div class="cd-unit" id="cd-unit">${isToday ? 'Good luck' : 'days'}</div><div class="cd-clock" id="cd-clock"></div></div></div>
        <div class="hero-txt">
          <div class="eyebrow">${A.icon('target', S.color, 18)} Next paper</div>
          <h2 class="hero-h">${esc(S.name)} ${esc(nm)}</h2>
          ${extra ? `<p class="sub">Covers ${esc(extra)}.</p>` : ''}
          <div class="facts">
            <span><small>Paper</small>${esc(S.code + '/' + next.p)}</span>
            <span><small>Date</small>${esc(A.fmtDate(next.date, { weekday: 'short', day: 'numeric', month: 'short' }))}</span>
            <span><small>Session</small>${esc(SESS[next.s] || 'School sets')}</span>
            <span><small>Time</small>${esc(hm(next.dur))}</span>
            <span><small>Marks</small>${next.marks}</span>
          </div>
          <div class="row"><a class="btn primary" href="#cram/${next.key}">Open cram sheet</a><button data-startp="${next.key}">Sit a timed paper</button></div>
        </div></article>`;
    } else hero = `<article class="tile hero s3"><div class="hero-txt"><h2 class="hero-h">Every paper is finished.</h2><p class="sub">Well done. Your progress stays here.</p></div></article>`;

    /* the papers after that */
    const after = A.PAPERS.filter(p => p.date >= td && p !== next).slice(0, 4);
    const afterT = `<article class="tile"><div class="th"><h3>After that</h3><a class="lnk" href="#cram">Exam eve</a></div>
      <ol class="nextlist">${after.map(p => { const n = A.daysBetween(td, p.date); return `<li style="--c:${A.SUB[p.sub].color}"><i></i><div><b>${esc(A.SUB[p.sub].name)}</b><span class="sub">${esc(short(p.name))}</span></div><span class="badge" data-tip="${n} days away">${esc(A.fmtDate(p.date, { day: 'numeric', month: 'short' }))}</span></li>`; }).join('') || '<li class="sub">Nothing left after this one.</li>'}</ol></article>`;

    /* today's plan */
    const items = A.planFor(td), done = new Set(st.plans[td]?.done || []), left = items.filter(i => !done.has(i.k)).length;
    const y = A.addDays(td, -1), yp = st.plans[y], missed = yp?.items ? yp.items.filter(i => !(yp.done || []).includes(i.k) && i.topic).length : 0;
    const planT = `<article class="tile s2 r2"><div class="th"><h3>Today’s plan</h3>${items.length && !left ? '<span class="pill-s ok cheer">All done today</span>' : `<span class="sub">${items.length - left} of ${items.length} done</span>`}</div>
      <div class="seg-bar" aria-hidden="true">${items.map(i => `<i class="${done.has(i.k) ? 'on' : ''}" style="--c:${A.SUB[i.sub]?.color || 'var(--accent)'}"></i>`).join('')}</div>
      ${missed ? `<p class="note info">${missed} ${missed === 1 ? 'block' : 'blocks'} from yesterday moved into the coming days.</p>` : ''}
      <ul class="plan">${planList(td, items)}</ul>
      <a class="lnk" href="#plan">See every day to ${esc(A.fmtDate(A.SEASON_END, { day: 'numeric', month: 'short' }))}</a></article>`;

    /* streak and calendar dots */
    const streak = A.streak(), weeks = 26, wd = A.parseD(td).getDay(), start = A.addDays(td, -(weeks - 1) * 7 - wd);
    const mins = {}; Object.values(st.sessions).forEach(s => mins[s.day] = (mins[s.day] || 0) + s.mins);
    const dots = [...Array((weeks - 1) * 7 + wd + 1)].map((_, i) => { const d = A.addDays(start, i), m = mins[d] || 0, lv = m >= 120 ? 4 : m >= 60 ? 3 : m >= 20 ? 2 : m || st.days[d] ? 1 : 0;
      return `<i class="l${lv}${d === td ? ' now' : ''}" data-tip="${esc(A.fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' }))}|${m ? hm(m) + ' studied' : st.days[d] ? 'Active' : 'Nothing logged'}"></i>`; }).join('');
    const streakT = `<article class="tile s4 streak"><div class="th"><h3>Streak</h3><span class="sub">Last ${weeks} weeks</span></div>
      <div class="st-row"><div class="flame ${streak ? 'lit' : ''}">${A.icon('flame', '#ff6b2c', 42)}</div><div class="st-n"><div class="big countup" data-to="${streak}">${streak}</div><div class="sub">${streak === 1 ? 'day' : 'days'} in a row</div></div>
      <div class="dots">${dots}</div></div></article>`;

    /* quick numbers */
    const due = A.dueCards ? A.dueCards().length : 0, open = A.openMistakes().length;
    const focusToday = Object.values(st.sessions).filter(s => s.day === td).reduce((a, s) => a + s.mins, 0);
    const rated = Object.values(st.ratings).filter(r => r.r).length;
    const quick = [['cards', '#cards', due, 'flashcards due'], ['mistakes', '#mistakes', open, 'open mistakes'], ['focus', '#focus', focusToday ? hm(focusToday) : '0 min', 'focused today'], ['syllabus', '#syllabus', rated, 'of ' + Object.keys(A.TOPIC).length + ' topics rated']]
      .map(([ic, href, v, l]) => `<a class="tile qk" href="${href}" style="--c:${A.ICON_HUE[ic]}">${A.icon(ic, A.ICON_HUE[ic], 26)}<b ${typeof v === 'number' ? `class="countup" data-k="${ic}" data-to="${v}"` : ''}>${esc(v)}</b><span>${l}</span></a>`).join('');

    /* readiness: ring, %, grade and bar for each subject */
    const readyT = `<article class="tile s2 r2"><div class="th"><h3>Readiness</h3><a class="lnk" href="#insights/stats">Stats</a></div>
      <div class="ready">${A.S.map(s => { const c = A.ragCounts(s.id), n = s.topics.length, r = A.readiness(s.id), gl = A.gradeLetter(s.id);
        return `<a class="rd" href="#syllabus/${s.id}" style="--c:${s.color}" data-tip="${esc(s.full)}|${c.g} green, ${c.a} amber, ${c.r} red, ${c.none} unrated">${A.ring(r, { size: 34, w: 4, color: s.color, label: Math.round(r * 100) + '% ready' })}
          <span class="rd-n">${esc(s.name)}</span><span class="bar"><i style="width:${c.g / n * 100}%;background:var(--g)"></i><i style="width:${c.a / n * 100}%;background:var(--a)"></i><i style="width:${c.r / n * 100}%;background:var(--r)"></i></span>
          <b class="rd-p countup" data-k="rd${s.id}" data-to="${Math.round(r * 100)}" data-suffix="%">${Math.round(r * 100)}%</b><span class="gbadge ${gl === '–' ? 'none' : ''}">${gl}</span></a>`; }).join('')}</div>
      <p class="note">From your topic ratings. A grade shows once you log a past paper.</p></article>`;

    /* the season on a track */
    const span = A.daysBetween(A.SEASON_START, A.SEASON_END) || 1, pos = d => Math.min(100, Math.max(0, A.daysBetween(A.SEASON_START, d) / span * 100)), seen = {};
    const seasonT = `<article class="tile s4"><div class="th"><h3>Exam season</h3><span class="sub">${A.PAPERS.length} papers, ${esc(A.fmtDate(A.SEASON_START, { day: 'numeric', month: 'short' }))} to ${esc(A.fmtDate(A.SEASON_END, { day: 'numeric', month: 'short' }))}</span></div>
      <div class="season"><div class="track"><i style="width:${td < A.SEASON_START ? 0 : pos(td)}%"></i></div>
        ${A.PAPERS.map(p => { const stk = seen[p.date] ? ' stack' : ''; seen[p.date] = 1; return `<a class="pp${p.date < td ? ' past' : ''}${stk}" href="#cram/${p.key}" style="left:${pos(p.date)}%;--c:${A.SUB[p.sub].color}" aria-label="${esc(A.paperName(p) + ', ' + A.fmtDate(p.date))}" data-tip="${esc(A.paperName(p))}|${esc(short(p.name))}, ${esc(A.fmtDate(p.date))}${p.s ? ', ' + esc(SESS[p.s].toLowerCase()) : ''}"></a>`; }).join('')}
        ${[...Array(span + 1)].map((_, i) => A.addDays(A.SEASON_START, i)).filter((d, i) => i === 0 || i === span || A.parseD(d).getDay() === 1 && i > 3 && i < span - 3).map((d, i, arr) => `<span class="lab ${i === 0 ? 'start' : i === arr.length - 1 ? 'end' : ''}" style="left:${pos(d)}%">${esc(A.fmtDate(d, { day: 'numeric', month: 'short' }))}</span>`).join('')}
      </div>
      <details class="all"><summary>All ${A.PAPERS.length} papers</summary><div class="scroll"><table class="stack"><thead><tr><th>Date</th><th>Subject</th><th>Paper</th><th>Session</th><th>Days left</th></tr></thead><tbody>${A.PAPERS.map(p => { const dl = A.daysBetween(td, p.date);
        return `<tr class="${dl < 0 ? 'past' : ''}"><td>${esc(A.fmtDate(p.date))}</td><td>${A.chip(p.sub)}</td><td><a href="#cram/${p.key}">${esc(A.SUB[p.sub].code + '/' + p.p + ' ' + p.name)}</a></td><td>${esc(SESS[p.s] || 'School sets')}</td><td class="num">${dl < 0 ? 'Done' : dl === 0 ? '<b>Today</b>' : dl}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="note">ICT practical sessions and the Spanish and English speaking dates are set by your school.</p></details></article>`;

    const hr = new Date().getHours(), hello = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    const pl = n => n + (n === 1 ? ' block' : ' blocks');
    const intro = `<p class="sub intro">${!items.length ? 'Nothing planned today, so it’s a good day for cards or a past paper.' : !left ? 'Today’s plan is done. Anything more is a bonus.' : `${pl(left)} left on today’s plan${due ? `, and ${due} ${due === 1 ? 'card' : 'cards'} to review` : ''}.`}</p>`;
    $('#home-root').innerHTML = `<div class="phead"><div><p class="eyebrow">${esc(A.fmtDate(td, { weekday: 'long', day: 'numeric', month: 'long' }))}</p><h1>${hello}</h1>${intro}</div>
      <div class="row"><button class="primary glowy" data-quickfocus>${A.icon('play', 'currentColor', 16)} Start a focus session</button></div></div>
      <div class="bento">${hero}${afterT}${planT}${readyT}${quick}${streakT}${seasonT}</div>`;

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
        const sec = $('#cd-sec'); sec.style.strokeDashoffset = (sec.dataset.c * (1 - new Date().getSeconds() / 60)).toFixed(1);
      };
      tick(); clockTimer = setInterval(() => A.view === 'home' ? tick() : clearInterval(clockTimer), 1000);
    }
    A.countUp?.('#home-root');
  };
  document.addEventListener('click', e => {
    const sp = e.target.closest('[data-startp]'); if (sp) A.startPaper(sp.dataset.startp);
    if (e.target.closest('[data-quickfocus]')) { const it = A.planFor(A.today()).find(i => i.mins && i.kind !== 'exam' && !(st.plans[A.today()]?.done || []).includes(i.k)); A.startFocus(undefined, it?.sub, it?.text || ''); }
  });

  /* ---------- Plan: every day to the last paper ---------- */
  const root = () => $('#plan-root');
  A.render.plan = arg => {
    const td = A.today(), sch = A.schedule();
    const days = Object.keys(sch).sort();
    const off = A.setting('offDays', {});
    const total = days.reduce((a, d) => a + sch[d].filter(i => i.topic).length, 0);
    root().innerHTML = `<div class="phead"><div><h1>Plan</h1><p class="sub">Every day from today to your last paper on ${esc(A.fmtDate(A.SEASON_END, { day: 'numeric', month: 'long' }))}. It replans itself when you tick a block, skip a day or change a rating.</p></div>
      <div class="row"><button id="pl-replan">Rebuild today’s plan</button></div></div>
      <div class="bento b3">
        <div class="tile qk" style="--c:${A.ICON_HUE.plan}">${A.icon('plan', A.ICON_HUE.plan, 26)}<b>${total}</b><span>topic blocks planned, about 45 minutes each</span></div>
        <div class="tile"><label for="pl-wd">Study blocks on school days</label><select id="pl-wd">${[1, 2, 3, 4, 5, 6].map(n => `<option ${n == A.setting('slotsWeekday', 3) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div class="tile"><label for="pl-we">Study blocks on weekends</label><select id="pl-we">${[2, 3, 4, 5, 6, 7, 8].map(n => `<option ${n == A.setting('slotsWeekend', 5) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      </div>
      <div id="pl-days">${days.map(d => {
        const items = sch[d], isOff = !!off[d], exam = A.PAPERS.filter(p => p.date === d), dn = new Set(st.plans[d]?.done || []);
        return `<div class="pday tile ${d === td ? 'today' : ''} ${exam.length ? 'examday' : ''}" id="d-${d}">
          <div class="pdh"><span class="dnum"><b>${A.parseD(d).getDate()}</b><small>${esc(A.fmtDate(d, { month: 'short' }))}</small></span><div><span class="dname">${esc(A.fmtDate(d, { weekday: 'long' }))}</span>${d === td ? ' <b class="now">Today</b>' : ''}<div class="pl-meta">${exam.map(p => A.chip(p.sub) + `<span>${esc(short(p.name))}</span>`).join('')}${!exam.length && items.length ? `<span>${items.filter(i => dn.has(i.k)).length} of ${items.length} done</span>` : ''}</div></div>
          <span class="grow"></span>${d === td ? '' : `<button class="small ghost" data-off="${d}">${isOff ? 'Make it a study day' : 'Day off'}</button>`}</div>
          <ul class="plan">${isOff ? '<li class="rest"><div class="txt">Day off. Its work is spread over other days.</div></li>' : planList(d, items)}</ul></div>`;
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
