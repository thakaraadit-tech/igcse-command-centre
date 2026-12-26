/* One page for each topic: what it's worth, its questions, your mistakes and your notes. */
(() => {
  const { $, esc } = A, st = A.state, root = $('#topic-root'); let cur = '';
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, num = v => v >= 10 ? Math.round(v) : v < .1 ? '<0.1' : v.toFixed(1);
  const ext = (u, t) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener" aria-label="${t}, opens in a new tab">${t}</a>` : '';
  const tone = r => { const p = r.got / r.max; return p >= .7 ? 'g' : p >= .4 ? 'a' : 'r'; };
  /* one square for one question, coloured by how you did */
  A.qSquare = (q, act) => { const r = st.qs[q.id]; return `<button tabindex="-1" aria-hidden="true" class="${r ? tone(r) : ''}" ${act}="${esc(q.id)}" data-tip="${esc(q.label)}|${esc(`Paper ${q.pn || A.PAPER[q.key].p} question ${q.n}, ${r ? `${r.got} of ${r.max}` : `${plural(q.m, 'mark')}, not done`}`)}"></button>`; };
  A.render.topic = arg => {
    if (A.TOPIC[arg]) cur = arg; if (!cur) return A.go('syllabus');
    const t = A.TOPIC[cur], s = A.SUB[t.sub], td = A.today(), all = s.topics, at = all.findIndex(x => x.id === t.id), sh = A.topicShare(s.id)[t.id] || 0, g = A.gains(s.id).find(x => x.id === t.id);
    const qs = A.topicQuestions(t.id), done = qs.filter(q => st.qs[q.id]), got = done.reduce((a, q) => a + st.qs[q.id].got, 0), max = done.reduce((a, q) => a + st.qs[q.id].max, 0), ms = Object.entries(st.mistakes).filter(([, m]) => m.topic === t.id).map(([id, m]) => ({ id, ...m })), open = ms.filter(m => !m.cleared);
    const papers = (A.topicPapers[t.id] || []).filter(p => p.date >= td), dl = papers[0] ? A.daysBetween(td, papers[0].date) : 0, sch = A.schedule(), cs = A.lock?.topic?.[t.id] || [], lk = cs.filter(b => !A.lockDone(b) && b.day >= td).map(b => b.day).sort()[0], when = lk || Object.keys(sch).sort().find(d => sch[d].some(i => i.topic === t.id && !(st.plans[d]?.done || []).includes(i.k))), rec = st.ratings[t.id] || {}, link = A.safeUrl(rec.link);
    const w = q => { const r = st.qs[q.id]; return r ? (r.got / r.max < .7 ? 0 : 2) : 1; }, first = [...qs].sort((a, b) => w(a) - w(b)).slice(0, 6);
    /* the topic's chapter as its tile from the Syllabus table, or its group where there is no chapter for it */
    const [, no, grp] = /^([\d-]+|[A-H](?= [A-Z]))\s+(.*)$/.exec(t.group) || [0, '', t.group], ct = A.tileFor?.(t.id), late = cs.filter(b => !A.lockDone(b) && b.day < td).map(b => b.day).sort().pop(), tile = ct ? { s: ct.s, n: ct.n, name: ct.name, lk: ct.lk, id: ct.id } : { s: (grp.replace(/[^A-Za-zÀ-ÿ]/g, '') || s.name).slice(0, 2), n: no, name: grp, lk: false, id: '' }, r = A.rating(t.id), len = t.name.length;
    A.hue(s.id);
    root.innerHTML = `<div class="crumb"><a href="#subject/${s.id}">${esc(s.name)}</a><a href="#syllabus/${s.id}" data-tptile="${tile.id}">Syllabus</a><span class="grow"></span>${at ? `<a href="#topic/${all[at - 1].id}" data-tip="${esc(all[at - 1].name)}">Previous</a>` : ''}${at < all.length - 1 ? `<a href="#topic/${all[at + 1].id}" data-tip="${esc(all[at + 1].name)}">Next topic</a>` : ''}</div>
      <header class="tp-top"><a class="el tp-tile su-${s.id}${tile.lk ? ' lk' : ''}" href="#syllabus/${s.id}" data-tptile="${tile.id}" aria-label="${esc(`${tile.name}${tile.lk ? ', locked' : ''}, on the Syllabus page`)}"><p><i>${esc(tile.n)}</i></p><b>${esc(tile.s)}</b><span>${esc(tile.name)}</span></a>
        <div class="tp-say"><p class="tp-g">${esc(t.group)}</p><h1 class="${len > 44 ? 'l3' : len > 24 ? 'l2' : ''}">${esc(t.name)}</h1>
          <div class="tp-f"><p class="sub">${when ? (when === td ? 'It’s on today’s plan.' : `Planned for ${esc(A.fmtDate(when, { weekday: 'long', day: 'numeric', month: 'long' }))}.`) : cs.length && cs.every(A.lockDone) ? 'You’ve locked its chapter.' : late ? `It was planned for ${esc(A.fmtDate(late, { weekday: 'long', day: 'numeric', month: 'long' }))}.` : 'It isn’t on your plan.'}${g && g.gain >= .1 ? ` Learning it fully could add about ${num(g.gain)} marks in every 100.` : ''}</p>${qs.length ? `<a class="btn primary" href="#questions/${t.id}">Practise this topic</a>` : ''}</div></div>
        <ul class="tp-x"><li><p><b>${sh ? num(sh) : '–'}</b><span>${sh ? `of every 100 marks in ${esc(s.name)}` : 'Not in Cambridge’s free papers'}</span></p>${sh ? `<div class="tp-r" aria-hidden="true"><u style="width:${sh.toFixed(2)}%;background:${s.color}"></u><i class="rule" style="--n:100"></i></div>` : ''}</li>
          <li><p>${papers.length ? `<b class="win">${dl || 'Today'}</b>` : '<b>–</b>'}<span>${papers.length ? `${dl ? (dl === 1 ? 'day until ' : 'days until ') : ''}Paper ${papers[0].p}${papers.length > 1 ? `, then ${papers.slice(1).map(p => p.p).join(' and ')}` : ''}` : 'No papers left for this topic'}</span></p></li>
          <li><p><b>${max ? `${Math.round(got / max * 100)}<small>%</small>` : '–'}</b><span>${max ? `on ${plural(done.length, 'question')} so far` : 'No questions marked yet'}</span></p></li></ul></header>
      <div class="rag tp-rag" role="group" aria-label="Rating for ${esc(t.name)}">${[['r', 'Red', 'Don’t know it yet'], ['a', 'Amber', 'Getting there'], ['g', 'Green', 'Confident']].map(([k, n, d]) => `<button class="${k} ${r === k ? 'on' : ''}" data-rate="${k}" data-t="${t.id}" aria-pressed="${r === k}"><i></i><span>${n}</span><small>${d}</small></button>`).join('')}</div>
      <div class="tp-2"><div>
          <section><div class="tp-h"><h2><label for="tp-note">Your notes</label></h2>${link ? `<div class="links">${ext(link, 'Your full notes')}</div>` : ''}<span class="sub" id="tp-s" aria-live="polite">${rec.note ? 'Saved' : ''}</span></div><textarea id="tp-note" placeholder="The formula, the trick, the thing you keep forgetting">${esc(rec.note || '')}</textarea></section>
          <section><div class="tp-h"><h2>Mistakes</h2><button class="lnk" data-tpadd>Log one</button></div>${open.length ? `<ul class="tpq">${open.slice(0, 5).map(m => `<li><div><b>${esc(m.q)}</b><small>${esc([m.src, m.marks ? plural(m.marks, 'mark') + ' lost' : '', m.cause].filter(Boolean).join(', '))}</small></div></li>`).join('')}</ul><button class="small" data-tpredo>Redo ${open.length === 1 ? 'it' : `all ${open.length}`}</button>` : `<p class="sub">${ms.length ? `None open. You’ve cleared ${ms.length}.` : 'None logged on this topic.'}</p>`}</section>
          ${A.chapterRows(t.id) ? `<section class="tp-c"><div class="tp-h"><h2>Chapter papers</h2></div>${A.chapterRows(t.id)}</section>` : ''}</div>
        <section><div class="tp-h"><h2>Exam questions</h2>${qs.length ? `<span class="sub">${done.length} of ${qs.length} done</span>` : ''}</div>${qs.length ? `<div class="sqs">${qs.map(q => A.qSquare(q, 'data-tpq')).join('')}</div><ul class="tpq">${first.map(q => { const r = st.qs[q.id]; return `<li><div><b>${esc(q.label)}</b><small>${esc(q.when || '')} Paper ${esc(q.pn || A.PAPER[q.key].p)} question ${esc(q.n)}, ${plural(q.m, 'mark')}</small></div><div class="links">${ext(q.qp, 'Question')}${ext(q.ms, 'Mark scheme')}</div>${r ? `<span class="tp-m ${tone(r)}">${r.got}/${r.max}</span>` : '<span class="tp-m"></span>'}</li>`; }).join('')}</ul>${qs.length > 6 ? `<a class="lnk" href="#questions/${t.id}">All ${qs.length} questions</a>` : ''}` : '<p class="sub">Cambridge’s free papers have no question on this topic. You can add one from your school papers on the Questions page.</p>'}</section></div>`;
  };
  root.addEventListener('input', e => { if (e.target.id !== 'tp-note') return; A.put('ratings', cur, { ...(st.ratings[cur] || {}), note: e.target.value }); $('#tp-s').textContent = 'Saved'; });
  root.addEventListener('click', e => {
    const tl = e.target.closest('[data-tptile]'); if (tl?.dataset.tptile) { A.syl.pick = tl.dataset.tptile; return; }
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.rate) { A.setRating(d.t, A.rating(d.t) === d.rate ? '' : d.rate); A.render.topic(); root.querySelector(`[data-rate="${d.rate}"]`)?.focus({ preventScroll: true }); }
    if (d.tpq) A.openQuestion(d.tpq);
    if ('tpadd' in d) A.mistakeForm(null, { sub: A.TOPIC[cur].sub, topic: cur });
    if ('tpredo' in d) A.redoMistakes('', cur);
  });
})();
