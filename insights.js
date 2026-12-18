/* Insights (heatmap and stats) and the exam-eve cram sheet. */
(() => {
  const { $, $$, esc } = A, st = A.state;
  const RC = { r: 'var(--r)', a: 'var(--a)', g: 'var(--g)', '': 'var(--line)' };
  const RN = { r: 'Red', a: 'Amber', g: 'Green', '': 'Unrated' };
  const sum = (xs, f) => xs.reduce((a, x) => a + f(x), 0);

  /* ---------- insights ---------- */
  const ins = { tab: 'heat' };
  A.render.insights = arg => {
    if (arg === 'stats' || arg === 'heat') ins.tab = arg;
    $('#insights-root').innerHTML = `<h1>Insights</h1><p class="sub">Where you stand across all eight subjects, built from your ratings, mistakes, papers and study time.</p>
      <div class="seg" id="in-tab" style="margin-top:14px"><button data-t="heat" class="${ins.tab === 'heat' ? 'on' : ''}">Heatmap</button><button data-t="stats" class="${ins.tab === 'stats' ? 'on' : ''}">Stats</button></div>
      <div id="in-body" style="margin-top:18px">${ins.tab === 'heat' ? heat() : stats()}</div>`;
  };
  function heat() {
    const om = {}; A.openMistakes().forEach(m => { if (m.topic) { om[m.topic] = om[m.topic] || { n: 0, marks: 0 }; om[m.topic].n++; om[m.topic].marks += m.marks || 0; } });
    const all = A.S.flatMap(s => s.topics), rc = { r: 0, a: 0, g: 0, '': 0 }; all.forEach(t => rc[A.rating(t.id)]++);
    const lost = Object.entries(om).sort((a, b) => b[1].marks - a[1].marks || b[1].n - a[1].n).slice(0, 10);
    const causes = {}; A.openMistakes().forEach(m => { const c = m.cause || 'Not sure'; causes[c] = (causes[c] || 0) + 1; });
    const maxC = Math.max(1, ...Object.values(causes));
    return `<div class="card"><div class="legend">${['g', 'a', 'r', ''].map(k => `<span><i style="background:${RC[k]}"></i>${RN[k]} ${rc[k]}</span>`).join('')}<span><i class="hm-m"></i>Has open mistakes</span></div>
      ${A.S.map(s => {
        const ts = s.topics, nm = ts.filter(t => om[t.id]).length;
        return `<div class="hm-row"><a class="hm-name" href="#syllabus/${s.id}" style="--c:${s.color}"><b>${esc(s.name)}</b><span class="sub">${Math.round(A.readiness(s.id) * 100)}% ready${nm ? ' · ' + nm + ' with mistakes' : ''}</span></a>
          <div class="hm">${ts.map(t => `<a href="#syllabus/${s.id}" data-hl="${t.id}" class="hm-c ${om[t.id] ? 'm' : ''}" style="background:${RC[A.rating(t.id)]}" title="${esc(t.group + ' › ' + t.name + ' · ' + RN[A.rating(t.id)] + (om[t.id] ? ' · ' + om[t.id].n + ' open mistakes' : ''))}" aria-label="${esc(t.name + ', ' + RN[A.rating(t.id)])}"></a>`).join('')}</div></div>`;
      }).join('')}
      <p class="note">Each square is one syllabus topic. Click one to open it in the syllabus tracker.</p></div>
      <div class="grid2" style="margin-top:24px">
        <div class="card"><h2>Topics costing you the most marks</h2>${lost.length ? `<table class="stack"><tbody>${lost.map(([tid, v]) => `<tr><td>${A.chip(A.TOPIC[tid].sub)}</td><td><a href="#syllabus/${A.TOPIC[tid].sub}" data-hl="${tid}">${esc(A.TOPIC[tid].name)}</a></td><td class="num">${v.n} open</td><td class="num">${v.marks} marks</td></tr>`).join('')}</tbody></table>` : '<p class="sub">Log mistakes with a topic and marks lost to see this.</p>'}</div>
        <div class="card"><h2>Why marks are going</h2>${Object.keys(causes).length ? `<div class="bars">${Object.entries(causes).sort((a, b) => b[1] - a[1]).map(([c, n]) => `<div class="row"><span>${esc(c)}</span><span class="track"><i style="width:${n / maxC * 100}%;background:var(--red)"></i></span><span class="pct">${n}</span></div>`).join('')}</div>` : '<p class="sub">No open mistakes yet.</p>'}</div>
      </div>`;
  }
  function svgLine(points, { w = 520, h = 150, max = 100, color = 'var(--red)' } = {}) {
    if (!points.length) return '';
    const pad = 24, xs = i => pad + (points.length === 1 ? (w - 2 * pad) / 2 : i * (w - 2 * pad) / (points.length - 1)), ys = v => h - pad - v / max * (h - 2 * pad);
    const grid = [0, 25, 50, 75, 100].map(v => `<line x1="${pad}" x2="${w - pad}" y1="${ys(v)}" y2="${ys(v)}" stroke="var(--line)" stroke-width="1"/><text x="2" y="${ys(v) + 4}" font-size="10" fill="var(--mute)">${v}</text>`).join('');
    return `<svg viewBox="0 0 ${w} ${h}" class="chart" role="img">${grid}<polyline fill="none" stroke="${color}" stroke-width="2.5" points="${points.map((p, i) => xs(i) + ',' + ys(p.v)).join(' ')}"/>${points.map((p, i) => `<circle cx="${xs(i)}" cy="${ys(p.v)}" r="4" fill="${color}"><title>${esc(p.t)}</title></circle>`).join('')}</svg>`;
  }
  function stats() {
    const sess = Object.values(st.sessions), att = Object.values(st.attempts).filter(a => a.max > 0).sort((a, b) => a.at - b.at);
    const td = A.today(), days = [...Array(14)].map((_, i) => A.addDays(td, i - 13));
    const perDay = days.map(d => ({ d, by: A.S.map(s => ({ s, m: sum(sess.filter(x => x.day === d && x.sub === s.id), x => x.mins) })) }));
    const maxDay = Math.max(60, ...perDay.map(p => sum(p.by, b => b.m)));
    const W = 560, H = 170, bw = (W - 40) / 14;
    const bars = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Minutes studied per day">${perDay.map((p, i) => { let y = H - 22; return p.by.filter(b => b.m).map(b => { const hh = b.m / maxDay * (H - 40); y -= hh; return `<rect x="${30 + i * bw + 3}" y="${y}" width="${bw - 6}" height="${hh}" fill="${b.s.color}" rx="2"><title>${esc(A.fmtDate(p.d) + ' · ' + b.s.name + ' ' + b.m + ' min')}</title></rect>`; }).join('') + `<text x="${30 + i * bw + bw / 2}" y="${H - 6}" font-size="10" text-anchor="middle" fill="var(--mute)">${+p.d.slice(8)}</text>`; }).join('')}<text x="0" y="14" font-size="10" fill="var(--mute)">${Math.round(maxDay / 60 * 10) / 10}h</text></svg>`;
    const total = sum(sess, s => s.mins), week = sum(sess.filter(s => s.day > A.addDays(td, -7)), s => s.mins);
    const cardsLearnt = Object.values(st.cards).filter(c => c.reps >= 2).length, reviewed = Object.values(st.cards).filter(c => c.last).length;
    const allM = Object.values(st.mistakes), cleared = allM.filter(m => m.cleared).length;
    const actWeeks = 12, start = A.addDays(td, -(actWeeks * 7 - 1));
    const cal = [...Array(actWeeks * 7)].map((_, i) => A.addDays(start, i)).map(d => { const m = sum(sess.filter(s => s.day === d), s => s.mins); return `<i title="${esc(A.fmtDate(d) + (m ? ' · ' + m + ' min' : st.days[d] ? ' · active' : ''))}" style="background:${m >= 120 ? 'var(--red)' : m >= 45 ? 'color-mix(in srgb, var(--red) 60%, transparent)' : m || st.days[d] ? 'color-mix(in srgb, var(--red) 25%, transparent)' : 'var(--line)'}"></i>`; }).join('');
    return `<div class="grid4">
        <div class="card stat"><div class="sub">Studied this week</div><div class="big">${(week / 60).toFixed(1)}h</div><div class="sub">${(total / 60).toFixed(1)}h in total</div></div>
        <div class="card stat"><div class="sub">Streak</div><div class="big">${A.streak()}</div><div class="sub">days in a row</div></div>
        <div class="card stat"><div class="sub">Papers sat</div><div class="big">${att.length}</div><div class="sub">${att.length ? Math.round(sum(att, a => a.score / a.max) / att.length * 100) + '% average' : 'none yet'}</div></div>
        <div class="card stat"><div class="sub">Mistakes fixed</div><div class="big">${cleared}</div><div class="sub">of ${allM.length} logged · ${cardsLearnt} of ${reviewed} cards learnt</div></div>
      </div>
      <div class="card" style="margin-top:24px"><h2>Last 14 days</h2>${sess.length ? bars : '<p class="sub">Use the focus timer or log time by hand to see this.</p>'}</div>
      <div class="card" style="margin-top:24px"><h2>Activity, last 12 weeks</h2><div class="cal">${cal}</div></div>
      <div class="card" style="margin-top:24px"><h2>Estimated grades</h2>
        <div class="scroll"><table class="stack"><thead><tr><th>Subject</th><th>Readiness</th><th>Recent papers</th><th>Estimate</th><th>Next paper</th></tr></thead><tbody>${A.S.map(s => {
          const e = A.estimate(s.id), np = A.nextPaper(s.id);
          return `<tr><td>${A.chip(s.id)}</td><td class="num">${Math.round(e.rd * 100)}%</td><td>${e.pct !== null ? e.pct + '% avg of ' + e.basis : 'no papers yet'}</td><td><b>${e.pct !== null ? A.gradeFor(e.pct) : '–'}</b></td><td>${np ? esc(A.fmtDate(np.date)) + ' · P' + esc(np.p) : 'done'}</td></tr>`;
        }).join('')}</tbody></table></div>
        <p class="note">Estimates use fixed cut-offs (A* 80%, A 68%, B 56%, C 45%) on your last four papers. Real boundaries move every series, so treat this as a rough guide and compare with <a href="https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-upper-secondary/cambridge-igcse/grade-threshold-tables/" target="_blank" rel="noopener">Cambridge’s grade threshold tables</a>.</p></div>
      <div class="grid2" style="margin-top:24px">${A.S.map(s => {
        const pts = att.filter(a => a.sub === s.id).map(a => ({ v: Math.round(a.score / a.max * 100), t: A.fmtDate(A.ymd(new Date(a.at))) + ' · P' + (A.PAPER[a.paper]?.p || '') + ' ' + (a.series || '') + ' · ' + Math.round(a.score / a.max * 100) + '%' }));
        return pts.length ? `<div class="card"><h2 style="display:flex;gap:8px;align-items:center">${A.chip(s.id)} score trend</h2>${svgLine(pts, { color: s.color })}</div>` : '';
      }).join('')}</div>`;
  }
  $('#insights-root').addEventListener('click', e => {
    const t = e.target.closest('#in-tab [data-t]'); if (t) { ins.tab = t.dataset.t; A.render.insights(); return; }
    const h = e.target.closest('[data-hl]'); if (h) { A.syl.highlight = h.dataset.hl; }
  });

  /* ---------- exam eve: one-page cram sheet ---------- */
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
    const weak = s.topics.filter(t => ['r', 'a', ''].includes(A.rating(t.id))).sort((a, b) => ({ r: 0, '': 1, a: 2 }[A.rating(a.id)] - { r: 0, '': 1, a: 2 }[A.rating(b.id)]));
    const ms = A.openMistakes(p.sub).sort((a, b) => (b.marks || 0) - (a.marks || 0)).slice(0, 12);
    const cards = A.allCards().filter(c => c.sub === p.sub && !c.suspended).sort((a, b) => (b.lapses || 0) - (a.lapses || 0) || (a.reps || 0) - (b.reps || 0)).slice(0, 14);
    const sameDay = A.PAPERS.filter(x => x.date === p.date && x.key !== key);
    $('#cram-root').innerHTML = `<div class="noprint toolbar"><select id="cr-paper" aria-label="Paper">${A.PAPERS.map(x => `<option value="${x.key}" ${x.key === key ? 'selected' : ''}>${esc(A.fmtDate(x.date) + ' · ' + A.SUB[x.sub].name + ' P' + x.p + ' ' + x.name)}</option>`).join('')}</select><button class="red" id="cr-print">Print this sheet</button><button id="cr-cards">Review these cards</button><button id="cr-redo">Redo these mistakes</button></div>
      <div class="cram" style="--c:${s.color}">
        <div class="cram-h"><div><div class="sub">${esc(s.full)} ${esc(s.code)}</div><h1>Paper ${esc(p.p)}: ${esc(p.name)}</h1></div>
          <div class="kv"><span><b>${esc(A.fmtDate(p.date))}</b>${p.s ? ' ' + esc(p.s) : ''}</span><span><b>${p.dur}</b> min</span><span><b>${p.marks}</b> marks</span><span>${dl > 0 ? `<b>${dl}</b> ${dl === 1 ? 'day' : 'days'} to go` : dl === 0 ? '<b>Today</b>' : 'Done'}</span><span>≈ <b>${(p.dur / p.marks).toFixed(1)}</b> min per mark</span></div></div>
        ${sameDay.length ? `<p class="alert">Same day: ${sameDay.map(x => esc(A.SUB[x.sub].name + ' P' + x.p + (x.s ? ' (' + x.s + ')' : ''))).join(', ')}.</p>` : ''}
        ${s.alert ? `<p class="alert">${esc(s.alert)}</p>` : ''}
        <div class="cram-grid">
          <div><h2>Topics to look over (${weak.length})</h2>${weak.length ? `<ul class="clist">${weak.slice(0, 18).map(t => `<li><i style="background:${RC[A.rating(t.id)]}"></i>${esc(t.name)} <span class="sub">${esc(t.group.replace(/^[\d-]+\s*/, ''))}</span></li>`).join('')}${weak.length > 18 ? `<li class="sub">and ${weak.length - 18} more</li>` : ''}</ul>` : '<p class="sub">Every topic is green. Rest well.</p>'}
            <h2>Remember</h2><ul class="clist plain">${TIPS[p.sub].map(t => `<li>${esc(t)}</li>`).join('')}</ul>
            <h2>Bring</h2><p>${esc(KIT[p.sub])}</p></div>
          <div><h2>Open mistakes (${A.openMistakes(p.sub).length})</h2>${ms.length ? ms.map(m => `<div class="cm"><div><b>${esc(m.q.slice(0, 140))}</b>${m.marks ? ` <span class="sub">−${m.marks}</span>` : ''}</div><div class="sub">${esc((m.fix || 'No fix written yet').slice(0, 220))}</div></div>`).join('') : '<p class="sub">None logged for this subject.</p>'}</div>
          <div><h2>Cards to look at</h2><ul class="clist plain">${cards.map(c => `<li><b>${esc(c.f)}</b><br><span class="sub">${esc(c.b)}</span></li>`).join('')}</ul></div>
        </div>
        <div class="cram-foot"><b>Tonight:</b> no new topics. Read this sheet once, pack your bag, set two alarms and sleep 8 hours. <b>Tomorrow:</b> breakfast, water, arrive early, read every question twice.</div>
      </div>`;
  };
  $('#cram-root').addEventListener('change', e => { if (e.target.id === 'cr-paper') A.go('cram', e.target.value); });
  $('#cram-root').addEventListener('click', e => {
    const key = $('#cr-paper')?.value, sub = A.PAPER[key]?.sub;
    if (e.target.id === 'cr-print') print();
    if (e.target.id === 'cr-cards') A.reviewCards(sub);
    if (e.target.id === 'cr-redo') A.redoMistakes(sub);
  });
})();
