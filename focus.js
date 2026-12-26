/* The focus timer: a chronograph for one chapter block in its steps, or a plain session. */
(() => {
  const { $, $$, esc } = A, st = A.state;
  const T = A.timer, dial = A.dial;
  /* ---------- focus: a chapter block in its steps, or a plain session ---------- */
  const fo = { mode: '', sub: '', what: '', auto: true, done: null };
  const LEN = m => m === 'chapter' ? stepsOf().reduce((a, s) => a + s.m, 0) : +A.setting(m === 'focus' ? 'fLen' : m === 'short' ? 'sLen' : 'lLen', m === 'focus' ? 25 : m === 'short' ? 5 : 15);
  const MODE = { chapter: 'Chapter block', focus: 'Focus', short: 'Short break', long: 'Long break' };
  const stepsOf = () => (A.lock?.plan.rules.chapterBlock || []).map(x => /^(\d+) min (.*)$/.exec(x)).filter(Boolean).map(([, m, t]) => ({ m: +m, t: t[0].toUpperCase() + t.slice(1) }));
  const blockOf = (sub, what) => A.lock?.chapters.find(b => b.sub === sub && b.title === what);
  const home = () => stepsOf().length ? 'chapter' : 'focus';
  /* where each step gets done */
  const stepLink = (t, sub) => /syllabus/i.test(t) ? [`#syllabus/${sub}`, 'Open syllabus'] : /gap/i.test(t) ? [`#cards/${sub}`, 'Flashcards'] : /question/i.test(t) ? [`#chapters/${sub}`, 'Chapter papers'] : /mark/i.test(t) ? ['', 'Log a mistake'] : null;
  const endsAt = t => new Date(Date.now() + t * 1000).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/^0/, '').toLowerCase();
  const begin = (mode, mins) => {
    const steps = mode === 'chapter' ? stepsOf() : null; fo.mode = mode; fo.done = null;
    T.start({ type: 'focus', mode: steps ? 'focus' : mode, sub: fo.sub || 'imath', what: fo.what, label: mode === 'chapter' || mode === 'focus' ? A.SUB[fo.sub || 'imath'].name + ' focus' : MODE[mode], dur: (mins || LEN(mode)) * 60, ...(steps ? { steps, at: 0, skip: 0 } : {}) });
  };
  A.startFocus = (mins, sub, what) => A.confirmReplaceTimer(() => {
    fo.auto = false; if (sub) fo.sub = sub; if (what !== undefined) fo.what = what;
    begin(!mins && blockOf(fo.sub, fo.what) && stepsOf().length ? 'chapter' : 'focus', mins); A.go('focus');
  });
  const finished = (t, mins) => { fo.done = { sub: t.sub, what: t.what, mins: Math.round(mins), id: blockOf(t.sub, t.what)?.id }; };

  /* ---------- the watch ----------
     One element for the whole visit: redrawing the page moves its hand instead of starting it again.
     The scale is this block's own length, so the hand reads as minutes gone. */
  const W = document.createElement('div'); W.className = 'cg-w';
  W.innerHTML = `<div class="wface"><div class="cg-dk"></div><div class="wsub cg-s" aria-hidden="true"><svg viewBox="-100 -100 200 200">${dial.ticks(60, 5, { r: 90, len: [7, 15], w: [1.5, 3.4], o: [.45, .95] })}<g id="cg-sec"><path fill="currentColor" d="M-2.4 24L-1.3 -80L1.3 -80L2.4 24Z"/><circle r="7" fill="currentColor"/></g></svg></div><svg viewBox="-100 -100 200 200" aria-hidden="true"><g id="cg-scale"></g><g id="cg-ring"></g><g id="cg-hand" class="whand"><path class="wsh" d="M60 1.6L95 1.6L65 5Z"/><path fill="var(--hand-1)" d="M56 0L63 -3.3L96 0Z"/><path fill="var(--hand-2)" d="M56 0L63 3.3L96 0Z"/><path fill="var(--hot)" d="M79 -1.72L96 0L79 1.72Z"/></g></svg>
    <div class="cg-in"><div id="f-label"></div><div class="t" id="f-time" role="timer"></div><div id="f-ends"></div></div></div><div class="wrim"></div>`;
  const part = s => W.querySelector(s);
  /* a mark for every minute (every ten seconds on a short break), and figures where a step ends or every few minutes */
  const scale = (total, steps) => {
    const fine = total <= 12, every = fine ? 1 : total <= 30 ? 5 : total <= 60 ? 10 : total <= 130 ? 15 : 30; let at = 0;
    const figs = steps ? steps.map(s => (at += s.m, [at / total % 1, at])) : [...Array(Math.floor(total / every)).keys()].map(i => [(i + 1) * every / total % 1, (i + 1) * every]);
    return dial.ticks(Math.max(1, Math.round(fine ? total * 6 : total)), fine ? 6 : 5, { r: 95.6, len: [2.6, 5], w: [.4, 1], o: [.55, 1] }) + dial.nums(figs, 76.5, 7);
  };
  const turn = (gone, total, steps) => {
    const k = total + '|' + (steps || []).map(s => s.m);
    if (W.dataset.k !== k) { W.dataset.k = k; part('#cg-scale').innerHTML = scale(total, steps); }
    part('#cg-ring').innerHTML = dial.ring(steps || [{ m: total }], gone, { r: 86.6, w: 4.2, gap: .0045, hot: 'currentColor' });
    const at = Math.min(1, gone / total); part('#cg-hand').style.transform = `rotate(${(at * 360 - 90).toFixed(2)}deg)`;
    /* a figure steps aside while the hand is over it */
    part('#cg-scale').querySelectorAll('text').forEach(x => { const d = Math.abs((Math.atan2(+x.getAttribute('x'), 2.45 - x.getAttribute('y')) / 2 / Math.PI + 1) % 1 - at % 1); x.classList.toggle('off', Math.min(d, 1 - d) < .018); });
  };
  const sweep = (s, run) => { const g = part('#cg-sec'); g.classList.remove('run'); g.style.setProperty('--s', s % 60); if (run) { g.getBoundingClientRect(); g.style.animationDelay = `-${(s % 60).toFixed(2)}s`; g.classList.add('run'); } };
  /* each figure has its own fixed place, so the time never shifts as it counts */
  const setTime = (txt, unit = '') => {
    const el = part('#f-time'), was = el.dataset.v || ''; if (was === txt + unit) return; el.dataset.v = txt + unit;
    if (!unit && was.length === txt.length && el.children.length === txt.length) return [...txt].forEach((c, i) => { if (c !== was[i]) el.children[i].textContent = c; });
    el.innerHTML = [...txt].map(c => `<i${/\d/.test(c) ? '' : ' class="cl"'}>${c}</i>`).join('') + (unit && `<small>${unit}</small>`); el.classList.toggle('lg', txt.length > 5);
  };

  A.render.focus = () => {
    const t = T.get(), live = t && t.type === 'focus' ? t : null;
    if (A.focusPreset) { fo.sub = A.focusPreset.sub; fo.what = A.focusPreset.what; fo.auto = false; A.focusPreset = null; }
    if (live) { fo.mode = live.steps ? 'chapter' : live.mode; fo.sub = live.sub; fo.what = live.what || ''; }
    else if (fo.auto) { const n = A.lockFocus?.(); fo.sub = n?.sub || A.PAPERS.find(p => p.date >= A.today())?.sub || 'imath'; fo.what = n?.text || ''; if (!fo.done) fo.mode = blockOf(fo.sub, fo.what) ? home() : 'focus'; }
    if (!fo.mode || (fo.mode === 'chapter' && !live && !stepsOf().length)) fo.mode = 'focus';
    const td = A.today(), sess = Object.entries(st.sessions).map(([id, s]) => ({ id, ...s }));
    const today = sess.filter(s => s.day === td).sort((a, b) => b.at - a.at);
    const totals = {}; sess.forEach(s => totals[s.sub] = (totals[s.sub] || 0) + s.mins);
    const weekStart = A.addDays(td, -6), week = sess.filter(s => s.day >= weekStart).reduce((a, s) => a + s.mins, 0);
    const all = sess.reduce((a, s) => a + s.mins, 0);
    const hm = m => (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min');
    const S0 = A.SUB[fo.sub] || A.S[0], chap = fo.mode === 'chapter', brk = fo.mode === 'short' || fo.mode === 'long', len = LEN(fo.mode);
    const steps = live ? live.steps : chap ? stepsOf() : null, cur = live ? T.step(live) : null, full = !!document.fullscreenElement;
    const stepList = steps ? `<ol class="fsteps${live ? ' on' : ''}">${steps.map((s, i) => { const on = cur?.i === i, l = on && stepLink(s.t, fo.sub); return `<li class="${on ? 'cur' : cur && i < cur.i ? 'past' : ''}"${on ? ' aria-current="step"' : ''}><b>${s.m} min</b><span>${esc(s.t).replace(/(\d)-(\d)/g, '$1\u2060–\u2060$2')}</span>${l ? l[0] ? `<a class="lnk" href="${l[0]}">${l[1]}</a>` : `<button class="lnk" id="f-mis">${l[1]}</button>` : ''}</li>`; }).join('')}</ol>` : '';
    const D = !live && fo.done, locked = D?.id && A.lockDone(A.lock.block[D.id]);
    const big = s => `<h2 class="${s.length > 34 ? 'long' : ''}">${esc(s)}</h2>`;
    const panel = live ? `<h1 class="vh">Focus</h1><p class="f-sub">${brk ? 'Break' : esc(S0.name)}</p>${big(brk ? 'Step away from the desk' : fo.what || 'Focus session')}${stepList}
        <div class="row f-go"><button class="primary" id="f-pause">${live.pausedAt ? 'Resume' : 'Pause'}</button>${cur && cur.i < steps.length - 1 ? '<button id="f-next">Next step</button>' : ''}<button id="f-more">Add 5 min</button></div>
        <div class="row f-end"><button class="ghost" id="f-finish">${live.mode === 'focus' ? 'Finish and log' : 'End break'}</button>${live.mode === 'focus' ? '<button class="ghost" id="f-stop">Discard</button>' : ''}<p class="sub">${brk ? 'Your next block is ready when this ends.' : 'Phone in another room. Press Space to pause.'}</p></div>`
      : D ? `<h1 class="vh">Focus</h1><p class="f-sub">${esc(S0.name)}</p>${big((D.what || 'Chapter block') + ' is done')}<p class="f-say">${hm(D.mins)} logged. ${locked ? 'The chapter is locked.' : D.id ? 'If you marked it and logged every lost mark, lock the chapter.' : ''}</p>
        <div class="row f-go">${D.id && !locked ? '<button class="primary" id="f-lock">Mark as locked</button>' : ''}<button ${!D.id || locked ? 'class="primary"' : ''} id="f-start">Start ${LEN(fo.mode)} min break</button><button class="ghost" id="f-new">Next block</button></div>`
      : `<h1>Focus</h1><p class="sub f-intro">Start the block you’re on. The time counts toward your hours.</p>
        <div class="seg" id="f-mode">${Object.entries(MODE).filter(([k]) => k !== 'chapter' || stepsOf().length).map(([k, v]) => `<button data-m="${k}" class="${fo.mode === k ? 'on' : ''}" aria-pressed="${fo.mode === k}">${v}</button>`).join('')}</div>
        ${brk ? '<h2 class="f-brk">Step away from the desk</h2><p class="f-say">Leave your phone where it is. The next block starts when the timer ends.</p>' : `<div class="two"><div><label for="f-sub">Subject</label><select id="f-sub">${A.subjOptions(fo.sub)}</select></div><div><label for="f-what">Working on</label><input id="f-what" value="${esc(fo.what)}" placeholder="${chap ? 'Chapter' : 'e.g. Paper 42 Nov 2024'}"></div></div>`}
        ${chap ? stepList : brk ? '' : `<div class="f-len"><span id="f-ll">Length</span><div class="seg" role="group" aria-labelledby="f-ll">${[...new Set([25, 45, 60, len])].sort((a, b) => a - b).map(n => `<button data-len="${n}" class="${n === len ? 'on' : ''}" aria-pressed="${n === len}">${n} min</button>`).join('')}</div></div>`}
        <div class="row f-go"><button class="primary" id="f-start">${brk ? 'Start break' : `Start ${len} min`}</button></div>`;
    /* hours by subject on one scale, longest first */
    const rank = A.S.map(s => ({ s, m: totals[s.id] || 0 })).sort((a, b) => b.m - a.m), top = rank[0].m / 60, by = [.5, 1, 2, 5, 10, 20, 50].find(x => top / x <= 4) || 100, max = Math.max(by, Math.ceil(top / by) * by);
    A.hue(brk && !D ? '' : S0.id);
    $('#focus-root').innerHTML = `<div class="cg focus-tile"><div id="cg-slot"></div><div class="f-side">${panel}</div>
        ${document.fullscreenEnabled ? `<button class="iconbtn" id="f-full" aria-label="${full ? 'Leave full screen' : 'Full screen'}" data-tip="${full ? 'Leave full screen' : 'Full screen'}|Press F"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${full ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5'}"/></svg></button>` : ''}</div>
      <div class="flog">
        <section><div class="lg-h"><h2>Today</h2><b>${hm(today.reduce((a, s) => a + s.mins, 0))}</b></div>
          ${today.length ? `<ol class="sess">${today.map(s => `<li class="srow" style="--c:${A.SUB[s.sub].color}"><b>${s.mins} min</b><div>${A.chip(s.sub)}${s.what ? `<span class="grow">${esc(s.what)}</span>` : ''}</div><button class="iconbtn" data-delsess="${esc(s.id)}" aria-label="Delete session" data-tip="Delete session">${A.icon('trash', '', 18)}</button></li>`).join('')}</ol>` : '<p class="sub">No sessions yet today.</p>'}
          <button id="f-log">Log time by hand</button></section>
        <section><div class="lg-h"><h2>Hours by subject</h2><span class="sub">${hm(week)} this week, ${hm(all)} in total</span></div>
          ${all ? `<div class="fh" style="--n:${max / by}">${rank.map(({ s, m }) => `<div class="fh-r"><span>${esc(s.name)}</span><span class="fh-t"><i style="width:${m / 60 / max * 100}%;background:${s.color}"></i></span><b>${m ? hm(m) : '0'}</b></div>`).join('')}<div class="fh-x" aria-hidden="true">${[...Array(max / by + 1).keys()].map(i => `<span style="left:${i * by / max * 100}%">${+(i * by).toFixed(1)}${i ? ' h' : ''}</span>`).join('')}</div></div>` : '<p class="sub">Your first session shows up here.</p>'}</section>
      </div>`;
    $('#cg-slot').replaceWith(W); W.classList.toggle('hold', !!live?.pausedAt);
    part('#f-label').textContent = live?.pausedAt ? 'Paused' : cur ? `Step ${cur.i + 1} of ${steps.length}` : live ? MODE[fo.mode] : D ? 'Logged' : steps ? 'First step' : MODE[fo.mode];
    if (live) sweep(T.elapsed(live), !live.pausedAt);
    else {
      sweep(0, false);
      if (D) { const all4 = stepsOf(), n = all4.reduce((a, s) => a + s.m, 0) || D.mins || 1; turn(n, n, all4.length ? all4 : null); setTime(String(D.mins), 'min'); part('#f-ends').textContent = ''; }
      else { turn(0, len, steps); setTime(A.mmss(steps ? steps[0].m * 60 : len * 60)); part('#f-ends').textContent = 'Ends ' + endsAt(len * 60); }
    }
    A.tickFocus();
  };
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) dial.tilt(part('.wface'));

  /* keep the screen on while a timer runs */
  let wake = null, asking = false;
  const awake = on => { if (on && !wake && !asking && !document.hidden && navigator.wakeLock) { asking = true; navigator.wakeLock.request('screen').then(w => { wake = w; w.addEventListener('release', () => { wake = null; }); }).catch(() => {}).finally(() => { asking = false; }); } else if (!on && wake) { wake.release(); wake = null; } };
  /* once a second: only the figures and the hand change */
  A.tickFocus = () => {
    const t = T.get(); awake(!!t && !t.pausedAt); if (!W.isConnected || !t || t.type !== 'focus') return;
    const gone = Math.min(T.elapsed(t), t.dur);
    setTime(A.mmss(Math.max(0, T.shown(t)))); part('#f-ends').textContent = 'Ends ' + endsAt(Math.max(0, T.remaining(t)));
    turn(gone / 60, t.dur / 60, t.steps); part('#cg-sec').style.setProperty('--s', Math.floor(gone) % 60);
  };
  /* called every second by the clock: says so when a chapter block moves to its next step */
  A.timerStep = t => {
    const s = T.step(t); if (!s || t.pausedAt || s.i === t.at) return;
    const on = s.i > t.at; t.at = s.i; T.set(t);
    if (on) { A.beep(); if (A.setting('voice', 1) == 1) A.speak('Next step. ' + s.t.replace(/\(.*?\)/g, ''), 'en-GB'); A.toast('Next: ' + s.t); }
    if (A.view === 'focus') A.render.focus();
  };
  const logSession = A.logTime = (sub, mins, what) => { if (mins < 1) return; A.put('sessions', A.uid(), { sub, mins: Math.round(mins), what: what || '', day: A.today(), at: Date.now() }); A.markActive(); };
  A.timerDone = t => { // called once when any timer reaches zero
    A.beep();
    if (t.type === 'focus') {
      if (t.mode === 'focus') {
        const mins = (t.dur - (t.skip || 0)) / 60; logSession(t.sub, mins, t.what); if (t.steps) finished(t, mins);
        const p = { ...A.setting('pomos', {}) }; p[A.today()] = (p[A.today()] || 0) + 1; A.setSetting('pomos', p);
        fo.mode = t.steps || p[A.today()] % 4 === 0 ? 'long' : 'short';
        if (A.setting('voice', 1) == 1) A.speak(t.steps ? 'Chapter block done. Take a break.' : 'Focus session done. Take a break.', 'en-GB');
        A.toast(t.steps ? 'Chapter block logged. Take a break.' : 'Session logged. Take a break.');
      } else { fo.mode = home(); if (A.setting('voice', 1) == 1) A.speak('Break over. Back to it.', 'en-GB'); }
      T.stop(); if (A.view === 'focus') A.render.focus();
    } else if (t.type === 'paper') { if (A.setting('voice', 1) == 1) A.speak('Time is up. Pens down.', 'en-GB'); if (A.view === 'papers') A.render.papers(); }
  };
  const leaveFull = () => { if (document.fullscreenElement) document.exitFullscreen(); };
  $('#focus-root').addEventListener('click', e => {
    const id = e.target.closest('button')?.id, m = e.target.closest('#f-mode [data-m]'); if (m) { fo.auto = false; fo.mode = m.dataset.m; A.render.focus(); $(`#f-mode [data-m="${fo.mode}"]`)?.focus(); }
    const ln = e.target.closest('[data-len]'); if (ln && ln.tagName === 'BUTTON') { A.setSetting('fLen', +ln.dataset.len); A.render.focus(); $(`#focus-root [data-len="${ln.dataset.len}"]`)?.focus(); }
    if (id === 'f-start') {
      if ($('#f-sub')) { fo.sub = $('#f-sub').value; fo.what = $('#f-what').value.trim(); fo.auto = false; }
      if (T.get()) leaveFull(); A.confirmReplaceTimer(() => { begin(fo.mode); A.render.focus(); $('#f-pause')?.focus(); });
    }
    const t = T.get(), live = t?.type === 'focus';
    if (id === 'f-pause' && live) { t.pausedAt ? T.resume() : T.pause(); A.render.focus(); $('#f-pause').focus(); }
    if (id === 'f-more' && live) { const s = T.step(t); if (s) t.steps[s.i].m += 5; t.dur += 300; T.set(t); A.render.focus(); $('#f-more').focus(); A.toast('5 minutes added'); }
    if (id === 'f-next' && live) { const s = T.step(t); t.skip += s.left; t.startAt -= Math.ceil(s.left * 1000) + 1; t.at = s.i + 1; T.set(t); A.render.focus(); ($('#f-next') || $('#f-pause')).focus(); }
    if (id === 'f-finish' && live) { const mins = (Math.min(T.elapsed(t), t.dur) - (t.skip || 0)) / 60; if (t.mode === 'focus') { logSession(t.sub, mins, t.what); if (t.steps) finished(t, mins); fo.mode = t.steps ? 'long' : 'short'; A.toast(mins < 1 ? 'Under a minute, so nothing was logged' : 'Session logged'); } else { fo.mode = home(); fo.auto = true; fo.done = null; } T.stop(); A.render.focus(); }
    if (id === 'f-stop' && live) { const drop = () => { T.stop(); fo.auto = true; A.closeModal(); A.render.focus(); }; if (T.elapsed(t) - (t.skip || 0) < 60) drop(); else { leaveFull(); A.openModal('Discard this session?', `<p>${Math.floor((T.elapsed(t) - (t.skip || 0)) / 60)} min won’t be logged.</p><div class="row"><button class="red" id="fd-yes">Discard it</button><button id="fd-no">Keep going</button></div>`); $('#fd-yes').onclick = drop; $('#fd-no').onclick = A.closeModal; } }
    if (id === 'f-mis') { leaveFull(); A.mistakeForm(null, { sub: fo.sub }); }
    if (id === 'f-lock' && fo.done?.id) { A.lockTick(fo.done.id, true); A.toast('Chapter locked'); A.render.focus(); $('#f-start')?.focus(); }
    if (id === 'f-new') { fo.done = null; fo.auto = true; A.render.focus(); $('#f-start')?.focus(); }
    if (id === 'f-full') { document.fullscreenElement ? document.exitFullscreen() : $('#focus-root').requestFullscreen().catch(() => {}); }
    if (id?.startsWith('f-')) A.tickNow();
    const ds = e.target.closest('[data-delsess]'); if (ds) { A.del('sessions', ds.dataset.delsess); A.render.focus(); }
    if (e.target.id === 'f-log') {
      A.openModal('Log study time', `<div class="two"><div><label for="lg-sub">Subject</label><select id="lg-sub">${A.subjOptions(fo.sub)}</select></div><div><label for="lg-min">Minutes</label><input id="lg-min" type="number" min="1" max="600" value="45"></div></div>
        <label for="lg-what">What you did</label><input id="lg-what"><div class="row"><button class="primary" id="lg-save">Log it</button></div>`);
      $('#lg-save').onclick = () => { logSession($('#lg-sub').value, +$('#lg-min').value || 0, $('#lg-what').value.trim()); A.closeModal(); A.render.focus(); };
    }
  });
  $('#focus-root').addEventListener('change', e => { if (e.target.id === 'f-sub') { fo.auto = false; fo.sub = e.target.value; if (A.lock?.chapters.some(b => b.title === fo.what)) fo.what = ''; A.render.focus(); $('#f-sub').focus(); } if (e.target.id === 'f-what') { fo.auto = false; fo.what = e.target.value; } });
  document.addEventListener('keydown', e => {
    if (A.view !== 'focus' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || $('#modal').open || $('#cmd').open || e.target.closest?.('input,select,textarea,button,a,[contenteditable]')) return;
    if (e.key === ' ') { e.preventDefault(); $('#f-pause, #f-start')?.click(); }
    if (e.key.toLowerCase() === 'f') { e.preventDefault(); $('#f-full')?.click(); }
  });
  document.addEventListener('fullscreenchange', () => { if (A.view === 'focus') A.render.focus(); });
  addEventListener('hashchange', () => { if (document.fullscreenElement) document.exitFullscreen(); });

})();
