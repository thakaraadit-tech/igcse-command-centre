/* Stats: where you stand. Eight dials lead, then study time, the lock plan and everything logged. */
(() => {
  const { $, esc } = A, st = A.state;
  const RN = { r: 'Red', a: 'Amber', g: 'Green', '': 'Unrated' }, sum = (xs, f) => xs.reduce((a, x) => a + f(x), 0), ins = { tab: 'stats' };
  const SHORT = { ict: 'ICT', imath: 'Maths', phys: 'Phys', chem: 'Chem', fle: 'Eng', lit: 'Lit', spa: 'Spa', amath: 'Add' }, LONG = { day: 'numeric', month: 'long' };
  const hm = m => m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min';
  const head = (t, sub) => `<div class="ip-h"><h2>${t}</h2>${sub ? `<span class="sub">${sub}</span>` : ''}</div>`;
  /* a scale that ends on a round figure, in at most four steps, and its labels */
  const nice = (top, steps = [.5, 1, 2, 5, 10, 20, 50]) => { const by = steps.find(x => top / x <= 4) || 100; return { by, max: Math.max(by, Math.ceil(top / by - 1e-9) * by) }; };
  const axis = ({ by, max }, f) => `<div class="ax" aria-hidden="true">${[...Array(Math.round(max / by) + 1).keys()].map(i => `<span style="bottom:${+(i * by / max * 100).toFixed(2)}%">${f(+(i * by).toFixed(1))}</span>`).join('')}</div>`;

  A.render.insights = arg => {
    const [t0, s0] = String(arg || '').split('-'); if (t0 === 'stats' || t0 === 'grades') ins.tab = t0; if (/^heat/.test(t0)) ins.tab = 'heat';
    const body = ins.tab === 'heat' ? heat() : ins.tab === 'grades' ? A.gradesTab(s0) : stats(), tab = (t, l) => `<button data-t="${t}" class="${ins.tab === t ? 'on' : ''}" aria-pressed="${ins.tab === t}">${l}</button>`;
    if (ins.tab !== 'grades') A.hue('');
    $('#insights-root').innerHTML = `<div class="phead"><div><h1>Stats</h1><p class="sub">Where you stand across all eight subjects, from your ratings, mistakes, papers and study time.</p></div>
      <div class="seg" id="in-tab">${tab('stats', 'Overview')}${tab('grades', 'Grades')}${tab('heat', 'Heatmap')}</div></div>
      <div id="in-body">${body}</div>`;
    A.countUp?.('#insights-root');
  };

  /* ---------- the panel: one sunk dial for each subject ----------
     0 to 100 over three quarters of a turn, a band for how its topics are rated, and the hand at the % ready */
  const G = p => -.375 + .75 * p;
  const gauge = (p, parts) => {
    const { P, arc, nums, cap } = A.dial; let fine = '', big = '', at = 0;
    for (let i = 0; i <= 50; i++) { const b = i % 5 === 0, d = `M${P(94, G(i / 50))}L${P(b ? 81 : 87.5, G(i / 50))}`; b ? big += d : fine += d; }
    const band = parts.map(([n, c]) => { const a = at, z = at += n; return n > 0 ? `<path d="${arc(72, G(a) + .0025, G(z) - .0025)}" fill="none" stroke="${c}" stroke-width="4.6"/>` : ''; }).join('');
    return `<svg viewBox="-100 -100 200 200"><path d="${fine}" stroke="currentColor" stroke-width="1.2" opacity=".5"/><path d="${big}" stroke="currentColor" stroke-width="2.6"/>${band}${nums([[G(0), 0], [G(.5), 50], [G(1), 100]], 50, 18.5)}<text y="74" text-anchor="middle" font-size="18.5" fill="currentColor">% ready</text><g data-sw="${(G(0) * 360).toFixed(1)} ${(G(p) * 360).toFixed(1)}" style="transform:rotate(${(G(p) * 360).toFixed(2)}deg)"><path class="wsh" d="M3 20L-2 0L4 -78L11 4Z"/><path fill="var(--hand-1)" d="M0 19L-5 0L0 -85Z"/><path fill="var(--hand-2)" d="M0 19L5 0L0 -85Z"/></g>${cap(0, 0, 8)}</svg>`;
  };
  const panel = () => `<div class="gradegrid">${A.S.map(s => {
    const e = A.estimate(s.id), np = A.nextPaper(s.id), c = A.ragCounts(s.id), n = s.topics.length, pc = Math.round(e.rd * 100);
    return `<a class="ip su-${s.id}" href="#insights/grades-${s.id}" data-tip="${esc(s.name)}, ${n} topics|${c.g} green, ${c.a} amber, ${c.r} red, ${c.none} unrated"><span class="wsub ip-d" aria-hidden="true">${gauge(e.rd, [[c.g / n, 'var(--g)'], [c.a / n, 'var(--a)'], [c.r / n, 'var(--r)'], [c.none / n, 'var(--track)']])}</span>
      <span class="ip-t"><b>${esc(s.name)}</b><span class="ip-n">${pc}<small>%</small></span><span class="vh">ready</span><span class="ip-g">${e.g ? `Grade ${e.g}, ${Math.round(e.total)} of ${e.max}` : 'No papers yet'}</span><span class="ip-p">${np ? 'Next: ' + esc(A.fmtDate(np.date, { day: 'numeric', month: 'short' })) + ', P' + esc(np.p) : 'All papers done'}</span></span></a>`;
  }).join('')}</div><p class="note">Select a subject to see what each paper needs. Readiness comes from your topic ratings, grades from your papers on Cambridge’s March 2026 boundaries.</p>`;

  /* scores for one subject, oldest to newest */
  const scores = (p, color) => { const n = p.length, x = i => n === 1 ? 50 : +(i / (n - 1) * 100).toFixed(2);
    return `<div class="sc" role="img" aria-label="Scores: ${esc(p.map(q => q.v + '%').join(', '))}">${axis({ by: 50, max: 100 }, v => v + '%')}<div class="sc-p" style="--c:${color}">${n > 1 ? `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" points="${p.map((q, i) => x(i) + ',' + (100 - q.v)).join(' ')}"/></svg>` : ''}${p.map((q, i) => `<i class="${i === n - 1 ? 'last' : ''}" style="left:${x(i)}%;bottom:${q.v}%" data-tip="${q.v}%|${esc(q.t)}"></i>`).join('')}</div><div class="sc-x${n === 1 ? ' one' : ''}"><span>${esc(p[0].d)}</span>${n > 1 && p[0].d !== p[n - 1].d ? `<span>${esc(p[n - 1].d)}</span>` : ''}</div></div>`; };

  function stats() {
    const sess = Object.values(st.sessions), att = Object.values(st.attempts).filter(a => a.max > 0).sort((a, b) => a.at - b.at);
    const td = A.today(), days = [...Array(14)].map((_, i) => A.addDays(td, i - 13));
    const total = sum(sess, s => s.mins), week = sum(sess.filter(s => s.day > A.addDays(td, -7)), s => s.mins), today = sum(sess.filter(s => s.day === td), s => s.mins);
    const items = A.planFor(td), done = items.filter(i => (st.plans[td]?.done || []).includes(i.k)).length;
    const revToday = Object.values(st.cards).filter(c => c.last && A.ymd(new Date(c.last)) === td).length, goalCards = Math.max(10, Math.min(40, A.setting('newPerDay', 20)));
    const goalMin = Math.max(60, (A.daySlots ? A.daySlots(td) : 3) * 45);
    /* today's three goals, each on its own rule */
    const R = [[today / goalMin, 'Study', hm(today) + ' of ' + hm(goalMin)], [items.length ? done / items.length : 0, 'Plan', items.length ? done + ' of ' + items.length + ' blocks' : 'Rest day'], [revToday / goalCards, 'Cards', revToday + ' of ' + goalCards + ' reviewed']];
    const goals = `<ul class="g3">${R.map(([p, l, d]) => `<li><b>${Math.round(Math.min(9.99, p) * 100)}%</b><div><span>${l}</span><small>${esc(d)}</small></div><p class="g3-r" aria-hidden="true"><i style="width:${Math.min(1, p) * 100}%"></i></p></li>`).join('')}</ul>`;
    /* the last 14 days, each a column stacked by subject */
    const perDay = days.map(d => ({ d, by: A.S.map(s => ({ s, m: sum(sess.filter(x => x.day === d && x.sub === s.id), x => x.mins) })).filter(b => b.m) }));
    const sc = nice(Math.max(1, ...perDay.map(p => sum(p.by, b => b.m) / 60)));
    const cols = `<div class="hr" style="--n:${sc.max / sc.by}">${axis(sc, v => v ? v + ' h' : '0')}<div class="hr-c">${perDay.map(p => { const t = sum(p.by, b => b.m); return `<div class="hr-d${p.d === td ? ' now' : ''}" data-tip="${esc(A.fmtDate(p.d))}|${t ? hm(t) + ': ' + esc(p.by.map(b => b.s.name + ' ' + b.m + ' min').join(', ')) : 'Nothing logged'}"><span>${p.by.map(b => `<i style="height:${+(b.m / 60 / sc.max * 100).toFixed(2)}%;background:${b.s.color}"></i>`).join('')}</span><b>${A.parseD(p.d).getDate()}</b><small>${p.d === td ? 'Today' : esc(A.fmtDate(p.d, { weekday: 'short' }))}</small></div>`; }).join('')}</div></div>`;
    const prev = sum(sess.filter(s => s.day > A.addDays(td, -14) && s.day <= A.addDays(td, -7)), s => s.mins), diff = week - prev;
    const say = !sess.length ? 'Use the focus timer, or log time by hand, and your study time shows here.' : !prev ? 'studied in the last 7 days.' : `studied in the last 7 days. That’s ${diff ? hm(Math.abs(diff)).replace(/ /g, '\u00a0') + (diff > 0 ? ' more' : ' less') + ' than' : 'the same as'} the 7 days before.`;
    const bySub = A.S.map(s => ({ s, m: sum(perDay, p => sum(p.by.filter(b => b.s === s), b => b.m)) })).filter(b => b.m).sort((a, b) => b.m - a.m);
    const split = bySub.length ? `<div class="split"><p class="sub">By subject, last 14 days</p><ul>${bySub.map(b => `<li><i style="background:${b.s.color}"></i>${esc(b.s.name)}<span>${hm(b.m)}</span></li>`).join('')}</ul></div>` : '';
    /* a year of days: the mark for a day grows with the time studied */
    const weeks = 52, wd = A.parseD(td).getDay(), start = A.addDays(td, -(weeks - 1) * 7 - wd), mins = {}; sess.forEach(s => mins[s.day] = (mins[s.day] || 0) + s.mins);
    const dots = [...Array((weeks - 1) * 7 + wd + 1)].map((_, i) => { const d = A.addDays(start, i), m = mins[d] || 0, lv = m >= 120 ? 4 : m >= 60 ? 3 : m >= 20 ? 2 : m || st.days[d] ? 1 : 0; return `<i class="l${lv}${d === td ? ' now' : ''}" data-tip="${esc(A.fmtDate(d))}|${m ? hm(m) : st.days[d] ? 'Active' : 'Nothing logged'}"></i>`; }).join('');
    const months = [...Array(weeks).keys()].map(w => [w, A.addDays(start, w * 7)]).filter(([w, d]) => w && d.slice(0, 7) !== A.addDays(d, -7).slice(0, 7)).map(([w, d]) => `<span style="left:${+(w / weeks * 100).toFixed(3)}%">${esc(A.fmtDate(d, { month: 'short' }))}</span>`).join('');
    const allM = Object.values(st.mistakes), cleared = allM.filter(m => m.cleared).length;
    const cardsLearnt = Object.values(st.cards).filter(c => c.reps >= 2).length;
    const avg = att.length ? Math.round(sum(att, a => a.score / a.max) / att.length * 100) : 0, streak = A.streak();
    const trends = A.S.map(s => ({ s, p: att.filter(a => a.sub === s.id).map(a => ({ v: Math.round(a.score / a.max * 100), d: A.fmtDate(A.ymd(new Date(a.at)), { day: 'numeric', month: 'short' }), t: A.fmtDate(A.ymd(new Date(a.at))) + ', P' + (A.PAPER[a.paper]?.p || '') + ' ' + (a.series || '') })) })).filter(x => x.p.length).sort((a, b) => (b.p.length > 1) - (a.p.length > 1));
    const move = p => { const n = p.length, d = n > 1 ? p[n - 1].v - p[n - 2].v : 0; return n === 1 ? 'in your only paper so far' : `in your latest paper, ${d ? Math.abs(d) + (Math.abs(d) === 1 ? ' point ' : ' points ') + (d > 0 ? 'up on' : 'down on') : 'the same as'} the one before`; };
    return `${panel()}
    <section class="week"><div class="wk-l"><p class="wk-n">${+(week / 60).toFixed(1)}<small>${week === 60 ? 'hour' : 'hours'}</small></p><p class="wk-s">${say}</p>${split}</div>${cols}</section>
    <section>${head('Today', esc(A.fmtDate(td, { weekday: 'long', ...LONG })))}${goals}</section>
    ${A.lockStats?.() || ''}
    <section>${head('So far', sess.length ? hm(total) + ' studied in total' : 'Everything you’ve logged')}
      <div class="n4">
        <div><b class="countup" data-to="${streak}">${streak}</b><span>${streak === 1 ? 'day' : 'days'} in a row</span></div>
        <div><b>${att.length}</b><span>${att.length === 1 ? 'paper' : 'papers'} sat${att.length ? ', ' + avg + '% average' : ''}</span></div>
        <div><b>${cleared}</b><span>of ${allM.length} ${allM.length === 1 ? 'mistake' : 'mistakes'} cleared</span></div>
        <div><b>${cardsLearnt}</b><span>${cardsLearnt === 1 ? 'card' : 'cards'} learnt</span></div>
      </div>
      <div class="activity"><div class="yr-h"><h3>Activity</h3><span class="sub"><span class="ya">Last 12 months</span><span class="yb">Last 20 weeks</span></span><span class="yr-k" aria-hidden="true">Nothing logged<i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i>2 hours or more</span></div>
        <div class="yr"><div class="yr-w" aria-hidden="true"><span>Mon</span><span>Wed</span><span>Fri</span></div><div class="yr-m" aria-hidden="true">${months}</div><div class="yr-g">${dots}</div></div></div></section>
    ${trends.length ? `<section>${head('Paper scores', 'Your marks as a percentage')}<div class="scs">${trends.map(({ s, p }) => `<article><h3>${esc(s.name)}</h3><p class="sc-n">${p[p.length - 1].v}<small>%</small></p><p class="sub">${move(p)}</p>${scores(p, s.color)}</article>`).join('')}</div></section>` : ''}`;
  }

  /* ---------- every topic by rating, a row for each subject and a gap between chapters ---------- */
  function heat() {
    const om = {}; A.openMistakes().forEach(m => { if (A.TOPIC[m.topic]) { om[m.topic] = om[m.topic] || { n: 0, marks: 0 }; om[m.topic].n++; om[m.topic].marks += m.marks || 0; } });
    const all = A.S.flatMap(s => s.topics), rc = { r: 0, a: 0, g: 0, '': 0 }; all.forEach(t => rc[A.rating(t.id)]++);
    const lost = Object.entries(om).sort((a, b) => b[1].marks - a[1].marks || b[1].n - a[1].n).slice(0, 8);
    const causes = {}; A.openMistakes().forEach(m => { const c = m.cause || 'Not sure'; causes[c] = (causes[c] || 0) + 1; });
    const maxC = Math.max(1, ...Object.values(causes)), maxL = Math.max(1, ...lost.map(([, v]) => v.marks || v.n));
    const cell = (s, t) => `<a href="#syllabus/${s.id}" data-hl="${t.id}" class="hc ${A.rating(t.id) || 'u'}${om[t.id] ? ' m' : ''}" data-tip="${esc(t.name)}|${esc(t.group.replace(/^[\d-]+\s*/, ''))}, ${RN[A.rating(t.id)].toLowerCase()}${om[t.id] ? ', ' + om[t.id].n + ' open ' + (om[t.id].n === 1 ? 'mistake' : 'mistakes') : ''}" aria-label="${esc(t.name + ', ' + RN[A.rating(t.id)])}"></a>`;
    return `<div class="ht"><div class="ht-k"><span><i class="hc g"></i>Green ${rc.g}</span><span><i class="hc a"></i>Amber ${rc.a}</span><span><i class="hc r"></i>Red ${rc.r}</span><span><i class="hc u"></i>Unrated ${rc['']}</span><span><i class="hc u m"></i>Has open mistakes</span></div>
      ${A.S.map(s => {
        const nm = s.topics.filter(t => om[t.id]).length, g = []; s.topics.forEach(t => { if (g.at(-1)?.[0].group !== t.group) g.push([]); g.at(-1).push(t); });
        return `<div class="ht-r su-${s.id}"><a class="ht-n" href="#syllabus/${s.id}"><b>${esc(s.name)}</b><span class="sub">${Math.round(A.readiness(s.id) * 100)}% ready${nm ? ', ' + nm + ' with mistakes' : ''}</span></a><div class="ht-c">${g.map(ts => `<div>${ts.map(t => cell(s, t)).join('')}</div>`).join('')}</div></div>`;
      }).join('')}
      <p class="note">Each square is one syllabus topic. Select one to open it in the syllabus.</p></div>
      <div class="hbs"><section><h2>Topics costing you the most marks</h2>${lost.length ? lost.map(([tid, v]) => `<a class="hbx" href="#syllabus/${A.TOPIC[tid].sub}" data-hl="${tid}"><span>${esc(A.TOPIC[tid].name)}</span><b>${v.marks ? v.marks + (v.marks === 1 ? ' mark' : ' marks') : v.n + ' open'}</b><i style="width:${(v.marks || v.n) / maxL * 100}%;background:${A.SUB[A.TOPIC[tid].sub].color}"></i></a>`).join('') : '<p class="sub">Log mistakes with a topic and marks lost to see this.</p>'}</section>
        <section><h2>Why marks are going</h2>${Object.keys(causes).length ? Object.entries(causes).sort((a, b) => b[1] - a[1]).map(([c, n]) => `<div class="hbx"><span>${esc(c)}</span><b>${n}</b><i style="width:${n / maxC * 100}%"></i></div>`).join('') : '<p class="sub">No open mistakes yet.</p>'}</section></div>`;
  }

  $('#insights-root').addEventListener('click', e => {
    const t = e.target.closest('#in-tab [data-t]'); if (t) { ins.tab = t.dataset.t; A.render.insights(); $(`#in-tab [data-t="${ins.tab}"]`)?.focus({ preventScroll: true }); return; }
    const h = e.target.closest('[data-hl]'); if (h) { A.syl.highlight = h.dataset.hl; }
  });

  /* ---------- Stats: chapters locked and free throws by week ---------- */
  A.lockStats = () => {
    const L = A.lock; if (!L) return '';
    const B = L.plan.basketball, d = A.lockNow().d, on = !B.endsAfter || d <= B.endsAfter, chs = L.chapters, n = chs.filter(A.lockDone).length, hd = L.hoops.filter(A.lockDone).length;
    const logs = Object.values(st.hoops).filter(h => h.taken > 0), mon = x => A.addDays(x, -((A.parseD(x).getDay() + 6) % 7)), wk = [];
    for (let w = mon(L.first); w <= (B.endsAfter || L.last); w = A.addDays(w, 7)) { const x = logs.filter(h => mon(h.day) === w), made = sum(x, h => h.made), taken = sum(x, h => h.taken); wk.push({ w, made, taken, p: taken ? Math.round(made / taken * 100) : null, s: x.length ? Math.max(...x.map(h => h.streak || 0)) : null }); }
    const [a, b] = B.targets.freeThrows.split('/'), goal = Math.round(a / b * 100), sGoal = B.streakLadder.find(x => /free throws/i.test(x.drill))?.goal || 7;
    const all = [sum(logs, h => h.made), sum(logs, h => h.taken)], best = Math.max(0, ...logs.map(h => h.streak || 0));
    /* the plan as one rule: a mark for each chapter in order, tall and bright once it is locked */
    const at = chs.findIndex(x => x.day >= d), runs = []; chs.forEach((x, i) => { if (runs.at(-1)?.sub === x.sub) runs.at(-1).n++; else runs.push({ sub: x.sub, n: 1, i }); });
    const rule = `<div class="lr" style="--n:${chs.length}">${at < 0 ? '' : `<span class="lr-at${at > chs.length * .88 ? ' end' : ''}" style="--i:${at}">Today</span>`}<div class="lr-t" role="img" aria-label="${n} of ${chs.length} chapters locked">${chs.map(x => { const lk = A.lockDone(x); return `<i class="su-${x.sub}${lk ? ' on' : ''}" data-tip="${esc(x.title)}|${esc(A.SUB[x.sub].name)}, ${lk ? 'locked' : esc(A.fmtDate(x.day))}"></i>`; }).join('')}</div>
      <div class="lr-n" aria-hidden="true">${runs.map(r => `<span class="su-${r.sub}" style="grid-column:${r.i + 1}/span ${r.n}">${r.n < 6 ? SHORT[r.sub] : esc(A.SUB[r.sub].name)}</span>`).join('')}</div></div>`;
    const chart = (title, key, sc, target, unit) => `<article class="wkx"><h3>${title}</h3><div class="wkb" style="--n:${sc.max / sc.by}">${axis(sc, v => v + unit)}
      <div class="wkc" role="img" aria-label="${title} by week: ${wk.map(w => `${esc(A.fmtDate(w.w, LONG))} ${w[key] === null ? 'none' : w[key] + unit}`).join(', ')}. Target ${target}${unit}"><i class="goal" style="bottom:${+(target / sc.max * 100).toFixed(2)}%" data-l="Target ${target}${unit}"></i>${wk.map(w => w[key] === null ? '<span></span>' : `<span data-tip="Week of ${esc(A.fmtDate(w.w, LONG))}|${key === 'p' ? `${w.made} of ${w.taken} free throws` : `Best streak ${w.s}`}"><b>${w[key]}${unit}</b><i style="height:${+(w[key] / sc.max * 100).toFixed(2)}%"></i></span>`).join('')}${logs.length ? '' : '<p>Your weeks show here once you log free throws.</p>'}</div>
      <div class="wkl">${wk.map(w => `<span class="${mon(d) === w.w ? 'now' : ''}">${esc(A.fmtDate(w.w, { day: 'numeric', month: 'short' }))}</span>`).join('')}</div></div></article>`;
    return `<section>${head('Lock plan', `${esc(A.fmtDate(chs[0].day, LONG))} to ${esc(A.fmtDate(A.addDays(L.papersFrom, -1), LONG))}`)}${rule}
      <div class="n4 lock-n${on ? '' : ' solo'}"><div><b>${Math.round(n / chs.length * 100)}%</b><span>chapters locked, ${n} of ${chs.length}</span></div>${!on ? '</div>' : `<div><b>${hd}</b><span>of ${L.hoops.length} basketball sessions done</span></div><div><b>${all[1] ? Math.round(all[0] / all[1] * 100) + '%' : '–'}</b><span>${all[1] ? `free throws, ${all[0]} of ${all[1]}` : 'free throws, none logged yet'}</span></div><div><b>${best || '–'}</b><span>best streak</span></div></div>
      <div class="wk2">${chart('Free throws', 'p', { by: 25, max: 100 }, goal, '%')}${chart('Best streak', 's', nice(Math.max(10, sGoal, best), [5, 10, 20, 50]), sGoal, '')}</div>
      <p class="note">Targets are for ${esc(A.fmtDate(B.targetsBy, LONG))}. You started at ${esc(B.baseline.freeThrows)} free throws. Other targets: mid-range ${esc(B.targets.midRange)}, threes ${esc(B.targets.threes)}, left-hand finishes ${esc(B.targets.leftHandFinish)}.</p>`}</section>`;
  };
})();
