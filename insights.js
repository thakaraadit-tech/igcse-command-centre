/* Insights (heatmap and stats) and the exam-eve cram sheet. */
(() => {
  const { $, $$, esc } = A, st = A.state;
  const RC = { r: 'var(--r)', a: 'var(--a)', g: 'var(--g)', '': 'transparent' };
  const RN = { r: 'Red', a: 'Amber', g: 'Green', '': 'Unrated' };
  const sum = (xs, f) => xs.reduce((a, x) => a + f(x), 0);

  /* ---------- insights ---------- */
  const ins = { tab: 'stats' };
  const hm = m => (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : Math.round(m) + ' min');
  A.render.insights = arg => {
    if (arg === 'stats' || arg === 'heat') ins.tab = arg;
    $('#insights-root').innerHTML = `<div class="phead"><div><h1>Stats</h1><p class="sub">Where you stand across all eight subjects, from your ratings, mistakes, papers and study time.</p></div>
      <div class="seg" id="in-tab"><button data-t="stats" class="${ins.tab === 'stats' ? 'on' : ''}">Overview</button><button data-t="heat" class="${ins.tab === 'heat' ? 'on' : ''}">Heatmap</button></div></div>
      <div id="in-body">${ins.tab === 'heat' ? heat() : stats()}</div>`;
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
    const items = A.planFor(td), done = (st.plans[td]?.done || []).length;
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
    return `<article class="tile week"><div class="lead"><div class="num">${+(week / 60).toFixed(1)}<small>${week === 60 ? 'hour' : 'hours'}</small></div><p>${say}</p></div>${sess.length ? cols + split : ''}</article>
    ${sh('Today', esc(A.fmtDate(td, { weekday: 'long', day: 'numeric', month: 'long' })))}${goals}
    ${sh('So far', sess.length ? hm(total) + ' studied in total' : 'Everything you’ve logged')}
    <div class="tile nums">
      <div><b class="countup" data-to="${streak}">${streak}</b><span>${streak === 1 ? 'day' : 'days'} in a row</span></div>
      <div><b>${att.length}</b><span>${att.length === 1 ? 'paper' : 'papers'} sat${att.length ? ', ' + avg + '% average' : ''}</span></div>
      <div><b>${cleared}</b><span>of ${allM.length} ${allM.length === 1 ? 'mistake' : 'mistakes'} cleared</span></div>
      <div><b>${cardsLearnt}</b><span>${cardsLearnt === 1 ? 'card' : 'cards'} learnt</span></div>
    </div>
    <div class="tile activity"><div class="th"><h3>Activity</h3><span class="sub"><span class="yr">Last 12 months</span><span class="mo">Last 20 weeks</span></span></div><div class="dots wide">${dots}</div></div>
    ${sh('Grades', 'From your last four papers. Readiness comes from your topic ratings.')}
    <div class="gradegrid">${A.S.map(s => { const e = A.estimate(s.id), np = A.nextPaper(s.id), c = A.ragCounts(s.id), n = s.topics.length;
      return `<a class="tile gcard" href="#syllabus/${s.id}" style="--c:${s.color}"><b><i class="dot"></i>${esc(s.name)}</b><div class="gl ${e.pct === null ? 'none' : ''}">${e.pct !== null ? A.gradeFor(e.pct) : 'No papers yet'}</div>
        <span class="sub">${Math.round(e.rd * 100)}% ready${e.pct !== null ? ', papers ' + e.pct + '%' : ''}</span>
        <span class="bar"><i style="width:${c.g / n * 100}%;background:var(--g)"></i><i style="width:${c.a / n * 100}%;background:var(--a)"></i><i style="width:${c.r / n * 100}%;background:var(--r)"></i></span>
        <span class="sub">${np ? 'Next: ' + esc(A.fmtDate(np.date)) + ', P' + esc(np.p) : 'All papers done'}</span></a>`; }).join('')}</div>
    <p class="note">Estimates use fixed cut-offs (A* 80%, A 68%, B 56%, C 45%). Real boundaries move every series, so treat this as a rough guide and compare with <a href="https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-upper-secondary/cambridge-igcse/grade-threshold-tables/" target="_blank" rel="noopener">Cambridge’s grade threshold tables</a>.</p>
    ${trends.length ? sh('Paper scores', 'Your marks as a percentage') + `<div class="trends">${trends.map(({ s, p }) => `<article class="tile" style="--c:${s.color}"><h3><i class="dot"></i>${esc(s.name)}</h3><div class="num">${p[p.length - 1].v}%</div><p class="sub">${move(p)}</p>${p.length > 1 ? lineChart(p, 'var(--blue)') : ''}</article>`).join('')}</div>` : ''}`;
  }
  $('#insights-root').addEventListener('click', e => {
    const t = e.target.closest('#in-tab [data-t]'); if (t) { ins.tab = t.dataset.t; A.render.insights(); return; }
    const h = e.target.closest('[data-hl]'); if (h) { A.syl.highlight = h.dataset.hl; }
  });

  /* ---------- exam eve: a one-page cram sheet with only what that paper tests ---------- */
  const KIT = {
    ict: 'The school provides the computer and files. Bring black pens and your Statement of Entry.',
    imath: 'Black pen, pencil, eraser, ruler, protractor, compasses. Calculator for Papers 4 and 6 only.',
    amath: 'Black pen, pencil, ruler, protractor, compasses. No calculator in Paper 1; calculator in Paper 2.',
    phys: 'Black pen, pencil, ruler (30 cm), protractor, calculator.',
    chem: 'Black pen, pencil, ruler, calculator. The Periodic Table is printed in the paper.',
    fle: 'Black pens (and a spare). No dictionaries.',
    lit: 'Black pens. Paper 3 is open text: a clean copy of the play with no notes in it.',
    spa: 'Black pens. No dictionaries.'
  };
  const TIPS = {
    ict: ['Save often, with the exact file names the paper asks for.', 'Print or screenshot evidence exactly where the paper says.'],
    imath: ['Show every step: method marks add up.', 'Give answers to 3 significant figures unless told otherwise.'],
    amath: ['Write exact answers (surds, π) when the question says exact.', 'Check the angle mode: radians or degrees.'],
    phys: ['Write the equation, substitute, then give the unit.', 'In MCQ, never leave a blank.'],
    chem: ['State symbols in equations when asked.', 'Use the mark allocation to judge how many points to make.'],
    fle: ['Spend the first minutes planning; it saves time later.', 'In directed writing, use and evaluate ideas from both texts.'],
    lit: ['Answer the exact question in every paragraph.', 'Short quotations, then analyse the words.'],
    spa: ['Cover every bullet point in the writing task.', 'Use past, present and future in longer answers.']
  };
  A.render.cram = arg => {
    const key = A.PAPER[arg] ? arg : (A.PAPERS.find(p => p.date >= A.today()) || A.PAPERS[A.PAPERS.length - 1]).key;
    const p = A.PAPER[key], s = A.SUB[p.sub], dl = A.daysBetween(A.today(), p.date);
    const sc = A.scope(key), RO = { r: 0, '': 1, a: 2 }, ts = A.paperTopics[key].map(id => A.TOPIC[id]);
    const weak = ts.filter(t => A.rating(t.id) !== 'g').map((t, i) => [t, i]).sort((a, b) => RO[A.rating(a[0].id)] - RO[A.rating(b[0].id)] || a[1] - b[1]).map(x => x[0]);
    const allMs = A.paperMistakes(key), tips = sc.tips || TIPS[p.sub], kit = sc.kit || KIT[p.sub];
    /* keep it to one printed page: count the lines each part takes, then stop adding */
    const ln = (t, w) => String(t || '').split('\n').reduce((a, x) => a + Math.max(1, Math.ceil(x.length / w)), 0);
    let room = 150 - tips.reduce((a, t) => a + ln(t, 46), 0) - ln(kit, 46) - ln(sc.note, 46) - (s.alert ? 8 : 0);
    const take = (list, cost, max, keep) => { const got = []; for (const x of list) { const c = cost(x); if (got.length >= max || room - c < keep) break; room -= c; got.push(x); } return got; };
    const topics = take(weak, t => ln(t.name + ' ' + t.group, 40) + 0.4, 24, 60);
    const ms = take(allMs, m => ln(m.q.slice(0, 140) + ' -1', 42) + ln((m.fix || 'No fix written yet').slice(0, 220), 46) + 1.4, 8, 25);
    const pool = A.paperCards(key), cards = take(pool, c => ln(c.f, 42) + ln(c.b, 46) + 0.6, 20, 0);
    const sameDay = A.PAPERS.filter(x => x.date === p.date && x.key !== key);
    $('#cram-root').innerHTML = `<div class="noprint toolbar"><select id="cr-paper" aria-label="Paper">${A.PAPERS.map(x => `<option value="${x.key}" ${x.key === key ? 'selected' : ''}>${esc(A.fmtDate(x.date) + ', ' + A.SUB[x.sub].name + ' P' + x.p + ' ' + x.name)}</option>`).join('')}</select><button class="primary" id="cr-print">Print this sheet</button>${pool.length ? '<button id="cr-cards">Review these cards</button>' : ''}${allMs.length ? '<button id="cr-redo">Redo these mistakes</button>' : ''}</div>
      <div class="cram" style="--c:${s.color}">
        <div class="cram-h"><div><div class="sub">${esc(s.full)} ${esc(s.code)}</div><h1>Paper ${esc(p.p)}: ${esc(p.name.replace(/^Paper \d /, ''))}</h1></div>
          <div class="kv"><span><b>${esc(A.fmtDate(p.date))}</b>${p.s ? ' ' + esc(p.s) : ''}</span><span><b>${p.dur}</b> min</span><span><b>${p.marks}</b> marks</span><span>${dl > 0 ? `<b>${dl}</b> ${dl === 1 ? 'day' : 'days'} to go` : dl === 0 ? '<b>Today</b>' : 'Done'}</span><span>≈ <b>${(p.dur / p.marks).toFixed(1)}</b> min per mark</span></div></div>
        ${sameDay.length ? `<p class="alert">Same day: ${sameDay.map(x => esc(A.SUB[x.sub].name + ' P' + x.p + (x.s ? ' (' + x.s + ')' : ''))).join(', ')}.</p>` : ''}
        ${s.alert ? `<p class="alert">${esc(s.alert)}</p>` : ''}
        <div class="cram-grid">
          <section><h2>Topics to look over (${weak.length})</h2>${sc.note ? `<p class="sub">${esc(sc.note)}</p>` : ''}${weak.length ? `<ul class="clist">${topics.map(t => `<li><i style="background:${RC[A.rating(t.id)]}"></i><div>${esc(t.name)} <span class="sub">${esc(t.group.replace(/^[\d-]+\s*/, ''))}</span></div></li>`).join('')}${weak.length > topics.length ? `<li class="sub">and ${weak.length - topics.length} more</li>` : ''}</ul>` : '<p class="sub">Every topic in this paper is green. Rest well.</p>'}</section>
          <section><h2>Remember</h2><ul class="clist plain">${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>
          <section><h2>Bring</h2><p>${esc(kit)}</p></section>
          <section><h2>Open mistakes (${allMs.length})</h2>${ms.length ? ms.map(m => `<div class="cm"><div><b>${esc(m.q.slice(0, 140))}</b>${m.marks ? ` <span class="sub">−${m.marks}</span>` : ''}</div><div class="sub">${esc((m.fix || 'No fix written yet').slice(0, 220))}</div></div>`).join('') + (allMs.length > ms.length ? `<p class="sub">and ${allMs.length - ms.length} more</p>` : '') : '<p class="sub">None open for this paper.</p>'}</section>
          ${cards.length ? `<section><h2>Cards to look at</h2><ul class="clist plain">${cards.map(c => `<li><b>${esc(c.f)}</b><br><span class="sub">${esc(c.b)}</span></li>`).join('')}</ul></section>` : ''}
        </div>
        <div class="cram-foot"><b>Tonight:</b> no new topics. Read this sheet once, pack your bag, set two alarms and sleep 8 hours. <b>Tomorrow:</b> breakfast, water, arrive early, read every question twice.</div>
      </div>`;
  };
  $('#cram-root').addEventListener('change', e => { if (e.target.id === 'cr-paper') A.go('cram', e.target.value); });
  $('#cram-root').addEventListener('click', e => {
    const key = $('#cr-paper')?.value;
    if (e.target.id === 'cr-print') print();
    if (e.target.id === 'cr-cards') A.reviewCards('', true, A.paperCards(key));
    if (e.target.id === 'cr-redo') A.redoMistakes('', '', A.paperMistakes(key));
  });
})();
