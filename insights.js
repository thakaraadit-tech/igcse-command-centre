/* Insights: heatmap and stats. */
(() => {
  const { $, $$, esc } = A, st = A.state;
  const RC = { r: 'var(--r)', a: 'var(--a)', g: 'var(--g)', '': 'transparent' };
  const RN = { r: 'Red', a: 'Amber', g: 'Green', '': 'Unrated' };
  const sum = (xs, f) => xs.reduce((a, x) => a + f(x), 0);

  /* ---------- insights ---------- */
  const ins = { tab: 'stats' };
  const hm = m => (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : Math.round(m) + ' min');
  A.render.insights = arg => {
    const [t0, s0] = String(arg || '').split('-'); if (t0 === 'stats' || t0 === 'grades') ins.tab = t0; if (/^heat/.test(t0)) ins.tab = 'heat';
    $('#insights-root').innerHTML = `<div class="phead"><div><h1>Stats</h1><p class="sub">Where you stand across all eight subjects, from your ratings, mistakes, papers and study time.</p></div>
      <div class="seg" id="in-tab"><button data-t="stats" class="${ins.tab === 'stats' ? 'on' : ''}">Overview</button><button data-t="grades" class="${ins.tab === 'grades' ? 'on' : ''}">Grades</button><button data-t="heat" class="${ins.tab === 'heat' ? 'on' : ''}">Heatmap</button></div></div>
      <div id="in-body">${ins.tab === 'heat' ? heat() : ins.tab === 'grades' ? A.gradesTab(s0) : stats()}</div>`;
    A.countUp?.('#insights-root');
  };
  function heat() {
    const om = {}; A.openMistakes().forEach(m => { if (A.TOPIC[m.topic]) { om[m.topic] = om[m.topic] || { n: 0, marks: 0 }; om[m.topic].n++; om[m.topic].marks += m.marks || 0; } });
    const all = A.S.flatMap(s => s.topics), rc = { r: 0, a: 0, g: 0, '': 0 }; all.forEach(t => rc[A.rating(t.id)]++);
    const lost = Object.entries(om).sort((a, b) => b[1].marks - a[1].marks || b[1].n - a[1].n).slice(0, 8);
    const causes = {}; A.openMistakes().forEach(m => { const c = m.cause || 'Not sure'; causes[c] = (causes[c] || 0) + 1; });
    const maxC = Math.max(1, ...Object.values(causes)), maxL = Math.max(1, ...lost.map(([, v]) => v.marks || v.n));
    return `<div class="tile"><div class="legend"><span><i style="background:var(--g)"></i>Green ${rc.g}</span><span><i style="background:var(--a)"></i>Amber ${rc.a}</span><span><i style="background:var(--r)"></i>Red ${rc.r}</span><span><i class="empty-sq"></i>Unrated ${rc['']}</span><span><i class="m-sq"></i>Has open mistakes</span></div>
      ${A.S.map(s => {
        const ts = s.topics, nm = ts.filter(t => om[t.id]).length;
        return `<div class="hm-row"><a class="hm-name" href="#syllabus/${s.id}" style="--c:${s.color}"><i class="dot"></i><span><b>${esc(s.name)}</b><span class="sub">${Math.round(A.readiness(s.id) * 100)}% ready${nm ? ', ' + nm + ' with mistakes' : ''}</span></span></a>
          <div class="heat">${ts.map(t => `<a href="#syllabus/${s.id}" data-hl="${t.id}" class="hc ${A.rating(t.id) || 'u'} ${om[t.id] ? 'm' : ''}" data-tip="${esc(t.name)}|${esc(t.group.replace(/^[\d-]+\s*/, ''))}, ${RN[A.rating(t.id)].toLowerCase()}${om[t.id] ? ', ' + om[t.id].n + ' open mistakes' : ''}" aria-label="${esc(t.name + ', ' + RN[A.rating(t.id)])}"></a>`).join('')}</div></div>`;
      }).join('')}
      <p class="note">Each square is one syllabus topic. Select one to open it in the syllabus.</p></div>
      <div class="bento b2" style="margin-top:16px">
        <div class="tile"><div class="th"><h3>Topics costing you the most marks</h3></div>${lost.length ? `<div class="hbars">${lost.map(([tid, v]) => `<a class="hb" href="#syllabus/${A.TOPIC[tid].sub}" data-hl="${tid}" style="--c:var(--blue)"><span class="hb-l">${esc(A.TOPIC[tid].name)}</span><span class="hb-t"><i style="width:${(v.marks || v.n) / maxL * 100}%"></i></span><b>${v.marks ? v.marks + (v.marks === 1 ? ' mark' : ' marks') : v.n + ' open'}</b></a>`).join('')}</div>` : '<p class="sub">Log mistakes with a topic and marks lost to see this.</p>'}</div>
        <div class="tile"><div class="th"><h3>Why marks are going</h3></div>${Object.keys(causes).length ? `<div class="hbars">${Object.entries(causes).sort((a, b) => b[1] - a[1]).map(([c, n]) => `<div class="hb" style="--c:var(--blue)"><span class="hb-l">${esc(c)}</span><span class="hb-t"><i style="width:${n / maxC * 100}%"></i></span><b>${n}</b></div>`).join('')}</div>` : '<p class="sub">No open mistakes yet.</p>'}</div>
      </div>`;
  }
  function lineChart(points, color) {
    if (!points.length) return '';
    const w = 400, h = 150, pad = 26, xs = i => pad + (points.length === 1 ? (w - 2 * pad) / 2 : i * (w - 2 * pad) / (points.length - 1)), ys = v => h - pad - v / 100 * (h - 2 * pad);
    const line = points.map((p, i) => xs(i) + ',' + ys(p.v)).join(' ');
    return `<svg viewBox="0 0 ${w} ${h}" class="chart" role="img" aria-label="Score trend">
      ${[0, 50, 100].map(v => `<line x1="${pad}" x2="${w - pad}" y1="${ys(v)}" y2="${ys(v)}" stroke="var(--line)"/><text x="0" y="${ys(v) + 4}" font-size="11" fill="var(--mute)">${v}</text>`).join('')}
      <polyline fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${line}"/>
      ${points.map((p, i) => `<circle cx="${xs(i)}" cy="${ys(p.v)}" r="4" fill="var(--card)" stroke="${color}" stroke-width="2.5"><title>${esc(p.t)}</title></circle>`).join('')}</svg>`;
  }
  function stats() {
    const sess = Object.values(st.sessions), att = Object.values(st.attempts).filter(a => a.max > 0).sort((a, b) => a.at - b.at);
    const td = A.today(), days = [...Array(14)].map((_, i) => A.addDays(td, i - 13));
    const total = sum(sess, s => s.mins), week = sum(sess.filter(s => s.day > A.addDays(td, -7)), s => s.mins), today = sum(sess.filter(s => s.day === td), s => s.mins);
    const items = A.planFor(td), done = items.filter(i => (st.plans[td]?.done || []).includes(i.k)).length;
    const revToday = Object.values(st.cards).filter(c => c.last && A.ymd(new Date(c.last)) === td).length, goalCards = Math.max(10, Math.min(40, A.setting('newPerDay', 20)));
    const goalMin = Math.max(60, (A.daySlots ? A.daySlots(td) : 3) * 45);
    /* today's three goals, each as a ring */
    const R = [[today / goalMin, 'Study', hm(today) + ' of ' + hm(goalMin)], [items.length ? done / items.length : 0, 'Plan', items.length ? done + ' of ' + items.length + ' blocks' : 'Rest day'], [revToday / goalCards, 'Cards', revToday + ' of ' + goalCards + ' reviewed']];
    const goals = `<ul class="tile goals">${R.map(([p, l, d]) => `<li>${A.ring(Math.min(1, p), { size: 72, w: 7, color: 'var(--blue)', label: l + ' ' + Math.round(p * 100) + '%' })}<div><b>${Math.round(Math.min(9.99, p) * 100)}%</b><span>${l}</span><small>${esc(d)}</small></div></li>`).join('')}</ul>`;
    /* minutes a day: the last 7 days in blue, the 7 before in grey */
    const perDay = days.map(d => ({ d, by: A.S.map(s => ({ s, m: sum(sess.filter(x => x.day === d && x.sub === s.id), x => x.mins) })).filter(b => b.m) }));
    const maxDay = Math.max(60, ...perDay.map(p => sum(p.by, b => b.m)));
    const cols = `<div class="days">${perDay.map((p, i) => { const t = sum(p.by, b => b.m); return `<div class="day ${i > 6 ? 'wk' : ''} ${p.d === td ? 'is-today' : ''}" data-tip="${esc(A.fmtDate(p.d))}|${t ? hm(t) + ': ' + p.by.map(b => b.s.name + ' ' + b.m + ' min').join(', ') : 'Nothing logged'}"><span><i style="height:${t / maxDay * 100}%"></i></span><small>${p.d === td ? 'Today' : esc(A.fmtDate(p.d, { weekday: 'narrow' }))}</small></div>`; }).join('')}</div>`;
    const prev = sum(sess.filter(s => s.day > A.addDays(td, -14) && s.day <= A.addDays(td, -7)), s => s.mins), diff = week - prev;
    const say = !sess.length ? 'Use the focus timer, or log time by hand, and your study time shows here.' : !prev ? 'studied in the last 7 days.' : `studied in the last 7 days. That’s ${diff ? hm(Math.abs(diff)) + (diff > 0 ? ' more' : ' less') + ' than' : 'the same as'} the 7 days before.`;
    const bySub = A.S.map(s => ({ s, m: sum(perDay, p => sum(p.by.filter(b => b.s === s), b => b.m)) })).filter(b => b.m).sort((a, b) => b.m - a.m);
    const split = bySub.length ? `<div class="split"><p class="sub">By subject, last 14 days</p><ul>${bySub.map(b => `<li style="--c:${b.s.color}">${A.chip(b.s.id)}<span>${hm(b.m)}</span></li>`).join('')}</ul></div>` : '';
    /* calendar dots */
    const weeks = 52, wd = A.parseD(td).getDay(), start = A.addDays(td, -(weeks - 1) * 7 - wd), mins = {}; sess.forEach(s => mins[s.day] = (mins[s.day] || 0) + s.mins);
    const dots = [...Array((weeks - 1) * 7 + wd + 1)].map((_, i) => { const d = A.addDays(start, i), m = mins[d] || 0, lv = m >= 120 ? 4 : m >= 60 ? 3 : m >= 20 ? 2 : m || st.days[d] ? 1 : 0; return `<i class="l${lv}${d === td ? ' now' : ''}" data-tip="${esc(A.fmtDate(d))}|${m ? hm(m) : st.days[d] ? 'Active' : 'Nothing logged'}"></i>`; }).join('');
    const allM = Object.values(st.mistakes), cleared = allM.filter(m => m.cleared).length;
    const cardsLearnt = Object.values(st.cards).filter(c => c.reps >= 2).length;
    const avg = att.length ? Math.round(sum(att, a => a.score / a.max) / att.length * 100) : 0, streak = A.streak();
    const sh = (t, sub) => `<div class="sh"><h2>${t}</h2><span class="sub">${sub}</span></div>`;
    const trends = A.S.map(s => ({ s, p: att.filter(a => a.sub === s.id).map(a => ({ v: Math.round(a.score / a.max * 100), t: A.fmtDate(A.ymd(new Date(a.at))) + ', P' + (A.PAPER[a.paper]?.p || '') + ' ' + (a.series || '') + ', ' + Math.round(a.score / a.max * 100) + '%' })) })).filter(x => x.p.length).sort((a, b) => (b.p.length > 1) - (a.p.length > 1));
    const move = p => { const n = p.length, d = n > 1 ? p[n - 1].v - p[n - 2].v : 0; return n === 1 ? 'in your only paper so far' : `in your latest paper, ${d ? Math.abs(d) + (Math.abs(d) === 1 ? ' point ' : ' points ') + (d > 0 ? 'up on' : 'down on') : 'the same as'} the one before`; };
    return `<article class="tile week pale"><div class="lead"><div class="num">${+(week / 60).toFixed(1)}<small>${week === 60 ? 'hour' : 'hours'}</small></div><p>${say}</p></div>${sess.length ? cols + split : ''}</article>
    ${sh('Today', esc(A.fmtDate(td, { weekday: 'long', day: 'numeric', month: 'long' })))}${goals}
    ${A.lockStats?.() || ''}
    ${sh('So far', sess.length ? hm(total) + ' studied in total' : 'Everything you’ve logged')}
    <div class="tile nums">
      <div><b class="countup" data-to="${streak}">${streak}</b><span>${streak === 1 ? 'day' : 'days'} in a row</span></div>
      <div><b>${att.length}</b><span>${att.length === 1 ? 'paper' : 'papers'} sat${att.length ? ', ' + avg + '% average' : ''}</span></div>
      <div><b>${cleared}</b><span>of ${allM.length} ${allM.length === 1 ? 'mistake' : 'mistakes'} cleared</span></div>
      <div><b>${cardsLearnt}</b><span>${cardsLearnt === 1 ? 'card' : 'cards'} learnt</span></div>
    </div>
    <div class="tile activity"><div class="th"><h3>Activity</h3><span class="sub"><span class="yr">Last 12 months</span><span class="mo">Last 20 weeks</span></span></div><div class="dots wide">${dots}</div></div>
    ${sh('Grades', 'From your papers, on Cambridge’s March 2026 boundaries')}
    <div class="gradegrid">${A.S.map(s => { const e = A.estimate(s.id), np = A.nextPaper(s.id), c = A.ragCounts(s.id), n = s.topics.length;
      return `<a class="tile gcard" href="#insights/grades-${s.id}" style="--c:${s.color}"><b><i class="dot"></i>${esc(s.name)}</b><div class="gl ${e.g ? '' : 'none'}">${e.g || 'No papers yet'}</div>
        <span class="sub">${Math.round(e.rd * 100)}% ready${e.g ? ', ' + Math.round(e.total) + ' of ' + e.max + ' marks' : ''}</span>
        <span class="bar"><i style="width:${c.g / n * 100}%;background:var(--g)"></i><i style="width:${c.a / n * 100}%;background:var(--a)"></i><i style="width:${c.r / n * 100}%;background:var(--r)"></i></span>
        <span class="sub">${np ? 'Next: ' + esc(A.fmtDate(np.date)) + ', P' + esc(np.p) : 'All papers done'}</span></a>`; }).join('')}</div>
    <p class="note">Select a subject to see what each paper needs. Readiness comes from your topic ratings.</p>
    ${trends.length ? sh('Paper scores', 'Your marks as a percentage') + `<div class="trends">${trends.map(({ s, p }) => `<article class="tile" style="--c:${s.color}"><h3><i class="dot"></i>${esc(s.name)}</h3><div class="num">${p[p.length - 1].v}%</div><p class="sub">${move(p)}</p>${p.length > 1 ? lineChart(p, 'var(--blue)') : ''}</article>`).join('')}</div>` : ''}`;
  }
  $('#insights-root').addEventListener('click', e => {
    const t = e.target.closest('#in-tab [data-t]'); if (t) { ins.tab = t.dataset.t; A.render.insights(); return; }
    const h = e.target.closest('[data-hl]'); if (h) { A.syl.highlight = h.dataset.hl; }
  });

})();
