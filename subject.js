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

  /* ---------- the subject page: its chapters, its grade on a dial, its papers ---------- */
  const root = $('#subject-root'); let cur = '', keep = false;
  /* the total mark round three quarters of a dial, the grades at their boundaries, and a hand at the marks you'd get now */
  const dial = pr => {
    const D = A.dial, sum = k => Math.round(pr.parts.reduce((a, p) => a + p[k] * p.w, 0)), M = pr.max || sum('max') || 100, at = v => -.375 + .75 * Math.max(0, Math.min(M, v)) / M, step = M <= 130 ? 1 : M <= 260 ? 2 : M <= 520 ? 4 : 10, big = step * 20, r1 = v => +v.toFixed(2); let o = '';
    for (let i = 0; i * step <= M + .001; i++) { const v = i * step, l = i % 5 ? 6 : 12, [x1, y1] = D.P(186, at(v)), [x2, y2] = D.P(186 - l, at(v)); o += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="${i % 5 ? .8 : 1.7}" opacity="${i % 5 ? .5 : 1}"/>`; if (v % big === 0) { const [x, y] = D.P(116, at(v)); o += `<text x="${x}" y="${r1(y + 4.6)}" text-anchor="middle" font-size="13" fill="currentColor" opacity=".82">${v}</text>`; } }
    const known = (pr.row || []).filter(v => v > 0), row = known.length ? known : [sum('a')].filter(Boolean), cuts = row.map((v, i) => ({ l: known.length ? ['A*', 'A', 'B', 'C', 'D', 'E', 'F', 'G'][i] : 'A', a: v, z: i ? row[i - 1] : M })); if (row.length) cuts.push({ l: '', a: 0, z: row[row.length - 1] });
    const g = .0035, T = pr.g ? pr.total : 0;
    o += cuts.map(q => { const p = `fill="none" stroke-width="7"`, end = Math.min(q.z, T); return `<path d="${D.arc(136, at(q.a) + g, at(q.z) - g)}" ${p} stroke="currentColor" stroke-opacity=".2"/>` + (end > q.a ? `<path d="${D.arc(136, at(q.a) + g, Math.max(at(q.a) + g + .001, at(end) - (end === q.z ? g : 0)))}" ${p} stroke="var(--sb-c)"/>` : ''); }).join('');
    o += cuts.filter(q => q.l && q.z - q.a > M * .012).map(q => { const [x, y] = D.P(157, at((q.a + q.z) / 2)), on = q.l === pr.g; return `<text x="${x}" y="${r1(y + 6.5)}" text-anchor="middle" font-size="${on ? 23 : 17}" font-weight="${on ? 500 : 400}" fill="currentColor" opacity="${on ? 1 : .84}">${q.l}</text>`; }).join('');
    return o + D.hand(0, 0, 146, r1(at(T) * 360 - 90), { w: 6, tail: 40, tip: .66, attr: `data-sw="${r1(at(0) * 360 - 90)} ${r1(at(T) * 360 - 90)}"` }) + D.cap(0, 0, 12);
  };
  const small = (p, a) => { const D = A.dial, at = v => -.375 + .75 * v; return Array.from({ length: 11 }, (_, i) => { const [x1, y1] = D.P(45, at(i / 10)), [x2, y2] = D.P(i % 5 ? 41.5 : 39, at(i / 10)); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="1.3" opacity=".6"/>`; }).join('') + `<path d="${D.arc(33, at(0), at(1))}" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width="5"/>${p > 0 ? `<path d="${D.arc(33, at(0), at(p))}" fill="none" stroke="var(--sb-c)" stroke-width="5"/>` : ''}${a ? (([x1, y1], [x2, y2]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="2.2"/>`)(D.P(28, at(a)), D.P(38, at(a))) : ''}<text y="8.4" text-anchor="middle" font-size="24" letter-spacing="-.8" fill="currentColor">${p == null ? '–' : Math.round(p * 100)}</text>`; };
  /* the subject's part of the table on Syllabus. Without a plan, one tile for each group of topics */
  const tilesFor = s => {
    const ts = A.tilesOf?.(s.id) || []; if (ts.length) return ts.map(t => ({ s: t.s, n: t.n, cap: t.cap, name: t.name, lk: t.lk, id: t.id, note: t.lk ? 'Locked' : 'Planned for ' + A.fmtDate(t.b.day) }));
    const used = new Set(); return [...new Set(s.topics.map(t => t.group))].map(g => { const m = /^([\d-]+|[A-H](?= [A-Z]))\s+(.*)$/.exec(g), name = m ? m[2] : g, w = name.replace(/[^A-Za-zÀ-ÿ]/g, ''), of = s.topics.filter(t => t.group === g), a = w[0].toUpperCase(); let k = ''; for (const x of w.slice(1).toLowerCase()) if (!used.has(a + x)) { k = a + x; break; } used.add(k ||= a); return { s: k, n: m ? m[1] : '', cap: name, name, lk: of.every(t => A.rating(t.id) === 'g'), topic: of[0].id, note: plural(of.length, 'topic') }; });
  };
  A.render.subject = arg => {
    if (arg && A.SUB[arg]) cur = arg; if (!cur) cur = (A.PAPERS.find(p => p.date >= A.today()) || A.PAPERS[0]).sub;
    const s = A.SUB[cur], td = A.today(), np = A.nextPaper(s.id), pr = A.predict(s.id), rd = Math.round(A.readiness(s.id) * 100), sh = A.topicShare(s.id), dl = np ? A.daysBetween(td, np.date) : 0; A.hue(s.id);
    const qs = A.questions().filter(q => q.sub === s.id), done = qs.filter(q => st.qs[q.id]), open = A.openMistakes(s.id).length, due = A.dueCards(s.id).length, mins = Object.values(st.sessions).filter(x => x.sub === s.id).reduce((a, x) => a + x.mins, 0);
    /* every mark in the subject, in syllabus order */
    const groups = [...new Set(s.topics.map(t => t.group))].map(g => { const ts = s.topics.filter(t => t.group === g && sh[t.id]); return { g, ts, w: ts.reduce((a, t) => a + sh[t.id], 0) }; }).filter(g => g.w > 0);
    const map = `<div class="sb-map" role="img" aria-label="Every mark in ${esc(s.name)} by topic. Biggest: ${esc([...s.topics].filter(t => sh[t.id]).sort((a, b) => sh[b.id] - sh[a.id]).slice(0, 3).map(t => `${t.name}, ${num(sh[t.id])} in 100`).join('; '))}">${groups.map(({ g, ts, w }) => `<div style="flex-grow:${w.toFixed(3)}"><div class="sb-mt">${ts.map(t => `<a tabindex="-1" aria-hidden="true" href="#topic/${t.id}" class="${A.rating(t.id) || 'u'}" style="flex-grow:${sh[t.id].toFixed(3)}" data-tip="${esc(t.name)}|${num(sh[t.id])} of every 100 marks, ${NAMES[A.rating(t.id)]}"></a>`).join('')}</div>${w >= 6.5 ? `<p aria-hidden="true"><b>${num(w)}</b>${esc(g.replace(/^[\d-]+\s*/, ''))}</p>` : ''}</div>`).join('')}</div>`;
    const best = key => Object.values(st.attempts).filter(x => x.paper === key && x.max > 0).sort((x, y) => y.score / y.max - x.score / x.max)[0];
    const tiles = tilesFor(s), lk = tiles.filter(t => t.lk).length, cols = tiles.length > 16 ? 6 : tiles.length < 4 ? 3 : 4, c = A.ragCounts(s.id);
    root.innerHTML = `<div class="pills" id="sb-subs"></div>
      <section class="sb-top" style="--sb-c:${s.color}">
        <div class="sb-l"><h1>${esc(s.name)}</h1><p class="sub">${esc(s.full)} ${s.code}. <b>${rd}%</b> ready, from your topic ratings.</p>
          <div class="links"><a href="#syllabus/${s.id}">Syllabus</a><a href="#insights/grades-${s.id}">Grade planner</a>${A.links(s.id)}</div>
          <p class="sb-lk">${tiles[0]?.id ? `${lk} of ${plural(tiles.length, 'chapter')} locked` : plural(tiles.length, 'group') + ' of topics'}</p>
          <div class="sb-t n${cols}" style="--n:${cols}">${tiles.map(t => `<a class="el su-${s.id}${t.lk ? ' lk' : ''}${t.n.length > 3 ? ' w' : ''}" href="#syllabus/${s.id}" ${t.id ? `data-chap="${t.id}"` : `data-grp="${t.topic}"`} aria-label="${esc(`${t.name}, ${t.note}`)}" data-tip="${esc(`${t.name}|${t.note}`)}"><b>${esc(t.s)}</b><i>${esc(t.n)}</i><span>${esc(t.cap)}</span></a>`).join('')}</div></div>
        <div class="sb-d"><div class="wface"></div><svg viewBox="-200 -200 400 400" role="img" aria-label="${pr.g ? `Your grade now, ${pr.g}: ${Math.round(pr.total)} of ${pr.max} marks` : 'No grade yet'}${(pr.row || []).length ? '. Boundaries: ' + pr.row.map((v, i) => v ? ['A*', 'A', 'B', 'C', 'D', 'E', 'F', 'G'][i] + ' ' + Math.round(v) : '').filter(Boolean).join(', ') : ''}">${dial(pr)}</svg><div class="wrim"></div>
          <p class="sb-g">${pr.g ? `<b>${pr.g}</b><span>${Math.round(pr.total)} of ${pr.max} marks,<br>from ${plural(pr.known, 'paper')}</span>` : '<b class="none">–</b><span>Log a paper to see<br>your grade</span>'}</p></div>
        <div class="sb-r"><div class="sb-n"><b class="win">${np ? (dl ? dl : 'Today') : 'Done'}</b><p>${np ? `${dl ? (dl === 1 ? 'day to' : 'days to') : ''} Paper ${np.p}<br>${esc(A.fmtDate(np.date, { weekday: 'long', day: 'numeric', month: 'long' }))}` : 'Every paper is finished'}</p></div>
          <h2>Papers</h2><ul class="sb-ps">${A.PAPERS.filter(p => p.sub === s.id).map(p => { const b = best(p.key), g = b && A.attemptGrade(b)?.g, q = pr.parts.find(x => x.p === p.p); return `<li class="${p.date < td ? 'past' : ''}"><span class="wsub" aria-hidden="true"${q?.a ? ` data-tip="Paper ${p.p}|An A starts at about ${Math.round(q.a)} of ${q.max}"` : ''}><svg viewBox="-50 -50 100 100">${small(b ? b.score / b.max : null, q?.a ? q.a / q.max : 0)}</svg></span><div><b>${esc(p.name.replace(/\s*\(.*/, ''))}</b><small>${s.code}/${p.p}, ${esc(A.fmtDate(p.date))}</small><small>${p.dur} min, ${b ? `<b>best ${Math.round(b.score / b.max * 100)}%${g ? ', ' + g : ''}</b>` : 'not sat yet'}</small></div><button class="small" data-sheet="${p.key}" aria-label="Sit ${esc(p.name)}">Sit one</button></li>`; }).join('')}</ul><a class="lnk" href="#papers/${s.id}">All papers</a></div>
      </section>
      <section class="sb-every"><div class="sb-h"><h2>Every mark, by topic</h2><p class="sb-key">${[['g', 'Green'], ['a', 'Amber'], ['r', 'Red'], ['u', 'Unrated']].map(([k, n]) => `<span><i class="${k}"></i>${n}</span>`).join('')}</p></div>
        <div class="sb-rule" aria-hidden="true"><i class="rule" style="--n:100"></i>${[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(v => `<span style="left:${v}%">${v}</span>`).join('')}</div>${map}</section>
      <div class="sb-nums"><a href="#questions/${s.id}"><b>${done.length}<small> of ${qs.length}</small></b><span>exam questions marked</span></a><a href="#mistakes"><b>${open}</b><span>open ${open === 1 ? 'mistake' : 'mistakes'}</span></a><a href="#cards/${s.id}"><b>${due}</b><span>${due === 1 ? 'flashcard' : 'flashcards'} due</span></a><a href="#focus"><b>${hm(mins)}</b><span>studied</span></a></div>
      <p class="note">Marks per topic come from the papers Cambridge puts online for ${s.code}, so treat them as a guide. Your own paper can weigh topics differently.</p>`;
    A.subjButtons('#sb-subs', s.id, x => Math.round(A.readiness(x.id) * 100) + '%');
    const bar = $('#sb-subs'), on = bar.querySelector('.on'); if (on && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = on.offsetLeft - bar.offsetLeft - 16; if (keep) { keep = false; on?.focus({ preventScroll: true }); }
    root.querySelectorAll('.wface,.wrim').forEach(A.dial.tilt);
  };
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-chap],[data-grp]'); if (t) { if (t.dataset.chap) A.syl.pick = t.dataset.chap; else A.syl.highlight = t.dataset.grp; return; }
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.s) { keep = true; A.go('subject', b.dataset.s); } if (b.dataset.sheet) A.paperSheet(b.dataset.sheet);
  });

  /* ---------- biggest gains: the marks still waiting, drawn to scale and biggest first ---------- */
  const gr = $('#gains-root'); let gsub = '';
  A.render.gains = arg => {
    gsub = A.SUB[arg] ? arg : ''; A.hue(gsub);
    const list = gsub ? A.gains(gsub) : A.S.flatMap(s => A.gains(s.id)).sort((a, b) => b.gain - a.gain), top = list.slice(0, 20), most = Math.max(...top.map(g => g.share), .4), M = most > 4 ? Math.ceil(most) : Math.ceil(most * 2) / 2, step = M > 12 ? 2 : M > 2 ? 1 : .5;
    const row = (g, i) => { const r = A.rating(g.id), s = A.SUB[g.sub], inside = g.gain / M > (i ? .075 : .3);
      return `<li class="su-${g.sub}${i ? '' : ' gtop'}"><div class="gn-b" style="width:calc(var(--gw)*${(g.share / M).toFixed(4)})"><i class="el lk" style="width:${(g.gain / g.share * 100).toFixed(2)}%"></i>${inside ? `<b>+${num(g.gain)}</b>` : ''}</div>
        <div class="gn-t">${inside ? '' : `<b>+${num(g.gain)}</b>`}${i ? `<a href="#topic/${g.id}">${esc(g.name)}</a><small>${gsub ? 'Worth' : esc(s.name) + ', worth'} ${num(g.share)}, ${NAMES[r]}</small>`
          : `<h2><a href="#topic/${g.id}">${esc(g.name)}</a></h2><p>${gsub ? 'Worth' : esc(s.name) + ', worth'} ${num(g.share)} of every 100 marks, ${r ? `and you rated it ${NAMES[r]}` : 'and you haven’t rated it yet'}.</p>`}</div>
        <a class="btn ${i ? 'small ghost' : 'primary'}" href="#questions/${g.id}" aria-label="Practise ${esc(g.name)}">Practise</a></li>`; };
    gr.innerHTML = `<div class="phead gn-h"><div><h1>Biggest gains</h1><p class="sub">The topics where the most marks are still waiting, biggest first.</p></div><select id="gn-sub" aria-label="Subject">${A.subjOptions(gsub, 'All subjects')}</select></div>
      ${top.length ? `<div class="gn-a" aria-hidden="true"><div class="gn-r"><i class="rule" style="--n:${Math.round(M * 10)}"></i>${Array.from({ length: Math.floor(M / step) + 1 }, (_, i) => `<span style="left:${(i * step / M * 100).toFixed(2)}%">${i * step}</span>`).join('')}</div><p>marks in every 100</p><p class="gn-k"><span><i class="el lk"></i>still to gain</span><span><i class="el"></i>what the topic is worth</span></p></div>
      <ol class="gains">${top.map(row).join('')}</ol>` : '<p class="gn-e">Every paper that tests these topics is done.</p>'}
      <p class="note">Gains are out of every 100 marks in that subject, and assume the topic goes from where you are now to full marks. Marks per topic come from the papers Cambridge puts online, so treat them as a guide.</p>`;
  };
  gr.addEventListener('change', e => { if (e.target.id === 'gn-sub') A.go('gains', e.target.value); });
})();
