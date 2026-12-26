/* The mistake board. */
(() => {
  const { $, $$, esc } = A, st = A.state;
  /* ---------- mistake bank ---------- */
  const mb = A.mb = { sub: '', status: 'open', q: '', topic: '', cause: '' };
  const CAUSES = A.CAUSES = ['Didn’t know it', 'Misunderstood the concept', 'Careless slip', 'Exam technique', 'Misread the question', 'Ran out of time'];
  const COLS = [['todo', 'To redo', 'Not yet right on a redo', 'var(--r)'], ['once', 'Right once', 'One more right answer clears it', 'var(--a)'], ['done', 'Cleared', 'Right twice in a row', 'var(--g)']];
  const colOf = m => m.cleared ? 'done' : (m.redo || 0) >= 1 ? 'once' : 'todo';
  /* "Save to Mistakes" in the PDF helper opens this page with the question filled in; nothing is saved until you press Add */
  const fromAsk = arg => { let o; try { o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(arg.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); } catch { return; }
    const s = (k, n) => typeof o?.[k] === 'string' ? o[k].slice(0, n) : '', at = A.askFind(s('id', 60)); if (!at) return;
    A.mistakeForm(null, { ...at, pid: s('id', 60), src: s('src', 80), q: `${A.TOPIC[at.topic]?.name || A.SUB[at.sub].name}: ${s('src', 80)}`, mine: s('mine', 1500), fix: s('fix', 200) }); };
  A.render.mistakes = arg => {
    if (arg) { history.replaceState(null, '', '#mistakes'); setTimeout(() => fromAsk(arg)); }
    const root = $('#mistakes-root');
    if (A.view === 'mistakes') A.hue(mb.sub);
    if (!root.dataset.built) {
      root.dataset.built = 1;
      root.innerHTML = `<div class="phead"><h1>Mistakes</h1><div class="row"><button id="m-add">Log a mistake</button><button class="primary" id="m-redo">Redo open mistakes</button></div></div>
        <div class="mi-f"><p class="sub">Redo a card and get it right twice to clear it. Drag a card to another column if you sorted it out another way.</p>
          <select class="qs" id="m-sub" aria-label="Subject"></select><select class="qs" id="m-topic" aria-label="Topic"></select><input id="m-search" type="search" placeholder="Search mistakes" aria-label="Search mistakes"></div>
        <div id="m-stats"></div>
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
    root.classList.toggle('bare', !all.length);
    const causes = {}; open.forEach(m => m.cause && (causes[m.cause] = (causes[m.cause] || 0) + 1));
    if (mb.cause && !causes[mb.cause]) mb.cause = '';
    const marks = open.reduce((a, m) => a + (m.marks || 0), 0);
    const bySub = {}; open.forEach(m => A.SUB[m.sub] && (bySub[m.sub] = (bySub[m.sub] || 0) + (m.marks || 0)));
    /* a tally under each name: one stroke for each mistake, or each mark lost. The strokes close up when there are many */
    const tally = (o, attr, on, name, cls) => { const l = Object.entries(o).filter(([, n]) => n).sort((a, b) => b[1] - a[1]), mx = l[0]?.[1] || 1, gap = Math.max(2.5, Math.min(7, 88 / mx)); return `<div class="mi-r ${cls}" style="--gap:${gap.toFixed(1)}px">${l.map(([k, n]) => `<button class="hrow ${on === k ? 'on' : on ? 'dim' : ''}" ${attr === 'data-ms' ? `style="--c:${A.SUB[k].color}"` : ''} ${attr}="${esc(k)}" aria-pressed="${on === k}"><span>${name(k)}</span><b>${n}</b><i style="--n:${n}"></i></button>`).join('')}</div>`; };
    $('#m-stats').innerHTML = open.length ? `<div class="mi-n"><b>${marks}</b><p>${marks === 1 ? 'mark' : 'marks'} lost to ${open.length} open ${open.length === 1 ? 'mistake' : 'mistakes'}. You’ve cleared ${all.filter(m => m.cleared).length}.</p></div>
      <div class="mi"><h2>Why it happened</h2>${Object.keys(causes).length ? tally(causes, 'data-cause', mb.cause, esc, 'why') : '<p class="sub">Add a cause when you log one.</p>'}</div>
      <div class="mi"><h2>Marks by subject</h2>${Object.values(bySub).some(Boolean) ? tally(bySub, 'data-ms', mb.sub, k => esc(A.SUB[k].name), 'by') : '<p class="sub">Add the marks you lost when you log one.</p>'}</div>` : all.length ? `<div class="mi-n"><b>0</b><p>open mistakes. You’ve cleared ${all.length}.</p></div>` : '';
    $('#m-list').innerHTML = COLS.map(([k, name, hint, col]) => {
      const cards = list.filter(m => colOf(m) === k);
      return `<section class="kcol" data-col="${k}" style="--k:${col}" aria-label="${name}"><header><h3>${name}</h3><span class="cnt">${cards.length}</span><p>${hint}</p></header>
        <div class="kcards">${cards.map(m => { const l = A.mistakeLinks(m); return `<article class="mist" draggable="true" data-id="${esc(m.id)}" style="--c:${A.SUB[m.sub]?.color || 'var(--mute)'}">
          <div class="meta"><span>${esc(A.SUB[m.sub]?.name || '')}</span>${m.marks ? `<span class="ml">${esc(m.marks)} ${m.marks === 1 ? 'mark' : 'marks'} lost</span>` : ''}</div>
          <button class="q" data-open aria-haspopup="dialog">${esc(m.q)}</button>
          <div class="mt">${esc([A.TOPIC[m.topic]?.name, m.src].filter(Boolean).join(', ') || 'No topic')}${m.cause ? `<span>${esc(m.cause)}</span>` : ''}</div>
          ${m.mine || m.fix ? `<details class="more"><summary>Your answer and the fix</summary>${m.mine ? `<div class="mine">${esc(m.mine)}</div>` : ''}${m.fix ? `<div class="fix">${esc(m.fix)}</div>` : ''}</details>` : ''}
          <div class="mfoot"><div class="links">${l ? `<a href="${esc(l.q)}" target="_blank" rel="noopener" aria-label="Open question, opens in a new tab">Open question</a>${l.ms ? `<a href="${esc(l.ms)}" target="_blank" rel="noopener" aria-label="Mark scheme, opens in a new tab">Mark scheme</a>` : ''}` : ''}</div><span class="mact"><button class="iconbtn" data-edit aria-label="Edit" data-tip="Edit">${A.icon('write', '', 18)}</button>${k === 'done' ? `<button class="iconbtn" data-reopen aria-label="Reopen" data-tip="Reopen|Move it back to To redo">${A.icon('mistakes', '', 18)}</button>` : ''}<button class="iconbtn" data-del aria-label="Delete" data-tip="Delete">${A.icon('trash', '', 18)}</button></span></div>
        </article>`; }).join('') || (all.length ? `<p class="kempty">${k === 'done' ? 'Cards you clear land here.' : 'Nothing here.'}</p>` : k === 'todo' ? '<div class="none"><h2>No mistakes logged yet</h2><p>After a past paper, log each question you dropped marks on, with what you should have written.</p><button class="primary" data-first>Log your first mistake</button></div>' : '')}</div></section>`;
    }).join('');
  };
  const moveTo = (id, col) => {
    const m = st.mistakes[id]; if (!m || colOf(m) === col) return;
    A.put('mistakes', id, { ...m, cleared: col === 'done', redo: col === 'todo' ? 0 : col === 'once' ? 1 : Math.max(2, m.redo || 0), last: Date.now() });
    A.markActive(); A.toast(col === 'done' ? 'Cleared' : col === 'once' ? 'Moved to Right once' : 'Moved back to To redo'); A.render.mistakes();
  };
  function listClick(e) {
    if (e.target.closest('[data-first]')) return A.mistakeForm(null, { sub: mb.sub || 'imath' });
    const card = e.target.closest('.mist'); if (!card) return; const id = card.dataset.id, m = st.mistakes[id];
    if (e.target.closest('[data-open]') || !e.target.closest('a,button,summary,details') && !String(getSelection())) return openMistake(id);
    if (e.target.closest('[data-edit]')) A.mistakeForm(id);
    if (e.target.closest('[data-del]')) {
      A.openModal('Delete this mistake?', `<p>${esc(String(m.q).slice(0, 200))}</p><div class="row"><button class="red" id="dyes">Delete</button><button id="dno">Keep it</button></div>`);
      $('#dyes').onclick = () => { A.del('mistakes', id); A.closeModal(); A.render.mistakes(); };
      $('#dno').onclick = A.closeModal;
    }
    if (e.target.closest('[data-reopen]')) { A.put('mistakes', id, { ...m, cleared: false, redo: 0 }); A.render.mistakes(); }
  }
  /* one mistake in full, with the real question a click away */
  const openMistake = id => { const m = st.mistakes[id]; if (!m) return; const l = A.mistakeLinks(m), part = (h, t, c = '') => t ? `<h3>${h}</h3><p class="md-t${c}">${esc(t)}</p>` : '';
    A.openModal([A.SUB[m.sub]?.name, m.src].filter(Boolean).join(', ') || 'Mistake', `<div class="md"><p class="md-q">${esc(m.q)}</p>${part('What you wrote', m.mine)}${part('Correct answer', m.fix, ' md-f')}${part('Why it went wrong', m.cause)}
      ${l ? '' : '<p class="note">To open the real question from here, edit this card and add where it came from, like Nov 2024 Paper 42 Q7.</p>'}
      <div class="row">${l ? `<a class="btn primary" href="${esc(l.q)}" target="_blank" rel="noopener">Open the question</a>${l.ms ? `<a class="btn" href="${esc(l.ms)}" target="_blank" rel="noopener">Mark scheme</a>` : ''}` : ''}${m.cleared ? '' : '<button id="md-redo">Redo it</button>'}<button class="ghost" id="md-edit">Edit</button></div></div>`);
    $('#md-redo') && ($('#md-redo').onclick = () => A.redoMistakes('', '', [{ id, ...m }])); $('#md-edit').onclick = () => A.mistakeForm(id); };
  A.mistakeForm = (id, preset = {}) => {
    const m = id ? st.mistakes[id] : { sub: preset.sub || 'imath', topic: preset.topic || '', q: preset.q || '', mine: preset.mine || '', fix: preset.fix || '', src: preset.src || '', cause: '', marks: preset.marks || '', ...(preset.qid ? { qid: preset.qid } : {}), ...(preset.pid ? { pid: preset.pid } : {}) };
    A.openModal(id ? 'Edit mistake' : 'Log a mistake', `<div class="mf"><div class="mf-a"><div><label for="mf-sub">Subject</label><select id="mf-sub">${A.subjOptions(m.sub)}</select></div>
      <div><label for="mf-topic">Topic</label><select id="mf-topic">${A.topicOptions(m.sub, m.topic)}</select></div>
      <div><label for="mf-src">Where it came from</label><input id="mf-src" placeholder="e.g. Nov 2024 Paper 42 Q7" value="${esc(m.src)}" aria-describedby="mf-hit"><p class="note" id="mf-hit" role="status"></p></div>
      <div class="two"><div><label for="mf-marks">Marks lost</label><input id="mf-marks" type="number" min="0" max="20" value="${esc(m.marks || '')}"></div>
      <div><label for="mf-cause">Why it went wrong</label><select id="mf-cause"><option value="">Not sure</option>${CAUSES.map(c => `<option ${c === m.cause ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div></div></div>
      <div class="mf-b"><div><label for="mf-q">The question (or a short summary of it)</label><textarea id="mf-q">${esc(m.q)}</textarea></div>
      <div><label for="mf-mine">What you wrote</label><textarea id="mf-mine">${esc(m.mine)}</textarea></div>
      <div><label for="mf-fix">Correct answer and what to remember</label><textarea id="mf-fix">${esc(m.fix)}</textarea></div></div></div>
      <div class="row"><button class="primary" id="mf-save">${id ? 'Save changes' : 'Add to mistake bank'}</button>${id ? '' : '<button id="mf-more">Save and add another</button>'}</div>`);
    /* a saved question id only stands while the subject and source are the ones it came with */
    const kept = () => $('#mf-sub').value === m.sub && $('#mf-src').value.trim() === (m.src || '');
    const hit = () => { const v = $('#mf-src').value.trim(), l = A.mistakeLinks({ sub: $('#mf-sub').value, src: v, ...(kept() ? { pid: m.pid, qid: m.qid } : {}) }); $('#mf-hit').textContent = l ? 'Found it. The card will open this question.' : v ? 'Add the month, year, paper and question number to link the card to the real question.' : ''; };
    $('#mf-src').oninput = hit; hit();
    $('#mf-sub').onchange = e => { $('#mf-topic').innerHTML = A.topicOptions(e.target.value, ''); hit(); };
    const save = again => {
      const q = $('#mf-q').value.trim(); if (!q) { A.toast('Add the question first'); return; }
      const o = { ...(id ? m : { at: Date.now(), redo: 0, ...(m.qid ? { qid: m.qid } : {}), ...(m.pid ? { pid: m.pid } : {}) }), sub: $('#mf-sub').value, topic: $('#mf-topic').value, src: $('#mf-src').value.trim(), marks: +$('#mf-marks').value || 0, q, mine: $('#mf-mine').value.trim(), fix: $('#mf-fix').value.trim(), cause: $('#mf-cause').value };
      if (!kept()) { delete o.pid; delete o.qid; }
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
      if (i >= q.length) { $('#mb').innerHTML = `<div class="rdo rdo-end"><p class="rdo-n"><b>${right}</b>of ${q.length}</p><p>right this round. Mistakes you get right twice are cleared.</p><div class="row"><button class="primary" id="rdone">Done</button></div></div>`; $('#rdone').onclick = () => { A.closeModal(); A.route(); }; return; }
      const m = q[i], l = A.mistakeLinks(m);
      $('#mb').innerHTML = `<div class="rdo"><div class="qnum">${esc([`${i + 1} of ${q.length}`, A.SUB[m.sub]?.name, A.TOPIC[m.topic]?.name, m.src].filter(Boolean).join(', '))}</div><div class="qtext">${esc(m.q)}</div>${l ? `<div class="links"><a href="${esc(l.q)}" target="_blank" rel="noopener" aria-label="Open the question, opens in a new tab">Open the question</a></div>` : ''}
        <label for="ra">Try it again before you look</label><textarea id="ra"></textarea>
        <div class="row"><button class="primary" id="rshow">Show the answer</button><button class="ghost" id="rskip">Skip</button></div><div id="rres"></div></div>`;
      $('#rskip').onclick = () => { i++; show(); };
      $('#rshow').onclick = () => {
        $('#rshow').closest('.row').hidden = true;
        $('#rres').innerHTML = `<div class="ans">${esc(m.fix || 'No answer saved.')}</div><div class="row"><button class="primary" id="rgot">I got it right</button><button id="rmiss">Still wrong</button></div>`;
        $('#rgot').onclick = () => { A.redoOne(m.id, true); right++; i++; show(); };
        $('#rmiss').onclick = () => { A.redoOne(m.id, false); i++; show(); };
        $('#rgot').focus();
      };
    };
    A.openModal('Redo mistakes', ''); show();
  };
})();
