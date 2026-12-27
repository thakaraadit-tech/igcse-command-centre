/* The syllabus: your plan's chapters as a periodic table, then every topic of the chosen subject with your rating. */
(() => {
  const { $, $$, esc } = A, st = A.state;

  const syl = A.syl = { sub: 'ict', f: 'all', q: '', pick: '', only: '', auto: [] };
  syl.open = new Set();
  const RL = { r: 'Red', a: 'Amber', g: 'Green', '': 'Unrated' }, low = r => RL[r || ''].toLowerCase(), HOW = { r: 'Don’t know it yet', a: 'Getting there', g: 'Confident' };
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, ready = id => Math.round(A.readiness(id) * 100), calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const groupsOf = id => [...new Set(A.SUB[id].topics.map(t => t.group))], split = g => { const m = /^([\d-]+|[A-H](?= [A-Z]))\s+(.*)$/.exec(g); return m ? [m[1], m[2]] : ['', g]; };
  /* new content only when it changed, with the keyboard left where it was */
  const put = (el, html) => {
    if (el.was === html) return; const f = el.contains(document.activeElement) ? document.activeElement : null;
    const sel = f && [...f.attributes].filter(a => a.name.startsWith('data-') && a.name !== 'data-tip').map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('');
    el.was = html; el.innerHTML = html; if (sel) el.querySelector(sel)?.focus({ preventScroll: true });
  };

  /* ---------- the table ---------- */
  /* symbol|number|short name, in the order a subject's places are filled. ~ is where a long word may break. */
  const CH = Object.fromEntries(Object.entries({
    phys: 'Mo|1A|Motion,Fo|1B|Density, forces,Mt|1C|Momentum, energy,Th|2|Thermal physics,Wa|3A|Waves and light,Em|3B|Spectrum, sound,El|4A|Electricity,Mg|4B|Magnetism,Nu|5|Nuclear physics,Sp|6|Space physics',
    fle: 'Su|Q1|Reading, summary,We|Q2–3|Writer’s effects,Dw|P2|Directed writing',
    imath: 'No|1|Number,Op|2|Operations,Us|3|Using number,An|4|Angles, bearings,Pg|5|Polygons,In|6|Indices and surds,Al|7|Algebra,Si|8|Simul~taneous,Sy|9|Symmetry, similarity,Py|10|Pythagoras,Cg|11|Coordinate geometry,Mn|12|Mensu~ration,Qu|13|Quadratics,Fn|14|Functions 1,Tr|15|Trigo~nometry,Ci|16|Circle properties,Ve|17|Vectors, transforms,Se|18|Sets,Ds|19|Descriptive statistics,Cf|20|Cumulative frequency,Pr|21|Probability,Sq|22|Sequences,Fu|23|Functions 2,Md|24|Modelling',
    amath: 'Fx|1|Functions,Eq|2|Equations, quadratics,Fa|3|Factors, polynomials,Iq|4|Inequal~ities, graphs,Lg|5|Logs, expo~nentials,Sl|6|Straight lines,Cc|7|Circle geometry,Rd|8|Circular measure,Tg|9|Trigo~nometry,Nc|10|Permu~tations,Sr|11|Series,Di|12|Differen~tiation 1,Vc|13|Vectors,Dy|14|Differen~tiation 2,Ig|15|Integration,Ki|16|Kinematics',
    chem: 'Sm|1|States of matter,At|2|Atoms, elements,St|3|Stoichio~metry,Ec|4|Electro~chemistry,En|5|Chemical energetics,Re|6|Chemical reactions,Ac|7|Acids, bases, salts,Pt|8|Periodic Table,Me|9|Metals,Ev|10|Environ~ment,Or|11|Organic chemistry,Ex|12|Experi~mental',
    ict: 'Co|1|Computer systems,Io|2|Input and output,Sg|3|Storage devices,Ne|4|Networks,Ef|5|Effects of using IT,Ap|6|ICT appli~cations,Lc|7|Systems life cycle,Sf|8|Safety and security,Au|9|Audience,Cm|10|Communi~cation,Pa|11–13|Practical chapters,Pb|14–16|Practical chapters,Pc|17–18|Practical chapters,Pd|19–21|Practical chapters',
    lit: 'Po|1–3|Poems,Po|4–6|Poems,Po|7–9|Poems,Po|10–12|Poems,Po|13–15|Poems,Tf|TFA|Characters,Tf|TFA|Themes,Ms|1–2|Midsummer Acts 1–2,Ms|3|Midsummer Act 3,Ms|4–5|Midsummer Acts 4–5'
  }).map(([k, v]) => [k, v.split(/,(?=[A-Z][a-z]\|)/).map(x => { const [s, n, cap] = x.split('|'); return { s, n, cap }; })]));
  /* where each subject sits: 18 columns by 7 rows, with a gap at the top for the chapter you chose */
  const block = (r1, r2, c1, c2, down) => { const o = []; for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) o.push([r, c]); return down ? o.sort((a, b) => a[1] - b[1] || a[0] - b[0]) : o; };
  const left = [...block(1, 7, 1, 1), ...block(2, 7, 2, 2)], right = block(2, 7, 15, 18, true);
  const SEAT = { phys: left.slice(0, 10), fle: left.slice(10), imath: block(4, 7, 3, 8), amath: block(4, 7, 9, 12), chem: block(2, 7, 13, 14), ict: right.slice(0, 14), lit: right.slice(14) };
  const ORDER = ['phys', 'fle', 'imath', 'amath', 'chem', 'ict', 'lit', 'spa'];
  const numOf = t => {
    const two = m => m[1] + (m[2] ? '–' + m[2] : ''); let m;
    if ((m = /^(?:practical )?ch(?:apters?)?\.?\s*(\d+)(?:\s*[–-]\s*(\d+))?/i.exec(t)) || (m = /^poems?\s*(\d+)(?:\s*[–-]\s*(\d+))?/i.exec(t)) || (m = /\bacts?\s*(\d+)(?:\s*[–-]\s*(\d+))?/i.exec(t))) return two(m);
    if ((m = /^(\d+[A-Z]?)\s/.exec(t))) return m[1];
    const q = [...t.matchAll(/\bQ(\d)/g)].map(x => x[1]); if (q.length) return 'Q' + (q.length > 1 ? q[0] + '–' + q[q.length - 1] : q[0]);
    if ((m = /^(P\d)\b/.exec(t))) return m[1];
    return (m = /^([^:]+):/.exec(t)) ? m[1].split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 4) : '';
  };
  const plainName = t => t.replace(/^(Ch \d+|\d+[A-Z]?)\s+/, '').replace(/\bch (?=\d)/i, 'chapters ');
  const ownSymbol = (t, used) => { const w = plainName(t).replace(/[^A-Za-z]/g, '') || 'Xx', a = w[0].toUpperCase(); for (const c of w.slice(1).toLowerCase()) if (!used.has(a + c)) return a + c; return a + (w[1] || 'x').toLowerCase(); };
  const spanish = () => Object.values(A.lock.block).filter(b => b.sub === 'spa').sort((a, b) => a.day.localeCompare(b.day) || (a.from || 0) - (b.from || 0));

  let tiles = [], made = null;
  const build = () => {
    const L = made = A.lock, seats = Object.fromEntries(Object.entries(SEAT).map(([k, v]) => [k, v.map(at => ({ at, free: true }))])), rest = []; let extra = 0; tiles = [];
    const add = (b, s, n, cap, at) => tiles.push({ b, id: b.id, sub: b.sub, s, n, cap: cap.replace(/~/g, '\u00ad'), at });
    L.chapters.forEach(b => {
      const n = numOf(b.title), t = b.title.toLowerCase(), i = (CH[b.sub] || []).findIndex((e, k) => seats[b.sub][k]?.free && e.n === n && e.cap.replace(/~/g, '').toLowerCase().split(/[^a-z]+/).some(w => w.length > 3 && t.includes(w.slice(0, 5))));
      if (i < 0) return rest.push([b, n]); const e = CH[b.sub][i]; seats[b.sub][i].free = false; add(b, e.s, n, e.cap, e.at || seats[b.sub][i].at);
    });
    /* a chapter the list above doesn't know gets a symbol from its own title and the next free place, so a changed plan never loses one */
    rest.forEach(([b, n]) => { const seat = seats[b.sub]?.find(x => x.free); if (seat) seat.free = false; add(b, ownSymbol(b.title, new Set(tiles.filter(t => t.sub === b.sub).map(t => t.s))), n, plainName(b.title), seat?.at || [8 + Math.floor(extra / 18), extra++ % 18 + 1]); });
    if (A.SUB.spa) { const sp = spanish()[0]; tiles.push({ b: sp, id: 'spa', sub: 'spa', s: 'Es', n: '', cap: 'Spanish, every day', at: [1, 18] }); }
    $('#pt').innerHTML = '<div class="pt-key" id="pt-key"></div>' + tiles.map(t => `<button type="button" data-e="${t.id}" tabindex="-1" style="grid-area:${t.at.join('/')}"><b>${esc(t.s)}</b><i>${esc(t.n)}</i><span>${esc(t.cap)}</span></button>`).join('');
    tiles.forEach(t => t.el = $(`#pt [data-e="${CSS.escape(t.id)}"]`));
  };

  A.tilesOf = sub => { if (!A.lock) return []; if (made !== A.lock) { A.syl.set?.(); build(); } return tiles.filter(t => t.sub === sub && t.sub !== 'spa').map(t => ({ ...t, lk: A.lockDone(t.b), name: plainName(t.b.title), sure: sure(t.b) })); };
  A.tileFor = tid => A.tilesOf(A.TOPIC[tid]?.sub).find(t => t.b.topics.includes(tid));

  /* how sure you are of a chapter: its topics' ratings, taken together */
  const RS = { g: 1, a: .55, r: .15 };
  const sure = b => { if (!b) return ''; if (!b.topics?.length) return (b.rating || '').toLowerCase(); const rs = b.topics.map(A.rating).filter(Boolean); if (!rs.length) return ''; const m = rs.reduce((a, r) => a + RS[r], 0) / rs.length; return m >= .8 ? 'g' : m >= .4 ? 'a' : 'r'; };
  const live = (b, n = A.lockNow()) => !!b && !b.allDay && b.day === n.d && n.m >= b.from && n.m < b.to;
  const long = d => A.fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' });
  /* the block on now, or else the next one not locked yet */
  const nextOf = sub => {
    const L = A.lock, n = A.lockNow(), on = A.lockKit.nowBlock(), of = b => !sub || b.sub === sub, cs = sub === 'spa' ? spanish() : L.chapters.filter(of), todo = cs.filter(b => !A.lockDone(b));
    if (on && !on.allDay && on.sub && of(on) && (on.type === 'chapter' || on.sub === 'spa') && !A.lockDone(on)) return on;
    return todo.find(b => b.day > n.d || (b.day === n.d && (b.allDay || b.from >= n.m))) || todo[0] || cs[cs.length - 1] || null;
  };
  const when = b => {
    const { clock } = A.lockKit, n = A.lockNow(), t = b.allDay ? '' : `, ${clock(b.from)} to ${clock(b.to)}`;
    if (A.lockDone(b)) return `${b.type === 'chapter' ? 'Locked' : 'Done'}. Planned for ${long(b.day)}`;
    if (live(b, n)) return `On now until ${clock(b.to)}`;
    return b.day === n.d ? 'Today' + t : b.day === A.addDays(n.d, 1) ? 'Tomorrow' + t : (b.day < n.d ? 'Was planned for ' : 'Planned for ') + long(b.day);
  };
  const ratingsOf = ts => {
    const c = { g: 0, a: 0, r: 0, '': 0 }; ts.forEach(t => c[A.rating(t)]++); const k = Object.keys(c).filter(x => c[x]);
    return k.length > 1 ? k.map(x => `${c[x]} ${low(x)}`).join(', ') : k[0] ? (ts.length > 1 ? 'all ' : '') + low(k[0]) : 'not rated yet';
  };
  const chosen = () => A.lock?.block[syl.pick], locked = t => t.sub === 'spa' ? spanish().length > 0 && spanish().every(A.lockDone) : A.lockDone(t.b);

  const paint = () => {
    const b = chosen(), by = A.setting('tableBy') === 'conf' ? 'conf' : 'sub', T = $('#pt'); T.dataset.by = by; T.classList.toggle('dim', !!syl.only);
    let any = false; const seen = { g: 0, a: 0, r: 0, u: 0 };
    tiles.forEach(t => {
      const spa = t.sub === 'spa', lk = locked(t), on = spa ? syl.sub === 'spa' : t.b === b, r = spa ? '' : sure(t.b), u = r || 'u'; any ||= on; if (!spa) seen[u]++;
      const c = `el su-${t.sub} c-${u}${lk ? ' lk' : ''}${on ? ' on' : ''}${t.n.length > 3 ? ' w' : ''}${!syl.only || syl.only === t.sub || syl.only === 'c-' + u && !spa ? ' show' : ''}`;
      if (t.el.className !== c) t.el.className = c;
      t.el.tabIndex = on ? 0 : -1; t.el.setAttribute('aria-pressed', on);
      t.el.setAttribute('aria-label', spa ? 'Spanish, every day' : `${A.SUB[t.sub]?.name || ''}, ${t.b.title}, ${lk ? 'locked' : 'planned for ' + A.fmtDate(t.b.day)}, ${low(r)}`);
      t.el.dataset.tip = spa ? 'Spanish|A little every day' : `${plainName(t.b.title)}|${lk ? 'Locked' : A.fmtDate(t.b.day)}, ${low(r)}`;
    });
    if (!any && tiles[0]) tiles[0].el.tabIndex = 0;
    const press = (k, c, name, n) => `<button type="button" class="${c}" data-only="${k}" aria-pressed="${syl.only === k}"><i></i><span>${esc(name)}</span>${n === '' ? '' : `<b>${n}</b>`}</button>`;
    put($('#pt-lg'), (by === 'sub'
      ? ORDER.filter(id => A.SUB[id]).map(id => { const cs = A.lock.chapters.filter(x => x.sub === id); return press(id, 'su-' + id, A.SUB[id].name, cs.length ? cs.filter(A.lockDone).length + '/' + cs.length : ''); }).join('')
      : [['g', 'Green'], ['a', 'Amber'], ['r', 'Red'], ['u', 'Unrated']].map(([k, n]) => press('c-' + k, 'k-' + k, n, seen[k])).join('')) + `<button type="button" class="pt-by" data-by>${by === 'sub' ? 'By confidence' : 'By subject'}</button>`);
  };

  /* the big tile and the words for the chapter you chose */
  const key = () => {
    const box = $('#pt-key'), b = chosen(), sub = b?.sub || syl.sub, s = A.SUB[sub], t = tiles.find(x => b && x.b === b) || tiles.find(x => x.sub === sub && sub === 'spa'), n = A.lockNow(), lk = !!b && A.lockDone(b), on = live(b, n) && !lk, ch = b?.type === 'chapter';
    const ts = (b?.topics || []).filter(x => A.TOPIC[x]), all = ts.length ? '' : `${s.topics.length} topics`, p = on ? (n.m - b.from) / (b.to - b.from) : 0;
    box.dataset.on = on ? b.id : '';
    put(box, `<div class="el pt-k su-${sub}${lk ? ' lk' : ''}${on ? ' now' : ''}"${on ? ` style="--p:${p.toFixed(3)}"` : ''} aria-hidden="true"><p><i>${esc(t?.n || '')}</i><em>${on ? A.lockKit.left(b.to - n.m) + ' left' : ''}</em></p><b>${esc(t?.s || s.name.slice(0, 2))}</b><span>${esc(s.name)}</span></div>
      <div class="pt-say"><p class="pt-w1">${b ? esc(when(b)) : 'Nothing planned'}</p><h2>${esc(b ? plainName(A.lockKit.name(b)) : s.name)}</h2>
        <p class="pt-d">${b?.detail ? esc(A.lockKit.plain(b.detail).replace(/\.?$/, '.')) + ' ' : ''}<button type="button" class="lnk" data-topics>${ts.map(x => `<i class="${A.rating(x) || 'u'}"></i>`).join('')}${ts.length ? `${plural(ts.length, 'topic')}, ${ratingsOf(ts)}` : all}</button></p>
        <div class="pt-act">${b ? `<button type="button" class="${lk ? 'ghost' : 'primary'}" data-go>${ch ? 'Start chapter timer' : 'Start focus timer'}</button>` : ''}<a class="btn ghost" href="#chapters/${sub}">Chapter papers</a>${b ? `<button type="button" class="ghost" data-lock="${b.id}" aria-pressed="${lk}">${lk ? (ch ? 'Undo lock' : 'Undo') : ch ? 'Mark as locked' : 'Mark as done'}</button>` : ''}</div></div>`);
    fit();
  };
  const fit = () => {
    const say = $('.pt-say'), h = say?.querySelector('h2'), k = $('.pt-k b'); if (!h || !say.offsetParent) return;
    let z = 70; h.style.fontSize = z + 'px'; while (z > 25 && (say.scrollHeight > say.clientHeight + 1 || h.scrollWidth > h.clientWidth + 1)) h.style.fontSize = (z -= 2) + 'px';
    k.style.fontSize = ''; let y = parseFloat(getComputedStyle(k).fontSize); while (y > 40 && k.scrollWidth > k.clientWidth + 1) k.style.fontSize = (y -= 3) + 'px';
  };

  const openFor = b => { syl.auto.forEach(g => syl.open.delete(g)); syl.auto = [...new Set((b?.topics || []).map(t => A.TOPIC[t]?.group).filter(Boolean))].filter(g => !syl.open.has(g)); syl.auto.forEach(g => syl.open.add(g)); };
  let later = 0;
  /* choosing a chapter turns the page to its subject and brings up its topics below */
  const choose = b => {
    if (!b) return; if (b.sub !== syl.sub) { syl.open.clear(); syl.auto = []; } syl.pick = b.id; syl.sub = b.sub; openFor(b); queueMicrotask(() => { syl.last = location.hash; });
    if (syl.only && syl.only !== b.sub && !syl.only.startsWith('c-')) syl.only = '';
    if (location.hash !== '#syllabus/' + b.sub) history.replaceState(null, '', '#syllabus/' + b.sub);
    A.hue(b.sub); paint(); key(); clearTimeout(later); later = setTimeout(below, 60);
  };
  const toTopics = () => {
    clearTimeout(later); syl.q = $('#s-search').value = ''; filter('all'); below();
    const rows = (chosen()?.topics || []).map(t => $(`#s-list .topic[data-t="${t}"]`)).filter(Boolean), d = rows[0]?.closest('details'), how = { block: 'start', behavior: calm() ? 'auto' : 'smooth' };
    if (!d) return $('#s-subjects').scrollIntoView(how);
    rows.forEach(r => { r.closest('details').open = true; r.classList.add('flash-hl'); }); (d.querySelector('.topic') === rows[0] ? d : rows[0]).scrollIntoView(how); rows[0].querySelector('a').focus({ preventScroll: true });
  };
  const step = (t, k) => {
    const [r, c] = t.at, near = (ok, d) => tiles.filter(x => x !== t && ok(x.at[0], x.at[1])).sort((a, b) => d(a.at) - d(b.at))[0];
    return k === 'ArrowRight' ? near((y, x) => y === r && x > c, a => a[1]) : k === 'ArrowLeft' ? near((y, x) => y === r && x < c, a => -a[1])
      : k === 'ArrowDown' ? near((y, x) => y > r && Math.abs(x - c) < 3, a => Math.abs(a[1] - c) * 9 + a[0]) : k === 'ArrowUp' ? near((y, x) => y < r && Math.abs(x - c) < 3, a => Math.abs(a[1] - c) * 9 - a[0])
        : k === 'Home' ? near(y => y === r, a => a[1]) : k === 'End' ? near(y => y === r, a => -a[1]) : null;
  };

  /* ---------- the topics of the chosen subject ---------- */
  const strip = () => {
    const bar = $('#s-subjects'); if (!bar.children.length) A.subjButtons('#s-subjects', syl.sub, s => ready(s.id) + '%');
    [...bar.children].forEach(b => { const on = b.dataset.s === syl.sub; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.querySelector('b').textContent = ready(b.dataset.s) + '%'; });
    const cur = bar.querySelector('.on'); if (cur && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = cur.offsetLeft - bar.offsetLeft - 16;
  };
  const head = () => {
    const s = A.SUB[syl.sub], np = A.nextPaper(s.id), dl = np ? A.daysBetween(A.today(), np.date) : 0;
    put($('#sl-head'), `<p class="sl-fig"><b>${ready(s.id)}</b><small>% ready</small></p>
      <div><h2>${esc(s.full)} <small>${esc(s.code)}</small></h2><p class="sub">${s.topics.length} topics.${np ? ` Next paper ${esc(np.p)} on ${esc(A.fmtDate(np.date))}, ${dl ? 'in ' + plural(dl, 'day') : 'today'}.` : ''}${A.lock ? ' ' + esc($('#v-syllabus>.wrap>.sub').textContent) : ''}</p>
        <div class="links"><a href="#subject/${s.id}">${esc(s.name)} overview</a><a href="#insights/grades-${s.id}">Grade planner</a>${A.links(s.id)}<a href="#cards/${s.id}">Flashcards</a></div>
        ${s.id === 'lit' ? `<div class="sl-prose"><label for="s-prose">Your prose set text</label><select id="s-prose">${s.proseOptions.map(o => `<option ${A.novel() === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div>` : ''}${s.alert ? `<p class="sl-alert">${esc(s.alert)}</p>` : ''}</div>`);
  };
  /* the filter is also the count: each rating is as wide as the number of topics that have it */
  const counts = () => {
    const c = A.ragCounts(syl.sub); $('#s-filter').dataset.on = syl.f;
    $$('#s-filter button').forEach(b => { const k = b.dataset.f, n = k === 'all' ? A.SUB[syl.sub].topics.length : c[k]; b.dataset.name ||= b.textContent; if (b.dataset.n === n + '') return; b.dataset.n = n; b.style.setProperty('--n', n); b.innerHTML = `<span>${b.dataset.name}</span> <b>${n}</b>`; });
  };
  const filter = f => { syl.f = f; $$('#s-filter button').forEach(x => { x.classList.toggle('on', x.dataset.f === f); x.setAttribute('aria-pressed', x.dataset.f === f); }); counts(); };
  const square = (t, nm) => { const r = A.rating(t.id); return { cls: (r || 'u') + (nm ? ' m' : ''), tip: `${t.name}|${RL[r]}${nm ? `, ${plural(nm, 'open mistake')}` : ''}` }; };
  const tally = ts => ['r', 'a', 'g'].map(x => ts.filter(t => A.rating(t.id) === x).length);
  const list = () => {
    const s = A.SUB[syl.sub], q = syl.q.trim().toLowerCase(), all = groupsOf(s.id), cs = A.lock ? A.lock.chapters.filter(b => b.sub === s.id) : [], filtering = syl.f !== 'all' || !!q;
    const mc = {}, nq = {}, at = {}, loose = []; A.openMistakes(s.id).forEach(m => mc[m.topic] = (mc[m.topic] || 0) + 1);
    A.questions().filter(x => x.sub === s.id).forEach(x => s.topics.forEach(t => { if (x.topics.some(y => y === t.id || y.startsWith(t.id + '-'))) nq[t.id] = (nq[t.id] || 0) + 1; }));
    cs.forEach(b => { const g = A.TOPIC[b.topics[0]]?.group; g ? (at[g] ||= []).push(b) : loose.push(b); });
    const shown = s.topics.filter(t => (syl.f === 'all' || (A.rating(t.id) || 'none') === syl.f) && (!q || (t.name + ' ' + t.group).toLowerCase().includes(q)));
    const tag = b => tiles.find(t => t.b === b) || { s: '', n: '' }, name = (b, row) => { const ds = k => new Set(row.map(x => tag(x)[k])).size === row.length; return ds('s') || !ds('n') ? `<b>${esc(tag(b).s)}</b>` : `<b class="nm">${esc(tag(b).n)}</b>`; };
    const tick = (b, _, row = [b]) => `<span class="sl-t">${A.lockKit.tickBtn(b).replace('<button ', `<button data-tip="${esc(b.title)}|${esc(A.lockDone(b) ? 'Locked' : 'Planned for ' + A.fmtDate(b.day))}" `)}<b class="nm">${esc(plainName(b.title))}</b></span>`;
    const nums = all.some(g => split(g)[0]), kept = (A.setting('lockSeed')?.kept || []).filter(([t, r]) => A.TOPIC[t]?.sub === s.id && A.rating(t) !== r);
    $('#s-expand').textContent = syl.open.size >= all.length ? 'Close all chapters' : 'Open all chapters';
    $('#s-list').innerHTML = `<div class="sl${cs.length ? ' lock-list' : ' nolock'}">
      ${kept.length && cs.length ? `<p class="sl-kept">You had already rated ${plural(kept.length, 'topic')} differently from your plan, so your ratings were kept. <button class="lnk" data-kept="plan">Use the plan’s</button> <button class="lnk" data-kept="mine">Keep mine</button></p>` : ''}
      <div class="sl-h"><span>${cs.length ? '' : plural(all.length, 'chapter')}</span><span>${cs.length ? `${cs.filter(A.lockDone).length} of ${cs.length} locked` : ''}</span><span></span><span>Red</span><span>Amber</span><span>Green</span><span></span></div>
      ${loose.length && !filtering ? `<div class="sl-x"><span>Not matched to a topic</span><span>${loose.map(b => `${tick(b)}<span>${esc(b.title)}</span>`).join('')}</span></div>` : ''}
      ${all.map(g => {
        const ts = shown.filter(t => t.group === g), whole = s.topics.filter(t => t.group === g), gm = whole.reduce((a, t) => a + (mc[t.id] || 0), 0), [no, name] = split(g), n = tally(whole); if (!ts.length) return '';
        return `<details class="chapter" data-g="${esc(g)}" ${filtering || syl.open.has(g) ? 'open' : ''}><summary><span class="sl-g"><span class="chev">${A.icon('chevron', '', 15)}</span>${nums ? `<i>${esc(no)}</i>` : ''}<span class="ch-n">${esc(name)}${g === 'Prose set text' ? esc(` (${A.novel()})`) : ''}</span></span>
          <span class="sl-lk">${(at[g] || []).map(tick).join('')}</span><span class="sl-sq">${whole.map(t => { const x = square(t, mc[t.id]); return `<a href="#topic/${t.id}" tabindex="-1" aria-hidden="true" class="${x.cls}" data-jump="${t.id}" data-tip="${esc(x.tip)}"></a>`; }).join('')}</span>
          ${n.map((v, i) => `<span class="sl-c" aria-label="${v} ${['red', 'amber', 'green'][i]}">${v || ''}</span>`).join('')}<span class="sl-m">${gm ? plural(gm, 'open mistake') : ''}</span></summary>
        <div class="ch-body">${ts.map(t => topicRow(t, mc[t.id], nq[t.id])).join('')}</div></details>`;
      }).join('') || '<p class="empty">No topics match. Try another word or filter.</p>'}</div>`;
    const c = (chosen()?.topics || []); $$('#s-list .topic').forEach(r => r.classList.toggle('sl-on', c.includes(r.dataset.t)));
  };
  function topicRow(t, nm, nq) {
    const r = A.rating(t.id), link = A.safeUrl(st.ratings[t.id]?.link);
    return `<div class="topic" data-t="${t.id}"><div class="tn"><a href="#topic/${t.id}">${esc(t.name)}</a>${A.topicLocked?.(t.id) ? ' <span class="pill-s ok">Locked</span>' : ''}${nm ? ` <a class="pill-s warn" href="#mistakes" data-mt="${t.id}">${plural(nm, 'open mistake')}</a>` : ''}${nq ? ` <a class="lnk" href="#questions/${t.id}">${plural(nq, 'question')}</a>` : ''}</div>
      <div class="rag" role="group" aria-label="Rating for ${esc(t.name)}">${['r', 'a', 'g'].map(x => `<button class="${x} ${r === x ? 'on' : ''}" data-r="${x}" aria-pressed="${r === x}" data-tip="${RL[x]}|${HOW[x]}"><i></i><span>${RL[x]}</span></button>`).join('')}</div>
      <div class="tact">${link ? `<a class="iconbtn has" href="${esc(link)}" target="_blank" rel="noopener" aria-label="Open your notes" data-tip="Your notes|Opens in a new tab">${A.icon('link', '', 18)}</a>` : ''}<button class="iconbtn" data-link aria-label="${link ? 'Edit your notes link' : 'Add a notes link'}" data-tip="${link ? 'Edit notes link' : 'Add a notes link'}">${A.icon(link ? 'write' : 'link', '', 18)}</button><button class="iconbtn" data-addm aria-label="Log a mistake on this topic" data-tip="Log a mistake|On this topic">${A.icon('plus', '', 18)}</button></div></div>`;
  }
  const below = () => { strip(); head(); counts(); list(); };
  /* after a rating: only what changed moves, so the row stays under your hand */
  const rated = tid => {
    const r = A.rating(tid), row = $(`#s-list .topic[data-t="${tid}"]`), d = row?.closest('details'), sq = d?.querySelector(`[data-jump="${tid}"]`), nm = A.openMistakes(syl.sub).filter(m => m.topic === tid).length;
    row?.querySelectorAll('[data-r]').forEach(b => { const on = b.dataset.r === r; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    if (sq) { const x = square(A.TOPIC[tid], nm); sq.className = x.cls; sq.dataset.tip = x.tip; }
    if (d) { const n = tally(A.SUB[syl.sub].topics.filter(t => t.group === d.dataset.g)); d.querySelectorAll('.sl-c').forEach((c, i) => { c.textContent = n[i] || ''; c.setAttribute('aria-label', `${n[i]} ${['red', 'amber', 'green'][i]}`); }); }
    strip(); counts(); head(); if (A.lock) { paint(); key(); }
  };

  /* ---------- the page ---------- */
  const set = () => {
    if ($('#sl-head')) return; const h = $('#s-head'); h.innerHTML = '<div class="pt-wrap" id="pt-wrap"><div class="pt" id="pt" role="group" aria-label="Every chapter in your plan"></div><div class="pt-lg" id="pt-lg" role="group" aria-label="Show in the table"></div></div>';
    h.append($('#s-subjects')); h.insertAdjacentHTML('beforeend', '<div class="sl-head" id="sl-head"></div>');
    new ResizeObserver(fit).observe($('#pt')); document.fonts?.ready.then(fit);
  };
  syl.set = set;
  A.render.syllabus = arg => {
    if (location.hash === '#syllabus' && syl.last !== location.hash) syl.pick = '';
    syl.last = location.hash; set(); clearTimeout(later); const L = A.lock, hl = syl.highlight; $('#v-syllabus').classList.toggle('plain', !L);
    if (A.SUB[arg] && arg !== syl.sub) { syl.open.clear(); syl.auto = []; syl.sub = arg; if (syl.only !== arg && !syl.only.startsWith('c-')) syl.only = ''; }
    if (L) {
      if (made !== L) build();
      let b = chosen(); const was = b;
      if (hl) b = L.topic[hl]?.[0] || (b?.sub === syl.sub ? b : nextOf(syl.sub)); else if (!b || A.SUB[arg] && b.sub !== arg) b = nextOf(A.SUB[arg] ? arg : '');
      if (b !== was || !syl.pick) { syl.pick = b?.id || ''; if (b && b.sub !== syl.sub) { syl.open.clear(); syl.auto = []; syl.sub = b.sub; } openFor(b); }
    }
    if (hl && (syl.f !== 'all' || syl.q)) { syl.q = $('#s-search').value = ''; filter('all'); }
    A.hue(syl.sub); if (L) { paint(); key(); } below();
    if (hl) { syl.highlight = null; const el = $(`#s-list .topic[data-t="${hl}"]`); if (el) { const d = el.closest('details'); d.open = true; syl.open.add(d.dataset.g); el.scrollIntoView({ block: 'center' }); el.classList.add('flash-hl'); } }
  };
  /* opening the page from the menu starts from what is on now */
  addEventListener('hashchange', () => { if (!location.hash.startsWith('#syllabus')) syl.last = ''; }, true);
  setInterval(() => {
    if (A.view !== 'syllabus' || !A.lock || !$('.pt-k')) return; const b = chosen(), n = A.lockNow(), on = live(b, n) && !A.lockDone(b); if ((on ? b.id : '') !== $('#pt-key').dataset.on) return key();
    if (on) { $('.pt-k').style.setProperty('--p', ((n.m - b.from) / (b.to - b.from)).toFixed(3)); $('.pt-k em').textContent = A.lockKit.left(b.to - n.m) + ' left'; }
  }, 15000);

  $('#s-head').addEventListener('click', e => {
    const hit = s => e.target.closest(s); let x;
    if ((x = hit('[data-e]'))) { const t = tiles.find(y => y.id === x.dataset.e), b = t.sub === 'spa' ? nextOf('spa') : t.b; if (b) return choose(b); syl.pick = ''; return A.go('syllabus', t.sub); }
    if ((x = hit('[data-only]'))) { const k = x.dataset.only; syl.only = syl.only === k ? '' : k; if (syl.only && A.SUB[k] && k !== syl.sub) return choose(nextOf(k)); return paint(); }
    if (hit('.pt-by')) { A.setSetting('tableBy', A.setting('tableBy') === 'conf' ? 'sub' : 'conf'); syl.only = ''; return paint(); }
    if (hit('[data-topics]')) return toTopics();
    if (hit('[data-go]')) { const b = chosen(); return b && A.startFocus(undefined, b.sub, b.title); }
    if ((x = hit('#s-subjects [data-s]'))) { if (x.dataset.s === syl.sub) return; history.pushState(null, '', '#syllabus/' + x.dataset.s); A.route(); }
  });
  $('#s-head').addEventListener('keydown', e => {
    const x = e.target.closest?.('[data-e]'); if (!x || e.ctrlKey || e.metaKey || e.altKey) return; const t = step(tiles.find(y => y.id === x.dataset.e), e.key); if (!t) return;
    e.preventDefault(); choose(t.sub === 'spa' ? nextOf('spa') : t.b); t.el.focus({ preventScroll: true });
  });
  $('#s-head').addEventListener('change', e => { if (e.target.id === 's-prose') { A.setSetting('prose', e.target.value); A.render.syllabus(); } });
  /* ticking a chapter in the list keeps the keyboard in the list */
  document.addEventListener('click', e => { const t = e.target.closest?.('#s-list [data-lock]'); if (t) setTimeout(() => $(`#s-list [data-lock="${CSS.escape(t.dataset.lock)}"]`)?.focus({ preventScroll: true })); }, true);

  $('#s-list').addEventListener('toggle', e => { const d = e.target.closest('details.chapter'); if (!d || syl.f !== 'all' || syl.q) return; d.open ? syl.open.add(d.dataset.g) : syl.open.delete(d.dataset.g); $('#s-expand').textContent = syl.open.size >= groupsOf(syl.sub).length ? 'Close all chapters' : 'Open all chapters'; }, true);
  $('#s-expand').addEventListener('click', () => { const gs = groupsOf(syl.sub); if (syl.open.size >= gs.length) syl.open.clear(); else gs.forEach(g => syl.open.add(g)); syl.auto = []; list(); });
  $('#s-filter').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; filter(b.dataset.f); list(); });
  $('#s-search').addEventListener('input', e => { syl.q = e.target.value; list(); });
  $('#s-list').addEventListener('click', e => {
    const j = e.target.closest('[data-jump]');
    if (j) { e.preventDefault(); const d = j.closest('details'), row = d.querySelector(`.topic[data-t="${j.dataset.jump}"]`); d.open = true; syl.open.add(d.dataset.g); if (row) { row.classList.remove('flash-hl'); row.offsetWidth; row.classList.add('flash-hl'); row.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); } return; }
    const row = e.target.closest('.topic'); if (!row) return;
    const tid = row.dataset.t, cur = st.ratings[tid] || {};
    if (e.target.closest('[data-mt]')) { A.mb.sub = A.TOPIC[tid].sub; A.mb.topic = tid; return; }
    const rb = e.target.closest('[data-r]');
    if (rb) { const nr = cur.r === rb.dataset.r ? '' : rb.dataset.r; A.setRating(tid, nr); rated(tid); row.querySelectorAll('.pop').forEach(x => x.classList.remove('pop')); if (nr && !cur.r) rb.classList.add('pop'); return; }
    if (e.target.closest('[data-addm]')) A.mistakeForm(null, { sub: A.TOPIC[tid].sub, topic: tid });
    if (e.target.closest('[data-link]')) {
      A.openModal('Notes link for ' + A.TOPIC[tid].name, `<label for="lnk">Paste a link to your notes (Google Docs, Drive, a website)</label><input id="lnk" type="url" placeholder="https://" value="${esc(cur.link || '')}">
        <p class="note">Links are saved in this browser only, not in the website’s code.</p>
        <div class="row"><button class="primary" id="lnk-save">Save link</button>${cur.link ? '<button id="lnk-del">Remove link</button>' : ''}</div>`);
      $('#lnk-save').onclick = () => { const u = $('#lnk').value.trim(); if (u && !A.safeUrl(u)) { A.toast('Use a link starting with https://'); return; } A.put('ratings', tid, { ...cur, link: u }); A.closeModal(); list(); };
      $('#lnk-del') && ($('#lnk-del').onclick = () => { A.put('ratings', tid, { ...cur, link: '' }); A.closeModal(); list(); });
    }
  });

  /* ratings the plan suggested that you had already set differently: take the plan's or keep yours */
  document.addEventListener('click', e => {
    const k = e.target.closest('[data-kept]'); if (!k) return;
    const sid = A.syl.sub, s = A.setting('lockSeed'), mine = s.kept.filter(([t]) => A.TOPIC[t]?.sub === sid);
    if (k.dataset.kept === 'plan') mine.forEach(([t, r]) => A.setRating(t, r));
    A.setSetting('lockSeed', { ...s, kept: s.kept.filter(x => !mine.includes(x)) }); A.route();
  });
})();
