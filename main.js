/* Command bar, settings, backup, the running-timer pill and start-up. */
(() => {
  const { $, $$, esc } = A, st = A.state;

  /* ---------- matching helpers ---------- */
  const ALIAS = {
    ict: ['ict', 'information', 'computer', '0417'], imath: ['maths', 'math', 'imath', 'international', 'intl', '0607'],
    phys: ['physics', 'phys', 'phy', '0625'], chem: ['chemistry', 'chem', '0620'], fle: ['english', 'fle', 'language', 'eng', '0500'],
    lit: ['literature', 'lit', 'midsummer', '0475'], spa: ['spanish', 'spa', 'espanol', 'español', '0530'], amath: ['additional', 'add', 'amath', 'addmaths', '0606']
  };
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const subOf = q => {
    const w = norm(q).split(' ');
    if (w.includes('add') && (w.includes('maths') || w.includes('math'))) return 'amath';
    for (const [sid, al] of Object.entries(ALIAS)) if (w.some(x => al.includes(x))) return sid;
    return '';
  };
  const stripSub = q => { const sid = subOf(q); if (!sid) return norm(q); return norm(q).split(' ').filter(x => !ALIAS[sid].includes(x) && !(sid === 'amath' && /^(maths|math)$/.test(x))).join(' '); };
  const score = (q, text) => {
    const t = norm(text), ws = norm(q).split(' ').filter(Boolean); if (!ws.length) return 0;
    let s = 0; for (const w0 of ws) { let w = w0, i = t.indexOf(w); if (i < 0 && w.length > 3 && w.endsWith('s')) { w = w.slice(0, -1); i = t.indexOf(w); } if (i < 0) return 0; s += i === 0 ? 3 : t[i - 1] === ' ' ? 2 : 1; }
    return s + (t === norm(q) ? 5 : 0) - t.length / 200;
  };
  const findTopic = (q, sid, only) => {
    let best = null, bs = 0;
    for (const t of Object.values(A.TOPIC)) { if ((sid && t.sub !== sid) || (only && !only(t))) continue; const s = score(q, t.name + ' ' + t.group); if (s > bs) { bs = s; best = t; } }
    return best;
  };
  const findPaper = q => {
    const sid = subOf(q), n = (norm(q).match(/\b(\d{2})\b/) || [])[1];
    const c = A.PAPERS.filter(p => (!sid || p.sub === sid) && (!n || p.p === n));
    return sid || n ? c.find(p => p.date >= A.today()) || c[0] : null;
  };
  const DOW = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dayFrom = q => {
    q = norm(q); const td = A.today();
    if (!q || q === 'today') return td;
    if (q === 'tomorrow') return A.addDays(td, 1);
    const di = DOW.findIndex(d => d.startsWith(q.slice(0, 3)) && q.length >= 3);
    if (di >= 0) { const cur = A.parseD(td).getDay(); return A.addDays(td, ((di - cur + 7) % 7) || 7); }
    const m = q.match(/^(\d{1,2}) ([a-z]{3})/), mons = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
    if (m && mons.includes(m[2])) { const mi = mons.indexOf(m[2]); const y = mi >= 9 ? 2026 : 2027; return `${y}-${String(mi + 1).padStart(2, '0')}-${String(+m[1]).padStart(2, '0')}`; }
    return td;
  };

  /* ---------- command bar ---------- */
  const PAGES = [['home', 'Home'], ['plan', 'Plan', 'study'], ['syllabus', 'Syllabus', 'tracker topics'], ['papers', 'Papers', 'past paper room'], ['questions', 'Questions', 'question bank topical database practise'], ['chapters', 'Chapter papers', 'ppq past paper questions by chapter topical pdf mark scheme'], ['cards', 'Flashcards'], ['mistakes', 'Mistakes', 'mistake bank board'], ['speak', 'Spanish speaking'], ['gains', 'Biggest gains', 'weak topics priorities marks worth'], ['focus', 'Focus', 'timer'], ['insights/stats', 'Stats', 'insights'], ['insights/grades', 'Grade planner', 'grades boundaries thresholds predicted estimated cambridge'], ['insights/heatmap', 'Heatmap', 'insights'], ['settings', 'Settings', 'backup theme']];
  const cmds = q => {
    const raw = q.trim(), n = norm(raw), out = [], sid = subOf(raw), sname = sid ? A.SUB[sid].name : '';
    let m;
    /* Cambridge codes: 0625, 0625/42, 0625_m26_qp_42, or 0625/42 55 to grade a mark */
    const code = A.readCode(raw);
    if (code) {
      const cs = code.sid, S2 = A.SUB[cs], web = f => () => window.open('https://www.cambridgeinternational.org/Images/' + f, '_blank', 'noopener');
      const add = (t, ic, run, sub) => out.push({ t, sub, k: 'Action', ic, run });
      if (code.p) {
        const p = A.PAPER[cs + '-' + code.p], x = code.s ? A.sitting(p.key, code.s) : null, nm = A.SUB[cs].name + ' ' + (x?.code || S2.code + '/' + code.p), max = code.max || x?.gt?.[0] || p.marks;
        if (code.score !== null && code.score <= max) { const g = A.paperGrade(p.key, code.score, max, code.s); add(`${code.score}/${max} is ${g.g === 'U' ? 'below a G' : A.an(g.g)}`, 'insights', () => A.logScore(p.key, false, { ser: code.s, score: code.score, max }), `${nm} on the ${A.SITTING[g.s]} boundaries. Select to log it.`); }
        const qq = code.q && A.questions().find(y => y.set === `${p.key}-${code.s || 'j24'}` && parseInt(y.n) <= +code.q && +(y.n.split('–')[1] || parseInt(y.n)) >= +code.q);
        if (qq) { add(`Open question ${code.q}: ${qq.label}`, 'questions', () => window.open(qq.qp, '_blank', 'noopener'), `${qq.when} ${S2.name} ${S2.code}/${qq.pn}, page ${qq.p}`); add('Open its mark scheme', 'questions', () => window.open(qq.ms, '_blank', 'noopener'), `Page ${qq.mp}`); }
        if (x?.lib) { add(`Open ${nm}, ${x.name}`, 'papers', web(x.lib.qp), 'On Cambridge’s site'); add(`Open the mark scheme, ${x.name}`, 'papers', web(x.lib.ms), 'On Cambridge’s site'); }
        if (x) add(`Start ${nm}, ${x.name}`, 'focus', () => { A.go('papers', cs); A.startPaper(p.key, code.s); });
        add(`Past papers for ${A.paperName(p)}`, 'papers', () => { A.go('papers', cs); A.paperSheet(p.key); }, p.name);
      } else S2.papers.forEach(q => add(`${S2.code}/${q.p} ${q.name}`, 'papers', () => { A.go('papers', cs); A.paperSheet(cs + '-' + q.p); }, A.fmtDate(q.date)));
      add(`Plan your ${S2.name} grade`, 'insights', () => A.go('insights', 'grades-' + cs));
    }
    if ((m = n.match(/^(?:questions?|practi[sc]e|topical)(?: on)? (.+)$/))) { const tq = stripSub(m[1]), t = tq && findTopic(tq, sid, x => A.topicQuestions(x.id).length); if (t) out.push({ t: `Exam questions on ${t.name}`, sub: A.SUB[t.sub].name, k: 'Action', ic: 'questions', run: () => A.go('questions', t.id) }); else if (sid) out.push({ t: `${sname} exam questions`, k: 'Action', ic: 'questions', run: () => A.go('questions', sid) }); }
    if (/^(grade|boundar|threshold)/.test(n)) out.push({ t: sname ? `Plan your ${sname} grade` : 'Plan your grades', k: 'Action', ic: 'insights', run: () => A.go('insights', 'grades' + (sid ? '-' + sid : '')) });
    if ((m = n.match(/^(focus|study|pomodoro|timer)\s*(\d+)?\s*(.*)$/))) {
      const mins = Math.min(180, +m[2] || 25), s2 = subOf(m[3]) || sid;
      out.push({ t: `Start a ${mins}-minute focus session${s2 ? ' on ' + A.SUB[s2].name : ''}`, k: 'Action', run: () => A.startFocus(mins, s2 || undefined, stripSub(m[3])) });
    }
    if ((m = n.match(/^rate (.+?) (red|amber|green|r|a|g)$/))) {
      const t = findTopic(stripSub(m[1]), subOf(m[1])), r = m[2][0];
      if (t) out.push({ t: `Rate “${t.name}” (${A.SUB[t.sub].name}) ${{ r: 'red', a: 'amber', g: 'green' }[r]}`, k: 'Action', run: () => { A.setRating(t.id, r); A.toast(`${t.name} is now ${{ r: 'red', a: 'amber', g: 'green' }[r]}`); A.route(); } });
    }
    if ((m = n.match(/^(start|sit|do) (paper )?(.+)$/)) && findPaper(m[3])) { const p = findPaper(m[3]); out.push({ t: `Start timed ${A.paperName(p)} ${p.name}`, k: 'Action', run: () => { A.go('papers', p.sub); A.paperSheet(p.key); } }); }
    if ((m = n.match(/^log (score|mark|result) (.+)$/)) && findPaper(m[2])) { const p = findPaper(m[2]); out.push({ t: `Log a score for ${A.paperName(p)}`, k: 'Action', run: () => A.logScore(p.key) }); }
    if ((m = n.match(/^plan\s*(.*)$/))) { const d = dayFrom(m[1]); out.push({ t: `Open the plan for ${A.fmtDate(d)}`, k: 'Open', run: () => A.go('plan', d) }); }
    if (/^replan/.test(n)) out.push({ t: 'Replan today from your current ratings', k: 'Action', run: () => { A.replanToday(); A.go('home'); A.toast('Today replanned'); } });
    if (/^(redo|retry)/.test(n)) out.push({ t: `Redo open mistakes${sname ? ' in ' + sname : ''} (${A.openMistakes(sid).length})`, k: 'Action', run: () => A.redoMistakes(sid) });
    if (/^(review|cards|flashcards|revise)/.test(n)) out.push({ t: `Review ${sname ? sname + ' ' : ''}flashcards due (${A.dueCards(sid).length})`, k: 'Action', run: () => A.reviewCards(sid) });
    if (/^(log|add|new) (a )?mistake/.test(n) || /^mistake/.test(n)) out.push({ t: `Log a mistake${sname ? ' in ' + sname : ''}`, k: 'Action', run: () => A.mistakeForm(null, { sub: sid || 'imath' }) });
    if (/^(add|new) (a )?card/.test(n)) out.push({ t: 'Add a flashcard', k: 'Action', run: () => { A.go('cards', sid); setTimeout(() => $('#c-add')?.click(), 50); } });
    if (/^(speak|speaking|oral)/.test(n)) out.push({ t: 'Practise Spanish speaking', k: 'Open', run: () => A.go('speak') });
    if ((m = n.match(/^(theme|dark|light)\s*(dark|light|auto)?$/))) { const v = m[2] || (m[1] === 'theme' ? '' : m[1]); if (v) out.push({ t: `Switch to ${v} theme`, k: 'Action', run: () => setTheme(v) }); }
    if (/^(export|backup)/.test(n)) out.push({ t: 'Download a backup of all your progress', k: 'Action', run: exportData });
    if (/^(stop|pause) timer/.test(n) && A.timer.get()) out.push({ t: 'Stop the running timer', k: 'Action', run: () => { A.timer.stop(); A.route(); tick(); } });

    /* an empty box offers what is worth doing now */
    if (!n) {
      const due = A.dueCards().length, open = A.openMistakes().length;
      out.push({ t: 'Start a focus session', k: 'Action', run: () => A.startFocus() });
      if (due) out.push({ t: `Review ${due} ${due === 1 ? 'flashcard' : 'flashcards'}`, k: 'Action', ic: 'cards', run: () => A.reviewCards('') });
      if (open) out.push({ t: `Redo ${open} open ${open === 1 ? 'mistake' : 'mistakes'}`, k: 'Action', ic: 'mistakes', run: () => A.redoMistakes('') });
    }
    PAGES.forEach(([v, l, also = '']) => { const s = score(raw, l + ' ' + v + ' ' + also); if (!n || s) out.push({ t: l, k: 'Page', v, s: s + 1, run: () => { const [a, b] = v.split('/'); A.go(a, b); } }); });
    if (sid) [['syllabus', 'syllabus'], ['papers', 'past papers'], ['cards', 'flashcards'], ['mistakes', 'mistakes']].forEach(([v, l]) => out.push({ t: `${sname} ${l}`, k: 'Subject', s: 2, run: () => { if (v === 'mistakes') { A.go('mistakes'); setTimeout(() => { const s = $('#m-sub'); if (s) { s.value = sid; s.dispatchEvent(new Event('change')); } }, 30); } else A.go(v, sid); } }));
    if (n.length >= 2) {
      const tq = stripSub(raw) || n;
      Object.values(A.TOPIC).filter(t => !sid || t.sub === sid).map(t => ({ t, s: score(tq, t.name + ' ' + t.group) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 6)
        .forEach(({ t, s }) => out.push({ t: `${t.name}`, sub: A.SUB[t.sub].name + ', ' + (A.rating(t.id) ? { r: 'red', a: 'amber', g: 'green' }[A.rating(t.id)] : 'unrated'), k: 'Topic', s, run: () => { A.syl.highlight = t.id; A.go('syllabus', t.sub); } }));
      A.questions().filter(x => !sid || x.sub === sid).map(x => ({ x, s: score(tq, x.label + ' ' + (A.TOPIC[x.topics[0]]?.name || '')) })).filter(y => y.s > 0).sort((a, b) => b.s - a.s).slice(0, 3)
        .forEach(({ x }) => out.push({ t: x.label, sub: `${A.SUB[x.sub].name}, ${x.when} Paper ${x.pn || A.PAPER[x.key].p} question ${x.n}`, k: 'Question', s: 0.8, run: () => A.go('questions', x.topics[0]) }));
      A.PAPERS.map(p => ({ p, s: score(raw, `${A.SUB[p.sub].name} ${p.p} paper ${p.name}`) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 3)
        .forEach(({ p, s }) => out.push({ t: `${A.paperName(p)} ${p.name}`, sub: A.fmtDate(p.date), k: 'Paper', s, run: () => { A.go('papers', p.sub); A.paperSheet(p.key); } }));
      A.allCards().map(c => ({ c, s: score(tq, c.f + ' ' + c.b) })).filter(x => x.s > 0 && (!sid || x.c.sub === sid)).sort((a, b) => b.s - a.s).slice(0, 3)
        .forEach(({ c }) => out.push({ t: c.f, sub: c.b, k: 'Card', s: 0.5, run: () => { A.go('cards', c.sub); } }));
    }
    const actions = out.filter(o => o.k === 'Action' || (o.k === 'Open' && !o.s));
    const rest = out.filter(o => !actions.includes(o)).sort((a, b) => (b.s || 0) - (a.s || 0));
    return [...actions, ...rest].slice(0, n ? 12 : 20);
  };
  const cb = { items: [], i: 0 };
  const paintCmd = () => {
    const q = $('#cmd-in').value; cb.items = cmds(q); cb.i = Math.min(cb.i, Math.max(0, cb.items.length - 1));
    const KI = { Action: 'bolt', Open: 'chevron', Page: null, Subject: 'folder', Topic: 'syllabus', Paper: 'papers', Card: 'cards', Question: 'questions' };
    const KN = { Action: 'Command', Open: 'Open', Page: 'Page', Subject: 'Subject', Topic: 'Topic', Paper: 'Paper', Card: 'Card', Question: 'Question' };
    $('#cmd-list').innerHTML = cb.items.length ? cb.items.map((o, i) => { const pg = o.k === 'Page' ? (o.v || 'home').split('/')[0] : null, ic = pg || o.ic || KI[o.k] || 'chevron', hue = A.ICON_HUE[pg || { Action: 'focus', Topic: 'syllabus', Paper: 'papers', Card: 'cards', Question: 'questions', Subject: 'plan' }[o.k]] || A.ICON_HUE.settings;
      return `${i === 0 || cb.items[i - 1].k !== o.k ? `<div class="cmd-grp">${o.k === 'Action' ? q.trim() ? 'Actions' : 'Do now' : o.k === 'Open' ? 'Open' : esc(KN[o.k] || o.k) + 's'}</div>` : ''}<div class="cmd-it ${i === cb.i ? 'on' : ''}" role="option" aria-selected="${i === cb.i}" data-i="${i}"><span class="ci" style="--c:${hue}">${A.icon(ic, hue, 18)}</span><span class="t">${esc(o.t)}${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</span><span class="k">${i === cb.i ? 'Enter' : ''}</span></div>`; }).join('')
      : `<div class="cmd-empty">Nothing matches. Try a paper code like “0625/42”, “focus 25 physics”, “rate moles red”, “plan sunday”, “review cards spanish” or “log mistake maths”.</div>`;
    $('#cmd-list .on')?.scrollIntoView({ block: 'nearest' });
  };
  const openCmd = () => { const d = $('#cmd'); $('#cmd-in').value = ''; cb.i = 0; paintCmd(); if (!d.open) d.showModal(); $('#cmd-in').focus(); };
  const runCmd = i => { const o = cb.items[i]; if (!o) return; $('#cmd').close(); A.closeModal(); o.run(); };
  $('#cmdbtn').onclick = openCmd;
  $('#cmd-in').addEventListener('input', () => { cb.i = 0; paintCmd(); });
  $('#cmd-in').addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); cb.i = Math.min(cb.items.length - 1, cb.i + 1); paintCmd(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); cb.i = Math.max(0, cb.i - 1); paintCmd(); }
    else if (e.key === 'Enter') { e.preventDefault(); runCmd(cb.i); }
  });
  $('#cmd-list').addEventListener('click', e => { const it = e.target.closest('[data-i]'); if (it) runCmd(+it.dataset.i); });
  $('#cmd').addEventListener('click', e => { if (e.target.id === 'cmd') $('#cmd').close(); });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#cmd').open ? $('#cmd').close() : openCmd(); return; }
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if (e.key === '/' && !typing && !$('#modal').open && !$('#cmd').open) { e.preventDefault(); openCmd(); }
  });

  /* ---------- modal ---------- */
  $('#mclose').onclick = A.closeModal;
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') A.closeModal(); });
  $('#modal').addEventListener('close', () => { try { speechSynthesis.cancel(); } catch {} });

  /* ---------- theme ---------- */
  const setTheme = A.setTheme = v => { A.setSetting('theme', v); if (v === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = v; if (A.view === 'settings') A.render.settings(); };

  /* ---------- backup ---------- */
  const exportData = () => {
    const data = { app: 'igcse-command-centre', version: 1, exported: new Date().toISOString() };
    A.COLS.forEach(c => data[c] = st[c]);
    const draft = localStorage.getItem('igcse-cc:draft'); if (draft) data.draft = draft;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
    a.download = `igcse-backup-${A.today()}.json`; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    A.setSetting('lastBackup', Date.now()); A.toast('Backup downloaded');
    if (A.view === 'settings') A.render.settings();
  };
  const importData = file => {
    const r = new FileReader();
    r.onload = () => {
      let d; try { d = JSON.parse(r.result); } catch { A.toast('That file isn’t a backup from this site.'); return; }
      if (!d || d.app !== 'igcse-command-centre') { A.toast('That file isn’t a backup from this site.'); return; }
      const n = Object.keys(d.ratings || {}).length, m = Object.keys(d.mistakes || {}).length, p = Object.keys(d.attempts || {}).length;
      A.openModal('Restore this backup?', `<p>From ${esc(new Date(d.exported).toLocaleString())}: ${n} topic ratings, ${m} mistakes, ${p} papers. It replaces everything on this device.</p><div class="row"><button class="red" id="im-yes">Replace with the backup</button><button id="im-no">Cancel</button></div>`);
      $('#im-yes').onclick = () => { A.replaceAll(d); if (d.draft) localStorage.setItem('igcse-cc:draft', d.draft); A.closeModal(); A.toast('Backup restored'); A.go('home'); };
      $('#im-no').onclick = A.closeModal;
    };
    r.readAsText(file);
  };

  /* ---------- settings ---------- */
  A.render.settings = () => {
    const links = A.setting('links', {}), last = A.setting('lastBackup', 0);
    const used = A.COLS.reduce((a, c) => a + (localStorage.getItem('igcse-cc:' + c) || '').length, 0);
    const sel = (id, cur, opts) => `<select id="${id}">${opts.map(([v, l]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    const th = A.setting('theme', 'auto'), D = A.dial, row = (id, name, ctl) => `<div class="se-r"><label for="${id}">${name}</label>${ctl}</div>`;
    const face = s => `<span class="se-f" style="color-scheme:${s}"><i class="wface"></i><i class="wrim"></i><svg viewBox="-100 -100 200 200" aria-hidden="true">${D.ticks(60, 5, { r: 88, len: [5, 13], w: [1, 3.4] })}${D.hand(0, 0, 50, 215, { w: 5.4, tail: 15, tip: 1 })}${D.hand(0, 0, 80, -30, { w: 4.4, tail: 18 })}${D.cap(0, 0, 7)}</svg></span>`;
    $('#settings-root').innerHTML = `<h1>Settings</h1>
      <p class="sub">Everything you enter is saved in this browser on this device only. Nothing is sent anywhere. Download a backup now and then, and use it to move your progress to another device.</p>
      <section class="se"><h2>Dial</h2><div class="se-ds" id="se-theme" role="radiogroup" aria-label="Theme">${[['dark', 'Green lacquer', 'Dark'], ['light', 'Silver', 'Light'], ['auto', 'Match my device', 'Light or dark, as your laptop is']].map(([v, n, x]) => `<label class="se-d"><input type="radio" name="se-theme" value="${v}" ${th === v ? 'checked' : ''}><span class="se-w ${v}">${v === 'auto' ? face('dark') + face('light') : face(v)}</span><b>${n}</b><span>${x}</span></label>`).join('')}</div></section>
      <section class="se"><h2>Study rhythm</h2><div>
        ${row('se-wd', 'Study blocks on school days', sel('se-wd', A.setting('slotsWeekday', 3), [1, 2, 3, 4, 5, 6].map(n => [n, n + ' blocks'])))}
        ${row('se-we', 'Study blocks on weekends and holidays', sel('se-we', A.setting('slotsWeekend', 5), [2, 3, 4, 5, 6, 7, 8].map(n => [n, n + ' blocks'])))}
        <p class="note">Changing study blocks replans every day from tomorrow. Use “Rebuild today’s plan” on the plan page to redo today too.</p>
        ${row('se-f', 'Focus length', sel('se-f', A.setting('fLen', 25), [20, 25, 30, 40, 45, 50, 60].map(n => [n, n + ' min'])))}
        ${row('se-s', 'Short break', sel('se-s', A.setting('sLen', 5), [3, 5, 10].map(n => [n, n + ' min'])))}
        ${row('se-l', 'Long break', sel('se-l', A.setting('lLen', 15), [10, 15, 20, 30].map(n => [n, n + ' min'])))}
        ${row('se-new', 'New flashcards per day', sel('se-new', A.setting('newPerDay', 20), [5, 10, 15, 20, 30, 50].map(n => [n, n + ' cards'])))}</div></section>
      <section class="se"><h2>Sound</h2><div>
        ${row('se-voice', 'Spoken alerts when a timer ends', sel('se-voice', A.setting('voice', 1), [[1, 'On'], [0, 'Off']]))}
        ${row('se-read', 'Read Spanish questions aloud when I start', sel('se-read', A.setting('autoRead', 1), [[1, 'On'], [0, 'Off']]))}</div></section>
      <section class="se"><h2>Your links</h2><div>
        <p class="sub">Add your own notes, past paper folders or revision sites. They appear on each subject’s syllabus page and in the paper room. They stay in this browser and are never part of the public site.</p>
        <label for="se-pp">Past papers folder (any subject)</label><div class="se-in"><input id="se-pp" type="url" placeholder="https://…" value="${esc(A.setting('ppFolder', ''))}"><button id="se-pp-save">Save</button></div>
        <div class="se-add"><div><label for="se-ls">Subject</label><select id="se-ls">${A.subjOptions('imath')}</select></div><div><label for="se-lt">Name</label><input id="se-lt" placeholder="e.g. My vectors notes"></div><div><label for="se-lu">Address</label><input id="se-lu" type="url" placeholder="https://…"></div><button id="se-ladd">Add link</button></div>
        <div id="se-links">${A.S.filter(s => (links[s.id] || []).length).map(s => (links[s.id]).map((l, i) => `<div class="se-r">${A.chip(s.id)}<a class="lnk" href="${esc(A.safeUrl(l.u))}" target="_blank" rel="noopener">${esc(l.t)}</a><button class="small ghost" data-dl="${s.id}:${i}">Remove</button></div>`).join('')).join('') || '<p class="sub">No links yet.</p>'}</div></div></section>
      <section class="se"><h2>Backup</h2><div class="se-b"><p>${last ? 'Last backup ' + esc(new Date(last).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + '.' : 'No backup yet.'} ${Math.round(used / 1024)} KB saved in this browser.</p>
        <div class="row"><button class="primary" id="se-export">Download backup</button><button id="se-restore">Restore from a backup</button><input type="file" id="se-import" accept="application/json,.json" hidden></div></div></section>
      <section class="se"><h2>Start over</h2><div class="se-b"><p>Deletes every rating, mistake, paper score, card review and session on this device. Download a backup first if you might want it back.</p><div class="row"><button class="red" id="se-reset">Delete all my progress</button></div></div></section>
      <p class="note se-end">Topics follow the current Cambridge IGCSE syllabuses for the March 2027 series. Check details against your syllabus and your school.</p>`;
  };
  const sr = $('#settings-root');
  sr.addEventListener('change', e => {
    const id = e.target.id, v = e.target.value;
    const map = { 'se-voice': 'voice', 'se-read': 'autoRead', 'se-wd': 'slotsWeekday', 'se-we': 'slotsWeekend', 'se-f': 'fLen', 'se-s': 'sLen', 'se-l': 'lLen', 'se-new': 'newPerDay' };
    if (e.target.name === 'se-theme') { setTheme(v); $(`[name=se-theme][value=${v}]`)?.focus(); }
    else if (map[id]) { A.setSetting(map[id], /^\d+$/.test(v) ? +v : v); A.toast('Saved'); }
    if (id === 'se-import' && e.target.files[0]) { importData(e.target.files[0]); e.target.value = ''; }
  });
  sr.addEventListener('click', e => {
    const id = e.target.id;
    if (id === 'se-export') exportData();
    if (id === 'se-restore') $('#se-import').click();
    if (id === 'se-pp-save') { const u = $('#se-pp').value.trim(); if (u && !A.safeUrl(u)) { A.toast('Use a full address starting with https://'); return; } A.setSetting('ppFolder', u); A.toast('Saved'); }
    if (id === 'se-ladd') {
      const u = $('#se-lu').value.trim(), t = $('#se-lt').value.trim(), s = $('#se-ls').value;
      if (!A.safeUrl(u)) { A.toast('Use a full address starting with https://'); return; }
      const links = { ...A.setting('links', {}) }; links[s] = [...(links[s] || []), { t: t || 'Link', u }]; A.setSetting('links', links); A.render.settings();
    }
    const dl = e.target.closest('[data-dl]'); if (dl) { const [s, i] = dl.dataset.dl.split(':'); const links = { ...A.setting('links', {}) }; links[s] = links[s].filter((_, j) => j !== +i); A.setSetting('links', links); A.render.settings(); }
    if (id === 'se-reset') {
      A.openModal('Delete all your progress?', '<p>This can’t be undone. Type <b>DELETE</b> to confirm.</p><input id="rs-in" autocomplete="off"><div class="row"><button class="red" id="rs-yes" disabled>Delete everything</button><button id="rs-no">Cancel</button></div>');
      $('#rs-in').oninput = e2 => $('#rs-yes').disabled = e2.target.value.trim() !== 'DELETE';
      $('#rs-yes').onclick = () => { A.replaceAll({}); localStorage.removeItem('igcse-cc:draft'); A.timer.stop(); A.closeModal(); A.toast('All progress deleted'); A.go('home'); };
      $('#rs-no').onclick = A.closeModal;
    }
  });

  /* ---------- running timer pill and clock ---------- */
  const pill = $('#pill'), baseTitle = document.title;
  let lastDay = A.today();
  const tick = () => {
    const t = A.timer.get();
    if (t) {
      const r = A.timer.remaining(t), sh = A.timer.shown(t), txt = (sh < 0 ? '+' : '') + A.mmss(Math.abs(sh));
      pill.hidden = false; pill.textContent = `${t.pausedAt ? 'Paused: ' : ''}${t.mode && t.mode !== 'focus' ? 'Break' : A.SUB[t.sub]?.name || 'Writing'} ${txt}`; pill.classList.toggle('over', r < 0);
      document.title = `${txt} left, ${t.label}`;
      if (r > 0) A.timerStep(t);
      if (r <= 0 && !t.alerted && !t.pausedAt) { t.alerted = true; A.timer.set(t); A.timerDone(t); if (!A.timer.get()) return tick(); }
    } else { pill.hidden = true; document.title = baseTitle; }
    A.tickFocus?.(); A.tickPapers?.(); 
    if (A.view === 'home') A.tickHome?.();
    const d = A.today(); if (d !== lastDay) { lastDay = d; A.dirty(); A.route(); }
  };
  A.tickNow = tick;
  if (A.timer.get()?.type === 'write') A.timer.stop(); /* the writing room is gone, so its clock is too */
  pill.onclick = () => { const t = A.timer.get(); if (t) A.go(t.type === 'paper' ? 'papers' : 'focus'); };
  setInterval(tick, 1000);
  addEventListener('storage', e => { if (e.key === 'igcse-cc:timer') { tick(); if (['focus', 'papers'].includes(A.view)) A.route(); } });

  /* ---------- dock, phone tabs, tooltips, count-ups ---------- */
  const NAME = { home: 'Home', plan: 'Plan', syllabus: 'Syllabus', papers: 'Papers', questions: 'Questions', chapters: 'Chapter papers', cards: 'Flashcards', mistakes: 'Mistakes', speak: 'Spanish speaking', gains: 'Biggest gains', focus: 'Focus', insights: 'Stats', settings: 'Settings' };
  /* one short line per page; the counts are live */
  const about = v => { const due = A.dueCards().length, open = A.openMistakes().length;
    return { questions: 'Exam questions by topic', chapters: 'Questions and mark schemes', papers: 'Boundaries and scores', cards: due ? `${due} due today` : 'Nothing due', mistakes: open ? `${open} to redo` : 'None open', speak: 'Paper 3 aloud', gains: 'Topics worth the most', focus: 'Timer and hours', insights: 'Grades and progress', settings: 'Backup and theme' }[v]; };
  const link = v => `<a href="#${v}" data-v="${v}">${NAME[v]}</a>`;
  $('#tabs').innerHTML = ['home', 'plan', 'syllabus'].map(link).join('') + '<button id="prac" aria-expanded="false" aria-controls="pmenu">Practise<i></i></button>' + ['focus', 'insights'].map(link).join('');
  $('.gear').innerHTML = A.icon('settings', '', 20);
  const prac = $('#prac'), pm = $('#pmenu');
  const closeMenu = back => { if (pm.hidden) return; pm.hidden = true; prac.setAttribute('aria-expanded', 'false'); if (back) prac.focus(); };
  const openMenu = () => {
    pm.innerHTML = A.PRACTISE.map(v => `<a href="#${v}" class="${A.view === v ? 'on' : ''}"${A.view === v ? ' aria-current="page"' : ''}><b>${NAME[v]}</b><span>${about(v)}</span></a>`).join('');
    pm.hidden = false; prac.setAttribute('aria-expanded', 'true');
    const r = prac.getBoundingClientRect(); pm.style.left = Math.round(Math.max(12, Math.min(innerWidth - pm.offsetWidth - 12, r.left + r.width / 2 - pm.offsetWidth / 2))) + 'px';
  };
  prac.onclick = () => pm.hidden ? openMenu() : closeMenu();
  pm.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#pmenu, #prac')) closeMenu(); });
  document.addEventListener('focusin', e => { if (!e.target.closest('#pmenu, #prac')) closeMenu(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') return closeMenu(true);
    if (e.key === 'Tab' && !e.shiftKey && e.target === prac && !pm.hidden) { e.preventDefault(); pm.querySelector('a').focus(); return; }
    if (e.key === 'Tab' && !pm.hidden && pm.contains(e.target)) {
      if (e.shiftKey && e.target === pm.firstElementChild) { e.preventDefault(); prac.focus(); }
      if (!e.shiftKey && e.target === pm.lastElementChild) { e.preventDefault(); $('#tabs [data-v="focus"]').focus(); }
      return;
    }
    if (!/^Arrow(Up|Down|Left|Right)$/.test(e.key) || !e.target.closest('#pmenu, #prac')) return;
    if (e.target === prac) { if (e.key !== 'ArrowDown') return; e.preventDefault(); if (pm.hidden) openMenu(); pm.querySelector('a').focus(); return; }
    e.preventDefault(); const L = [...pm.querySelectorAll('a')], i = L.indexOf(e.target) + { ArrowUp: -2, ArrowDown: 2, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (L[i]) L[i].focus(); else if (e.key === 'ArrowUp') prac.focus();
  });
  addEventListener('hashchange', () => closeMenu()); addEventListener('resize', () => closeMenu());

  $('#mtabs').innerHTML = [['home', 'Home'], ['plan', 'Plan'], ['syllabus', 'Syllabus'], ['cards', 'Cards'], ['more', 'More']].map(([v, l]) => `<a href="${v === 'more' ? '#' : '#' + v}" data-v="${v}">${A.icon(v, '', 24)}<span>${l}</span></a>`).join('');
  $('#mtabs').addEventListener('click', e => { const a = e.target.closest('[data-v="more"]'); if (!a) return; e.preventDefault();
    const group = (t, vs) => `<h4>${t}</h4><div class="mlist">${vs.map(v => `<a href="#${v}" data-close${A.view === v ? ' class="on" aria-current="page"' : ''}>${A.icon(v, '', 22)}<b>${NAME[v]}</b><span>${about(v)}</span></a>`).join('')}</div>`;
    A.openModal('More', group('Practise', A.PRACTISE.filter(v => v !== 'cards')) + group('You', ['focus', 'insights', 'settings'])); });
  document.addEventListener('click', e => { if (e.target.closest('#mb [data-close]')) A.closeModal(); });
  document.querySelectorAll('.cmd-ico').forEach(x => x.innerHTML = A.icon('search', '', 18));
  /* rich tooltips: data-tip="Title|Detail" */
  const tip = $('#tip'); let tipFor = null;
  const showTip = el => {
    const [t, d] = el.dataset.tip.split('|'); tipFor = el;
    tip.innerHTML = `<b>${esc(t)}</b>${d ? `<span>${esc(d)}</span>` : ''}`; tip.hidden = false;
    const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    let x = r.left + r.width / 2 - w / 2, y = r.top - h - 10, below = y < 8;
    if (below) y = r.bottom + 10;
    x = Math.max(8, Math.min(innerWidth - w - 8, x));
    tip.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; tip.classList.toggle('below', below);
  };
  const hideTip = () => { tip.hidden = true; tipFor = null; };
  document.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const el = e.target.closest('[data-tip]'); if (el && el !== tipFor) showTip(el); else if (!el && tipFor) hideTip(); });
  document.addEventListener('focusin', e => { const el = e.target.closest('[data-tip]'); if (el) showTip(el); });
  document.addEventListener('focusout', hideTip);
  addEventListener('scroll', hideTip, { passive: true });
  addEventListener('hashchange', hideTip);

  /* numbers: set plainly (NumberFlow is kept for the countdown only) */
  A.countUp = sel => { document.querySelectorAll(`${sel} .countup[data-to]`).forEach(el => { el.textContent = el.dataset.to + (el.dataset.suffix || ''); }); };

  /* ---------- start ---------- */
  // On phones, tables stack into rows: label each cell with its column heading.
  const labelCells = () => { for (const c of document.querySelectorAll('.stack td:not([data-l])')) { let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan; c.dataset.l = c.closest('table').tHead?.rows[0]?.cells[i]?.textContent || ''; } };
  new MutationObserver(labelCells).observe(document.body, { childList: true, subtree: true });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  /* wait a moment for the lock plan so Home doesn't change under you */
  let up = false; const start = () => { up = true; A.route(); tick(); };
  const slow = setTimeout(start, 1500);
  A.lockReady.then(() => { clearTimeout(slow); up ? A.route() : start(); });
})();
