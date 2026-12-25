/* Syllabus tracker and mistake bank. */
(() => {
  const { $, $$, esc } = A, st = A.state;

  /* ---------- syllabus ---------- */
  const syl = A.syl = { sub: 'ict', f: 'all', q: '' };
  syl.open = new Set();
  const RL = { r: 'Red', a: 'Amber', g: 'Green', '': 'Unrated' };
  A.render.syllabus = arg => {
    if (arg && A.SUB[arg]) { if (arg !== syl.sub) syl.open.clear(); syl.sub = arg; }
    A.subjButtons('#s-subjects', syl.sub, s => Math.round(A.readiness(s.id) * 100) + '%');
    const bar = $('#s-subjects'), cur = bar.querySelector('.on'); if (cur && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = cur.offsetLeft - bar.offsetLeft - 16;
    const s = A.SUB[syl.sub], c = A.ragCounts(s.id), n = s.topics.length, np = A.nextPaper(s.id), r = A.readiness(s.id);
    const prose = s.id === 'lit' ? `<div class="prose"><label for="s-prose">Your prose set text</label><select id="s-prose">${s.proseOptions.map(o => `<option ${A.novel() === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div>` : '';
    const mc = {}; A.openMistakes(s.id).forEach(m => mc[m.topic] = (mc[m.topic] || 0) + 1);
    const allGroups = [...new Set(s.topics.map(t => t.group))];
    $('#s-head').innerHTML = `<div class="tile subj tint" style="--c:${s.color}" data-hue="${s.id}">
      <div class="num">${Math.round(r * 100)}<small>% ready</small></div>
      <div><p class="sub"><i class="dot"></i>${esc(s.code)}</p><h2>${esc(s.full)}</h2>
        <p class="sub">${n} topics${np ? `. Next paper ${esc(np.p)} on ${esc(A.fmtDate(np.date))}, in ${A.daysBetween(A.today(), np.date)} days` : ''}.</p>
        <div class="bar big"><i style="width:${c.g / n * 100}%;background:var(--g)"></i><i style="width:${c.a / n * 100}%;background:var(--a)"></i><i style="width:${c.r / n * 100}%;background:var(--r)"></i></div>
        <div class="legend"><span><i style="background:var(--g)"></i>${c.g} green</span><span><i style="background:var(--a)"></i>${c.a} amber</span><span><i style="background:var(--r)"></i>${c.r} red</span><span><i class="empty-sq"></i>${c.none} unrated</span></div></div>
      <div class="subj-map"><p class="sub">One square per topic</p>
        <div class="heat">${allGroups.map(g => `<div class="hg">${s.topics.filter(t => t.group === g).map(t => `<a href="#" class="hc ${A.rating(t.id) || 'u'} ${mc[t.id] ? 'm' : ''}" data-jump="${t.id}" data-tip="${esc(t.name)}|${esc(g.replace(/^[\d-]+\s*/, ''))}, ${RL[A.rating(t.id)].toLowerCase()}${mc[t.id] ? ', ' + mc[t.id] + ' open mistakes' : ''}" aria-label="${esc(t.name + ', ' + RL[A.rating(t.id)])}"></a>`).join('')}</div>`).join('')}</div>
        <div class="links"><a href="#subject/${s.id}">${esc(s.name)} overview</a><a href="#insights/grades-${s.id}">Grade planner</a>${A.links(s.id)}<a href="#cards/${s.id}">Flashcards</a></div></div></div>
      ${s.alert ? `<div class="alert">${esc(s.alert)}</div>` : ''}${prose}${A.lockList?.(s.id) || ''}`;
    const q = syl.q.toLowerCase();
    const list = s.topics.filter(t => (syl.f === 'all' || (A.rating(t.id) || 'none') === syl.f) && (!q || (t.name + ' ' + t.group).toLowerCase().includes(q)));
    const groups = [...new Set(list.map(t => t.group))];
    const proseName = s.id === 'lit' ? ' (' + A.novel() + ')' : '';
    const filtering = syl.f !== 'all' || !!q;
    $('#s-expand').textContent = syl.open.size >= allGroups.length ? 'Close all chapters' : 'Open all chapters';
    $('#s-list').innerHTML = groups.length ? groups.map(g => {
      const ts = list.filter(t => t.group === g), all = s.topics.filter(t => t.group === g), gc = { r: 0, a: 0, g: 0 }; all.forEach(t => A.rating(t.id) && gc[A.rating(t.id)]++);
      const gm = all.reduce((a, t) => a + (mc[t.id] || 0), 0);
      return `<details class="chapter" data-g="${esc(g)}" style="--c:${s.color}" ${filtering || syl.open.has(g) ? 'open' : ''}><summary>
          <span class="chev">${A.icon('chevron', '', 16)}</span>${A.icon('folder', s.color, 22)}
          <span class="ch-n">${esc(g)}${g === 'Prose set text' ? esc(proseName) : ''}</span>
          ${gm ? `<span class="pill-s warn">${gm} open ${gm === 1 ? 'mistake' : 'mistakes'}</span>` : '<span></span>'}
          <span class="bar"><i style="width:${gc.g / all.length * 100}%;background:var(--g)"></i><i style="width:${gc.a / all.length * 100}%;background:var(--a)"></i><i style="width:${gc.r / all.length * 100}%;background:var(--r)"></i></span>
          <span class="ch-c">${gc.g}/${all.length}</span></summary>
        <div class="ch-body">${ts.map(t => topicRow(t, mc[t.id])).join('')}</div></details>`;
    }).join('') : '<div class="empty">No topics match. Try another word or filter.</div>';
    const hl = A.syl.highlight; if (hl) { A.syl.highlight = null; const el = document.querySelector(`.topic[data-t="${hl}"]`); if (el) { el.closest('details').open = true; syl.open.add(el.closest('details').dataset.g); el.scrollIntoView({ block: 'center' }); el.classList.add('flash-hl'); } }
  };
  function topicRow(t, nm) {
    const nq = A.topicQuestions(t.id).length, r = A.rating(t.id), link = A.safeUrl(st.ratings[t.id]?.link);
    return `<div class="topic" data-t="${t.id}"><div class="tn"><a href="#topic/${t.id}">${esc(t.name)}</a>${A.topicLocked?.(t.id) ? ' <span class="pill-s ok">Locked</span>' : ''}${nm ? ` <a class="pill-s warn" href="#mistakes" data-mt="${t.id}">${nm} open ${nm === 1 ? 'mistake' : 'mistakes'}</a>` : ''}${nq ? ` <a class="lnk" href="#questions/${t.id}">${nq} ${nq === 1 ? 'question' : 'questions'}</a>` : ''}</div>
      <div class="rag" role="group" aria-label="Rating for ${esc(t.name)}">${['r', 'a', 'g'].map(x => `<button class="${x} ${r === x ? 'on' : ''}" data-r="${x}" aria-pressed="${r === x}" data-tip="${RL[x]}|${{ r: 'Don’t know it yet', a: 'Getting there', g: 'Confident' }[x]}"><i></i><span>${RL[x]}</span></button>`).join('')}</div>
      <div class="tact">${link ? `<a class="iconbtn" href="${esc(link)}" target="_blank" rel="noopener" aria-label="Open your notes" data-tip="Your notes|Opens in a new tab">${A.icon('link', A.ICON_HUE.plan, 18)}</a>` : ''}<button class="iconbtn" data-link aria-label="${link ? 'Edit your notes link' : 'Add a notes link'}" data-tip="${link ? 'Edit notes link' : 'Add a notes link'}">${A.icon(link ? 'write' : 'link', '', 18)}</button><button class="iconbtn" data-addm aria-label="Log a mistake on this topic" data-tip="Log a mistake|On this topic">${A.icon('plus', '', 18)}</button></div></div>`;
  }
  $('#s-subjects').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) A.go('syllabus', b.dataset.s); });
  $('#s-list').addEventListener('toggle', e => { const d = e.target.closest('details.chapter'); if (!d || syl.f !== 'all' || syl.q) return; d.open ? syl.open.add(d.dataset.g) : syl.open.delete(d.dataset.g); $('#s-expand').textContent = syl.open.size >= new Set(A.SUB[syl.sub].topics.map(t => t.group)).size ? 'Close all chapters' : 'Open all chapters'; }, true);
  $('#s-expand').addEventListener('click', () => { const gs = [...new Set(A.SUB[syl.sub].topics.map(t => t.group))]; if (syl.open.size >= gs.length) syl.open.clear(); else gs.forEach(g => syl.open.add(g)); A.render.syllabus(); });
  $('#s-head').addEventListener('click', e => { const j = e.target.closest('[data-jump]'); if (!j) return; e.preventDefault(); A.syl.highlight = j.dataset.jump; A.render.syllabus(); });
  $('#s-filter').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; syl.f = b.dataset.f; $$('#s-filter button').forEach(x => x.classList.toggle('on', x === b)); A.render.syllabus(); });
  $('#s-search').addEventListener('input', e => { syl.q = e.target.value; A.render.syllabus(); });
  $('#s-head').addEventListener('change', e => { if (e.target.id === 's-prose') { A.setSetting('prose', e.target.value); A.render.syllabus(); } });
  $('#s-list').addEventListener('click', e => {
    const row = e.target.closest('.topic'); if (!row) return;
    const tid = row.dataset.t, cur = st.ratings[tid] || {};
    const mt = e.target.closest('[data-mt]'); if (mt) { mb.sub = A.TOPIC[tid].sub; mb.topic = tid; return; }
    const rb = e.target.closest('[data-r]');
    if (rb) { const nr = cur.r === rb.dataset.r ? '' : rb.dataset.r; A.setRating(tid, nr); A.render.syllabus(); if (nr) document.querySelector(`.topic[data-t="${tid}"] [data-r="${nr}"]`)?.classList.add('pop'); }
    if (e.target.closest('[data-addm]')) A.mistakeForm(null, { sub: A.TOPIC[tid].sub, topic: tid });
    if (e.target.closest('[data-link]')) {
      A.openModal('Notes link for ' + A.TOPIC[tid].name, `<label for="lnk">Paste a link to your notes (Google Docs, Drive, a website)</label><input id="lnk" type="url" placeholder="https://" value="${esc(cur.link || '')}">
        <p class="note">Links are saved in this browser only, not in the website’s code.</p>
        <div class="row"><button class="primary" id="lnk-save">Save link</button>${cur.link ? '<button id="lnk-del">Remove link</button>' : ''}</div>`);
      $('#lnk-save').onclick = () => { const u = $('#lnk').value.trim(); if (u && !A.safeUrl(u)) { A.toast('Use a link starting with https://'); return; } A.put('ratings', tid, { ...cur, link: u }); A.closeModal(); A.render.syllabus(); };
      $('#lnk-del') && ($('#lnk-del').onclick = () => { A.put('ratings', tid, { ...cur, link: '' }); A.closeModal(); A.render.syllabus(); });
    }
  });

  /* ---------- mistake bank ---------- */
  const mb = A.mb = { sub: '', status: 'open', q: '', topic: '', cause: '' };
  const CAUSES = A.CAUSES = ['Didn’t know it', 'Misunderstood the concept', 'Careless slip', 'Exam technique', 'Misread the question', 'Ran out of time'];
  const COLS = [['todo', 'To redo', 'Not yet right on a redo', 'var(--r)'], ['once', 'Right once', 'One more right answer clears it', 'var(--a)'], ['done', 'Cleared', 'Right twice in a row', 'var(--g)']];
  const colOf = m => m.cleared ? 'done' : (m.redo || 0) >= 1 ? 'once' : 'todo';
  /* "Save to Mistakes" in the PDF helper opens this page with the question filled in; nothing is saved until you press Add */
  const fromAsk = arg => { let o; try { o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(arg.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); } catch { return; }
    const s = (k, n) => typeof o?.[k] === 'string' ? o[k].slice(0, n) : '', at = A.askFind(s('id', 60)); if (!at) return;
    A.mistakeForm(null, { ...at, src: s('src', 80), q: `${A.TOPIC[at.topic]?.name || A.SUB[at.sub].name}: ${s('src', 80)}`, mine: s('mine', 1500), fix: s('fix', 200) }); };
  A.render.mistakes = arg => {
    if (arg) { history.replaceState(null, '', '#mistakes'); setTimeout(() => fromAsk(arg)); }
    const root = $('#mistakes-root');
    if (!root.dataset.built) {
      root.dataset.built = 1;
      root.innerHTML = `<div class="phead"><div><h1>Mistakes</h1><p class="sub">Every mark you dropped, on a board. Redo a card and get it right twice to clear it. Drag a card to another column if you sorted it out another way.</p></div>
        <div class="row"><button id="m-add">Log a mistake</button><button class="primary" id="m-redo">Redo open mistakes</button></div></div>
        <div id="m-stats"></div>
        <div class="toolbar"><select id="m-sub" aria-label="Subject"></select><select id="m-topic" aria-label="Topic"></select><input id="m-search" type="search" placeholder="Search mistakes" aria-label="Search mistakes"></div>
        <div class="kanban" id="m-list"></div>`;
      $('#m-sub').onchange = e => { mb.sub = e.target.value; mb.topic = ''; A.render.mistakes(); };
      $('#m-topic').onchange = e => { mb.topic = e.target.value; A.render.mistakes(); };
      $('#m-search').oninput = e => { mb.q = e.target.value.toLowerCase(); A.render.mistakes(); };
      $('#m-add').onclick = () => A.mistakeForm(null, { sub: mb.sub, topic: mb.topic });
      $('#m-redo').onclick = () => A.redoMistakes(mb.sub, mb.topic);
      $('#m-stats').onclick = e => {
        const b = e.target.closest('.hrow'); if (!b) return; const i = [...$('#m-stats').querySelectorAll('.hrow')].indexOf(b);
        if (b.dataset.cause !== undefined) mb.cause = mb.cause === b.dataset.cause ? '' : b.dataset.cause; else { mb.sub = mb.sub === b.dataset.ms ? '' : b.dataset.ms; mb.topic = ''; }
        A.render.mistakes(); $('#m-stats').querySelectorAll('.hrow')[i]?.focus({ preventScroll: true });
      };
      const L = $('#m-list');
      L.addEventListener('click', listClick);
      /* drag a card to another column */
      L.addEventListener('dragstart', e => { const c = e.target.closest('.mist'); if (!c) return; e.dataTransfer.setData('text/plain', c.dataset.id); e.dataTransfer.effectAllowed = 'move'; c.classList.add('dragging'); });
      L.addEventListener('dragend', e => { e.target.closest?.('.mist')?.classList.remove('dragging'); A.$$('.kcol.over').forEach(x => x.classList.remove('over')); });
      L.addEventListener('dragover', e => { const col = e.target.closest('.kcol'); if (!col) return; e.preventDefault(); A.$$('.kcol.over').forEach(x => x !== col && x.classList.remove('over')); col.classList.add('over'); });
      L.addEventListener('drop', e => { const col = e.target.closest('.kcol'); if (!col) return; e.preventDefault(); col.classList.remove('over'); moveTo(e.dataTransfer.getData('text/plain'), col.dataset.col); });
    }
    $('#m-sub').innerHTML = A.subjOptions(mb.sub, 'All subjects');
    $('#m-topic').innerHTML = mb.sub ? A.topicOptions(mb.sub, mb.topic).replace('Choose a topic', 'All topics') : '<option value="">All topics</option>';
    $('#m-topic').disabled = !mb.sub;
    const all = Object.entries(st.mistakes).map(([id, m]) => ({ id, ...m }));
    const list = all.filter(m => (!mb.sub || m.sub === mb.sub) && (!mb.topic || m.topic === mb.topic) && (!mb.cause || m.cause === mb.cause) && (!mb.q || [m.q, m.mine, m.fix, m.src].join(' ').toLowerCase().includes(mb.q)))
      .sort((a, b) => (b.marks || 0) - (a.marks || 0) || b.at - a.at);
    const open = A.openMistakes(), openN = A.openMistakes(mb.sub).filter(m => !mb.topic || m.topic === mb.topic).length;
    $('#m-redo').textContent = `Redo open mistakes (${openN})`; $('#m-redo').disabled = !openN;
    const causes = {}; open.forEach(m => m.cause && (causes[m.cause] = (causes[m.cause] || 0) + 1));
    if (mb.cause && !causes[mb.cause]) mb.cause = '';
    const marks = open.reduce((a, m) => a + (m.marks || 0), 0);
    const bySub = {}; open.forEach(m => A.SUB[m.sub] && (bySub[m.sub] = (bySub[m.sub] || 0) + (m.marks || 0)));
    const rows = (o, attr, on, name) => { const l = Object.entries(o).filter(([, n]) => n).sort((a, b) => b[1] - a[1]), mx = l[0]?.[1] || 1; return l.map(([k, n]) => `<button class="hrow ${on === k ? 'on' : ''}" ${attr === 'data-ms' ? `style="--c:${A.SUB[k].color}"` : ''} ${attr}="${esc(k)}" aria-pressed="${on === k}"><span>${name(k)}</span><i><u style="width:${n / mx * 100}%"></u></i><b>${n}</b></button>`).join(''); };
    $('#m-stats').innerHTML = open.length ? `<article class="tile pale mwhy"><div class="bigfig"><b>${marks}</b><p>${marks === 1 ? 'mark' : 'marks'} lost to ${open.length} open ${open.length === 1 ? 'mistake' : 'mistakes'}. You’ve cleared ${all.filter(m => m.cleared).length}.</p></div>
      <div><h2>Why it happened</h2>${rows(causes, 'data-cause', mb.cause, esc) || '<p class="sub">Add a cause when you log one.</p>'}</div>
      <div><h2>Marks by subject</h2>${rows(bySub, 'data-ms', mb.sub, A.chip) || '<p class="sub">Add the marks you lost when you log one.</p>'}</div></article>` : '';
    $('#m-list').innerHTML = all.length ? COLS.map(([k, name, hint, col]) => {
      const cards = list.filter(m => colOf(m) === k);
      return `<section class="kcol" data-col="${k}" style="--k:${col}" aria-label="${name}"><header><i></i><h3>${name}</h3><span class="cnt">${cards.length}</span></header><p class="sub">${hint}</p>
        <div class="kcards">${cards.map(m => `<article class="mist" draggable="true" data-id="${esc(m.id)}" style="--c:${A.SUB[m.sub]?.color || 'var(--mute)'}">
          <div class="meta">${A.SUB[m.sub] ? A.chip(m.sub) : ''}${m.marks ? `<span class="pill-s">${esc(m.marks)} ${m.marks === 1 ? 'mark' : 'marks'} lost</span>` : ''}</div>
          <div class="mt">${esc([A.TOPIC[m.topic]?.name, m.src].filter(Boolean).join(', ') || 'No topic')}</div>
          <div class="q">${esc(m.q)}</div>
          ${m.mine || m.fix ? `<details class="more"><summary>Your answer and the fix</summary>${m.mine ? `<div class="mine">${esc(m.mine)}</div>` : ''}${m.fix ? `<div class="fix">${esc(m.fix)}</div>` : ''}</details>` : ''}
          <div class="mfoot">${m.cause ? `<span class="pill-s">${esc(m.cause)}</span>` : '<span></span>'}<span class="mact"><button class="iconbtn" data-edit aria-label="Edit" data-tip="Edit">${A.icon('write', '', 16)}</button>${k === 'done' ? `<button class="iconbtn" data-reopen aria-label="Reopen" data-tip="Reopen|Move it back to To redo">${A.icon('mistakes', '', 16)}</button>` : ''}<button class="iconbtn" data-del aria-label="Delete" data-tip="Delete">${A.icon('trash', '', 16)}</button></span></div>
        </article>`).join('') || `<div class="kempty">${k === 'done' ? 'Cards you clear land here.' : 'Nothing here.'}</div>`}</div></section>`;
    }).join('') : `<div class="empty wide">${A.icon('mistakes', A.ICON_HUE.mistakes, 40)}<h3>No mistakes logged yet</h3><p>After a past paper, log each question you dropped marks on, with what you should have written.</p><button class="primary" data-first>Log your first mistake</button></div>`;
  };
  const moveTo = (id, col) => {
    const m = st.mistakes[id]; if (!m || colOf(m) === col) return;
    A.put('mistakes', id, { ...m, cleared: col === 'done', redo: col === 'todo' ? 0 : col === 'once' ? 1 : Math.max(2, m.redo || 0), last: Date.now() });
    A.markActive(); A.toast(col === 'done' ? 'Cleared' : col === 'once' ? 'Moved to Right once' : 'Moved back to To redo'); A.render.mistakes();
  };
  function listClick(e) {
    if (e.target.closest('[data-first]')) return A.mistakeForm(null, { sub: mb.sub || 'imath' });
    const card = e.target.closest('.mist'); if (!card) return; const id = card.dataset.id, m = st.mistakes[id];
    if (e.target.closest('[data-edit]')) A.mistakeForm(id);
    if (e.target.closest('[data-del]')) {
      A.openModal('Delete this mistake?', `<p>${esc(String(m.q).slice(0, 200))}</p><div class="row"><button class="red" id="dyes">Delete</button><button id="dno">Keep it</button></div>`);
      $('#dyes').onclick = () => { A.del('mistakes', id); A.closeModal(); A.render.mistakes(); };
      $('#dno').onclick = A.closeModal;
    }
    if (e.target.closest('[data-reopen]')) { A.put('mistakes', id, { ...m, cleared: false, redo: 0 }); A.render.mistakes(); }
  }
  A.mistakeForm = (id, preset = {}) => {
    const m = id ? st.mistakes[id] : { sub: preset.sub || 'imath', topic: preset.topic || '', q: preset.q || '', mine: preset.mine || '', fix: preset.fix || '', src: preset.src || '', cause: '', marks: preset.marks || '', ...(preset.qid ? { qid: preset.qid } : {}) };
    A.openModal(id ? 'Edit mistake' : 'Log a mistake', `<div class="two"><div><label for="mf-sub">Subject</label><select id="mf-sub">${A.subjOptions(m.sub)}</select></div>
      <div><label for="mf-topic">Topic</label><select id="mf-topic">${A.topicOptions(m.sub, m.topic)}</select></div></div>
      <div class="two"><div><label for="mf-src">Where it came from</label><input id="mf-src" placeholder="e.g. Nov 2024 Paper 42 Q7" value="${esc(m.src)}"></div>
      <div><label for="mf-marks">Marks lost</label><input id="mf-marks" type="number" min="0" max="20" value="${esc(m.marks || '')}"></div></div>
      <label for="mf-q">The question (or a short summary of it)</label><textarea id="mf-q">${esc(m.q)}</textarea>
      <label for="mf-mine">What you wrote</label><textarea id="mf-mine" style="min-height:60px">${esc(m.mine)}</textarea>
      <label for="mf-fix">Correct answer and what to remember</label><textarea id="mf-fix">${esc(m.fix)}</textarea>
      <label for="mf-cause">Why it went wrong</label><select id="mf-cause"><option value="">Not sure</option>${CAUSES.map(c => `<option ${c === m.cause ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
      <div class="row"><button class="primary" id="mf-save">${id ? 'Save changes' : 'Add to mistake bank'}</button>${id ? '' : '<button id="mf-more">Save and add another</button>'}</div>`);
    $('#mf-sub').onchange = e => $('#mf-topic').innerHTML = A.topicOptions(e.target.value, '');
    const save = again => {
      const q = $('#mf-q').value.trim(); if (!q) { A.toast('Add the question first'); return; }
      const o = { ...(id ? m : { at: Date.now(), redo: 0, ...(m.qid ? { qid: m.qid } : {}) }), sub: $('#mf-sub').value, topic: $('#mf-topic').value, src: $('#mf-src').value.trim(), marks: +$('#mf-marks').value || 0, q, mine: $('#mf-mine').value.trim(), fix: $('#mf-fix').value.trim(), cause: $('#mf-cause').value };
      A.put('mistakes', id || A.uid(), o); A.markActive(); A.toast(id ? 'Saved' : 'Added to your mistake bank');
      if (again) A.mistakeForm(null, { sub: o.sub, src: o.src }); else { A.closeModal(); A.route(); }
    };
    $('#mf-save').onclick = () => save(false);
    $('#mf-more') && ($('#mf-more').onclick = () => save(true));
  };
  A.redoOne = (id, ok) => { const cur = st.mistakes[id], redo = ok ? (cur.redo || 0) + 1 : 0; A.put('mistakes', id, { ...cur, redo, ...(ok ? { cleared: redo >= 2 } : {}), last: Date.now() }); A.markActive(); };
  A.redoMistakes = (sub, topic, only) => {
    const q = (only || A.openMistakes(sub)).filter(m => !topic || m.topic === topic).sort((a, b) => (a.redo || 0) - (b.redo || 0) || A.hash(a.id + A.today()) - A.hash(b.id + A.today()));
    if (!q.length) { A.toast('No open mistakes here. Nice.'); return; }
    let i = 0, right = 0;
    const show = () => {
      if (i >= q.length) { $('#mb').innerHTML = `<div class="num">${right}<small>of ${q.length}</small></div><p>right this round. Mistakes you get right twice are cleared.</p><div class="row"><button class="primary" id="rdone">Done</button></div>`; $('#rdone').onclick = () => { A.closeModal(); A.route(); }; return; }
      const m = q[i];
      $('#mb').innerHTML = `<div class="qnum">${esc([`${i + 1} of ${q.length}`, A.SUB[m.sub]?.name, A.TOPIC[m.topic]?.name, m.src].filter(Boolean).join(', '))}</div><div class="qtext">${esc(m.q)}</div>${m.qid && A.question(m.qid)?.qp ? `<div class="links"><a href="${esc(A.question(m.qid).qp)}" target="_blank" rel="noopener">Open the question\u00a0↗</a></div>` : ''}
        <label for="ra">Try it again before you look</label><textarea id="ra" style="min-height:80px"></textarea>
        <div class="row"><button class="primary" id="rshow">Show the answer</button><button id="rskip">Skip</button></div><div id="rres"></div>`;
      $('#rskip').onclick = () => { i++; show(); };
      $('#rshow').onclick = () => {
        $('#rres').innerHTML = `<div class="ans">${esc(m.fix || 'No answer saved.')}</div><div class="row"><button class="primary" id="rgot">I got it right</button><button id="rmiss">Still wrong</button></div>`;
        $('#rgot').onclick = () => { A.redoOne(m.id, true); right++; i++; show(); };
        $('#rmiss').onclick = () => { A.redoOne(m.id, false); i++; show(); };
      };
    };
    A.openModal('Redo mistakes', ''); show();
  };
})();
