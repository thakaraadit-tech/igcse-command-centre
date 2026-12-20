/* Cambridge grade boundaries, the grade planner, and the list of sittings for each paper. */
(() => {
  const { $, $$, esc } = A, st = A.state, C = window.CAMBRIDGE;
  const IMG = 'https://www.cambridgeinternational.org/Images/';
  const LET = ['A', 'B', 'C', 'D', 'E', 'F', 'G'], ALL = ['A*', ...LET];
  const LATEST = 'm26';
  A.SITTING = { m26: 'March 2026', m25: 'March 2025', m24: 'March 2024', m23: 'March 2023', j24: 'June 2024', sp: 'Specimen' };
  const split = key => { const i = key.lastIndexOf('-'); return [key.slice(0, i), key.slice(i + 1)]; };
  const an = A.an = g => (/^[AEF]/.test(g) ? 'an ' : 'a ') + g;

  /* ---------- sittings ---------- */
  /* Was this sitting in an older exam format than the one you will sit? */
  const isOld = (sid, s) => !!C[sid].from && s !== 'sp' && +s.slice(1) < C[sid].from;
  A.sitting = (key, s) => {
    const [sid, p] = split(key), c = C[sid], lib = s === 'j24' || s === 'sp' ? c.lib.p[p]?.[s] : null, comp = s === 'j24' && p !== '03' ? p[0] + '1' : p;
    return { s, code: c.code + '/' + comp, gt: c.gt[p]?.[s] || null, old: isOld(sid, s), lib, name: s === 'sp' ? `Specimen ${lib?.y || ''}`.trim() : A.SITTING[s],
      file: s === 'sp' ? '' : `${c.code}_${s === 'j24' ? 's24' : s}_qp_${comp}` };
  };
  A.sittings = key => Object.keys(A.SITTING).map(s => A.sitting(key, s)).filter(x => x.gt || x.lib);
  /* older saved scores only have the name you typed, so read the sitting from it where it is clear */
  const serOf = a => {
    if (a.ser) return a.ser;
    const m = String(a.series || '').toLowerCase().match(/\b(?:m|mar|march|feb\/mar|feb\/march|f\/m)[ /_-]*(?:20)?(2[3-6])\b/);
    return m ? 'm' + m[1] : '';
  };

  /* ---------- grades ---------- */
  /* Grade for one paper, on that sitting's boundaries if known and the latest March ones if not. */
  A.paperGrade = (key, score, max, s) => {
    const [sid, p] = split(key), g = C[sid]?.gt[p]; if (!g || !(max > 0)) return null;
    const use = g[s] && g[s][0] === max ? s : LATEST, r = g[use], v = score / max * r[0];
    const i = r.slice(1).findIndex(x => x !== null && v >= x - 1e-9);
    return { g: i < 0 ? 'U' : LET[i], s: use };
  };
  A.attemptGrade = a => A.paperGrade(a.paper, a.score, a.max, serOf(a));
  /* What a mark in one sitting is worth on the latest one, so a hard paper counts for more than an easy one. */
  const level = a => {
    const [sid, p] = split(a.paper), g = C[sid].gt[p], to = g[LATEST], from = g[serOf(a)];
    if (!from || from[0] !== a.max) return a.score / a.max * to[0];
    const xs = [...from.slice(0, 6), 0], ys = [...to.slice(0, 6), 0];
    for (let i = 1; i < xs.length; i++) if (a.score >= xs[i]) return ys[i] + (a.score - xs[i]) / (xs[i - 1] - xs[i]) * (ys[i - 1] - ys[i]);
    return 0;
  };
  const totalGrade = (t, row) => { const i = row.findIndex(x => Math.round(t) >= x); return i < 0 ? 'U' : ALL[i]; };
  /* Adds your papers up the way Cambridge does: each mark times what that paper is worth. */
  A.predict = sid => {
    const c = C[sid], mine = A.setting('expect', {});
    const parts = [...A.SUB[sid].papers, ...(c.m['03'] ? [{ p: '03', name: 'Speaking' }] : [])].map(({ p, name }) => {
      const key = sid + '-' + p, at = Object.values(st.attempts).filter(a => a.paper === key && a.max > 0).sort((a, b) => b.at - a.at).slice(0, 3), set = mine[key];
      const v = set !== undefined ? set : at.length ? at.reduce((s, a) => s + level(a), 0) / at.length : null;
      return { key, p, name, max: c.m[p], w: c.w[p], a: c.gt[p][LATEST][1], v, from: set !== undefined ? 'set' : at.length ? 'sat' : '', n: at.length };
    });
    const known = parts.filter(x => x.v !== null); if (!known.length) return { sid, parts, known: 0, total: null, g: null };
    /* a paper with no mark yet is assumed to go as well as the others, measured against its own A boundary */
    const r = known.reduce((s, x) => s + x.v * x.w, 0) / known.reduce((s, x) => s + x.a * x.w, 0);
    parts.forEach(x => { x.use = x.v !== null ? x.v : Math.min(x.max, r * x.a); });
    const total = Math.min(c.max, parts.reduce((s, x) => s + x.use * x.w, 0));
    const by = Object.entries(c.tot).map(([s, row]) => ({ s, row, g: totalGrade(total, row) })).sort((a, b) => b.s.localeCompare(a.s));
    return { sid, parts, known: known.length, total, g: by[0].g, by, row: by[0].row, max: c.max };
  };
  const target = sid => A.setting('targets', {})[sid] || 'A*';
  /* The gap to a grade, shared over the papers in proportion to the marks still available on each. */
  const aim = (pr, g) => {
    const need = pr.row[ALL.indexOf(g)], gap = need - Math.round(pr.total); if (gap <= 0) return { gap, marks: null };
    const k = (need - pr.total) / (pr.max - pr.total);
    return { gap, marks: pr.parts.map(x => Math.min(x.max, Math.ceil(x.use + k * (x.max - x.use) - 1e-6))) };
  };

  /* ---------- grade planner (a tab in Stats) ---------- */
  const gp = { sub: '' };
  const setMark = (key, v) => { const m = { ...A.setting('expect', {}) }; v === null ? delete m[key] : m[key] = v; A.setSetting('expect', m); };
  const scale = pr => {
    const lo = Math.max(0, Math.min(pr.row[5], pr.total) - pr.max * .05), x = v => ((v - lo) / (pr.max - lo) * 100).toFixed(2);
    return `<div class="gscale" role="img" aria-label="${pr.g}, ${Math.round(pr.total)} of ${pr.max} marks"><span class="gs-t"><i style="width:${x(pr.total)}%"></i></span>${ALL.slice(0, 6).map((g, i) => `<span class="gs-m" style="left:${x(pr.row[i])}%"><b>${g}</b><small>${pr.row[i]}</small></span>`).join('')}</div>`;
  };
  const list = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const planner = () => {
    const pr = A.predict(gp.sub), s = A.SUB[gp.sub], c = C[gp.sub], g = target(gp.sub), a = pr.g ? aim(pr, g) : null;
    const diff = pr.g ? pr.by.filter(y => y.g !== pr.g) : [], i = ALL.indexOf(g), rows = Object.values(c.tot).map(r => r[i]), lo = Math.min(...rows), hi = Math.max(...rows);
    const since = 'March 20' + (c.from || 23);
    const status = x => x.from === 'set' ? (x.n ? `<button class="lnk" data-clear="${x.key}">Use my ${x.n === 1 ? 'paper' : 'papers'}</button>` : 'Your guess') : x.from === 'sat' ? (x.n === 1 ? 'From your paper' : `From your last ${x.n}`) : pr.g ? 'Assumed' : 'Not sat yet';
    return `<div class="gp-top"><div><p class="sub">${esc(s.full)} ${s.code}</p>${pr.g
        ? `<div class="gp-g"><b>${pr.g}</b><span>${Math.round(pr.total)} of ${pr.max} marks${pr.known < pr.parts.length ? `<br>from ${pr.known} of ${pr.parts.length} papers` : ''}</span></div>`
        : '<h2>No marks yet</h2>'}</div>
      <div><label for="gp-target">Aiming for</label><select id="gp-target">${ALL.slice(0, 6).map(x => `<option ${x === g ? 'selected' : ''}>${x}</option>`).join('')}</select></div></div>
      ${pr.g ? scale(pr) + `<p class="gp-say">${a.gap > 0 ? `You need <b>${a.gap} more</b> for ${an(g)}. The “Aim for” marks would get you there.` : `That’s enough for ${an(g)}${a.gap ? `, with ${-a.gap} to spare` : ', but only just'}.`} ${diff.length ? `The same total was ${list([...new Set(diff.map(y => y.g))].map(g2 => `${an(g2)} in ${list(diff.filter(y => y.g === g2).map(y => A.SITTING[y.s]))}`))}.` : `It would have been ${an(pr.g)} in every March sitting since 20${c.from || 23}.`}</p>`
        : '<p class="gp-say">Type a mark for any paper, real or a guess, to see your grade on Cambridge’s boundaries. Papers you log fill in by themselves.</p>'}
      <table class="gp-t"><thead><tr><th>Paper</th><th>Your mark</th><th>A boundary</th><th>Aim for</th></tr></thead><tbody>${pr.parts.map((x, n) => `<tr><td><b>${esc(x.name)}</b><small>${s.code}/${x.p}, worth ${Math.round(x.max * x.w / c.max * 100)}%</small></td>
        <td><span class="gp-in"><input type="number" inputmode="numeric" min="0" max="${x.max}" data-mark="${x.key}" aria-label="Your mark on ${esc(x.name)}, out of ${x.max}" value="${x.v === null ? '' : Math.round(x.v)}" placeholder="${pr.g ? Math.round(x.use) : ''}"><span>/ ${x.max}</span></span><small>${status(x)}</small></td>
        <td>${x.a}</td><td>${a?.marks ? `<b>${a.marks[n]}</b>` : '–'}</td></tr>`).join('')}</tbody></table>
      <p class="note">${hi === lo ? '' : `${cap(an(g))} in ${s.code} has taken between ${lo} and ${hi} of ${c.max} marks since ${since}. `}These are Cambridge’s <a href="${IMG + c.lib.gt[LATEST]}" target="_blank" rel="noopener">March 2026 boundaries</a>. Yours are set after you sit the exams, so leave yourself some room.</p>`;
  };
  A.gradesTab = arg => {
    if (arg && A.SUB[arg]) gp.sub = arg;
    const all = A.S.map(s => A.predict(s.id)); if (!gp.sub) gp.sub = (all.find(p => p.known) || all[0]).sid;
    return `<div class="gplan"><nav class="tile gp-list" aria-label="Subjects">${all.map(p => { const s = A.SUB[p.sid], on = s.id === gp.sub; return `<button data-gp="${s.id}" class="${on ? 'on' : ''}" aria-pressed="${on}" style="--c:${s.color}"><i class="dot"></i><span>${esc(s.name)}<small>${s.code}</small></span><b>${p.g || '–'}</b></button>`; }).join('')}</nav>
      <div class="tile" id="gp-main">${planner()}</div></div>`;
  };
  const root = $('#insights-root');
  const repaint = () => { $('#gp-main').innerHTML = planner(); root.querySelector(`[data-gp="${gp.sub}"] b`).textContent = A.predict(gp.sub).g || '–'; };
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-gp]');
    if (b) { gp.sub = b.dataset.gp; $$('[data-gp]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); repaint(); return; }
    const c = e.target.closest('[data-clear]'); if (c) { const k = c.dataset.clear; setMark(k, null); repaint(); root.querySelector(`[data-mark="${k}"]`).focus(); }
  });
  root.addEventListener('change', e => {
    if (e.target.id === 'gp-target') { A.setSetting('targets', { ...A.setting('targets', {}), [gp.sub]: e.target.value }); repaint(); $('#gp-target').focus(); return; }
    const k = e.target.dataset.mark; if (!k) return;
    const t = e.target.value.trim(); setMark(k, t === '' ? null : Math.max(0, Math.min(+e.target.max, Math.round(+t) || 0)));
    /* repaint once focus has moved on, then put it back where it went */
    setTimeout(() => { if (!$('#gp-main')) return; const f = document.activeElement?.dataset?.mark; repaint(); if (f) { const x = root.querySelector(`[data-mark="${f}"]`); x.focus(); x.select(); } });
  });

  /* ---------- every sitting of one paper ---------- */
  const doc = (t, f) => f ? `<a href="${IMG + f}" target="_blank" rel="noopener">${t}\u00a0↗</a>` : '';
  A.paperSheet = key => {
    const p = A.PAPER[key], c = C[p.sub], mine = Object.values(st.attempts).filter(a => a.paper === key && a.max > 0);
    A.openModal(A.paperName(p), `<p class="sub">${esc(p.name)}, ${p.dur} minutes, ${p.marks} marks</p>
      <div class="sits">${A.sittings(key).map(x => {
        const best = mine.filter(a => serOf(a) === x.s).sort((a, b) => b.score / b.max - a.score / a.max)[0], l = x.lib;
        return `<div class="sit"><div><b>${esc(x.name)}</b>${x.s === 'j24' ? `<span class="pill-s">${x.code}</span>` : ''}${x.old ? '<span class="pill-s">Old format</span>' : ''}<small>${x.gt ? `A ${x.gt[1]}, B ${x.gt[2]}, C ${x.gt[3]} out of ${x.gt[0]}` : 'Practice paper, so no boundaries'}</small>
          <span class="links">${l ? doc('Paper', l.qp) + doc('Mark scheme', l.ms) + doc('Insert', l.in) + doc('Files', l.files) + doc('Audio', l.audio) + doc('Transcript', l.tr) + (window.QUESTIONS[key + '-' + x.s] ? `<a href="#questions/${key}-${x.s}" data-close>Question by question</a>` : '') : `<button class="lnk" data-copy="${x.file}">Copy ${x.file}</button>`}</span></div>
          <div class="sit-r">${best ? `<span class="sit-b"><b>${best.score}/${best.max}</b><small>${x.gt ? 'Grade ' + A.attemptGrade(best).g : 'Your best'}</small></span>` : ''}<button data-sit="${x.s}" aria-label="Start ${esc(x.name)}">Start</button></div></div>`; }).join('')}</div>
      <p class="note">Cambridge puts June 2024 and the specimens online for everyone, so those open from here. For the March papers, ask your school, or search your own folder for the file name.</p>
      <div class="row"><button id="sit-other">Use another paper</button>${doc('June 2024 examiner report', c.lib.er)}</div>`, true);
    $('#sit-other').onclick = () => A.startPaper(key);
    $$('#mb [data-sit]').forEach(b => b.onclick = () => A.startPaper(key, b.dataset.sit));
    $$('#mb [data-copy]').forEach(b => b.onclick = async () => { const f = b.dataset.copy; try { await navigator.clipboard.writeText(f); b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy ' + f, 1500); } catch { A.toast(f); } });
  };

  /* ---------- reading codes such as 0625/42, 0625_m26_qp_42 or "0625/42 55" ---------- */
  A.readCode = raw => {
    const w = raw.toLowerCase().split(/[\s/_,-]+/).filter(x => x && !/^(qp|ms|gt|er|paper|out|of)$/.test(x));
    const sid = Object.keys(C).find(k => w.includes(C[k].code)); if (!sid) return null;
    const o = { sid, p: '', s: '', q: '', score: null, max: null };
    for (const x of w.filter(x => x !== C[sid].code)) {
      const m = x.match(/^([msj])(\d\d)$/), qn = x.match(/^q(\d{1,2})$/); if (qn) { o.q = qn[1]; continue; }
      if (m) { const s = (m[1] === 's' ? 'j' : m[1]) + m[2]; if (A.SITTING[s]) o.s = s; }
      else if (!o.p && A.PAPER[`${sid}-${x}`]) o.p = x;
      else if (!o.p && /^\d1$/.test(x) && A.PAPER[`${sid}-${x[0]}2`]) { o.p = x[0] + '2'; o.s = o.s || 'j24'; }
      else if (o.p && /^\d{1,3}$/.test(x)) { if (o.score === null) o.score = +x; else if (o.max === null) o.max = +x; }
    }
    return o;
  };
})();
