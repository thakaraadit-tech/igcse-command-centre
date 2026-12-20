/* Exam mode: sit one of Cambridge's free papers question by question, mark it, and see where the marks went. */
(() => {
  const { $, esc } = A, st = A.state, T = A.timer, root = $('#exam-root');
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const minsOf = s => Math.max(1, Math.round(s / 60));
  const ext = (u, t, c = '') => u ? `<a${c ? ` class="${c}"` : ''} href="${esc(u)}" target="_blank" rel="noopener">${t}\u00a0↗</a>` : '';
  const qsOf = k => A.questions().filter(q => q.set === k);
  A.canSit = (key, ser) => !!window.QUESTIONS[`${key}-${ser}`];

  /* ---------- the paper being sat: { set, dur, phase: sit | mark | done, cur, seg, secs, time, ans, flag, done, got } ---------- */
  const get = () => { const x = A.setting('exam', null); return x?.set && window.QUESTIONS[x.set] ? x : null; };
  const save = (x, o = {}) => { const n = { ...x, ...o }; A.setSetting('exam', n); return n; };
  const info = x => {
    const qs = qsOf(x.set), q0 = qs[0], p = A.PAPER[q0.key], sit = A.sitting(q0.key, q0.ser), sum = qs.reduce((a, q) => a + q.m, 0);
    return { qs, p, sit, key: q0.key, ser: q0.ser, sum, max: Math.min(sum, sit.gt?.[0] || p.marks), mc: qs.every(q => q.ans), name: `${A.SUB[p.sub].name} Paper ${q0.pn || p.p}` };
  };
  const live = () => { const t = T.get(); return t?.exam ? t : null; };
  const elapsed = x => live() ? T.elapsed() : x.secs || 0;
  A.examBegin = (set, dur) => { A.setSetting('exam', { set, dur, phase: 'sit', cur: 0, seg: 0, secs: 0, time: {}, ans: {}, flag: {}, done: {}, got: {}, at: Date.now() }); A.go('exam'); scrollTo(0, 0); };
  /* time goes to the question you were on */
  const bank = (x, i, qs) => { const el = elapsed(x), id = qs[x.cur]?.id; return { secs: el, seg: el, cur: i, time: id ? { ...x.time, [id]: (x.time[id] || 0) + Math.max(0, el - x.seg) } : x.time }; };

  /* ---------- choosing a paper ---------- */
  const chooser = () => `<div class="phead"><div><h1>Exam mode</h1><p class="sub">Sit a real Cambridge paper question by question. It keeps you on pace, marks multiple choice for you and shows where the marks went.</p></div></div>
    <div class="tile exlist">${A.S.map(s => `<section style="--c:${s.color}"><h2><i class="dot"></i>${esc(s.name)}</h2><div>${s.papers.flatMap(p => ['j24', 'sp'].filter(y => A.canSit(`${s.id}-${p.p}`, y)).map(y => { const key = `${s.id}-${p.p}`, x = A.sitting(key, y), at = Object.values(st.attempts).filter(a => a.paper === key && a.ser === y && a.max > 0).sort((a, b) => b.at - a.at)[0];
      return `<button data-exstart="${key}" data-ser="${y}"><b>${esc(p.name.replace(/\s*\(.*/, ''))}</b><small>${esc(x.code)}, ${esc(x.name)}${x.old ? ', old format' : ''}</small><span>${at ? `${at.score}/${at.max}` : `${p.dur} min`}</span></button>`; })).join('')}</div></section>`).join('')}</div>
    <p class="note">These are June 2024 and the specimens, the papers Cambridge puts online for everyone. For any other paper, use <a href="#papers">the paper timer</a>.</p>`;

  /* ---------- sitting it ---------- */
  const pace = (x, I) => {
    const el = elapsed(x), ok = I.qs.filter(q => x.done[q.id] || x.ans[q.id]).reduce((a, q) => a + q.m, 0), due = Math.min(1, ok / I.max) * x.dur, d = Math.round((el - due) / 60), per = x.dur / I.max;
    const cur = x.done[I.qs[x.cur]?.id] ? 0 : I.qs[x.cur].m * per / 60;
    if (el > x.dur) return ['Time’s up. In the real exam you’d stop writing now.', 'over'];
    if (ok >= I.max) return ['Every question done. Use the time left to check.', ''];
    const late = d - Math.round(cur);
    return late > 0 ? [`${plural(late, 'minute')} behind the pace`, 'warn'] : d < -2 ? [`${plural(-d, 'minute')} ahead of the pace`, ''] : ['On pace', ''];
  };
  const clock = x => { const r = x.dur - elapsed(x); return (r < 0 ? '+' : '') + A.mmss(Math.abs(r)); };
  const strip = (x, I) => `<div class="exstrip" role="group" aria-label="Questions">${I.qs.map((q, i) => `<button style="flex-grow:${q.m}" data-exq="${i}" class="${x.done[q.id] || x.ans[q.id] ? 'ok' : ''} ${x.flag[q.id] ? 'fl' : ''} ${i === x.cur ? 'cur' : ''}" ${i === x.cur ? 'aria-current="step"' : ''} aria-label="Question ${esc(q.n)}, ${plural(q.m, 'mark')}${x.done[q.id] ? ', done' : ''}${x.flag[q.id] ? ', flagged' : ''}"><i></i>${I.qs.length <= 24 ? `<span>${esc(q.n)}</span>` : ''}</button>`).join('')}</div>`;
  const sitting = (x, I) => {
    const q = I.qs[x.cur], t = live(), [say, cls] = pace(x, I), per = x.dur / I.max / 60, n = I.qs.filter(y => x.done[y.id] || x.ans[y.id]).length, docs = ext(I.qs[0].qp.replace(/#.*/, ''), 'Open the paper', 'btn') + q.more.map(([l, u]) => ext(u, l, 'btn')).join('');
    return `<div class="tile ink exrun tint" data-hue="${A.SUB[A.PAPER[I.key].sub].id}"><div class="ex-top"><div><h1 id="ex-h" tabindex="-1">${esc(I.name)}</h1><p class="sub">${esc(I.sit.name)}, ${I.max} marks</p></div><div class="row">${t ? `<button data-expause>${t.pausedAt ? 'Resume' : 'Pause'}</button>` : ''}<button data-exfinish>Finish</button></div></div>
      <div class="ex-clock"><div class="num" id="exm-t" role="timer">${clock(x)}</div><p class="${cls}" id="exm-p" aria-live="polite">${t?.pausedAt ? 'Paused' : say}</p></div>
      ${I.mc ? '' : strip(x, I)}</div>
      ${t ? '' : '<div class="tile note-tile"><p>The clock for this paper was stopped. You can still finish it and mark what you did.</p></div>'}
      ${I.mc ? `<div class="tile exsheet"><div class="th"><h2>Answer sheet</h2><span class="sub">${n} of ${I.qs.length} answered</span><div class="links">${docs}</div></div>
        <div class="exgrid" style="--rows:${Math.ceil(I.qs.length / 4)}">${I.qs.map(y => `<div class="exa" role="group" aria-label="Question ${y.n}"><b>${y.n}</b>${[...'ABCD'].map(a => `<button data-exans="${a}" data-q="${y.id}" class="${x.ans[y.id] === a ? 'on' : ''}" aria-pressed="${x.ans[y.id] === a}">${a}</button>`).join('')}</div>`).join('')}</div>
        <p class="note">You can also type A, B, C or D to answer the next empty question.</p></div>`
      : `<div class="tile exq"><div class="ex-top"><div><h2>Question ${esc(q.n)}</h2><p class="sub">${plural(q.m, 'mark')}, page ${q.p}. Give it about ${plural(Math.max(1, Math.round(q.m * per)), 'minute')}.</p></div><div class="row">${docs}</div></div>
        <div class="row"><button class="primary" data-exdone>${x.done[q.id] ? 'Next question' : n + 1 >= I.qs.length ? 'Done' : 'Done, next question'}</button><button data-exflag aria-pressed="${!!x.flag[q.id]}">${x.flag[q.id] ? 'Remove flag' : 'Flag to check'}</button>${x.cur ? `<button class="ghost" data-exq="${x.cur - 1}">Back</button>` : ''}</div></div>`}`;
  };

  /* ---------- marking it ---------- */
  const tally = (x, I) => { const m = I.qs.filter(q => x.got[q.id] !== undefined); return { n: m.length, got: Math.min(I.max, m.reduce((a, q) => a + x.got[q.id], 0)) }; };
  const gradeOf = (I, got) => A.paperGrade(I.key, got, I.max, I.ser);
  const marking = (x, I) => {
    const t = tally(x, I);
    return `<div class="phead"><div><h1 id="ex-h" tabindex="-1">Mark your paper</h1><p class="sub">${esc(I.name)}, ${esc(I.sit.name)}. Open the mark scheme beside your answers and give yourself the marks it allows.</p></div></div>
      <div class="tile exmark">${I.qs.map(q => { const g = x.got[q.id];
        return `<div class="qrow"><div><b>Question ${esc(q.n)}</b><small>${esc(q.label)}</small><div class="links">${ext(q.ms, `Mark scheme, page ${q.mp}`)}${ext(q.qp, `Question, page ${q.p}`)}</div></div>
          ${q.m <= 12 ? `<div class="qmk" role="group" aria-label="Marks for question ${esc(q.n)}, out of ${q.m}">${Array.from({ length: q.m + 1 }, (_, i) => `<button data-exgot="${i}" data-q="${q.id}" class="${g === i ? 'on' : ''}" aria-pressed="${g === i}">${i}</button>`).join('')}</div>`
            : `<label class="qmk"><input type="number" inputmode="numeric" min="0" max="${q.m}" data-exnum="${q.id}" value="${g ?? ''}" aria-label="Marks for question ${esc(q.n)}"><span class="sub">out of ${q.m}</span></label>`}</div>`; }).join('')}</div>
      <div class="exbar"><div class="tile"><p aria-live="polite"><b>${t.got} out of ${I.max}</b><span class="sub">${t.n} of ${plural(I.qs.length, 'question')} marked${t.n < I.qs.length ? '. Blank ones count as 0.' : ''}</span></p><div class="row"><button class="ghost" data-exdrop>Discard</button><button class="primary" data-exsave ${t.n ? '' : 'disabled'}>See my result</button></div></div></div>
      ${I.sum > I.max ? `<p class="note">This paper has a choice of questions, so leave the ones you didn’t answer blank.</p>` : ''}`;
  };

  /* ---------- the result ---------- */
  const nextUp = (I, got) => {
    const gt = I.sit.gt?.[0] === I.max ? I.sit.gt : A.sitting(I.key, 'm26').gt; if (!gt || gt[0] !== I.max) return '';
    const L = ['A', 'B', 'C', 'D', 'E', 'F', 'G'], up = gt.slice(1).map((v, i) => [L[i], v]).filter(([, v]) => v !== null && v > got).pop();
    return up ? `${plural(up[1] - got, 'mark')} short of ${A.an(up[0])}.` : `${plural(got - gt[1], 'mark')} over the A boundary.`;
  };
  const result = (x, I) => {
    const t = tally(x, I), g = gradeOf(I, t.got), per = x.dur / I.max, wrong = I.qs.filter(q => x.got[q.id] !== undefined && x.got[q.id] < q.m).sort((a, b) => (b.m - x.got[b.id]) - (a.m - x.got[a.id]));
    const by = {}; I.qs.filter(q => x.got[q.id] !== undefined).forEach(q => { const y = by[q.topics[0]] ??= { got: 0, max: 0 }; y.got += x.got[q.id]; y.max += q.m; });
    const topics = Object.entries(by).filter(([, y]) => y.got < y.max).sort((a, b) => (b[1].max - b[1].got) - (a[1].max - a[1].got)).slice(0, 6);
    const slow = I.mc ? [] : I.qs.filter(q => x.time[q.id] > q.m * per * 1.3 && x.time[q.id] - q.m * per > 60).sort((a, b) => (x.time[b.id] - b.m * per) - (x.time[a.id] - a.m * per)).slice(0, 3);
    const left = wrong.filter(q => !Object.values(st.mistakes).some(m => m.qid === q.id && !m.cleared));
    return `<div class="tile ink exres tint" data-hue="${A.SUB[A.PAPER[I.key].sub].id}"><div class="ex-top"><div><h1 id="ex-h" tabindex="-1">${esc(I.name)}</h1><p class="sub">${esc(I.sit.name)}, ${minsOf(x.secs)} of ${minsOf(x.dur)} minutes used</p></div></div>
        <div class="exfig"><div><b>${g ? (g.g === 'U' ? 'U' : g.g) : '–'}</b><span>${g ? `on the ${A.SITTING[g.s]} boundaries` : 'No boundaries for this paper'}</span></div><div><b>${t.got}<small>/${I.max}</small></b><span>${nextUp(I, t.got) || Math.round(t.got / I.max * 100) + '%'}</span></div></div>
        <div class="exstrip res" aria-hidden="true">${I.qs.map(q => { const v = x.got[q.id]; return `<span style="flex-grow:${q.m}" data-tip="Question ${esc(q.n)}|${v === undefined ? 'Not marked' : `${v} of ${q.m}`}"><i style="width:${v === undefined ? 0 : v / q.m * 100}%"></i></span>`; }).join('')}</div></div>
      <div class="ex2"><div class="tile"><div class="th"><h2>Where the marks went</h2></div>${wrong.length ? `<div>${wrong.slice(0, 12).map(q => `<div class="exl"><b>−${q.m - x.got[q.id]}</b><div>${esc(q.label)}<small>Question ${esc(q.n)}${q.ans ? `, ${x.ans[q.id] ? `you chose ${x.ans[q.id]}, it’s ${q.ans}` : `left blank, it’s ${q.ans}`}` : `, ${x.got[q.id]} of ${q.m}`}</small></div>${ext(q.ms, 'Scheme', 'lnk')}</div>`).join('')}</div>${wrong.length > 12 ? `<p class="note">And ${wrong.length - 12} more.</p>` : ''}
          <div class="row">${left.length ? `<button data-exmist>Add ${left.length === 1 ? 'it' : `all ${left.length}`} to my mistakes</button>` : '<p class="sub">These are in your mistakes.</p>'}</div>` : '<p>You didn’t drop a mark.</p>'}</div>
        <div class="tile"><div class="th"><h2>Rate these again</h2></div>${topics.length ? topics.map(([id, y]) => `<div class="topic"><div class="tn">${esc(A.TOPIC[id].name)}<small>${y.got} of ${y.max}</small></div>${A.ragButtons(id)}</div>`).join('') + '<p class="note">Your plan follows these ratings.</p>' : '<p>Nothing to change.</p>'}
          ${slow.length ? `<h3>Took longest</h3>${slow.map(q => `<div class="exl"><b>${minsOf(x.time[q.id])}m</b><div>${esc(q.label)}<small>Question ${esc(q.n)}, worth about ${plural(minsOf(q.m * per), 'minute')}</small></div></div>`).join('')}` : ''}</div></div>
      <div class="row"><a class="btn primary" href="#subject/${I.p.sub}">Go to ${esc(A.SUB[I.p.sub].name)}</a><button data-exnew>Sit another paper</button></div>`;
  };

  let moved = false;
  A.render.exam = () => {
    const x = get();
    if (!x) { root.innerHTML = chooser(); return; }
    const I = info(x); root.innerHTML = x.phase === 'sit' ? sitting(x, I) : x.phase === 'mark' ? marking(x, I) : result(x, I);
    root.dataset.phase = x.phase; root.classList.toggle('mv', moved); moved = false;
  };
  const focus = s => root.querySelector(s)?.focus({ preventScroll: true });
  const go = i => { const x = get(), I = info(x); save(x, bank(x, Math.max(0, Math.min(I.qs.length - 1, i)), I.qs)); moved = true; A.render.exam(); };

  /* one second at a time, without redrawing the page */
  setInterval(() => {
    if (A.view !== 'exam') return; const x = get(), el = $('#exm-t'); if (x?.phase !== 'sit' || !el) return;
    const t = live(); if (t?.pausedAt) return; const I = info(x), [say, cls] = pace(x, I), p = $('#exm-p');
    el.textContent = clock(x); if (p.textContent !== say) { p.textContent = say; p.className = cls; }
  }, 1000);

  const finish = () => {
    const x = get(), I = info(x), end = { ...bank(x, x.cur, I.qs), phase: I.mc ? 'done' : 'mark' };
    if (live()) T.stop();
    const y = save(x, I.mc ? { ...end, got: Object.fromEntries(I.qs.map(q => [q.id, x.ans[q.id] === q.ans ? q.m : 0])) } : end);
    if (I.mc) record(y, I); A.closeModal(); A.route(); scrollTo(0, 0); focus('#ex-h');
  };
  const record = (x, I) => {
    const t = tally(x, I);
    A.put('attempts', A.uid(), { paper: I.key, sub: I.p.sub, score: t.got, max: I.max, series: I.sit.name, ser: I.ser, mins: minsOf(x.secs), note: '', at: Date.now() });
    I.qs.forEach(q => { if (x.got[q.id] !== undefined && (!q.ans || x.ans[q.id])) A.markQuestion(q.id, x.got[q.id], x.ans[q.id]); });
    A.markActive();
  };
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.exstart) return A.startPaper(d.exstart, d.ser);
    const x = get(); if (!x) return; const I = info(x);
    if (d.rate) { A.setRating(d.t, A.rating(d.t) === d.rate ? '' : d.rate); A.render.exam(); return focus(`[data-rate="${d.rate}"][data-t="${d.t}"]`); }
    if (d.exans) { const ans = { ...x.ans }; ans[d.q] === d.exans ? delete ans[d.q] : ans[d.q] = d.exans; save(x, { ans }); A.render.exam(); return focus(`[data-q="${d.q}"][data-exans="${d.exans}"]`); }
    if (d.exq !== undefined) { go(+d.exq); return focus('[data-exdone]'); }
    if ('exdone' in d) { const q = I.qs[x.cur], y = save(x, { done: { ...x.done, [q.id]: 1 } }), rest = I.qs.findIndex((z, i) => i > x.cur && !y.done[z.id]), any = I.qs.findIndex(z => !y.done[z.id]); go(rest >= 0 ? rest : any >= 0 ? any : Math.min(x.cur + 1, I.qs.length - 1)); return focus('[data-exdone]'); }
    if ('exflag' in d) { const id = I.qs[x.cur].id, flag = { ...x.flag }; flag[id] ? delete flag[id] : flag[id] = 1; save(x, { flag }); A.render.exam(); return focus('[data-exflag]'); }
    if ('expause' in d) { live().pausedAt ? T.resume() : T.pause(); A.render.exam(); return focus('[data-expause]'); }
    if ('exfinish' in d) {
      const open = I.qs.filter(q => !x.done[q.id] && !x.ans[q.id]).length, fl = Object.keys(x.flag).length;
      A.openModal('Finish this paper?', `<p>${open ? `${plural(open, 'question')} ${open === 1 ? 'isn’t' : 'aren’t'} ${I.mc ? 'answered' : 'ticked as done'}.` : 'You’ve been through every question.'}${fl ? ` ${fl === 1 ? 'One is' : fl + ' are'} still flagged.` : ''} ${I.mc ? 'Your answers are marked as soon as you finish.' : 'Next you mark it with Cambridge’s mark scheme.'}</p><div class="row"><button class="primary" id="exf-y">Finish</button><button id="exf-n">Keep going</button><button class="ghost" id="exf-d">Discard it</button></div>`);
      $('#exf-y').onclick = finish; $('#exf-n').onclick = A.closeModal; $('#exf-d').onclick = drop; return;
    }
    if (d.exgot !== undefined) { const got = { ...x.got }; got[d.q] === +d.exgot ? delete got[d.q] : got[d.q] = +d.exgot; save(x, { got }); A.render.exam(); return focus(`[data-q="${d.q}"][data-exgot="${d.exgot}"]`); }
    if ('exdrop' in d) return drop();
    if ('exsave' in d) { record(x, I); save(x, { phase: 'done' }); A.render.exam(); scrollTo(0, 0); return focus('#ex-h'); }
    if ('exmist' in d) {
      const qs = I.qs.filter(q => x.got[q.id] !== undefined && x.got[q.id] < q.m && !Object.values(st.mistakes).some(m => m.qid === q.id && !m.cleared));
      qs.forEach(q => A.put('mistakes', A.uid(), { at: Date.now(), redo: 0, qid: q.id, sub: q.sub, topic: q.topics[0], src: `${I.sit.name} Paper ${q.pn || I.p.p} Q${q.n}`, marks: q.m - x.got[q.id], q: q.label, mine: x.ans[q.id] || '', fix: q.ans || '', cause: '' }));
      A.toast(`${plural(qs.length, 'mistake')} added`); return A.render.exam();
    }
    if ('exnew' in d) { A.del('settings', 'exam'); A.render.exam(); scrollTo(0, 0); }
  });
  const drop = () => { A.openModal('Discard this paper?', '<p>Its answers and times are deleted and no score is saved.</p><div class="row"><button class="red" id="exd-y">Discard it</button><button id="exd-n">Keep it</button></div>'); $('#exd-n').onclick = A.closeModal; $('#exd-y').onclick = () => { if (live()) T.stop(); A.del('settings', 'exam'); A.closeModal(); A.route(); scrollTo(0, 0); }; };
  root.addEventListener('change', e => { const id = e.target.dataset.exnum; if (!id) return; const x = get(), q = A.question(id), got = { ...x.got }, v = e.target.value.trim(); v === '' ? delete got[id] : got[id] = Math.max(0, Math.min(q.m, Math.round(+v) || 0)); save(x, { got }); setTimeout(() => { const f = document.activeElement, s = f?.dataset?.exnum ? `[data-exnum="${f.dataset.exnum}"]` : f?.dataset?.exgot !== undefined ? `[data-q="${f.dataset.q}"][data-exgot="${f.dataset.exgot}"]` : ''; A.render.exam(); if (s) focus(s); }); });
  addEventListener('keydown', e => {
    if (A.view !== 'exam' || e.ctrlKey || e.metaKey || e.altKey || !/^[a-d]$/i.test(e.key) || $('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const x = get(); if (x?.phase !== 'sit') return; const I = info(x); if (!I.mc) return; const q = I.qs.find(y => !x.ans[y.id]); if (!q) return;
    e.preventDefault(); save(x, { ans: { ...x.ans, [q.id]: e.key.toUpperCase() } }); A.render.exam(); focus(`[data-q="${q.id}"][data-exans="${e.key.toUpperCase()}"]`);
  });
})();
