/* Question bank: every question in Cambridge's free papers by topic, with marking and practice sets. */
(() => {
  const { $, esc } = A, st = A.state;
  const IMG = 'https://www.cambridgeinternational.org/Images/';
  const under = (id, p) => id === p || id.startsWith(p + '-');
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const bk = A.bank = { sub: '', topic: '', paper: '', f: 'all', q: '', open: '', all: false, size: 20 };
  const splitSet = k => { const i = k.lastIndexOf('-'); return [k.slice(0, i), k.slice(i + 1)]; };

  /* ---------- the questions ---------- */
  const built = Object.entries(window.QUESTIONS).flatMap(([k, qs]) => {
    const [key, ser] = splitSet(k), sub = A.PAPER[key].sub, pre = A.SUB[sub].topics[0].id.split('-')[0];
    const x = A.sitting(key, ser), l = x.lib || {};
    return qs.map(([n, p, m, mp, t, label, ans]) => ({ id: `${k}/${n}`, set: k, key, ser, sub, n, m, p, mp, label, ans, old: x.old, when: x.name, pn: ser === 'j24' ? x.code.split('/')[1] : A.PAPER[key].p, topics: t.split(' ').map(y => `${pre}-${y}`),
      qp: l.qp ? `${IMG}${l.qp}#page=${p}` : '', ms: l.ms ? `${IMG}${l.ms}#page=${mp}` : '', more: [['Insert', l.in], ['Files', l.files], ['Audio', l.audio]].filter(y => y[1]).map(([t2, f]) => [t2, IMG + f]) }));
  });
  /* questions on a prose book you aren't studying stay out of the lists */
  const KING = 'I’m the King of the Castle', yours = q => q.sub !== 'lit' || !q.label.startsWith(KING) || A.novel() === KING, every = () => [...built, ...Object.entries(st.bank).filter(([, q]) => A.PAPER[q.key]).map(([id, q]) => ({ ...q, id, set: '', ser: '', more: [], own: true, sub: A.PAPER[q.key].sub, qp: A.safeUrl(q.url) }))];
  A.questions = () => every().filter(q => q.own || yours(q));
  A.question = id => every().find(q => q.id === id);
  A.topicQuestions = t => A.questions().filter(q => q.topics.some(x => under(x, t)));
  const res = q => st.qs[q.id], pct = q => { const r = res(q); return r ? r.got / r.max : null; };
  const redo = q => { const p = pct(q); return p !== null && p < .7; };
  const mins = q => Math.max(1, Math.round(q.m * A.PAPER[q.key].dur / A.PAPER[q.key].marks));
  const src = q => `${q.when ? q.when + ' ' : ''}Paper ${q.pn || A.PAPER[q.key].p} ${q.n.includes('–') ? 'questions' : 'question'} ${q.n}`;
  const score = list => { const d = list.filter(res); return { n: d.length, got: d.reduce((a, q) => a + res(q).got, 0), max: d.reduce((a, q) => a + res(q).max, 0) }; };

  /* ---------- marking one question ---------- */
  A.markQuestion = (id, got, ans) => { const q = A.question(id), r = res(q) || {}; A.put('qs', id, { got, max: q.m, n: (r.n || 0) + 1, at: Date.now(), ...(ans ? { ans } : {}) }); A.markActive(); };
  const result = q => { const r = res(q); if (!r) return '';
    return `<span class="pill-s ${pct(q) >= .7 ? 'ok' : 'warn'}">${q.ans ? (r.got ? 'Right' : `You chose ${r.ans}, it’s ${q.ans}`) : `${r.got}/${r.max}`}</span>`; };
  const marker = q => q.ans
    ? `<div class="qmk" role="group" aria-label="Your answer">${[...'ABCD'].map(a => `<button data-ans="${a}" data-q="${esc(q.id)}">${a}</button>`).join('')}</div>`
    : q.m <= 12 ? `<div class="qmk" role="group" aria-label="Marks you got out of ${q.m}">${Array.from({ length: q.m + 1 }, (_, i) => `<button data-got="${i}" data-q="${esc(q.id)}">${i}</button>`).join('')}</div>`
    : `<form class="qmk" data-qform="${esc(q.id)}"><input type="number" inputmode="numeric" min="0" max="${q.m}" required aria-label="Marks you got out of ${q.m}"><span class="sub">out of ${q.m}</span><button>Save</button></form>`;
  const ext = (u, t, c = '', say = '') => u ? `<a${c ? ` class="${c}"` : ''} href="${esc(u)}" target="_blank" rel="noopener" aria-label="${esc(say || t)}, opens in a new tab">${t}</a>` : '';
  const rag = t => `<div class="rag" role="group" aria-label="Rating for ${esc(A.TOPIC[t].name)}">${[['r', 'Red'], ['a', 'Amber'], ['g', 'Green']].map(([x, l]) => { const on = A.rating(t) === x; return `<button class="${x} ${on ? 'on' : ''}" data-rate="${x}" data-t="${t}" aria-pressed="${on}"><i></i><span>${l}</span></button>`; }).join('')}</div>`;

  A.ragButtons = rag; A.qMarker = marker;
  /* one question on its own paper, open and ready to mark */
  A.openQuestion = id => { const q = A.question(id); if (!q) return; A.del('settings', 'qset'); Object.assign(bk, { sub: q.sub, topic: '', paper: q.set, f: 'all', all: true, open: id }); A.go('questions', q.set || q.sub); setTimeout(() => root.querySelector('.qr-in')?.closest('.qrow').scrollIntoView({ block: 'center' }), 60); };
  /* every question in the subject as one stroke on an engraved scale, paper by paper. The ones in the list below stand out */
  const map = (s, mine) => {
    const sc = score(mine), sets = [...new Set(mine.map(q => q.set))], ns = sets.map(k => mine.filter(q => q.set === k).length), sum = l => l.reduce((a, n) => a + n, 0);
    /* the scale runs the width of the page. A short paper gets 112px, enough for its name, and the long ones share the rest */
    let wide = ns, k0 = 0; for (let i = 0; i < 6; i++) { k0 = 18 * (ns.length - 1) + 112 * (ns.length - wide.length); const p = (1060 - k0) / (sum(wide) || 1); wide = wide.filter(n => n * p >= 112); }
    return `<div class="qmap"><div class="qm-g" style="--n:${sum(wide) || 1};--k:${18 * (ns.length - 1) + 112 * (ns.length - wide.length)}px" role="group" aria-label="${sc.n} of ${mine.length} ${esc(s.name)} questions done">${sets.map(k => { const l = mine.filter(q => q.set === k); return `<div style="--qn:${l.length}${wide.includes(l.length) ? '' : `;--p:min(var(--p0),${(112 / l.length).toFixed(2)}px)`}"><div class="sqs">${l.map(q => A.qSquare(q, 'data-qsq')).join('')}</div>${k ? `<button data-qset="${k}" aria-pressed="${bk.paper === k}">Paper ${l[0].pn}<small>${esc(l[0].when)}</small></button>` : '<span>Added by you</span>'}</div>`; }).join('')}</div></div>`;
  };

  /* ---------- practice sets: what you got wrong first, then your weakest topics ---------- */
  A.buildSet = (list, size) => {
    const R = { r: 0, a: .6, '': 1, g: 2.5 }, day = A.today(), seen = {}, out = []; let sum = 0;
    const pool = list.map(q => { const p = pct(q); return { q, w: (p === null ? 1 : p < .7 ? -1.5 : p < 1 ? 3 : 6) + R[A.rating(q.topics[0])] + (q.old ? .5 : 0) + (q.m === 1 ? .3 : 0) + A.hash(q.id + day) }; });
    const at = x => x.w + (seen[x.q.topics[0]] || 0);
    while (pool.length && sum < size) {
      pool.sort((a, b) => at(a) - at(b));
      const i = pool.findIndex(x => sum + x.q.m <= size + 3); if (i < 0) break;
      const { q } = pool.splice(i, 1)[0]; out.push(q); sum += q.m; seen[q.topics[0]] = (seen[q.topics[0]] || 0) + 1.5;
    }
    return out.length || !list.length ? out : [[...list].sort((a, b) => a.m - b.m)[0]];
  };
  const getSet = () => { const s = A.setting('qset', null); if (!s?.ids) return null; const qs = s.ids.map(A.question).filter(Boolean); return qs.length ? { ...s, qs } : null; };
  const saveSet = (s, o) => { const { qs, ...keep } = s; A.setSetting('qset', { ...keep, ...o }); };
  const start = () => {
    /* the ICT practicals need their files opened in order, so they only join a set when you pick them */
    const l = shown(pick()), qs = A.buildSet(bk.topic || bk.paper ? l : l.filter(q => !/^ict-[23]/.test(q.key)), bk.size);
    if (!qs.length) { A.toast('No questions left here. Choose All to do them again.'); A.render.questions(); return; }
    A.setSetting('qset', { ids: qs.map(q => q.id), i: 0, done: {}, at: Date.now() }); A.render.questions(); scrollTo(0, 0); focus('#qr-h');
  };
  function runner(s) {
    if (s.i >= s.qs.length) return summary(s);
    const q = s.qs[s.i], d = s.done[q.id], lost = d ? q.m - d.got : 0, last = s.i + 1 >= s.qs.length;
    return `<div class="qrun"><div class="qr-top"><span>${esc(A.SUB[q.sub].name)}, ${s.i + 1} of ${s.qs.length}</span><div class="seg-bar" aria-hidden="true">${s.qs.map((_, i) => `<i class="${i <= s.i ? 'on' : ''}"></i>`).join('')}</div><button class="ghost" data-qend>End set</button></div>
      <h2 id="qr-h" tabindex="-1">${esc(q.label)}</h2>
      <p class="qr-s">${esc(src(q))}. ${plural(q.m, 'mark')}, about ${plural(mins(q), 'minute')}.<br>Tests ${esc(q.topics.slice(0, 3).map(t => A.TOPIC[t]?.name).filter(Boolean).join('; '))}.</p>
      <div class="row">${ext(q.qp, 'Open the question' + (q.p ? `, page ${q.p}` : ''), 'btn primary')}${ext(q.ms, `Mark scheme, page ${q.mp}`, 'btn')}${q.more.map(([t, u]) => ext(u, t, 'btn')).join('')}</div>
      <div class="qr-m">${d ? `<p aria-live="polite">${q.ans ? (d.got ? `${q.ans} is right.` : `You chose ${d.ans}. The answer is ${q.ans}.`) : `${d.got} out of ${q.m}.`}</p><div class="row"><button class="primary" data-qnext>${last ? 'See how you did' : 'Next question'}</button>${lost ? `<button data-qmist="${esc(q.id)}" data-lost="${lost}">Log a mistake</button>` : ''}<button class="ghost" data-qundo>Change</button></div>`
        : `<p>${q.ans ? 'What did you choose?' : 'What did you get?'}</p><div class="qr-k">${marker(q)}<button class="ghost" data-qnext>Skip this one</button></div>`}</div></div>`;
  }
  function summary(s) {
    const ds = s.qs.filter(q => s.done[q.id]), got = ds.reduce((a, q) => a + s.done[q.id].got, 0), max = ds.reduce((a, q) => a + q.m, 0), by = {};
    ds.forEach(q => { const t = by[q.topics[0]] ??= { got: 0, max: 0 }; t.got += s.done[q.id].got; t.max += q.m; });
    return `<div class="qrun"><h2 id="qr-h" tabindex="-1">${ds.length ? `${got} out of ${max} marks` : 'Nothing marked this time'}</h2>
      ${ds.length ? `<p class="qr-s">Rate a topic again if this changed your mind. Your plan follows the ratings.</p><div class="qsum">${Object.entries(by).map(([t, x]) => `<div class="topic"><div class="tn">${esc(A.TOPIC[t].name)}</div><b>${x.got}/${x.max}</b>${rag(t)}</div>`).join('')}</div>` : ''}
      <div class="row"><button class="primary" data-qagain>Practise another set</button><button data-qend>Done</button></div></div>`;
  }

  /* ---------- the page ---------- */
  /* the search line looks at what a question is about, its topics, its paper and its number */
  const hay = q => `${q.label} ${src(q)} q${q.n} ${q.topics.map(t => A.TOPIC[t]?.name || '').join(' ')}`.toLowerCase();
  const found = q => { const w = bk.q.toLowerCase().split(/\s+/).filter(Boolean); if (!w.length) return true; const h = hay(q); return w.every(x => h.includes(x)); };
  const pick = () => A.questions().filter(q => q.sub === bk.sub && (!bk.topic || q.topics.some(t => under(t, bk.topic))) && (!bk.paper || q.set === bk.paper) && found(q));
  const shown = list => bk.f === 'todo' ? list.filter(q => !res(q)) : bk.f === 'redo' ? list.filter(redo) : list;
  const row = q => `<div class="qrow${bk.open === q.id ? ' open' : ''}"><b>${esc(q.label)}${q.old || q.own ? `<small>${q.old ? 'Old format' : 'Added by you'}</small>` : ''}</b>
      <span class="q-w">${esc(`${q.when ? q.when + ', ' : ''}Paper ${q.pn || A.PAPER[q.key].p}`)}</span><span class="q-n">${esc(q.n)}</span><span class="q-m">${q.m}</span>
      <span class="links">${ext(q.qp, q.p ? `Page ${q.p}` : 'Open', '', `Question${q.p ? `, page ${q.p}` : ''}`)}${q.more.map(([t, u]) => ext(u, t)).join('')}${q.own ? `<button class="lnk" data-qdel="${esc(q.id)}">Delete</button>` : ''}</span>
      <span class="links">${ext(q.ms, `Page ${q.mp}`, '', `Mark scheme, page ${q.mp}`)}</span>
      <span class="qr-r">${result(q)}<button class="small" data-qopen="${esc(q.id)}" aria-expanded="${bk.open === q.id}" aria-label="${bk.open === q.id ? 'Close' : 'Mark'} ${esc(src(q))}">${bk.open === q.id ? 'Close' : res(q) ? 'Mark again' : 'Mark'}</button></span>
      ${bk.open === q.id ? `<div class="qr-in"><span>${q.ans ? 'Your answer' : 'Marks you got'}</span>${marker(q)}</div>` : ''}</div>`;
  /* topics that have questions, under their part of the syllabus */
  const shelf = (s, mine) => [...new Set(s.topics.map(t => t.group))].map(g => { const ts = s.topics.filter(t => t.group === g), id = ts[0].id.split('-').slice(0, 2).join('-'); return { g, id, ts: ts.map(t => ({ ...t, c: mine.filter(q => q.topics.includes(t.id)).length })).filter(t => t.c), c: mine.filter(q => q.topics.some(t => under(t, id))).length }; }).filter(g => g.c);
  const main = () => {
    const s = A.SUB[bk.sub], mine = A.questions().filter(q => q.sub === s.id), list = pick(), vis = shown(list), sc = score(list), one = A.TOPIC[bk.topic], cap = bk.all ? vis.length : 30, groups = shelf(s, mine);
    const [pk, ps] = bk.paper ? splitSet(bk.paper) : [], pn = k => mine.find(q => q.set === k).pn;
    const title = one ? one.name : bk.topic ? groups.find(g => g.id === bk.topic)?.g || s.name : pk ? `${A.sitting(pk, ps).name}, Paper ${pn(bk.paper)}` : `All ${s.name}`;
    const papers = [...new Set(mine.map(q => q.set).filter(Boolean))], full = pk && !bk.q && sc.n === list.length && sc.max === (A.sitting(pk, ps).gt?.[0] || A.PAPER[pk].marks);
    return `<div class="qpick"><label for="q-topic">Topic</label><select class="qs" id="q-topic"><option value="">All ${esc(s.name)}</option>${groups.map(g => `<optgroup label="${esc(g.g)}"><option value="${g.id}" ${bk.topic === g.id ? 'selected' : ''}>All of ${esc(g.g)}</option>${g.ts.map(t => `<option value="${t.id}" ${bk.topic === t.id ? 'selected' : ''}>${esc(t.name)} (${t.c})</option>`).join('')}</optgroup>`).join('')}</select></div>
        <div class="q-h"><div><h2>${esc(title)}</h2><p>${plural(list.length, 'question')}, ${plural(list.reduce((a, q) => a + q.m, 0), 'mark')}. ${sc.n ? `You’ve marked ${sc.n} and scored ${sc.got}/${sc.max}.` : 'You haven’t marked any yet.'}</p></div>${one ? rag(one.id) : ''}
          ${list.length ? `<div class="q-go"><div class="seg" role="group" aria-label="How many marks">${[10, 20, 40].map(n => `<button data-size="${n}" class="${bk.size === n ? 'on' : ''}" aria-pressed="${bk.size === n}">${n}</button>`).join('')}</div><button class="primary" data-qstart>Practise ${bk.size} marks</button></div>` : ''}</div>
        <div class="q-f"><div class="seg" role="group" aria-label="Show">${[['all', 'All'], ['todo', 'Not done'], ['redo', 'To redo']].map(([k, l]) => `<button data-qf="${k}" class="${bk.f === k ? 'on' : ''}" aria-pressed="${bk.f === k}">${l}</button>`).join('')}</div>
          ${pk && list.length ? '<button class="lnk" data-qsit>Sit it as an exam</button>' : ''}${full ? `<button class="lnk" data-qlog>Log ${sc.got}/${sc.max} as a paper</button>` : ''}
          <select class="qs" id="q-paper" aria-label="Paper"><option value="">Every paper</option>${papers.map(k => { const [a, b] = splitSet(k); return `<option value="${k}" ${bk.paper === k ? 'selected' : ''}>Paper ${pn(k)}, ${esc(A.sitting(a, b).name)}</option>`; }).join('')}</select></div>
        ${vis.length ? '<div class="qth" aria-hidden="true"><span>What it asks</span><span>From</span><span>No.</span><span>Marks</span><span>Question</span><span>Mark scheme</span><span></span></div>' : ''}
        <div id="q-list">${vis.slice(0, cap).map(row).join('') || `<p class="q-e">${bk.q ? 'No questions match.' : list.length ? (bk.f === 'redo' ? 'Nothing to redo here.' : 'You’ve marked every question here.') : 'Cambridge’s free papers have no question on this topic. Add one from your school papers.'}</p>`}</div>
        ${vis.length > cap ? `<button class="q-all" data-qall>Show all ${vis.length}</button>` : ''}`;
  };
  /* strokes for questions outside the list step back */
  const light = () => { const on = new Set(shown(pick()).map(q => q.id)); root.querySelectorAll('.qmap [data-qsq]').forEach(b => b.classList.toggle('off', !on.has(b.dataset.qsq))); };
  A.render.questions = arg => {
    if (arg) {
      const s0 = [bk.sub, bk.topic, bk.paper].join();
      if (A.SUB[arg]) { bk.sub = arg; bk.topic = bk.paper = ''; }
      else if (window.QUESTIONS[arg]) { bk.paper = arg; bk.topic = ''; bk.sub = A.PAPER[splitSet(arg)[0]].sub; }
      else { const t = Object.values(A.TOPIC).find(x => under(x.id, arg)); if (t) { bk.topic = arg; bk.paper = ''; bk.sub = t.sub; } }
      if (s0 !== [bk.sub, bk.topic, bk.paper].join()) { bk.open = bk.q = ''; bk.all = false; bk.f = 'all'; }
    }
    const run = getSet();
    if (!bk.sub) bk.sub = run ? run.qs[0].sub : (A.PAPERS.find(p => p.date >= A.today()) || A.PAPERS[0]).sub;
    if (A.view === 'questions') A.hue(run ? run.qs[Math.min(run.i, run.qs.length - 1)].sub : bk.sub);
    root.classList.toggle('run', !!run);
    const head = `<div class="phead"><h1>Questions</h1><p class="sub">Real exam questions, sorted by topic. Each link opens Cambridge’s own paper at the right page.</p>${run ? '' : '<button data-qadd>Add your own</button>'}</div>`;
    if (run) { root.innerHTML = head + runner(run); return; }
    const s = A.SUB[bk.sub], mine = A.questions().filter(q => q.sub === s.id), groups = shelf(s, mine);
    root.innerHTML = `${head}<div class="pills" id="q-subs"></div>
      <div class="q-find"><input id="q-find" type="search" autocomplete="off" spellcheck="false" placeholder="Search ${mine.length} ${esc(s.name)} questions" value="${esc(bk.q)}" aria-label="Search ${esc(s.name)} questions">${map(s, mine)}</div>
      <div class="qbank"><nav class="qnav" aria-label="Topics"><button data-qt="" class="${bk.topic || bk.paper ? '' : 'on'}"><span>All ${esc(s.name)}</span><small>${mine.length}</small></button>
        ${groups.map(g => { const open = !!bk.topic && under(bk.topic, g.id); return `<button data-qt="${g.id}" class="${bk.topic === g.id ? 'on' : ''}" aria-expanded="${open}"><span>${esc(g.g.replace(/^\d+(-\d+)? /, ''))}</span><small>${g.c}</small></button>${open ? `<div class="qsub">${g.ts.map(t => `<button data-qt="${t.id}" class="${bk.topic === t.id ? 'on' : ''}"><i class="hc ${A.rating(t.id) || 'u'}"></i><span>${esc(t.name)}</span><small>${t.c}</small></button>`).join('')}</div>` : ''}`; }).join('')}</nav>
      <div id="q-main">${main()}</div></div>
      <p class="note">These come from June 2024 and the specimen papers, the ones Cambridge puts online for everyone. Keep one for a timed sitting before you work through it here.</p>`;
    light();
    A.subjButtons('#q-subs', s.id, x => { const l = A.questions().filter(q => q.sub === x.id); return score(l).n + '/' + l.length; });
    const bar = $('#q-subs'), cur = bar.querySelector('.on'); if (cur && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = cur.offsetLeft - bar.offsetLeft - 16;
  };

  /* ---------- your own questions, for papers that aren't online ---------- */
  const addForm = () => {
    A.openModal('Add a question', `<p class="sub">For papers from school. Saved on this device only.</p>
      <div class="two"><div><label for="qa-paper">Paper</label><select id="qa-paper">${A.SUB[bk.sub].papers.map(p => `<option value="${bk.sub}-${p.p}">${esc(p.p + ' ' + p.name)}</option>`).join('')}</select></div><div><label for="qa-when">Sitting</label><input id="qa-when" placeholder="e.g. March 2025"></div></div>
      <div class="two"><div><label for="qa-n">Question number</label><input id="qa-n" placeholder="e.g. 7"></div><div><label for="qa-m">Marks</label><input id="qa-m" type="number" inputmode="numeric" min="1" max="80"></div></div>
      <label for="qa-t">Topic</label><select id="qa-t">${A.topicOptions(bk.sub, A.TOPIC[bk.topic] ? bk.topic : '')}</select>
      <label for="qa-l">What it’s about</label><input id="qa-l" placeholder="e.g. Moments on a beam">
      <label for="qa-u">Link to the paper, if you have one</label><input id="qa-u" type="url" placeholder="https://">
      <div class="row"><button class="primary" id="qa-save">Add question</button></div>`);
    $('#qa-save').onclick = () => {
      const v = id => $('#qa-' + id).value.trim(), m = Math.round(+v('m'));
      if (!v('n') || !(m >= 1 && m <= 80) || !v('t') || !v('l')) return A.toast('Add the number, marks, topic and what it’s about');
      if (v('u') && !A.safeUrl(v('u'))) return A.toast('Use a link starting with https://');
      A.put('bank', 'own-' + A.uid(), { key: v('paper'), when: v('when'), n: v('n'), m, topics: [v('t')], label: v('l'), url: v('u'), at: Date.now() });
      A.closeModal(); A.toast('Question added'); A.render.questions();
    };
  };

  /* ---------- clicks ---------- */
  const root = $('#questions-root');
  const focus = sel => root.querySelector(sel)?.focus({ preventScroll: true });
  const mark = (id, got, ans) => {
    A.markQuestion(id, got, ans);
    const s = getSet(); if (s) { saveSet(s, { done: { ...s.done, [id]: { got, ...(ans ? { ans } : {}) } } }); A.render.questions(); return focus('[data-qnext]'); }
    bk.open = ''; A.render.questions(); focus(`[data-qopen="${id}"]`);
  };
  root.addEventListener('submit', e => { const f = e.target.closest('[data-qform]'); if (!f) return; e.preventDefault(); const q = A.question(f.dataset.qform), v = Math.round(+f.querySelector('input').value); if (v >= 0 && v <= q.m) mark(q.id, v); });
  root.addEventListener('change', e => { if (['q-paper', 'q-topic'].includes(e.target.id)) A.go('questions', e.target.value || bk.sub); });
  root.addEventListener('input', e => { if (e.target.id !== 'q-find') return; bk.q = e.target.value; bk.all = false; bk.open = ''; $('#q-main').innerHTML = main(); light(); });
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.s !== undefined) return A.go('questions', d.s);
    if (d.qsq) return A.openQuestion(d.qsq);
    if (d.qset) return A.go('questions', bk.paper === d.qset ? bk.sub : d.qset);
    if (d.qt !== undefined) return A.go('questions', d.qt || bk.sub);
    if (d.rate) { A.setRating(d.t, A.rating(d.t) === d.rate ? '' : d.rate); A.render.questions(); return focus(`[data-rate="${d.rate}"][data-t="${d.t}"]`); }
    if (d.got !== undefined) return mark(d.q, +d.got);
    if (d.ans) { const q = A.question(d.q); return mark(q.id, q.ans === d.ans ? q.m : 0, d.ans); }
    if (d.qopen) { bk.open = bk.open === d.qopen ? '' : d.qopen; A.render.questions(); return focus(bk.open ? '.qr-in :is(button,input)' : `[data-qopen="${d.qopen}"]`); }
    if (d.size) { bk.size = +d.size; A.render.questions(); return focus(`[data-size="${d.size}"]`); }
    if (d.qf) { bk.f = d.qf; A.render.questions(); return focus(`[data-qf="${d.qf}"]`); }
    if ('qall' in d) { bk.all = true; return A.render.questions(); }
    if ('qadd' in d) return addForm();
    if (d.qdel) { const q = A.question(d.qdel); A.openModal('Delete this question?', `<p>${esc(q.label)}</p><div class="row"><button class="red" id="qd-y">Delete</button><button id="qd-n">Keep it</button></div>`); $('#qd-y').onclick = () => { A.del('bank', q.id); if (st.qs[q.id]) A.del('qs', q.id); A.closeModal(); A.render.questions(); }; $('#qd-n').onclick = A.closeModal; return; }
    if ('qlog' in d) { const l = pick(), sc = score(l); return A.logScore(l[0].key, false, { ser: l[0].ser, score: sc.got, max: sc.max }); }
    if ('qsit' in d) return A.startPaper(...splitSet(bk.paper));
    if ('qstart' in d) return start();
    const s = getSet(); if (!s) return;
    const step = o => { saveSet(s, o); A.render.questions(); focus('#qr-h'); };
    if ('qnext' in d) step({ i: s.i + 1 });
    if ('qundo' in d) { const done = { ...s.done }; delete done[s.qs[s.i].id]; step({ done }); }
    if (d.qmist) { const q = A.question(d.qmist); A.mistakeForm(null, { sub: q.sub, topic: q.topics[0], src: src(q), q: q.label, marks: +d.lost, qid: q.id }); }
    if ('qagain' in d) { A.del('settings', 'qset'); start(); }
    if ('qend' in d) { A.del('settings', 'qset'); A.render.questions(); scrollTo(0, 0); }
  });
})();
