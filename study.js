/* Syllabus tracker and mistake bank. */
(() => {
  const { $, $$, esc } = A, st = A.state;

  /* ---------- syllabus ---------- */
  const syl = A.syl = { sub: 'ict', f: 'all', q: '' };
  A.render.syllabus = arg => {
    if (arg && A.SUB[arg]) syl.sub = arg;
    A.subjButtons('#s-subjects', syl.sub, s => Math.round(A.readiness(s.id) * 100) + '%');
    const s = A.SUB[syl.sub], c = A.ragCounts(s.id), n = s.topics.length, np = A.nextPaper(s.id);
    const prose = s.id === 'lit' ? `<label for="s-prose">Your prose set text</label><select id="s-prose" style="max-width:420px"><option value="">Choose your prose text</option>${s.proseOptions.map(o => `<option ${A.setting('prose') === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` : '';
    const mc = {}; A.openMistakes(s.id).forEach(m => mc[m.topic] = (mc[m.topic] || 0) + 1);
    $('#s-head').innerHTML = `<h2 style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">${esc(s.full)} <span class="chip" style="background:${s.color}">${esc(s.code)}</span></h2>
      <p class="sub" style="margin-top:6px">${n} topics · ${c.g} green, ${c.a} amber, ${c.r} red, ${c.none} unrated${np ? ` · next paper ${esc(np.p)} on ${esc(A.fmtDate(np.date))} (${A.daysBetween(A.today(), np.date)} days)` : ''}</p>
      <div class="ragbar"><i style="width:${c.g / n * 100}%;background:var(--g)"></i><i style="width:${c.a / n * 100}%;background:var(--a)"></i><i style="width:${c.r / n * 100}%;background:var(--r)"></i></div>
      ${s.alert ? `<div class="alert">${esc(s.alert)}</div>` : ''}
      <div class="links">${A.links(s.id)}<a href="#cards/${s.id}">Flashcards</a><a href="#settings">Add your notes links</a></div>${prose}`;
    const q = syl.q.toLowerCase();
    const list = s.topics.filter(t => (syl.f === 'all' || (A.rating(t.id) || 'none') === syl.f) && (!q || (t.name + ' ' + t.group).toLowerCase().includes(q)));
    const groups = [...new Set(list.map(t => t.group))];
    const proseName = s.id === 'lit' && A.setting('prose') ? ' (' + A.setting('prose') + ')' : '';
    $('#s-list').innerHTML = groups.length ? groups.map(g => {
      const ts = list.filter(t => t.group === g);
      return `<div class="group"><h3><span>${esc(g)}${g === 'Prose set text' ? esc(proseName) : ''}</span><span class="sub">${ts.filter(t => A.rating(t.id) === 'g').length}/${ts.length} green</span></h3>
        ${ts.map(t => topicRow(t, mc[t.id])).join('')}</div>`;
    }).join('') : '<div class="empty" style="margin-top:20px">No topics match.</div>';
    const hl = A.syl.highlight; if (hl) { A.syl.highlight = null; const el = document.querySelector(`.topic[data-t="${hl}"]`); el?.scrollIntoView({ block: 'center' }); el?.classList.add('flash-hl'); }
  };
  function topicRow(t, nm) {
    const r = A.rating(t.id), link = A.safeUrl(st.ratings[t.id]?.link);
    return `<div class="topic" data-t="${t.id}"><div>${esc(t.name)}${nm ? ` <a class="mtag" href="#mistakes" data-mt="${t.id}">${nm} open ${nm === 1 ? 'mistake' : 'mistakes'}</a>` : ''}</div>
      <div class="rag">${['r', 'a', 'g'].map(x => `<button class="${x} ${r === x ? 'on' : ''}" data-r="${x}" aria-label="${{ r: 'Red', a: 'Amber', g: 'Green' }[x]}">${{ r: 'R', a: 'A', g: 'G' }[x]}</button>`).join('')}</div>
      <div class="tact">${link ? `<a class="btnlink" href="${esc(link)}" target="_blank" rel="noopener">Notes ↗</a>` : ''}<button data-link aria-label="Add a notes link">${link ? 'Edit link' : '+ Link'}</button><button data-addm aria-label="Log a mistake on this topic">+ Mistake</button></div></div>`;
  }
  $('#s-subjects').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) A.go('syllabus', b.dataset.s); });
  $('#s-filter').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; syl.f = b.dataset.f; $$('#s-filter button').forEach(x => x.classList.toggle('on', x === b)); A.render.syllabus(); });
  $('#s-search').addEventListener('input', e => { syl.q = e.target.value; A.render.syllabus(); });
  $('#s-head').addEventListener('change', e => { if (e.target.id === 's-prose') { A.setSetting('prose', e.target.value); A.render.syllabus(); } });
  $('#s-list').addEventListener('click', e => {
    const row = e.target.closest('.topic'); if (!row) return;
    const tid = row.dataset.t, cur = st.ratings[tid] || {};
    const mt = e.target.closest('[data-mt]'); if (mt) { mb.sub = A.TOPIC[tid].sub; mb.topic = tid; return; }
    const rb = e.target.closest('[data-r]');
    if (rb) { A.setRating(tid, cur.r === rb.dataset.r ? '' : rb.dataset.r); A.render.syllabus(); }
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
  const mb = A.mb = { sub: '', status: 'open', q: '', topic: '' };
  const CAUSES = A.CAUSES = ['Didn’t know it', 'Misunderstood the concept', 'Careless slip', 'Exam technique', 'Misread the question', 'Ran out of time'];
  A.render.mistakes = () => {
    const root = $('#mistakes-root');
    if (!root.dataset.built) {
      root.dataset.built = 1;
      root.innerHTML = `<h1>Mistake bank</h1>
        <p class="sub">Every question you got wrong, sorted by topic. Get one right twice on redo and it’s cleared.</p>
        <div class="row"><button class="red" id="m-add">Log a mistake</button><button class="primary" id="m-redo">Redo open mistakes</button></div>
        <div class="mgrid" style="margin-top:20px"><div>
          <div class="toolbar" style="margin-top:0"><select id="m-sub" style="max-width:200px" aria-label="Subject"></select><select id="m-topic" style="max-width:260px" aria-label="Topic"></select>
          <div class="seg" id="m-status"><button data-f="open" class="on">Open</button><button data-f="cleared">Cleared</button><button data-f="all">All</button></div>
          <input id="m-search" type="search" placeholder="Search mistakes" aria-label="Search mistakes"></div>
          <div id="m-list"></div></div>
          <div class="card" id="m-side"></div></div>`;
      $('#m-sub').onchange = e => { mb.sub = e.target.value; mb.topic = ''; A.render.mistakes(); };
      $('#m-topic').onchange = e => { mb.topic = e.target.value; A.render.mistakes(); };
      $('#m-status').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; mb.status = b.dataset.f; $$('#m-status button').forEach(x => x.classList.toggle('on', x === b)); A.render.mistakes(); });
      $('#m-search').oninput = e => { mb.q = e.target.value.toLowerCase(); A.render.mistakes(); };
      $('#m-add').onclick = () => A.mistakeForm(null, { sub: mb.sub, topic: mb.topic });
      $('#m-redo').onclick = () => A.redoMistakes(mb.sub, mb.topic);
      $('#m-list').addEventListener('click', listClick);
    }
    $('#m-sub').innerHTML = A.subjOptions(mb.sub, 'All subjects');
    $('#m-topic').innerHTML = mb.sub ? A.topicOptions(mb.sub, mb.topic).replace('Choose a topic', 'All topics') : '<option value="">All topics</option>';
    const all = Object.entries(st.mistakes).map(([id, m]) => ({ id, ...m }));
    const list = all.filter(m => (!mb.sub || m.sub === mb.sub) && (!mb.topic || m.topic === mb.topic) && (mb.status === 'all' || (mb.status === 'open' ? !m.cleared : m.cleared)) &&
      (!mb.q || [m.q, m.mine, m.fix, m.src].join(' ').toLowerCase().includes(mb.q)))
      .sort((a, b) => (a.sub || '').localeCompare(b.sub || '') || (A.TOPIC[a.topic]?.name || '').localeCompare(A.TOPIC[b.topic]?.name || '') || b.at - a.at);
    $('#m-redo').textContent = `Redo open mistakes (${A.openMistakes(mb.sub).filter(m => !mb.topic || m.topic === mb.topic).length})`;
    $('#m-list').innerHTML = list.length ? list.map(m => `<div class="mist ${m.cleared ? 'cleared' : ''}" data-id="${esc(m.id)}">
        <div class="meta">${A.SUB[m.sub] ? A.chip(m.sub) : ''}<span>${esc(A.TOPIC[m.topic]?.name || 'No topic')}</span>${m.src ? `<span>· ${esc(m.src)}</span>` : ''}${m.marks ? `<span>· ${esc(m.marks)} marks lost</span>` : ''}${m.cause ? `<span>· ${esc(m.cause)}</span>` : ''}<span>· ${m.cleared ? 'cleared' : `${m.redo || 0}/2 right on redo`}</span></div>
        <div class="q">${esc(m.q)}</div>${m.mine ? `<div class="mine">${esc(m.mine)}</div>` : ''}${m.fix ? `<div class="fix">${esc(m.fix)}</div>` : ''}
        <div class="row"><button class="small" data-edit>Edit</button><button class="small" data-del>Delete</button>${m.cleared ? '<button class="small" data-reopen>Reopen</button>' : ''}</div></div>`).join('')
      : `<div class="empty">${all.length ? 'Nothing here with these filters.' : 'No mistakes logged yet. After a past paper, log each question you dropped marks on, with what you should have written.'}</div>`;
    const open = A.openMistakes();
    const bySub = A.S.map(s => [s, open.filter(m => m.sub === s.id).length]).filter(x => x[1]);
    const maxN = Math.max(1, ...bySub.map(x => x[1]));
    const causes = {}; open.forEach(m => m.cause && (causes[m.cause] = (causes[m.cause] || 0) + 1));
    $('#m-side').innerHTML = `<h3>Open by subject</h3><div class="bars" style="margin-top:10px">${bySub.length ? bySub.map(([s, n]) => `<div class="row"><span>${esc(s.name)}</span><span class="track"><i style="width:${n / maxN * 100}%;background:${s.color}"></i></span><span class="pct">${n}</span></div>`).join('') : '<p class="sub">None open.</p>'}</div>
      ${Object.keys(causes).length ? `<h3 style="margin-top:20px">Why they happen</h3>${Object.entries(causes).sort((a, b) => b[1] - a[1]).map(([c, n]) => `<div class="stat"><b>${n}</b> ${esc(c)}</div>`).join('')}` : ''}
      <p class="note">Cleared ${all.filter(m => m.cleared).length} of ${all.length}. <a href="#insights">See the heatmap</a></p>`;
  };
  function listClick(e) {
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
    const m = id ? st.mistakes[id] : { sub: preset.sub || 'imath', topic: preset.topic || '', q: preset.q || '', mine: '', fix: '', src: preset.src || '', cause: '', marks: '' };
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
      const o = { ...(id ? m : { at: Date.now(), redo: 0 }), sub: $('#mf-sub').value, topic: $('#mf-topic').value, src: $('#mf-src').value.trim(), marks: +$('#mf-marks').value || 0, q, mine: $('#mf-mine').value.trim(), fix: $('#mf-fix').value.trim(), cause: $('#mf-cause').value };
      A.put('mistakes', id || A.uid(), o); A.markActive(); A.toast(id ? 'Saved' : 'Added to your mistake bank');
      if (again) A.mistakeForm(null, { sub: o.sub, src: o.src }); else { A.closeModal(); A.route(); }
    };
    $('#mf-save').onclick = () => save(false);
    $('#mf-more') && ($('#mf-more').onclick = () => save(true));
  };
  A.redoMistakes = (sub, topic) => {
    const q = A.openMistakes(sub).filter(m => !topic || m.topic === topic).sort((a, b) => (a.redo || 0) - (b.redo || 0) || A.hash(a.id + A.today()) - A.hash(b.id + A.today()));
    if (!q.length) { A.toast('No open mistakes here. Nice.'); return; }
    let i = 0, right = 0;
    const show = () => {
      if (i >= q.length) { $('#mb').innerHTML = `<div class="big">${right}/${q.length}</div><p>right this round. Mistakes you get right twice are cleared.</p><div class="row"><button class="primary" id="rdone">Done</button></div>`; $('#rdone').onclick = () => { A.closeModal(); A.route(); }; return; }
      const m = q[i];
      $('#mb').innerHTML = `<div class="qnum">${i + 1} of ${q.length} · ${esc(A.SUB[m.sub]?.name || '')} · ${esc(A.TOPIC[m.topic]?.name || '')}${m.src ? ' · ' + esc(m.src) : ''}</div><div class="qtext">${esc(m.q)}</div>
        <label for="ra">Try it again before you look</label><textarea id="ra" style="min-height:80px"></textarea>
        <div class="row"><button class="primary" id="rshow">Show the answer</button><button id="rskip">Skip</button></div><div id="rres"></div>`;
      $('#rskip').onclick = () => { i++; show(); };
      $('#rshow').onclick = () => {
        $('#rres').innerHTML = `<div class="ans">${esc(m.fix || 'No answer saved.')}</div><div class="row"><button class="primary" id="rgot">I got it right</button><button id="rmiss">Still wrong</button></div>`;
        $('#rgot').onclick = () => { const cur = st.mistakes[m.id]; const redo = (cur.redo || 0) + 1; A.put('mistakes', m.id, { ...cur, redo, cleared: redo >= 2, last: Date.now() }); right++; A.markActive(); i++; show(); };
        $('#rmiss').onclick = () => { const cur = st.mistakes[m.id]; A.put('mistakes', m.id, { ...cur, redo: 0, last: Date.now() }); A.markActive(); i++; show(); };
      };
    };
    A.openModal('Redo mistakes', ''); show();
  };
})();
