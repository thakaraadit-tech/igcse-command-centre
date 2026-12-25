/* Where the marks are: how much each topic is worth, what you could still gain, and one page for each subject. */
(() => {
  const { $, esc } = A, st = A.state, C = window.CAMBRIDGE, under = (id, p) => id === p || id.startsWith(p + '-');
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, hm = m => m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '');
  const NAMES = { r: 'red', a: 'amber', g: 'green', '': 'unrated' };

  /* ---------- how many of every 100 marks each topic carries, from Cambridge's free papers and what each paper is worth ---------- */
  const shares = {};
  A.topicShare = sid => shares[sid] ??= (() => {
    const c = C[sid], out = {}; let seen = 0;
    A.SUB[sid].papers.forEach(p => {
      const qs = A.questions().filter(q => !q.own && q.key === `${sid}-${p.p}`), M = qs.reduce((a, q) => a + q.m, 0), w = c.m[p.p] * c.w[p.p] / c.max; if (!M) return; seen += w;
      qs.forEach(q => { const ids = A.SUB[sid].topics.filter(t => q.topics.some(x => under(t.id, x))).map(t => t.id); ids.forEach(t => out[t] = (out[t] || 0) + q.m / M * w / ids.length); });
    });
    Object.keys(out).forEach(t => out[t] = out[t] / (seen || 1) * 100); return out;
  })();
  /* what you'd get on a topic now: your rating, replaced bit by bit by the questions you've marked */
  const RATE = { g: .9, a: .65, r: .35, '': .5 };
  const level = t => { const rs = A.topicQuestions(t).map(q => st.qs[q.id]).filter(Boolean), m = rs.reduce((a, r) => a + r.max, 0), w = Math.min(1, m / 12); return (m ? rs.reduce((a, r) => a + r.got, 0) / m * w : 0) + RATE[A.rating(t)] * (1 - w); };
  A.gains = sid => { const sh = A.topicShare(sid), td = A.today(); return A.SUB[sid].topics.filter(t => sh[t.id] && (A.topicPapers[t.id] || []).some(p => p.date >= td)).map(t => ({ id: t.id, sub: sid, name: t.name, share: sh[t.id], gain: sh[t.id] * (1 - level(t.id)) })).sort((a, b) => b.gain - a.gain); };
  const num = v => v >= 10 ? Math.round(v) : v < .1 ? '<0.1' : v.toFixed(1);
  A.gainRow = (g, showSub, max) => `<li style="--c:${A.SUB[g.sub].color}"><b>+${num(g.gain)}</b><div><a href="#topic/${g.id}">${esc(g.name)}</a><small>${showSub ? A.chip(g.sub) + ' ' : ''}${num(g.share)} of every 100 marks, ${NAMES[A.rating(g.id)]}</small></div><i class="gb" aria-hidden="true"><u style="width:${(g.gain / max * 100).toFixed(1)}%"></u></i><a class="btn small" href="#questions/${g.id}" aria-label="Practise ${esc(g.name)}">Practise</a></li>`;

  /* ---------- the subject page ---------- */
  const root = $('#subject-root'); let cur = '';
  A.render.subject = arg => {
    if (arg && A.SUB[arg]) cur = arg; if (!cur) cur = (A.PAPERS.find(p => p.date >= A.today()) || A.PAPERS[0]).sub;
    const s = A.SUB[cur], td = A.today(), np = A.nextPaper(s.id), pr = A.predict(s.id), rd = Math.round(A.readiness(s.id) * 100), sh = A.topicShare(s.id), dl = np ? A.daysBetween(td, np.date) : 0;
    const qs = A.questions().filter(q => q.sub === s.id), done = qs.filter(q => st.qs[q.id]), open = A.openMistakes(s.id).length, due = A.dueCards(s.id).length, mins = Object.values(st.sessions).filter(x => x.sub === s.id).reduce((a, x) => a + x.mins, 0);
    /* every mark in the subject, in syllabus order */
    const groups = [...new Set(s.topics.map(t => t.group))].map(g => { const ts = s.topics.filter(t => t.group === g && sh[t.id]); return { g, ts, w: ts.reduce((a, t) => a + sh[t.id], 0) }; }).filter(g => g.w > 0);
    const map = `<div class="mm" role="img" aria-label="Every mark in ${esc(s.name)} by topic. Biggest: ${esc([...s.topics].filter(t => sh[t.id]).sort((a, b) => sh[b.id] - sh[a.id]).slice(0, 3).map(t => `${t.name}, ${num(sh[t.id])} in 100`).join('; '))}">${groups.map(({ g, ts, w }) => `<div style="flex-grow:${w.toFixed(3)}"><div class="mm-t">${ts.map(t => `<a tabindex="-1" aria-hidden="true" href="#topic/${t.id}" class="${A.rating(t.id) || 'u'}" style="flex-grow:${sh[t.id].toFixed(3)}" data-tip="${esc(t.name)}|${num(sh[t.id])} of every 100 marks, ${NAMES[A.rating(t.id)]}"></a>`).join('')}</div><span aria-hidden="true">${w >= 6.5 ? esc(g.replace(/^[\d-]+\s*/, '')) : ''}</span></div>`).join('')}</div>`;
    const best = key => { const a = Object.values(st.attempts).filter(x => x.paper === key && x.max > 0).sort((x, y) => y.score / y.max - x.score / x.max)[0]; return a ? `<b>${Math.round(a.score / a.max * 100)}%</b><small>best${A.attemptGrade(a) ? ', ' + (A.attemptGrade(a).g) : ''}</small>` : '<small>Not sat yet</small>'; };
    root.innerHTML = `<div class="pills" id="sb-subs"></div>
      <article class="tile ink subhero tint" data-hue="${s.id}"><div class="ex-top"><div><h1>${esc(s.name)}</h1><p class="sub">${esc(s.full)} ${s.code}</p></div><div class="links"><a href="#syllabus/${s.id}">Syllabus</a><a href="#insights/grades-${s.id}">Grade planner</a>${A.links(s.id)}</div></div>
        <div class="exfig">${pr.g ? `<div><b>${pr.g}</b><span>${Math.round(pr.total)} of ${pr.max} marks, from ${plural(pr.known, 'paper')}</span></div>` : '<div><b class="none">–</b><span>Log a paper to see your grade</span></div>'}
          <div><b>${np ? (dl === 0 ? 'Today' : dl) : 'Done'}${np && dl ? `<small> ${dl === 1 ? 'day' : 'days'}</small>` : ''}</b><span>${np ? `to Paper ${np.p}, ${esc(A.fmtDate(np.date))}` : 'Every paper is finished'}</span></div>
          <div><b>${rd}<small>%</small></b><span>ready, from your topic ratings</span></div></div>
        <h2 class="mm-h">Every mark, by topic</h2>${map}
        <div class="legend"><span><i style="background:var(--g)"></i>Green</span><span><i style="background:var(--a)"></i>Amber</span><span><i style="background:var(--r)"></i>Red</span><span><i class="un"></i>Unrated</span></div></article>
      <div class="sub2"><article class="tile"><div class="th"><h2>Papers</h2><a class="lnk" href="#papers/${s.id}">All papers</a></div><ul class="subp">${A.PAPERS.filter(p => p.sub === s.id).map(p => `<li class="${p.date < td ? 'past' : ''}"><div><b>${esc(p.name.replace(/\s*\(.*/, ''))}</b><small>${s.code}/${p.p}, ${esc(A.fmtDate(p.date))}, ${p.dur} min</small></div><span>${best(p.key)}</span><button class="small" data-sheet="${p.key}" aria-label="Sit ${esc(p.name)}">Sit one</button></li>`).join('')}</ul></article>
        <div class="sub2-r one"><div class="tile nums"><a href="#questions/${s.id}"><b>${done.length}<small> of ${qs.length}</small></b><span>exam questions marked</span></a><a href="#mistakes"><b>${open}</b><span>open ${open === 1 ? 'mistake' : 'mistakes'}</span></a><a href="#cards/${s.id}"><b>${due}</b><span>${due === 1 ? 'flashcard' : 'flashcards'} due</span></a><a href="#focus"><b>${hm(mins)}</b><span>studied</span></a></div></div></div>
      <p class="note">Marks per topic come from the papers Cambridge puts online for ${s.code}, so treat them as a guide. Your own paper can weigh topics differently.</p>`;
    A.subjButtons('#sb-subs', s.id, x => Math.round(A.readiness(x.id) * 100) + '%');
    const bar = $('#sb-subs'), on = bar.querySelector('.on'); if (on && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = on.offsetLeft - bar.offsetLeft - 16;
  };
  root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s) A.go('subject', b.dataset.s); if (b.dataset.sheet) A.paperSheet(b.dataset.sheet); });

  /* ---------- biggest gains: where the most marks are waiting ---------- */
  const gr = $('#gains-root'); let gsub = '';
  A.render.gains = arg => {
    gsub = A.SUB[arg] ? arg : '';
    const list = gsub ? A.gains(gsub) : A.S.flatMap(s => A.gains(s.id)).sort((a, b) => b.gain - a.gain), top = list.slice(0, 20);
    gr.innerHTML = `<div class="phead"><div><h1>Biggest gains</h1><p class="sub">The topics where the most marks are still waiting, biggest first.</p></div>
      <div class="row"><select id="gn-sub" aria-label="Subject">${A.subjOptions(gsub, 'All subjects')}</select></div></div>
      ${top[0] ? `<article class="tile ink tint gtop" data-hue="${top[0].sub}"><div class="bigfig"><b>+${num(top[0].gain)}</b><p>marks in every 100</p></div><div><p class="np-s">${esc(A.SUB[top[0].sub].name)}</p><h2><a href="#topic/${top[0].id}">${esc(top[0].name)}</a></h2><p class="np-d">Worth ${num(top[0].share)} of every 100 marks, ${A.rating(top[0].id) ? `and you rated it ${NAMES[A.rating(top[0].id)]}` : 'and you haven’t rated it yet'}.</p></div><a class="btn primary" href="#questions/${top[0].id}">Practise</a></article>` : ''}
      ${top.length === 1 ? '' : `<article class="tile">${top.length ? `<ol class="gains">${top.slice(1).map(g => A.gainRow(g, !gsub, top[0].gain)).join('')}</ol>` : '<p>Every paper that tests these topics is done.</p>'}</article>`}
      <p class="note">Gains are out of every 100 marks in that subject, and assume the topic goes from where you are now to full marks. Marks per topic come from the papers Cambridge puts online, so treat them as a guide.</p>`;
  };
  gr.addEventListener('change', e => { if (e.target.id === 'gn-sub') A.go('gains', e.target.value); });

  /* ---------- the run-up: every day from today to the last paper ---------- */
  A.runUp = () => {
    const td = A.today(), sch = A.schedule(), n = A.daysBetween(td, A.SEASON_END) + 1; if (n < 2) return '';
    const days = Array.from({ length: n }, (_, i) => { const d = A.addDays(td, i); return { d, i, m: (sch[d] || []).reduce((a, x) => a + (x.mins || 0), 0), ex: A.PAPERS.filter(p => p.date === d) }; }), max = Math.max(60, ...days.map(x => x.m)), total = days.reduce((a, x) => a + x.m, 0), last = days.length - 1, step = n > 90 ? 28 : n > 40 ? 14 : 7;
    const first = days.findIndex(x => A.parseD(x.d).getDay() === 1), lab = i => (i === 0 ? 'Today' : A.fmtDate(days[i].d, { day: 'numeric', month: 'short' }));
    const at = [0, ...days.map(x => x.i).filter(i => i > 4 && i < last - 5 && (i - first) % step === 0), last];
    return `<figure class="runup"><figcaption><b>Your run-up</b><span class="sub">${Math.round(total / 60)} hours over ${n} days. Dots are exams.</span></figcaption>
      <div class="ru" role="img" aria-label="${Math.round(total / 60)} hours of study planned between today and ${esc(A.fmtDate(A.SEASON_END))}, with ${A.PAPERS.filter(p => p.date >= td).length} papers">${days.map(x => `<a tabindex="-1" aria-hidden="true" href="#plan/${x.d}" class="${x.i ? '' : 'now'}" data-tip="${esc(A.fmtDate(x.d))}|${x.ex.length ? esc(x.ex.map(p => A.SUB[p.sub].name + ' Paper ' + p.p).join(', ')) + (x.m ? ', ' : '') : ''}${x.m ? esc(hm(x.m)) + ' planned' : x.ex.length ? '' : 'Nothing planned'}">${x.ex.map(p => `<s style="--c:${A.SUB[p.sub].color}"></s>`).join('')}<i style="height:${(x.m / max * 100).toFixed(1)}%"></i></a>`).join('')}</div>
      <div class="ru-l" aria-hidden="true">${at.map((i, k) => `<span class="${k === 0 ? 'a' : i === last ? 'z' : i / n < .22 || i / n > .78 ? 'nr' : ''}" style="left:${((i + .5) / n * 100).toFixed(2)}%">${esc(lab(i))}</span>`).join('')}</div></figure>`;
  };
})();
