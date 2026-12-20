/* Timer engine, paper room, flashcards, focus timer and writing room. */
(() => {
  const { $, $$, esc } = A, st = A.state;

  /* ---------- one running timer at a time, kept across reloads ---------- */
  const TKEY = 'igcse-cc:timer';
  const T = A.timer = {
    get() { try { return JSON.parse(localStorage.getItem(TKEY) || 'null'); } catch { return null; } },
    set(t) { t ? localStorage.setItem(TKEY, JSON.stringify(t)) : localStorage.removeItem(TKEY); },
    start(o) { const t = { ...o, startAt: Date.now(), paused: 0, pausedAt: null, alerted: false }; T.set(t); return t; },
    elapsed(t = T.get()) { if (!t) return 0; const now = t.pausedAt || Date.now(); return (now - t.startAt - t.paused) / 1000; },
    remaining(t = T.get()) { return t ? t.dur - T.elapsed(t) : 0; },
    pause() { const t = T.get(); if (t && !t.pausedAt) { t.pausedAt = Date.now(); T.set(t); } },
    resume() { const t = T.get(); if (t && t.pausedAt) { t.paused += Date.now() - t.pausedAt; t.pausedAt = null; T.set(t); } },
    stop() { T.set(null); }
  };
  A.confirmReplaceTimer = (then) => {
    const t = T.get(); if (!t) return then();
    A.openModal('Stop the running timer?', `<p>${esc(t.label)} is still running. Starting this stops it${t.type === 'focus' ? ' without logging the time' : ''}.</p><div class="row"><button class="red" id="tr-yes">Stop it and start this</button><button id="tr-no">Keep it running</button></div>`);
    $('#tr-yes').onclick = () => { T.stop(); A.closeModal(); then(); }; $('#tr-no').onclick = A.closeModal;
  };

  /* ---------- paper room ---------- */
  const pr = { sub: '' };
  const attemptsFor = key => Object.entries(st.attempts).filter(([, a]) => a.paper === key).map(([id, a]) => ({ id, ...a })).sort((a, b) => b.at - a.at);
  A.render.papers = arg => {
    if (arg && A.SUB[arg]) pr.sub = arg;
    const t = T.get(), live = t && t.type === 'paper' && !t.exam ? t : null;
    const subs = A.S.filter(s => !pr.sub || s.id === pr.sub);
    const allAt = Object.values(st.attempts).filter(a => a.max > 0), avg = allAt.length ? Math.round(allAt.reduce((x, a) => x + a.score / a.max, 0) / allAt.length * 100) : null, top = allAt.filter(a => A.attemptGrade(a)?.g === 'A').length;
    $('#papers-root').innerHTML = `<div class="phead"><div><h1>Papers</h1><p class="sub">Sit a past paper under real exam timing, then log your score and the marks you dropped. Open the paper itself in another tab.</p></div>
      <div class="row"><a class="btn" href="#exam">Exam mode</a><select id="pr-sub" aria-label="Subject">${A.subjOptions(pr.sub, 'All subjects')}</select></div></div>
      ${live ? examPanel(live) : ''}${t?.exam ? '<div class="tile note-tile"><div class="row" style="margin:0"><b class="grow">You’re in the middle of a paper.</b><a class="btn primary" href="#exam">Back to it</a></div></div>' : ''}
      ${board(allAt, avg, top)}
      ${subs.map(s => `<section class="psub"><div class="sec-h" style="--c:${s.color}"><i></i><h2>${esc(s.name)}</h2><span class="sub">${esc(s.code)}</span><span class="grow"></span><a class="lnk" href="#insights/grades-${s.id}">Grade planner</a>${pr.sub ? '' : `<a class="lnk" href="${esc(window.OFFICIAL[s.id])}" target="_blank" rel="noopener">Official past papers ↗</a>`}</div>
        <div class="pgrid">${s.papers.map(p => paperCard({ ...p, sub: s.id, key: s.id + '-' + p.p })).join('')}</div></section>`).join('')}
      <div class="sh"><h2>Your attempts</h2></div><div class="tile"><div class="scroll" id="pr-hist"></div></div>
      <p class="note">Grades use Cambridge’s boundaries for the sitting you choose, or March 2026 if you don’t say. A is the top grade on a single paper. A* is only given for the whole subject.</p>`;
    const rows = Object.entries(st.attempts).map(([id, a]) => ({ id, ...a })).filter(a => !pr.sub || a.sub === pr.sub).sort((a, b) => b.at - a.at);
    $('#pr-hist').innerHTML = rows.length ? `<table class="stack"><thead><tr><th>Date</th><th>Paper</th><th>Series</th><th>Score</th><th>Grade</th><th>Time</th><th></th></tr></thead><tbody>${rows.map(a => {
      const pct = Math.round(a.score / a.max * 100), p = A.PAPER[a.paper];
      return `<tr><td>${esc(A.fmtDate(A.ymd(new Date(a.at))))}</td><td>${A.chip(a.sub)} ${esc(p ? p.p + ' ' + p.name : a.paper)}</td><td>${esc(a.series || '')}</td><td class="num">${a.score}/${a.max} (${pct}%)</td><td>${A.attemptGrade(a)?.g || ''}</td><td>${a.mins ? a.mins + ' min' : ''}</td><td><button class="small" data-delat="${esc(a.id)}">Delete</button></td></tr>`;
    }).join('')}</tbody></table>` : '<div class="empty">No papers logged yet. Pick one above and start the timer.</div>';
  };
  /* every paper in exam order: your best score, and the line you need for an A */
  function board(allAt, avg, top) {
    const bar = p => {
      const at = attemptsFor(p.key).filter(a => a.max > 0), b = at.length ? Math.round(Math.max(...at.map(a => a.score / a.max)) * 100) : null, gt = A.sitting(p.key, 'm26').gt, ga = gt?.[1] ? Math.round(gt[1] / gt[0] * 100) : null, n = esc(A.SUB[p.sub].name);
      return `<button data-start="${p.key}" style="--c:${A.SUB[p.sub].color}" class="${pr.sub && pr.sub !== p.sub ? 'dim' : ''}" aria-label="${n} Paper ${p.p}, ${b === null ? 'not sat yet' : 'best ' + b + '%'}" data-tip="${n} Paper ${p.p}|${b === null ? 'Not sat yet' : 'Best ' + b + '%'}${ga ? ', an A took ' + ga + '%' : ''}"><span class="tr">${b === null ? '' : `<i class="${ga && b >= ga ? 'in' : ''}" style="height:${b}%"></i>`}${ga ? `<u style="bottom:${ga}%"></u>` : ''}</span><span class="l" aria-hidden="true"><s style="--c:${A.SUB[p.sub].color}"></s><em>${p.p}</em></span></button>`;
    };
    return `<article class="tile pale pboard"><div class="bigfig"><b>${avg === null ? '–' : avg + '<small>%</small>'}</b><p>${allAt.length ? `average over ${allAt.length} ${allAt.length === 1 ? 'paper' : 'papers'}, ${top} at grade A` : 'Sit a paper and your score shows here'}</p></div>
      <div class="pbars" role="group" aria-label="Best score on each paper">${A.PAPERS.map(bar).join('')}</div>
      <p class="note">Your best score on each paper, in exam order. The dark line is what an A took in March 2026. Select a paper to sit it.${A.setting('ppFolder', '') ? '' : ' <a href="#settings">Add your past papers folder</a>'}</p></article>`;
  }
  function paperCard(p) {
    const at = attemptsFor(p.key), best = at.length ? Math.max(...at.map(a => Math.round(a.score / a.max * 100))) : null;
    const dl = A.daysBetween(A.today(), p.date);
    return `<article class="pcard" style="--c:${A.SUB[p.sub].color}">
      <div class="pc-top"><div><div class="sub">${esc(A.SUB[p.sub].code + '/' + p.p)}</div><div class="pt">${esc(p.name)}</div></div>
        ${best === null ? '' : `<div class="pc-best" data-tip="Best of ${at.length}|${at.length} ${at.length === 1 ? 'attempt' : 'attempts'}"><b>${best}%</b><small>best</small></div>`}</div>
      <div class="kv"><span class="when">${esc(A.fmtDate(p.date))}${dl >= 0 ? `, ${dl === 0 ? 'today' : dl === 1 ? 'tomorrow' : `in ${dl} days`}` : ''}</span><span>${p.dur} min, ${p.marks} marks</span></div>
      <div class="row"><button data-start="${p.key}" aria-label="Choose a past paper for ${esc(A.paperName(p))}">Start</button><button class="lnk" data-log="${p.key}">Log a score</button><a class="lnk" href="#cram/${p.key}">Cram sheet</a></div></article>`;
  }
  function examPanel(t) {
    const rem = T.remaining(t), over = rem < 0, pct = Math.min(1, T.elapsed(t) / t.dur);
    return `<div class="tile exam" id="exam-panel" style="--c:${A.SUB[t.sub]?.color || 'var(--accent)'}">
      <div class="ex-ring">${A.ring(1 - pct, { size: 220, w: 8, label: 'Time left' })}<div class="ex-in"><div class="bigtime ${over ? 'over' : ''}" id="ex-time">${over ? '+' : ''}${A.mmss(Math.abs(rem))}</div><div class="sub">${over ? 'over time' : 'left'}</div></div></div>
      <div><p class="eyebrow">Sitting now</p><h2>${esc(t.label)}</h2>${t.series ? `<p class="sub">${esc(t.series)}</p>` : ''}
      <p class="note" id="ex-note">${over ? 'Time’s up. In the real exam you’d stop now. Finish and log what you scored by this point.' : t.pausedAt ? 'Paused' : 'Pens down at ' + new Date(Date.now() + rem * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
      <div class="row"><button id="ex-pause">${t.pausedAt ? 'Resume' : 'Pause'}</button><button class="primary" id="ex-done">Finish and log score</button><button class="ghost" id="ex-cancel">Cancel</button></div></div></div>`;
  }
  A.tickPapers = () => {
    const t = T.get(); if (!t || t.type !== 'paper' || !$('#ex-time')) return;
    const rem = T.remaining(t), over = rem < 0;
    $('#ex-time').textContent = (over ? '+' : '') + A.mmss(Math.abs(rem)); $('#ex-time').classList.toggle('over', over);
    const arc = document.querySelector('#exam-panel .arc'); if (arc) arc.style.strokeDashoffset = (arc.getAttribute('stroke-dasharray') * Math.min(1, T.elapsed(t) / t.dur)).toFixed(1);
  };
  A.startPaper = (key, ser) => {
    const p = A.PAPER[key], x = ser ? A.sitting(key, ser) : null;
    A.confirmReplaceTimer(() => {
      A.openModal('Start ' + A.paperName(p), `<p>${esc(p.name)}, ${p.dur} minutes, ${p.marks} marks</p>
        <label for="ps-series">Which past paper are you sitting?</label><input id="ps-series" placeholder="e.g. Oct/Nov 2023 variant 2" value="${esc(x?.name || '')}">
        <label for="ps-dur">Time allowed (minutes)</label><input id="ps-dur" type="number" min="5" max="300" value="${p.dur}">
        <p class="note">${x?.old ? 'This sitting used an older format, so set the time printed on its front page. ' : ''}Have the paper open before you start. The timer keeps running if you switch tabs or reload.${ser && A.canSit(key, ser) ? ' You’ll go through it question by question, then mark it.' : ''}${A.setting('exam', null)?.phase === 'mark' ? ' <b>You haven’t finished marking your last paper. Starting this one drops it.</b>' : ''}</p>
        <div class="row"><button class="primary" id="ps-go">Start the clock</button></div>`);
      $('#ps-go').onclick = () => { T.start({ type: 'paper', paper: key, sub: p.sub, label: A.paperName(p) + ' ' + p.name, series: $('#ps-series').value.trim(), ...(ser && $('#ps-series').value.trim() === x.name ? { ser } : {}), dur: (+$('#ps-dur').value || p.dur) * 60 }); const ex = T.get(); A.closeModal(); A.markActive(); if (ex.ser && A.canSit(key, ex.ser)) { T.set({ ...ex, exam: 1 }); A.examBegin(`${key}-${ex.ser}`, ex.dur); } else { A.go('papers'); scrollTo(0, 0); } };
    });
  };
  A.logScore = (key, fromTimer, pre = {}) => {
    const p = A.PAPER[key], t = fromTimer ? T.get() : null, ser = (t ? t.ser : pre.ser) || '', sits = A.sittings(key), maxOf = s => sits.find(x => x.s === s)?.gt?.[0] || p.marks;
    const mins = t ? Math.round(T.elapsed(t) / 60) : '';
    A.openModal('Log your score: ' + A.paperName(p), `<div class="two"><div><label for="ls-score">Your mark</label><input id="ls-score" type="number" min="0" inputmode="numeric" value="${pre.score ?? ''}"></div>
      <div><label for="ls-max">Out of</label><input id="ls-max" type="number" min="1" value="${pre.max || maxOf(ser)}"></div></div>
      <p class="ls-g" id="ls-g" aria-live="polite"></p>
      <div class="two"><div><label for="ls-ser">Past paper</label><select id="ls-ser">${sits.map(x => `<option value="${x.s}" ${x.s === ser ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}<option value="" ${ser ? '' : 'selected'}>Another paper</option></select></div><div><label for="ls-mins">Minutes taken</label><input id="ls-mins" type="number" value="${mins}"></div></div>
      <div id="ls-o" ${ser ? 'hidden' : ''}><label for="ls-series">Which one?</label><input id="ls-series" value="${esc(ser ? '' : t?.series || '')}" placeholder="e.g. Oct/Nov 2023 variant 1"></div>
      <label for="ls-note">Notes (what went wrong, timing)</label><textarea id="ls-note" style="min-height:60px"></textarea>
      <div class="row"><button class="primary" id="ls-save">Save score</button><button id="ls-savem">Save and log mistakes</button></div>`);
    const tell = () => {
      const v = $('#ls-score').value, m = +$('#ls-max').value, s = $('#ls-ser').value, g = v !== '' && m > 0 && +v <= m ? A.paperGrade(key, +v, m, s) : null;
      $('#ls-g').textContent = g ? `${g.g === 'U' ? 'Below grade G' : 'Grade ' + g.g} on the ${A.SITTING[g.s]} boundaries` : '';
    };
    $('#ls-score').oninput = $('#ls-max').oninput = tell;
    $('#ls-ser').onchange = e => { $('#ls-max').value = maxOf(e.target.value); $('#ls-o').hidden = !!e.target.value; tell(); };
    tell();
    const save = then => {
      const score = +$('#ls-score').value, max = +$('#ls-max').value;
      if (!(max > 0) || $('#ls-score').value === '' || score < 0 || score > max) { A.toast('Enter a mark between 0 and ' + (max || p.marks)); return; }
      const s = $('#ls-ser').value, series = s ? A.sitting(key, s).name : $('#ls-series').value.trim();
      A.put('attempts', A.uid(), { paper: key, sub: p.sub, score, max, series, ...(s ? { ser: s } : {}), mins: +$('#ls-mins').value || 0, note: $('#ls-note').value.trim(), at: Date.now() });
      if (fromTimer) T.stop();
      A.markActive(); A.closeModal(); A.toast(`Saved: ${Math.round(score / max * 100)}%`);
      if (then) A.mistakeForm(null, { sub: p.sub, src: (series ? series + ' ' : '') + 'Paper ' + p.p }); else A.route();
    };
    $('#ls-save').onclick = () => save(false); $('#ls-savem').onclick = () => save(true);
  };
  $('#papers-root').addEventListener('change', e => { if (e.target.id === 'pr-sub') { pr.sub = e.target.value; A.render.papers(); } });
  $('#papers-root').addEventListener('click', e => {
    const s = e.target.closest('[data-start]'); if (s) A.paperSheet(s.dataset.start);
    const l = e.target.closest('[data-log]'); if (l) A.logScore(l.dataset.log);
    const d = e.target.closest('[data-delat]'); if (d) { A.del('attempts', d.dataset.delat); A.render.papers(); }
    if (e.target.id === 'ex-pause') { const t = T.get(); t.pausedAt ? T.resume() : T.pause(); A.render.papers(); }
    if (e.target.id === 'ex-done') A.logScore(T.get().paper, true);
    if (e.target.id === 'ex-cancel') { A.openModal('Cancel this paper?', '<p>The timer stops and nothing is logged.</p><div class="row"><button class="red" id="xc-yes">Cancel the paper</button><button id="xc-no">Keep going</button></div>'); $('#xc-yes').onclick = () => { T.stop(); A.closeModal(); A.render.papers(); }; $('#xc-no').onclick = A.closeModal; }
  });

  /* ---------- flashcards (spaced repetition) ---------- */
  const fc = { sub: '', q: '' };
  const DAY = 864e5;
  A.allCards = () => {
    const out = window.BUILTIN_CARDS.map(c => ({ ...c, ...(st.cards[c.id] || {}) }));
    Object.entries(st.cards).forEach(([id, c]) => { if (c.custom) out.push({ id, ...c }); });
    return out.filter(c => !c.deleted);
  };
  const isNew = c => !c.reps && !c.lapses && !c.due;
  const newToday = () => A.setting('newSeen', {})[A.today()] || 0;
  A.dueCards = sub => {
    const now = Date.now(), all = A.allCards().filter(c => !c.suspended && (!sub || c.sub === sub));
    const due = all.filter(c => !isNew(c) && c.due <= now).sort((a, b) => a.due - b.due);
    const allow = Math.max(0, +A.setting('newPerDay', 20) - newToday());
    const fresh = all.filter(isNew).sort((a, b) => {
      const pa = A.nextPaper(a.sub)?.date || '9', pb = A.nextPaper(b.sub)?.date || '9';
      return pa.localeCompare(pb) || a.id.localeCompare(b.id, undefined, { numeric: true });
    }).slice(0, allow);
    return [...due, ...fresh];
  };
  const nextState = (c, g) => {
    let { ease = 2.5, ivl = 0, reps = 0, lapses = 0 } = c;
    let due;
    if (g === 0) { reps = 0; lapses++; ease = Math.max(1.3, ease - 0.2); ivl = 0; due = Date.now() + 10 * 60e3; }
    else {
      if (reps === 0) ivl = [0, 1, 1, 3][g];
      else if (reps === 1) ivl = [0, 2, 3, 6][g];
      else ivl = Math.round(ivl * [0, 1.2, ease, ease * 1.3][g]);
      ivl = Math.max(1, Math.min(ivl, 60));
      ease = Math.max(1.3, ease + [0, -0.15, 0, 0.15][g]); reps++;
      due = A.parseD(A.addDays(A.today(), ivl)).getTime() + 4 * 3600e3;
    }
    return { ease, ivl, reps, lapses, due, last: Date.now() };
  };
  /* one answer on one card, from a review or a study session */
  A.gradeCard = (c, g) => {
    if (isNew(c)) { const ns = { ...A.setting('newSeen', {}) }; ns[A.today()] = (ns[A.today()] || 0) + 1; Object.keys(ns).forEach(d => d < A.addDays(A.today(), -7) && delete ns[d]); A.setSetting('newSeen', ns); }
    A.put('cards', c.id, { ...(st.cards[c.id] || {}), ...nextState(c, g) }); A.markActive();
  };
  const ivlLabel = A.cardGap = (c, g) => { const s = nextState(c, g); return g === 0 ? '10 min' : s.ivl === 1 ? '1 day' : s.ivl + ' days'; };
  const KINDS = { formula: 'Formula', definition: 'Definition', quote: 'Quote', vocab: 'Vocab', fact: 'Fact' };
  A.render.cards = arg => {
    if (arg !== undefined && (A.SUB[arg] || arg === '')) fc.sub = arg;
    const all = A.allCards(), now = Date.now();
    const cnt = sid => A.dueCards(sid).length;
    const list = all.filter(c => (!fc.sub || c.sub === fc.sub) && (!fc.q || (c.f + ' ' + c.b).toLowerCase().includes(fc.q)));
    const deckN = sid => all.filter(c => !sid || c.sub === sid).length;
    const learntN = sid => all.filter(c => (!sid || c.sub === sid) && c.reps >= 2).length;
    $('#cards-root').innerHTML = `<div class="phead"><div><h1>Flashcards</h1><p class="sub">${all.length} cards: formulas, definitions, tests, Midsummer quotes and Spanish vocab. Cards you miss come back in minutes, and ones you know drift days apart.</p></div>
      <div class="row"><button id="c-add">Add a card</button></div></div>
      <div class="tile due${!fc.sub ? ' pale' : ` tint" data-hue="${A.SUB[fc.sub].id}`}"><div class="lead"><div class="num">${cnt(fc.sub)}</div><p>${cnt(fc.sub) === 1 ? 'card' : 'cards'} due${fc.sub ? ' in ' + esc(A.SUB[fc.sub].name) : ' today'}. You’ve learnt ${learntN(fc.sub)} of ${deckN(fc.sub)}.</p>
          <div class="row"><button class="primary" id="c-review" ${cnt(fc.sub) ? '' : 'disabled'}>Review now</button><button class="ghost" id="c-cram">Practise all</button></div></div>
        <div class="decks" id="c-subjects">${[{ id: '', name: 'All decks', color: 'var(--ink)' }, ...A.S].map(s => `<button data-s="${s.id}" class="deck ${fc.sub === s.id ? 'on' : ''}" style="--c:${s.color}" aria-pressed="${fc.sub === s.id}"><i class="dot"></i><span>${esc(s.name)}</span><small>${deckN(s.id)} cards</small><b>${cnt(s.id)} due</b></button>`).join('')}</div></div>
      <div class="sh"><h2>${fc.sub ? esc(A.SUB[fc.sub].name) + ' cards' : 'All cards'}</h2><span class="sub">${newToday()} new today, limit ${A.setting('newPerDay', 20)}</span></div>
      <div class="toolbar"><input id="c-search" type="search" placeholder="Search cards" value="${esc(fc.q)}" aria-label="Search cards"></div>
      <div class="tile list-tile" id="c-list">${list.length ? list.slice(0, 300).map(c => `<div class="cardrow" data-id="${esc(c.id)}" style="--c:${A.SUB[c.sub].color}"><div><div class="tag">${A.chip(c.sub)}<span>${esc(KINDS[c.kind] || '')}${c.custom ? ', yours' : ''}${c.suspended ? ', hidden' : ''}</span></div><div class="cf">${esc(c.f)}</div></div>
        <div class="cb sub">${esc(c.b)}</div>
        <div class="tact"><span class="pill-s ${isNew(c) ? '' : c.due <= now ? 'warn' : 'ok'}">${isNew(c) ? 'New' : c.due <= now ? 'Due' : 'In ' + Math.max(1, Math.round((c.due - now) / DAY)) + 'd'}</span>${c.custom ? '<button class="small ghost" data-cedit>Edit</button>' : ''}<button class="small ghost" data-csus>${c.suspended ? 'Unhide' : 'Hide'}</button></div></div>`).join('') + (list.length > 300 ? `<p class="note">Showing 300 of ${list.length}. Search to narrow it down.</p>` : '') : '<div class="empty">No cards match.</div>'}</div>`;
  };
  A.reviewCards = (sub, cram, only) => {
    let q = only ? [...only] : cram ? A.allCards().filter(c => !c.suspended && (!sub || c.sub === sub)).sort(() => Math.random() - 0.5).slice(0, 40) : A.dueCards(sub);
    if (!q.length) { A.toast('Nothing due. Come back later or practise all cards.'); return; }
    let i = 0, right = 0, n = 0;
    const show = () => {
      if (i >= q.length) { $('#mb').innerHTML = `<div class="done-ill">${A.ring(n ? right / n : 0, { size: 120, w: 7, label: right + ' remembered' })}<b>${n}</b></div><p class="center">cards reviewed, ${right} remembered. ${cram ? '' : 'Missed cards come back in 10 minutes.'}</p><div class="row"><button class="primary" id="rv-done">Done</button>${cram ? '' : '<button id="rv-more">Check for more due</button>'}</div>`; $('#rv-done').onclick = () => { A.closeModal(); A.route(); }; $('#rv-more') && ($('#rv-more').onclick = () => A.reviewCards(sub)); return; }
      const c = { ...q[i], ...(st.cards[q[i].id] || {}) };
      $('#mb').innerHTML = `<div class="qnum">${i + 1} of ${q.length}, ${esc(A.SUB[c.sub].name)}, ${esc(KINDS[c.kind] || '')}${isNew(c) ? ', new' : ''}</div>
        <div class="flash" id="rv-card" style="--c:${A.SUB[c.sub].color}"><div class="flip"><div class="face front"><span class="fk">${esc(A.SUB[c.sub].name)}, ${esc(KINDS[c.kind] || '')}</span><div class="fx">${esc(c.f)}</div><span class="fh">Select the card to turn it over</span></div><div class="face back" id="rv-back"><span class="fk">Answer</span><div class="fx">${esc(c.b)}</div></div></div></div>
        <div class="row" id="rv-a"><button class="primary" id="rv-show">Show answer</button>${c.sub === 'spa' ? '<button id="rv-say">Hear it</button>' : ''}</div>
        <div class="grade" id="rv-g" hidden>${['Again', 'Hard', 'Good', 'Easy'].map((l, g) => `<button data-g="${g}" class="gr gr${g}${g === 2 ? ' primary' : ''}">${l}<small>${cram ? '' : ivlLabel(c, g)}</small></button>`).join('')}</div>
        <p class="note keys">Keys: Space turns the card over, then 1 to 4.</p>`;
      $('#rv-show').onclick = () => { $('#rv-card').classList.add('flipped'); $('#rv-g').hidden = false; $('#rv-show').hidden = true; };
      $('#rv-card').onclick = () => { if (!$('#rv-show').hidden) $('#rv-show').click(); };
      $('#rv-say') && ($('#rv-say').onclick = () => A.speak(c.f.split('(')[0]));
      $$('#rv-g [data-g]').forEach(b => b.onclick = () => {
        const g = +b.dataset.g; n++; if (g > 0) right++;
        if (!cram) {
          A.gradeCard(c, g);
          if (g === 0) q.push(q[i]);
        }
        A.markActive(); i++;
        show();
      });
    };
    A.openModal('Flashcards', ''); show();
  };
  document.addEventListener('keydown', e => {
    if (!$('#modal').open || !$('#rv-a') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
    if (e.key === ' ' && !$('#rv-show').hidden) { e.preventDefault(); $('#rv-show').click(); }
    else if (/^[1-4]$/.test(e.key) && !$('#rv-g').hidden) $(`#rv-g [data-g="${+e.key - 1}"]`).click();
  });
  const cardForm = id => {
    const c = id ? st.cards[id] : { sub: fc.sub || 'phys', kind: 'fact', f: '', b: '' };
    A.openModal(id ? 'Edit card' : 'Add a card', `<div class="two"><div><label for="cf-sub">Subject</label><select id="cf-sub">${A.subjOptions(c.sub)}</select></div>
      <div><label for="cf-kind">Type</label><select id="cf-kind">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}" ${k === c.kind ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div>
      <label for="cf-f">Front</label><textarea id="cf-f" style="min-height:70px">${esc(c.f)}</textarea>
      <label for="cf-b">Back</label><textarea id="cf-b" style="min-height:70px">${esc(c.b)}</textarea>
      <div class="row"><button class="primary" id="cf-save">${id ? 'Save' : 'Add card'}</button>${id ? '<button class="red" id="cf-del">Delete card</button>' : '<button id="cf-more">Add and make another</button>'}</div>`);
    const save = more => {
      const f = $('#cf-f').value.trim(), b = $('#cf-b').value.trim(); if (!f || !b) { A.toast('Fill in both sides'); return; }
      A.put('cards', id || 'c-' + A.uid(), { ...(id ? c : {}), custom: true, sub: $('#cf-sub').value, kind: $('#cf-kind').value, f, b, at: c.at || Date.now() });
      if (more) { $('#cf-f').value = ''; $('#cf-b').value = ''; $('#cf-f').focus(); A.toast('Card added'); } else { A.closeModal(); A.render.cards(); }
    };
    $('#cf-save').onclick = () => save(false);
    $('#cf-more') && ($('#cf-more').onclick = () => save(true));
    $('#cf-del') && ($('#cf-del').onclick = () => { A.del('cards', id); A.closeModal(); A.render.cards(); });
  };
  $('#cards-root').addEventListener('click', e => {
    const s = e.target.closest('#c-subjects [data-s]'); if (s) { fc.sub = s.dataset.s; A.render.cards(); return; }
    if (e.target.id === 'c-review') A.reviewCards(fc.sub);
    if (e.target.id === 'c-cram') A.reviewCards(fc.sub, true);
    if (e.target.id === 'c-add') cardForm();
    const row = e.target.closest('.cardrow'); if (!row) return; const id = row.dataset.id;
    if (e.target.closest('[data-cedit]')) cardForm(id);
    if (e.target.closest('[data-csus]')) { const cur = st.cards[id] || {}; A.put('cards', id, { ...cur, suspended: !cur.suspended }); A.render.cards(); }
  });
  $('#cards-root').addEventListener('input', e => { if (e.target.id === 'c-search') { fc.q = e.target.value.toLowerCase(); const pos = e.target.selectionStart; A.render.cards(); const i = $('#c-search'); i.focus(); i.setSelectionRange(pos, pos); } });

  /* ---------- focus (Pomodoro) ---------- */
  const fo = { mode: 'focus', sub: '', what: '' };
  const LEN = m => +A.setting(m === 'focus' ? 'fLen' : m === 'short' ? 'sLen' : 'lLen', m === 'focus' ? 25 : m === 'short' ? 5 : 15);
  const MODE = { focus: 'Focus', short: 'Short break', long: 'Long break' };
  A.startFocus = (mins, sub, what) => A.confirmReplaceTimer(() => {
    fo.mode = 'focus'; if (sub) fo.sub = sub; if (what !== undefined) fo.what = what;
    T.start({ type: 'focus', mode: 'focus', sub: fo.sub || 'imath', what: fo.what, label: A.SUB[fo.sub || 'imath'].name + ' focus', dur: (mins || LEN('focus')) * 60 });
    A.go('focus');
  });
  A.render.focus = () => {
    if (A.focusPreset) { fo.sub = A.focusPreset.sub; fo.what = A.focusPreset.what; A.focusPreset = null; }
    const t = T.get(), live = t && t.type === 'focus' ? t : null;
    if (live) { fo.mode = live.mode; fo.sub = live.sub; fo.what = live.what || ''; }
    if (!fo.sub) fo.sub = A.PAPERS.find(p => p.date >= A.today())?.sub || 'imath';
    const td = A.today(), sess = Object.entries(st.sessions).map(([id, s]) => ({ id, ...s }));
    const today = sess.filter(s => s.day === td).sort((a, b) => b.at - a.at);
    const totals = {}; sess.forEach(s => totals[s.sub] = (totals[s.sub] || 0) + s.mins);
    const maxT = Math.max(1, ...Object.values(totals));
    const weekStart = A.addDays(td, -6), week = sess.filter(s => s.day >= weekStart).reduce((a, s) => a + s.mins, 0);
    const all = sess.reduce((a, s) => a + s.mins, 0);
    const hm = m => (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min');
    const S0 = A.SUB[fo.sub] || A.S[0];
    $('#focus-root').innerHTML = `<div class="phead"><div><h1>Focus</h1><p class="sub">Pick a subject and start. Every finished session counts toward your hours.</p></div></div>
      <div class="bento b-focus">
      <div class="tile focus-tile s2 r2 tint" style="--c:${S0.color}" data-hue="${S0.id}">
        <div class="seg" id="f-mode">${Object.entries(MODE).map(([k, v]) => `<button data-m="${k}" class="${fo.mode === k ? 'on' : ''}" ${live ? 'disabled' : ''}>${v}</button>`).join('')}</div>
        <div class="fring ${live && !live.pausedAt ? 'running' : ''}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="none" stroke="var(--track)" stroke-width="6"/><circle id="f-arc" transform="rotate(-90 50 50)" cx="50" cy="50" r="45" fill="none" stroke="var(--blue)" stroke-width="6" stroke-linecap="round" stroke-dasharray="282.74" stroke-dashoffset="${live ? 282.74 * (Math.max(0, T.remaining(live)) / live.dur) : 0}"/></svg>
          <div class="in"><div class="t" id="f-time">${A.mmss(live ? T.remaining(live) : LEN(fo.mode) * 60)}</div><div class="sub" id="f-label">${live ? (live.pausedAt ? 'Paused' : '<b class="now">Now</b> ' + esc(MODE[fo.mode].toLowerCase())) : MODE[fo.mode]}</div></div></div>
        <div class="two"><div><label for="f-sub">Subject</label><select id="f-sub" ${live ? 'disabled' : ''}>${A.subjOptions(fo.sub)}</select></div><div><label for="f-what">Working on</label><input id="f-what" value="${esc(fo.what)}" placeholder="e.g. Paper 42 Nov 2024" ${live ? 'disabled' : ''}></div></div>
        <div class="row center">${live ? `<button class="primary" id="f-pause">${live.pausedAt ? 'Resume' : 'Pause'}</button><button id="f-finish">${live.mode === 'focus' ? 'Finish early and log' : 'End break'}</button><button class="ghost" id="f-stop">Discard</button>` : `<button class="primary" id="f-start">Start ${LEN(fo.mode)} min</button>`}</div>
        <p class="note center">${A.setting('pomos', {})[td] || 0} focus sessions today. Every fourth break is a long one.</p>
      </div>
      <div class="tile s2"><div class="th"><h3>Today</h3><b>${hm(today.reduce((a, s) => a + s.mins, 0))}</b></div>${today.length ? `<div class="sess">${today.map(s => `<div class="srow" style="--c:${A.SUB[s.sub].color}">${A.chip(s.sub)}<span class="grow">${esc(s.what || '')}</span><b>${s.mins} min</b><button class="iconbtn" data-delsess="${esc(s.id)}" aria-label="Delete session" data-tip="Delete session">${A.icon('trash', '', 16)}</button></div>`).join('')}</div>` : '<p class="sub">No sessions yet today.</p>'}
        <div class="row"><button class="small" id="f-log">Log time by hand</button></div></div>
      <div class="tile s2"><div class="th"><h3>Hours by subject</h3><span class="sub">${hm(week)} this week, ${hm(all)} in total</span></div>
        ${all ? `<div class="hbars">${A.S.map(s => ({ s, m: totals[s.id] || 0 })).sort((a, b) => b.m - a.m).map(({ s, m }) => `<div class="hb" style="--c:${s.color}">${A.chip(s.id)}<span class="hb-t"><i style="width:${m / maxT * 100}%"></i></span><b>${hm(m)}</b></div>`).join('')}</div>` : '<p class="sub">Your first session shows up here.</p>'}</div>
      </div>`;
    A.tickFocus();
  };
  A.tickFocus = () => {
    const t = T.get(); if (!$('#f-time') || !t || t.type !== 'focus') return;
    const rem = Math.max(0, T.remaining(t));
    $('#f-time').textContent = A.mmss(rem);
    $('#f-arc').style.strokeDashoffset = String(282.74 * (rem / t.dur));
  };
  const logSession = A.logTime = (sub, mins, what) => { if (mins < 1) return; A.put('sessions', A.uid(), { sub, mins: Math.round(mins), what: what || '', day: A.today(), at: Date.now() }); A.markActive(); };
  A.timerDone = t => { // called once when any timer reaches zero
    A.beep();
    if (t.type === 'focus') {
      if (t.mode === 'focus') {
        logSession(t.sub, t.dur / 60, t.what);
        const p = { ...A.setting('pomos', {}) }; p[A.today()] = (p[A.today()] || 0) + 1; A.setSetting('pomos', p);
        fo.mode = p[A.today()] % 4 === 0 ? 'long' : 'short';
        if (A.setting('voice', 1) == 1) A.speak('Focus session done. Take a break.', 'en-GB');
        A.toast('Session logged. Take a break.');
      } else { fo.mode = 'focus'; if (A.setting('voice', 1) == 1) A.speak('Break over. Back to it.', 'en-GB'); }
      T.stop(); if (A.view === 'focus') A.render.focus();
    } else if (t.type === 'paper') { if (A.setting('voice', 1) == 1) A.speak('Time is up. Pens down.', 'en-GB'); if (A.view === 'papers') A.render.papers(); }
    else if (t.type === 'write') { if (A.setting('voice', 1) == 1) A.speak('Time is up.', 'en-GB'); }
  };
  $('#focus-root').addEventListener('click', e => {
    const m = e.target.closest('#f-mode [data-m]'); if (m) { fo.mode = m.dataset.m; A.render.focus(); }
    if (e.target.id === 'f-start') {
      fo.sub = $('#f-sub').value; fo.what = $('#f-what').value.trim();
      A.confirmReplaceTimer(() => { T.start({ type: 'focus', mode: fo.mode, sub: fo.sub, what: fo.what, label: (fo.mode === 'focus' ? A.SUB[fo.sub].name + ' focus' : MODE[fo.mode]), dur: LEN(fo.mode) * 60 }); A.render.focus(); });
    }
    if (e.target.id === 'f-pause') { const t = T.get(); t.pausedAt ? T.resume() : T.pause(); A.render.focus(); }
    if (e.target.id === 'f-finish') { const t = T.get(); if (t.mode === 'focus') logSession(t.sub, T.elapsed(t) / 60, t.what); fo.mode = t.mode === 'focus' ? 'short' : 'focus'; T.stop(); A.render.focus(); }
    if (e.target.id === 'f-stop') { T.stop(); A.render.focus(); }
    const ds = e.target.closest('[data-delsess]'); if (ds) { A.del('sessions', ds.dataset.delsess); A.render.focus(); }
    if (e.target.id === 'f-log') {
      A.openModal('Log study time', `<div class="two"><div><label for="lg-sub">Subject</label><select id="lg-sub">${A.subjOptions(fo.sub)}</select></div><div><label for="lg-min">Minutes</label><input id="lg-min" type="number" min="1" max="600" value="45"></div></div>
        <label for="lg-what">What you did</label><input id="lg-what"><div class="row"><button class="primary" id="lg-save">Log it</button></div>`);
      $('#lg-save').onclick = () => { logSession($('#lg-sub').value, +$('#lg-min').value || 0, $('#lg-what').value.trim()); A.closeModal(); A.render.focus(); };
    }
  });
  $('#focus-root').addEventListener('change', e => { if (e.target.id === 'f-sub') fo.sub = e.target.value; if (e.target.id === 'f-what') fo.what = e.target.value; });

  /* ---------- writing room (timed writing, self-assessed) ---------- */
  const WT = {
    fle_comp: { name: 'English composition (Paper 2 Section B)', sub: 'fle', mins: 45, words: [350, 450], prompts: ['Write a description of a market as it closes for the day.', 'Write a story that begins with the sound of a door closing somewhere in an empty house.', 'Describe a place you knew well as a child, now and as you remember it.', 'Write a story called “The Last Train”.', 'Describe a crowded place just before a storm.'],
      checks: ['Clear structure with a deliberate opening and ending', 'Ideas developed, not just listed', 'Precise vocabulary chosen for effect', 'Varied sentence structures and openings', 'Paragraphs used well', 'Accurate spelling, punctuation and grammar'] },
    fle_dw: { name: 'English directed writing (Paper 2 Section A)', sub: 'fle', mins: 45, words: [250, 350], prompts: ['Write a speech for your school assembly arguing for or against banning phones during the school day, using ideas from two texts you have read on the topic.', 'Write a letter to your local council about whether a park should be turned into a car park, evaluating views from two articles.', 'Write an article for a school magazine about whether homework should be abolished, using and evaluating ideas from two texts.'],
      checks: ['Uses ideas from both texts', 'Evaluates the ideas, not just repeats them', 'Right form, audience and register', 'Clear line of argument', 'Opening and conclusion fit the form', 'Accurate spelling, punctuation and grammar'] },
    lit_poem: { name: 'Literature poetry essay (Paper 1)', sub: 'lit', mins: 45, words: [500, 800], prompts: ['How does the poet vividly convey feelings about a place in one poem you have studied?', 'Explore the ways in which a poet you have studied presents memory.', 'In what ways does a poem you have studied make loss so moving?'],
      checks: ['Answers the exact question in every paragraph', 'Short, well-chosen quotations', 'Analyses language, form and structure, not just content', 'Explores effects on the reader', 'Shows personal, sensitive response', 'Clear conclusion'] },
    lit_drama: { name: 'Literature drama essay (Midsummer, Paper 3)', sub: 'lit', mins: 45, words: [500, 800], prompts: ['How does Shakespeare make the quarrel between the lovers in the woods so entertaining?', 'Explore how Shakespeare presents Bottom.', 'To what extent does Shakespeare present love as foolish in A Midsummer Night’s Dream?', 'How does Shakespeare make the play’s ending so satisfying?'],
      checks: ['Answers the question throughout', 'Precise references and quotations', 'Comments on dramatic methods (staging, dramatic irony, verse and prose)', 'Explores Shakespeare’s purposes and audience response', 'Well-structured argument', 'Clear conclusion'] },
    spa_w: { name: 'Spanish writing (Paper 4 longer task)', sub: 'spa', mins: 30, words: [130, 140], prompts: ['Escribe un correo a un amigo sobre tus últimas vacaciones. Menciona adónde fuiste, qué hiciste, qué te gustó y adónde irás el año que viene.', 'Escribe un artículo sobre tu instituto: describe un día típico, una actividad que hiciste recientemente, tu opinión y tus planes para el futuro.', 'Escribe sobre el medio ambiente en tu ciudad: los problemas, lo que hiciste para ayudar y lo que se debería hacer.'],
      checks: ['Covered every bullet point of the task', 'Past, present and future tenses', 'Opinions with reasons', 'Connectives to link ideas', 'Within the word count', 'Checked accents and agreements'] }
  };
  const wr = { type: 'fle_comp', prompt: '' };
  const DKEY = 'igcse-cc:draft';
  const words = s => (s.trim().match(/\S+/g) || []).length;
  A.render.write = () => {
    const live = T.get()?.type === 'write' ? T.get() : null;
    const draft = (() => { try { return JSON.parse(localStorage.getItem(DKEY) || 'null'); } catch { return null; } })();
    if (draft) { wr.type = draft.type; wr.prompt = draft.prompt; }
    const w = WT[wr.type];
    const essays = Object.entries(st.essays).map(([id, e]) => ({ id, ...e })).sort((a, b) => b.at - a.at);
    $('#write-root').innerHTML = `<h1>Writing room</h1><p class="sub">Timed writing with a word counter and a self-check against what examiners reward. Your drafts save as you type.</p>
      <div class="card wstage tint" data-hue="${A.SUB[w.sub].id}"><div class="two"><div><label for="w-type">Type</label><select id="w-type" ${draft ? 'disabled' : ''}>${Object.entries(WT).map(([k, v]) => `<option value="${k}" ${k === wr.type ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></div>
        <div><label for="w-prompt">Question</label><select id="w-prompt" ${draft ? 'disabled' : ''}>${w.prompts.map(p => `<option ${p === wr.prompt ? 'selected' : ''}>${esc(p)}</option>`).join('')}<option value="__own" ${wr.prompt && !w.prompts.includes(wr.prompt) ? 'selected' : ''}>My own question…</option></select></div></div>
        <input id="w-own" placeholder="Type or paste your question" value="${esc(wr.prompt && !w.prompts.includes(wr.prompt) ? wr.prompt : '')}" ${wr.prompt && !w.prompts.includes(wr.prompt) ? '' : 'hidden'} style="margin-top:12px">
        <div class="qtext" id="w-q">${esc(wr.prompt || w.prompts[0])}</div>
        <div class="wbar"><span class="wfig"><span id="w-count">${draft ? words(draft.text) : 0}</span>words, aim for ${w.words[0]}–${w.words[1]}</span><span class="wfig"><b id="w-time">${live ? A.mmss(T.remaining(live)) : w.mins + ':00'}</b>left</span><span style="flex:1"></span>
          ${draft ? '' : `<button class="primary" id="w-start">Start ${w.mins} min</button>`}</div><div class="wprog" aria-hidden="true"><i id="w-prog" style="width:${draft ? Math.min(100, words(draft.text) / w.words[0] * 100) : 0}%"></i></div></div>
      <div class="card wpaper">
        <textarea id="w-text" class="essay" placeholder="${draft ? '' : 'Press Start, then write here.'}" ${draft ? '' : 'disabled'} spellcheck="${wr.type === 'spa_w' ? 'false' : 'true'}" lang="${wr.type === 'spa_w' ? 'es' : 'en'}">${esc(draft?.text || '')}</textarea>
        ${draft ? '<div class="row"><button class="primary" id="w-finish">Finish and check it</button><button class="ghost" id="w-discard">Discard draft</button></div>' : ''}</div>
      <div class="card"><h2>Past pieces</h2>${essays.length ? essays.map(e => `<details class="essayrow"><summary>${A.chip(WT[e.type]?.sub || 'fle')} <b>${esc(A.fmtDate(A.ymd(new Date(e.at))))}</b>, ${esc(WT[e.type]?.name || '')}, ${e.words} words, self-check ${e.score}/${e.of}${e.level ? ', level ' + esc(e.level) : ''}</summary><p class="sub">${esc(e.prompt)}</p><div class="ans">${esc(e.text)}</div><div class="row"><button class="small" data-delessay="${esc(e.id)}">Delete</button></div></details>`).join('') : '<p class="sub">Nothing saved yet.</p>'}</div>`;
  };
  A.tickWrite = () => { const t = T.get(); if (t?.type === 'write' && $('#w-time')) { const r = T.remaining(t); $('#w-time').textContent = (r < 0 ? '+' : '') + A.mmss(Math.abs(r)); $('#w-time').classList.toggle('over', r < 0); } };
  $('#write-root').addEventListener('change', e => {
    if (e.target.id === 'w-type') { wr.type = e.target.value; wr.prompt = ''; A.render.write(); }
    if (e.target.id === 'w-prompt') { if (e.target.value === '__own') { $('#w-own').hidden = false; $('#w-own').focus(); } else { wr.prompt = e.target.value; $('#w-own').hidden = true; $('#w-q').textContent = wr.prompt; } }
  });
  $('#write-root').addEventListener('input', e => {
    if (e.target.id === 'w-own') { wr.prompt = e.target.value; $('#w-q').textContent = wr.prompt; }
    if (e.target.id === 'w-text') { const n = words(e.target.value); $('#w-count').textContent = n; $('#w-prog').style.width = Math.min(100, n / WT[wr.type].words[0] * 100) + '%'; const d = JSON.parse(localStorage.getItem(DKEY) || 'null'); if (d) { d.text = e.target.value; localStorage.setItem(DKEY, JSON.stringify(d)); } }
  });
  $('#write-root').addEventListener('click', e => {
    if (e.target.id === 'w-start') {
      const w = WT[wr.type]; const prompt = wr.prompt || w.prompts[0]; if (!prompt.trim()) { A.toast('Add a question first'); return; }
      A.confirmReplaceTimer(() => { localStorage.setItem(DKEY, JSON.stringify({ type: wr.type, prompt, text: '', at: Date.now() })); wr.prompt = prompt; T.start({ type: 'write', label: w.name.split('(')[0].trim(), dur: w.mins * 60 }); A.render.write(); $('#w-text').focus(); });
    }
    if (e.target.id === 'w-discard') { A.openModal('Discard this draft?', '<p>The text you wrote is deleted.</p><div class="row"><button class="red" id="wd-yes">Discard</button><button id="wd-no">Keep writing</button></div>'); $('#wd-yes').onclick = () => { localStorage.removeItem(DKEY); if (T.get()?.type === 'write') T.stop(); A.closeModal(); A.render.write(); }; $('#wd-no').onclick = A.closeModal; }
    if (e.target.id === 'w-finish') {
      const d = JSON.parse(localStorage.getItem(DKEY)), w = WT[d.type], t = T.get(), mins = t?.type === 'write' ? Math.round(T.elapsed(t) / 60) : null;
      const n = words(d.text), sp = d.type === 'spa_w' ? A.analyseSpanish(d.text) : null;
      A.openModal('Check your writing', `<p><b>${n} words</b> (target ${w.words[0]}–${w.words[1]})${mins !== null ? ` in ${mins} minutes` : ''}. ${n < w.words[0] ? 'That’s short of the target.' : n > w.words[1] * 1.15 ? 'That’s well over the target, which can cost accuracy marks.' : 'Good length.'}</p>
        ${sp ? `<div class="ans">Tenses spotted: ${esc(sp.tenses.join(', ') || 'none')}\nConnectives: ${esc(sp.conn.join(', ') || 'none')}\nOpinion phrases: ${esc(sp.ops.join(', ') || 'none')}</div>` : ''}
        <p class="sub" style="margin-top:12px">Reread your piece, then tick what it really does:</p>
        ${w.checks.map((c, i) => `<label class="chk"><input type="checkbox" data-ck="${i}"> ${esc(c)}</label>`).join('')}
        <label for="wf-level">Your honest overall level (1 lowest, 6 highest)</label><select id="wf-level"><option value="">Not sure</option>${[1, 2, 3, 4, 5, 6].map(l => `<option>${l}</option>`).join('')}</select>
        <div class="row"><button class="primary" id="wf-save">Save it</button></div>`);
      $('#wf-save').onclick = () => {
        const score = $$('#mb [data-ck]').filter(x => x.checked).length;
        A.put('essays', A.uid(), { type: d.type, prompt: d.prompt, text: d.text, words: n, mins, score, of: w.checks.length, level: $('#wf-level').value, at: Date.now() });
        localStorage.removeItem(DKEY); if (T.get()?.type === 'write') T.stop(); A.markActive(); A.closeModal(); A.render.write(); A.toast('Saved');
      };
    }
    const de = e.target.closest('[data-delessay]'); if (de) { A.del('essays', de.dataset.delessay); A.render.write(); }
  });
})();
