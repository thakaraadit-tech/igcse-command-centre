/* Flashcards, spaced so each one comes back when you are about to forget it. */
(() => {
  const { $, $$, esc } = A, st = A.state;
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
  /* one answer on one card, from a review */
  A.gradeCard = (c, g) => {
    if (isNew(c)) { const ns = { ...A.setting('newSeen', {}) }; ns[A.today()] = (ns[A.today()] || 0) + 1; Object.keys(ns).forEach(d => d < A.addDays(A.today(), -7) && delete ns[d]); A.setSetting('newSeen', ns); }
    A.put('cards', c.id, { ...(st.cards[c.id] || {}), ...nextState(c, g) }); A.markActive();
  };
  const ivlLabel = A.cardGap = (c, g) => { const s = nextState(c, g); return g === 0 ? '10 min' : s.ivl === 1 ? '1 day' : s.ivl + ' days'; };
  const KINDS = { formula: 'Formula', definition: 'Definition', quote: 'Quote', vocab: 'Vocab', fact: 'Fact' };
  /* the cards under the top one, seen from their edge: one for each card still to come, up to 15 */
  const edges = n => Array.from({ length: Math.max(0, Math.min(n, 16) - 1) }, (_, i) => { const a = Math.min(n, 16) - 1 - i; return `<i style="--i:${a};--x:${((a * 37 % 7 - 3) * .9).toFixed(1)}px;--t:${((a * 53 % 9 - 4) * .06).toFixed(2)}deg"></i>`; }).join('');
  const found = () => A.allCards().filter(c => (!fc.sub || c.sub === fc.sub) && (!fc.q || (c.f + ' ' + c.b).toLowerCase().includes(fc.q)));
  const state = (c, now) => c.suspended ? '' : isNew(c) ? 'New' : c.due <= now ? '<b>Due</b>' : 'In ' + Math.max(1, Math.round((c.due - now) / DAY)) + 'd';
  /* the long list is drawn on its own, so a search only redraws this */
  const drawList = () => {
    const now = Date.now(), list = found();
    $('#c-list').innerHTML = list.length ? list.slice(0, 300).map(c => `<div class="crow${c.suspended ? ' off' : ''}" data-id="${esc(c.id)}"><div class="cf">${esc(c.f)}</div><div class="cb">${esc(c.b)}</div>
        <div class="ck">${fc.sub ? '' : `<span>${esc(A.SUB[c.sub].name)}</span>`}${esc(KINDS[c.kind] || '')}${c.custom ? ', yours' : ''}${c.suspended ? ', hidden' : ''}</div><div class="cs">${state(c, now)}</div>
        <div class="ca">${c.custom ? '<button class="lnk" data-cedit>Edit</button>' : ''}<button class="lnk" data-csus>${c.suspended ? 'Unhide' : 'Hide'}</button></div></div>`).join('') + (list.length > 300 ? `<p class="note">Showing 300 of ${list.length}. Search to narrow it down.</p>` : '') : '<p class="c-e">No cards match.</p>';
  };
  A.render.cards = arg => {
    if (arg !== undefined && (A.SUB[arg] || arg === '')) fc.sub = arg;
    if (A.view === 'cards') A.hue(fc.sub);
    const all = A.allCards(), cnt = sid => A.dueCards(sid).length, n = cnt(fc.sub), name = fc.sub ? esc(A.SUB[fc.sub].name) : '';
    const deckN = sid => all.filter(c => !sid || c.sub === sid).length, learntN = sid => all.filter(c => (!sid || c.sub === sid) && c.reps >= 2).length;
    const learnt = `You’ve learnt ${learntN(fc.sub)} of ${deckN(fc.sub)}.`;
    $('#cards-root').innerHTML = `<div class="cd"><div class="cd-t"><h1>Flashcards</h1><p class="sub">${all.length} cards: formulas, definitions, tests, Midsummer quotes and Spanish vocab. Cards you miss come back in minutes, and ones you know drift days apart.</p><button id="c-add">Add a card</button></div>
      <div class="cd-p"><div class="pile${n ? '' : ' none'}">${edges(n)}${n ? `<div class="ix"><p class="ix-h">${name || 'All decks'}</p><b>${n}</b><p>${n === 1 ? 'card' : 'cards'} due${name ? ' in ' + name : ' today'}. ${learnt}</p></div>` : `<div class="ix-0"><b>0</b><p>cards due${name ? ' in ' + name : ' today'}. ${learnt}</p></div>`}</div>
        <div class="row"><button class="primary" id="c-review" ${n ? '' : 'disabled'}>Review now</button><button class="ghost" id="c-cram">Practise all</button></div></div>
      <div class="decks" id="c-subjects">${[{ id: '', name: 'All decks', color: 'var(--ink)' }, ...A.S].map(s => `<button data-s="${s.id}" class="dk ${fc.sub === s.id ? 'on' : ''}" style="--c:${s.color}" aria-pressed="${fc.sub === s.id}"><span>${esc(s.name)}</span><small>${deckN(s.id)} cards</small><b${cnt(s.id) ? '' : ' class="z"'}>${cnt(s.id)} due</b></button>`).join('')}</div></div>
      <div class="cl-h"><h2>${name ? name + ' cards' : 'All cards'}</h2><p>${newToday()} new today, limit ${A.setting('newPerDay', 20)}</p><input id="c-search" type="search" placeholder="Search cards" value="${esc(fc.q)}" aria-label="Search cards"></div>
      <div id="c-list"></div>`;
    drawList();
  };
  A.reviewCards = (sub, cram, only) => {
    let q = only ? [...only] : cram ? A.allCards().filter(c => !c.suspended && (!sub || c.sub === sub)).sort(() => Math.random() - 0.5).slice(0, 40) : A.dueCards(sub);
    if (!q.length) { A.toast('Nothing due. Come back later or practise all cards.'); return; }
    let i = 0, right = 0, n = 0;
    const show = () => {
      if (i >= q.length) { $('#mb').innerHTML = `<div class="rv rv-end"><div class="done-ill">${A.ring(n ? right / n : 0, { size: 240, w: 5, label: right + ' remembered' })}<b>${n}</b></div><p>cards reviewed, ${right} remembered. ${cram ? '' : 'Missed cards come back in 10 minutes.'}</p><div class="row"><button class="primary" id="rv-done">Done</button>${cram ? '' : '<button id="rv-more">Check for more due</button>'}</div></div>`; $('#rv-done').onclick = () => { A.closeModal(); A.route(); }; $('#rv-more') && ($('#rv-more').onclick = () => A.reviewCards(sub)); return; }
      const c = { ...q[i], ...(st.cards[q[i].id] || {}) }, size = t => t.length > 150 ? ' xs' : t.length > 60 ? ' s' : t.length > 26 ? ' m' : '';
      $('#mb').innerHTML = `<div class="rv"><div class="qnum">${i + 1} of ${q.length}${isNew(c) ? ', new' : ''}</div>
        <div class="flash pile" id="rv-card">${edges(q.length - i)}<div class="flip"><div class="face front ix"><span class="fk">${esc(A.SUB[c.sub].name)}, ${esc(KINDS[c.kind] || '')}</span><div class="fx${size(c.f)}">${esc(c.f)}</div><span class="fh">Select the card to turn it over</span></div><div class="face back ix" id="rv-back"><span class="fk">Answer</span><div class="fx${size(c.b)}">${esc(c.b)}</div></div></div></div>
        <div class="rv-b"><div class="row" id="rv-a"><button class="primary" id="rv-show">Show answer</button>${c.sub === 'spa' ? '<button id="rv-say">Hear it</button>' : ''}</div>
        <div class="grade" id="rv-g" hidden>${['Again', 'Hard', 'Good', 'Easy'].map((l, g) => `<button data-g="${g}" class="gr gr${g}${g === 2 ? ' primary' : ''}">${l}<small>${cram ? '' : ivlLabel(c, g)}</small></button>`).join('')}</div></div>
        <p class="note keys">Keys: Space turns the card over, then 1 to 4.</p></div>`;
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
    A.openModal(id ? 'Edit card' : 'Add a card', `<div class="cform"><div class="two"><div><label for="cf-sub">Subject</label><select id="cf-sub">${A.subjOptions(c.sub)}</select></div>
      <div><label for="cf-kind">Type</label><select id="cf-kind">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}" ${k === c.kind ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div>
      <div class="two ix2"><div><label for="cf-f">Front</label><textarea id="cf-f">${esc(c.f)}</textarea></div><div><label for="cf-b">Back</label><textarea id="cf-b">${esc(c.b)}</textarea></div></div>
      <div class="row"><button class="primary" id="cf-save">${id ? 'Save' : 'Add card'}</button>${id ? '<button class="red" id="cf-del">Delete card</button>' : '<button id="cf-more">Add and make another</button>'}</div></div>`);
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
    const s = e.target.closest('#c-subjects [data-s]'); if (s) { fc.sub = s.dataset.s; A.render.cards(); $(`#c-subjects [data-s="${fc.sub}"]`)?.focus({ preventScroll: true }); return; }
    if (e.target.id === 'c-review' || e.target.closest('.ix')) A.reviewCards(fc.sub);
    if (e.target.id === 'c-cram') A.reviewCards(fc.sub, true);
    if (e.target.id === 'c-add') cardForm();
    const row = e.target.closest('.crow'); if (!row) return; const id = row.dataset.id;
    if (e.target.closest('[data-cedit]')) cardForm(id);
    if (e.target.closest('[data-csus]')) { const cur = st.cards[id] || {}; A.put('cards', id, { ...cur, suspended: !cur.suspended }); A.render.cards(); $(`.crow[data-id="${CSS.escape(id)}"] [data-csus]`)?.focus({ preventScroll: true }); }
  });
  $('#cards-root').addEventListener('input', e => { if (e.target.id === 'c-search') { fc.q = e.target.value.toLowerCase(); drawList(); } });
})();
