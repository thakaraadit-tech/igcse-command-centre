/* The timer engine and the past papers page. */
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
    stop() { T.set(null); },
    /* a chapter block runs in steps; this is the one it is on */
    step(t = T.get()) { if (!t?.steps) return null; const e = T.elapsed(t); let from = 0; for (let i = 0; i < t.steps.length; i++) { const to = from + t.steps[i].m * 60; if (e < to || i === t.steps.length - 1) return { i, from, to, left: Math.max(0, to - e), t: t.steps[i].t }; from = to; } },
    shown(t = T.get()) { return T.step(t)?.left ?? T.remaining(t); }
  };
  A.confirmReplaceTimer = (then) => {
    const t = T.get(); if (!t) return then();
    A.openModal('Stop the running timer?', `<p>${esc(t.label)} is still running. Starting this stops it${t.type === 'focus' ? ' without logging the time' : ''}.</p><div class="row"><button class="red" id="tr-yes">Stop it and start this</button><button id="tr-no">Keep it running</button></div>`);
    $('#tr-yes').onclick = () => { T.stop(); A.closeModal(); then(); }; $('#tr-no').onclick = A.closeModal;
  };

  /* ---------- paper room ---------- */
  const pr = { sub: '' }, pc = a => Math.round(a.score / a.max * 100);
  const attemptsFor = key => Object.entries(st.attempts).filter(([, a]) => a.paper === key).map(([id, a]) => ({ id, ...a })).sort((a, b) => b.at - a.at);
  A.render.papers = arg => {
    if (arg && A.SUB[arg]) pr.sub = arg;
    if (A.view === 'papers') A.hue(pr.sub);
    const t = T.get(), live = t && t.type === 'paper' ? t : null, now = A.today(), mine = x => !pr.sub || x.sub === pr.sub, s = A.SUB[pr.sub];
    const at = Object.values(st.attempts).filter(a => a.max > 0 && mine(a)), avg = at.length ? Math.round(at.reduce((x, a) => x + a.score / a.max, 0) / at.length * 100) : null, top = at.filter(a => A.attemptGrade(a)?.g === 'A').length;
    const list = A.PAPERS.filter(mine), next = list.filter(p => p.date >= now), past = list.filter(p => p.date < now);
    const official = x => `<a class="lnk" href="${esc(window.OFFICIAL[x.id])}" target="_blank" rel="noopener" aria-label="Official past papers for ${esc(x.name)}, opens in a new tab">Official past papers</a>`, planner = x => `<a class="lnk" href="#insights/grades-${x.id}" aria-label="Grade planner for ${esc(x.name)}">Grade planner</a>`;
    $('#papers-root').innerHTML = `<div class="phead"><div class="pp-t"><h1>Papers</h1>${live ? '' : '<p class="sub">Sit a past paper under real exam timing, then log your score and the marks you dropped. Open the paper itself in another tab.</p>'}</div>
        ${live ? '' : `<div class="pp-a"><b>${avg === null ? '–' : avg + '<small>%</small>'}</b><p>${at.length ? `average over ${at.length} ${at.length === 1 ? 'paper' : 'papers'}, ${top} at grade A` : 'Sit a paper and your score shows here'}</p></div>`}
        <div class="pp-s"><select class="qs" id="pr-sub" aria-label="Subject">${A.subjOptions(pr.sub, 'All subjects')}</select>${s ? planner(s) + official(s) : ''}</div></div>
      ${live ? examPanel(live) : ''}
      <div class="tt-h"><p class="note">The tall mark on each scale is what an A took in March 2026. Select a scale to choose a past paper.${A.setting('ppFolder', '') ? '' : ' <a href="#settings">Add your past papers folder</a>'}</p><div class="tt-n" aria-hidden="true">${[0, 20, 40, 60, 80, 100].map(n => `<span style="left:${n}%">${n}</span>`).join('')}</div></div>
      <ol class="tt">${days(next, now, next[0]?.key, live)}</ol>
      ${past.length ? `<h2>Already sat</h2><ol class="tt">${days(past, now)}</ol>` : ''}
      <h2>Your attempts</h2><div class="scroll" id="pr-hist"></div>
      <p class="note">Grades use Cambridge’s boundaries for the sitting you choose, or March 2026 if you don’t say. A is the top grade on a single paper. A* is only given for the whole subject.</p>
      ${s ? '' : `<h2>By subject</h2><ul class="pp-l">${A.S.map(x => `<li><b>${esc(x.name)}</b><span>${esc(x.code)}</span>${planner(x)}${official(x)}</li>`).join('')}</ul>`}`;
    const rows = Object.entries(st.attempts).map(([id, a]) => ({ id, ...a })).filter(mine).sort((a, b) => b.at - a.at);
    $('#pr-hist').innerHTML = rows.length ? `<table class="pp-h"><thead><tr><th>Date</th><th>Paper</th><th>Series</th><th>Score</th><th>Grade</th><th>Time</th><th></th></tr></thead><tbody>${rows.map(a => {
      const p = A.PAPER[a.paper], n = `${A.SUB[a.sub]?.name || ''} ${p ? p.p : ''}`;
      return `<tr><td>${esc(A.fmtDate(A.ymd(new Date(a.at))))}</td><td><b>${esc(A.SUB[a.sub]?.name || a.sub)}</b> ${esc(p ? /^Paper \d/.test(p.name) ? p.name : `${p.p} ${p.name}` : a.paper)}</td><td>${esc(a.series || '')}</td><td class="num">${a.score}/${a.max}<small>${pc(a)}%</small></td><td class="g">${A.attemptGrade(a)?.g || ''}</td><td>${a.mins ? a.mins + ' min' : ''}</td><td><button class="lnk" data-delat="${esc(a.id)}" aria-label="Delete this ${esc(n.trim())} attempt">Delete</button></td></tr>`;
    }).join('')}</tbody></table>` : '<p class="pp-e">No papers logged yet. Pick one above and start the timer.</p>';
  };
  /* exams in date order. A day shows its date once, then every paper sat on it */
  const days = (L, now, first, live) => [...new Set(L.map(p => p.date))].map(d => { const n = A.daysBetween(now, d), D = A.parseD(d), f = o => D.toLocaleDateString('en-GB', o);
    return `<li><div class="tt-d"><span class="win">${D.getDate()}<small>${f({ month: 'short' })}</small></span><p>${f({ weekday: 'long' })}<span>${n < 0 ? (n === -1 ? 'yesterday' : `${-n} days ago`) : n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`}</span></p></div><div>${L.filter(p => p.date === d).map(p => paper(p, p.key === first && !live)).join('')}</div></li>`; }).join('');
  /* one paper: every score you have logged is a mark on its scale, the best one tallest */
  function paper(p, first) {
    const at = attemptsFor(p.key).filter(a => a.max > 0), best = at.length ? Math.max(...at.map(pc)) : null, gt = A.sitting(p.key, 'm26').gt, ga = gt?.[1] ? Math.round(gt[1] / gt[0] * 100) : null, n = esc(A.SUB[p.sub].name), seen = new Set();
    return `<article class="pp" style="--c:${A.SUB[p.sub].color}"><div class="pp-n"><h3>${n}</h3><p>${esc(p.name)}<span>${esc(A.SUB[p.sub].code + '/' + p.p)}, ${p.s ? p.s + ', ' : ''}${p.dur} min, ${p.marks} marks</span></p></div>
      <div class="pbars"><button data-start="${p.key}" aria-label="${n} Paper ${p.p}, ${best === null ? 'not sat yet' : 'best ' + best + '%'}" data-tip="${n} Paper ${p.p}|${best === null ? 'Not sat yet' : 'Best ' + best + '%'}${ga ? ', an A took ' + ga + '%' : ''}"><span class="rule" style="--n:50"></span>${best === null ? '' : `<s style="width:${best}%"></s>`}${ga ? `<u style="left:${ga}%"></u>` : ''}${at.map(a => { const v = pc(a); if (seen.has(v)) return ''; seen.add(v); return `<i class="${v === best ? 'top' : ''}" style="left:${v}%"></i>`; }).join('')}</button></div>
      <div class="pp-b">${best === null ? '' : `<b>${best}<small>%</small></b>${at.length > 1 ? `<span>best of ${at.length}</span>` : ''}`}</div>
      <div class="pp-x"><button class="${first ? 'primary' : ''}" data-start="${p.key}" aria-label="Choose a past paper for ${esc(A.paperName(p))}">Start</button><button class="lnk" data-log="${p.key}" aria-label="Log a score for ${esc(A.paperName(p))}">Log a score</button></div></article>`;
  }
  /* the paper you are sitting: a dial where one turn is the whole paper */
  const spot = t => { const e = Math.max(0, Math.min(1, T.elapsed(t) / t.dur)); return { e, deg: (e * 360 - 90).toFixed(2), left: e < .9995 ? A.dial.arc(80, e, .9999) : '' }; };
  function examPanel(t) {
    const rem = T.remaining(t), over = rem < 0, D = A.dial, m = Math.max(1, Math.round(t.dur / 60)), step = [5, 10, 15, 20, 30, 60].find(x => m / x <= 10) || 60, k = m > 150 ? 5 : 1, s = spot(t);
    return `<div class="exam${over ? ' late' : ''}" id="exam-panel">
      <div class="ex-ring" role="img" aria-label="Time left"><div class="wface"><svg viewBox="-100 -100 200 200" aria-hidden="true">${D.defs}${D.ticks(Math.round(m / k), step / k, { r: 96, len: [4, 8], w: [.5, 1.5] })}${D.nums([[0, m], ...Array.from({ length: Math.ceil(m / step) - 1 }, (_, i) => [(i + 1) * step / m, (i + 1) * step])], 66, 11)}<path id="ex-arc" d="${s.left}" fill="none" stroke="currentColor" stroke-width="2.4" opacity=".9"/>${D.hand(0, 0, 84, s.deg, { w: 3.6, tail: 24, attr: 'id="ex-hand"' })}${D.cap(0, 0, 7)}</svg></div><div class="wrim"></div></div>
      <div><h2>${esc(t.label)}</h2>${t.series ? `<p class="ex-s">${esc(t.series)}</p>` : ''}
      <p class="ex-t"><b class="${over ? 'over' : ''}" id="ex-time">${over ? '+' : ''}${A.mmss(Math.abs(rem))}</b><span>${over ? 'over time' : 'left'}</span></p>
      <p class="note" id="ex-note">${over ? 'Time’s up. In the real exam you’d stop now. Finish and log what you scored by this point.' : t.pausedAt ? 'Paused' : 'Pens down at ' + new Date(Date.now() + rem * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
      <div class="row"><button class="primary" id="ex-done">Finish and log score</button><button id="ex-pause">${t.pausedAt ? 'Resume' : 'Pause'}</button><button class="ghost" id="ex-cancel">Cancel</button></div></div></div>`;
  }
  A.tickPapers = () => {
    const t = T.get(); if (!t || t.type !== 'paper' || !$('#ex-time')) return;
    const rem = T.remaining(t), over = rem < 0, s = spot(t);
    /* the words change once, when time runs out */
    if (over && !$('#exam-panel').classList.contains('late')) return A.render.papers();
    $('#ex-time').textContent = (over ? '+' : '') + A.mmss(Math.abs(rem));
    $('#ex-hand')?.setAttribute('transform', `rotate(${s.deg} 0 0)`); $('#ex-arc')?.setAttribute('d', s.left);
  };
  A.startPaper = (key, ser) => {
    const p = A.PAPER[key], x = ser ? A.sitting(key, ser) : null;
    A.confirmReplaceTimer(() => {
      A.openModal('Start ' + A.paperName(p), `<div class="ps"><p class="sub">${esc(p.name)}, ${p.dur} minutes, ${p.marks} marks</p>
        <div class="fig"><div><label for="ps-dur">Time allowed (minutes)</label><input id="ps-dur" type="number" min="5" max="300" value="${p.dur}"></div></div>
        <label for="ps-series">Which past paper are you sitting?</label><input id="ps-series" placeholder="e.g. Oct/Nov 2023 variant 2" value="${esc(x?.name || '')}">
        <p class="note">${x?.old ? 'This sitting used an older format, so set the time printed on its front page. ' : ''}Have the paper open before you start. The timer keeps running if you switch tabs or reload.</p>
        <div class="row"><button class="primary" id="ps-go">Start the clock</button></div></div>`);
      $('#ps-go').onclick = () => { T.start({ type: 'paper', paper: key, sub: p.sub, label: A.paperName(p) + ' ' + p.name, series: $('#ps-series').value.trim(), ...(ser && $('#ps-series').value.trim() === x.name ? { ser } : {}), dur: (+$('#ps-dur').value || p.dur) * 60 }); A.closeModal(); A.markActive(); A.go('papers'); scrollTo(0, 0); };
    });
  };
  A.logScore = (key, fromTimer, pre = {}) => {
    const p = A.PAPER[key], t = fromTimer ? T.get() : null, ser = (t ? t.ser : pre.ser) || '', sits = A.sittings(key), maxOf = s => sits.find(x => x.s === s)?.gt?.[0] || p.marks;
    const mins = t ? Math.round(T.elapsed(t) / 60) : '';
    A.openModal('Log your score: ' + A.paperName(p), `<div class="ls"><div class="fig"><div><label for="ls-score">Your mark</label><input id="ls-score" type="number" min="0" inputmode="numeric" value="${pre.score ?? ''}"></div>
      <div><label for="ls-max">Out of</label><input id="ls-max" type="number" min="1" value="${pre.max || maxOf(ser)}"></div></div>
      <p class="ls-g" id="ls-g" aria-live="polite"></p>
      <div class="two"><div><label for="ls-ser">Past paper</label><select id="ls-ser">${sits.map(x => `<option value="${x.s}" ${x.s === ser ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}<option value="" ${ser ? '' : 'selected'}>Another paper</option></select></div><div><label for="ls-mins">Minutes taken</label><input id="ls-mins" type="number" value="${mins}"></div></div>
      <div id="ls-o" ${ser ? 'hidden' : ''}><label for="ls-series">Which one?</label><input id="ls-series" value="${esc(ser ? '' : t?.series || '')}" placeholder="e.g. Oct/Nov 2023 variant 1"></div>
      <label for="ls-note">Notes (what went wrong, timing)</label><textarea id="ls-note"></textarea>
      <div class="row"><button class="primary" id="ls-save">Save score</button><button id="ls-savem">Save and log mistakes</button></div></div>`);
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
  $('#papers-root').addEventListener('change', e => { if (e.target.id === 'pr-sub') { pr.sub = e.target.value; A.render.papers(); $('#pr-sub').focus(); } });
  $('#papers-root').addEventListener('click', e => {
    const s = e.target.closest('[data-start]'); if (s) A.paperSheet(s.dataset.start);
    const l = e.target.closest('[data-log]'); if (l) A.logScore(l.dataset.log);
    const d = e.target.closest('[data-delat]'); if (d) { A.del('attempts', d.dataset.delat); A.render.papers(); }
    if (e.target.id === 'ex-pause') { const t = T.get(); t.pausedAt ? T.resume() : T.pause(); A.render.papers(); }
    if (e.target.id === 'ex-done') A.logScore(T.get().paper, true);
    if (e.target.id === 'ex-cancel') { A.openModal('Cancel this paper?', '<p>The timer stops and nothing is logged.</p><div class="row"><button class="red" id="xc-yes">Cancel the paper</button><button id="xc-no">Keep going</button></div>'); $('#xc-yes').onclick = () => { T.stop(); A.closeModal(); A.render.papers(); }; $('#xc-no').onclick = A.closeModal; }
  });
})();
