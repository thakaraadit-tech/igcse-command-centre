/* Moods: ten Homes, chosen from the top corner. Each mood also sets the colours and lettering of every other page (look-moods.css).
   Nine of the Homes live in mood-*.js and are drawn here, inside a shadow root, on today's real blocks. Focused is the watch dial in home.js. */
(() => {
  const st = A.state, { esc } = A, doc = document.documentElement;
  A.moodPages = {};
  /* id, the mood, the design, its lettering */
  const LIST = [
    ['dial', 'Focused', 'Dial', ''], ['horizon', 'Calm', 'Horizon', 'Ysabeau+Office:wght@200..800'], ['elements', 'Curious', 'Elements', 'Archivo:wdth,wght@62..125,300..700'],
    ['poster', 'Bold', 'Poster', 'Roboto+Flex:opsz,wdth,wght@8..144,25..151,300..1000'], ['player', 'Relaxed', 'Player', 'Wix+Madefor+Display:wght@400..800'], ['scoreboard', 'Competitive', 'Scoreboard', 'Big+Shoulders:opsz,wght@10..72,500..900&family=Barlow:wght@400;500;600;700'],
    ['exam', 'Serious', 'Exam paper', 'STIX+Two+Text:ital,wght@0,400..700;1,400&family=Nanum+Pen+Script'], ['ascent', 'Determined', 'Ascent', 'Newsreader:ital,opsz,wght@0,6..72,300..700;1,6..72,300..700&family=Hanken+Grotesk:wght@400..700'],
    ['tickets', 'Adventurous', 'Tickets', 'Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,300..800'], ['desk', 'Organised', 'Desk', 'Host+Grotesk:wght@300..800']];
  const OF = Object.fromEntries(LIST.map(x => [x[0], x])), id = () => OF[A.setting('mood')] ? A.setting('mood') : 'dial', asked = () => A.setting('moodDay') === A.today();
  const SYM = { Chemistry: 'Ch', Physics: 'Ph', ICT: 'IT', 'Int. Maths': 'Ma', 'Add Maths': 'Am', English: 'En', Literature: 'Li', Spanish: 'Es', Basketball: 'Bb', 'Catch-up': 'Cu', 'Rest day': 'Re' };
  const GROUND = { Chemistry: '#ff5033', Physics: '#ffb000', ICT: '#34b6ff', 'Int. Maths': '#7aa2ff', 'Add Maths': '#b48bff', English: '#ff8f3d', Literature: '#ff7fb0', Spanish: '#ffcf33', Basketball: '#ff9d26', 'Catch-up': '#5ed3a0', 'Rest day': '#5ed3a0' };
  const load = (tag, at) => new Promise((ok, no) => { const e = document.createElement(tag); Object.assign(e, at); e.onload = ok; e.onerror = no; document.head.append(e); }), got = {};
  const font = m => OF[m][3] && (got['f' + m] ||= load('link', { rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=${OF[m][3]}&display=swap` }).catch(() => {}));
  const code = m => A.moodPages[m] ? Promise.resolve() : (got['c' + m] ||= load('script', { src: `mood-${m}.js` }).catch(() => { delete got['c' + m]; }));

  /* ---------- today, in the shape the designs read ---------- */
  const RATE = { R: 'Red', A: 'Amber', G: 'Green' }, nameOf = s => A.SUB[s]?.name || '';
  const nowAt = () => { const d = new Date(), n = A.lock ? A.lockNow() : { d: A.today(), m: d.getHours() * 60 + d.getMinutes() }; return { d: n.d, s: n.m * 60 + d.getSeconds() }; };
  const plain = s => String(s || '').replace(/\.\s*$/, '');
  const blocksOf = day => {
    if (A.lock?.day[day] && day < A.lock.papersFrom) return A.lock.day[day].blocks.filter(b => !b.allDay).map(b => {
      const w = A.lockKit.parts(b), p = A.nowPanel(b, b.from, true, true), m = /^(?:Ch )?(\d+(?:[A-C]|[–-]\d+)?) (.*)$/.exec(b.title || ''), ch = b.type === 'chapter';
      return { id: b.id, a: b.from, z: b.to, sid: b.sub, ch, sub: b.type === 'basketball' ? 'Basketball' : nameOf(b.sub) || 'Catch-up', n: ch && m ? (+m[1] || m[1]) : 0, t: ch && m ? m[2] : w.t, d: plain(p.d), r: RATE[b.rating] || '', rate: b.rating || '', st: p.ring.map(s => [s.m, s.t || w.t]), done: A.lockDone(b), start: b.sub && b.type !== 'basketball' };
    });
    /* past-paper days have no set times, so the blocks are laid out from nine in the morning */
    let a = 540; const done = new Set(st.plans[day]?.done || []);
    return A.planFor(day).map(it => {
      const P = A.PAPER[it.paper], len = it.mins || P?.dur || 30, b = { id: it.k, it, a, z: a + len, sid: it.sub, ch: false, sub: nameOf(it.sub) || 'Catch-up', n: 0, r: '', rate: '', done: done.has(it.k), start: it.kind !== 'exam',
        t: P ? `${nameOf(it.sub)} Paper ${P.p}` : it.topic && A.TOPIC[it.topic] ? A.TOPIC[it.topic].name : plain(it.text), d: P ? plain(P.name.replace(/\s*\(.*\)\s*$/, '')) + (it.kind === 'exam' ? '. This is the real one' : '. Suggested times, so start when you like') : 'Suggested times, so start when you like' };
      b.st = [[len, it.kind === 'paper' || it.kind === 'exam' ? 'Sit it timed' : 'Work through it']]; a += len + 15; return b;
    });
  };
  const planNames = () => Object.values(A.lock?.day || {}).flatMap(d => d.blocks.filter(b => b.type === 'chapter').map(b => [nameOf(b.sub), b.title, b.rating || '', b.day, A.lockDone(b)]));

  /* Player's covers. The chapters with a drawing of their own keep it; the rest get their subject's, varied by the chapter's name. */
  const DRAWN = ['Electrochemistry', 'Chemical energetics', 'Chemical reactions', 'handles', 'Acids, bases and salts', 'Everyday activities', 'Free throws'];
  const bg = c => '<rect width="400" height="400" fill="' + c + '"/>', cir = (x, y, r, a) => '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(1) + '" ' + a + '/>', loop = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const wave = (y, a, k, p) => 'M' + Array.from({ length: 81 }, (_, i) => (i * 5) + ' ' + (y + a * Math.sin(i / 80 * k * 6.283 + p)).toFixed(1)).join('L');
  const BY = {
    Physics: r => { const k = 1.5 + r() * 2; return bg('#17235c') + loop(13, i => '<path d="' + wave(40 + i * 27, 10 + 26 * Math.sin(i / 12 * 3.14), k, i * .32) + '" fill="none" stroke="' + (i % 4 === 1 ? '#ffb52e' : '#a9bdff') + '" stroke-width="' + (i % 4 === 1 ? 9 : 5) + '"/>'); },
    'Int. Maths': r => { const t = r() * 90; return bg('#f4b52b') + '<g transform="rotate(' + t.toFixed(0) + ' 200 200)">' + loop(7, i => '<rect x="' + (200 - 150 * .78 ** i) + '" y="' + (200 - 150 * .78 ** i) + '" width="' + 300 * .78 ** i + '" height="' + 300 * .78 ** i + '" transform="rotate(' + i * 15 + ' 200 200)" fill="' + ['#1d2a6b', '#f7ead0', '#e0492c', '#1d2a6b', '#f4b52b', '#f7ead0', '#e0492c'][i] + '"/>') + '</g>'; },
    'Add Maths': r => { const k = .6 + r() * .8; return bg('#42209c') + loop(10, i => '<path d="M0 ' + (390 - i * 6) + 'Q' + (150 + i * 14 * k) + ' ' + (380 - i * 8) + ' ' + (190 + i * 22) + ' 0" fill="none" stroke="' + (i === 4 ? '#ffd84a' : '#cdbcff') + '" stroke-width="' + (i === 4 ? 12 : 4) + '"/>'); },
    ICT: r => bg('#0b3b44') + loop(64, i => { const on = r(); return '<rect x="' + (28 + i % 8 * 44) + '" y="' + (28 + (i / 8 | 0) * 44) + '" width="36" height="36" rx="5" fill="' + (on > .82 ? '#ffcf4a' : on > .5 ? '#5fd3cf' : '#15606a') + '"/>'; }),
    English: r => bg('#e8512f') + '<path d="M70 176c0-62 32-96 82-106v34c-24 8-36 24-36 46h36v82H70zM212 176c0-62 32-96 82-106v34c-24 8-36 24-36 46h36v82h-82z" fill="#fff1e2"/>' + loop(4, i => '<rect x="70" y="' + (276 + i * 26) + '" width="' + (150 + r() * 110).toFixed(0) + '" height="10" fill="#7d1c0b"/>'),
    Literature: r => bg('#231548') + cir(278, 118, 62, 'fill="#f6e3b0"') + cir(252, 104, 56, 'fill="#231548"') + loop(26, i => { const x = r() * 400, y = 250 + r() * 150, a = r() * 180; return '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="42" ry="14" transform="rotate(' + a.toFixed(0) + ' ' + x.toFixed(0) + ' ' + y.toFixed(0) + ')" fill="' + ['#2f7d5b', '#1f5a4a', '#56a878', '#d9608f'][i % 4] + '"/>'; }) + loop(18, () => cir(r() * 400, r() * 200, 2 + r() * 2, 'fill="#fff"')),
    Spanish: r => { const o = r() * 20; return bg('#c9321f') + loop(16, i => '<path d="M200 200L' + (200 + 300 * Math.cos((i + o) / 16 * 6.283)).toFixed(0) + ' ' + (200 + 300 * Math.sin((i + o) / 16 * 6.283)).toFixed(0) + 'L' + (200 + 300 * Math.cos((i + o + .5) / 16 * 6.283)).toFixed(0) + ' ' + (200 + 300 * Math.sin((i + o + .5) / 16 * 6.283)).toFixed(0) + 'Z" fill="#ffbf3a"/>') + cir(200, 200, 92, 'fill="#ffe9bd"') + cir(200, 200, 70, 'fill="#c9321f"'); },
    Chemistry: r => { const n = Array.from({ length: 9 }, (_, i) => [62 + (i % 3) * 138 + (r() - .5) * 36, 62 + (i / 3 | 0) * 138 + (r() - .5) * 36, 24 + r() * 22]), bond = (a, b) => '<path d="M' + n[a][0].toFixed(1) + ' ' + n[a][1].toFixed(1) + 'L' + n[b][0].toFixed(1) + ' ' + n[b][1].toFixed(1) + '" stroke="#f4e9cf" stroke-width="7"/>'; /* every bond runs centre to centre, under the atoms */
      return bg('#0f4f57') + [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [4, 7], [2, 5]].map(e => bond(...e)).join('') + n.map((p, i) => cir(p[0], p[1], p[2], 'fill="' + ['#f2a33a', '#7fd0cb', '#f4e9cf'][(i % 3 + (i / 3 | 0)) % 3] + '"')).join(''); },
    Basketball: r => bg('#2b1a12') + cir(200, 210, 130, 'fill="#ee7a28"') + '<path d="M70 210h260M200 80v260M108 118c60 46 60 138 0 184M292 118c-60 46-60 138 0 184" fill="none" stroke="#2b1a12" stroke-width="8"/>',
    rest: () => bg('#f0a68a') + cir(200, 220, 84, 'fill="#fff0c9"') + '<path d="M0 250h400v150H0z" fill="#2f5d6b"/>' };
  A.moodCover = (b, C) => { const i = DRAWN.findIndex(x => b.t.toLowerCase().includes(x.toLowerCase())); if (i >= 0) return C[i](); let s = 9; for (const c of b.t) s = (s * 31 + c.charCodeAt(0)) | 0; const r = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; }; r(); return (BY[b.sub] || BY.rest)(r); };

  /* ---------- drawing one ---------- */
  let host, page, live = null, shown = '', shownDay = '', key = '', timer = 0;
  const hm = m => { m = Math.floor(m + 1e-6); return (Math.floor(m / 60) % 12 || 12) + ':' + String(m % 60).padStart(2, '0'); };
  const make = (m, root) => {
    const def = A.moodPages[m], day = nowAt().d, BL = blocksOf(day), rest = !BL.length;
    if (rest) BL.push({ a: 540, z: 1200, sub: 'Rest day', n: 0, t: 'Rest day', d: 'Nothing is planned today', r: '', rate: '', st: [[660, 'Rest']], rest: true });
    const P = { root, page, day, moved: false, fonts: [], sym: SYM, ground: GROUND, sid: Object.fromEntries(A.S.map(s => [s.name, s.id])), codes: Object.fromEntries(A.S.map(s => [s.name, s.code])), longDate: A.fmtDate(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) };
    Object.defineProperties(P, { w: { get: () => page.clientWidth }, h: { get: () => page.clientHeight }, going: { get: () => !!document.querySelector('#pill:not([hidden])') }, due: { get: () => A.dueCards?.().length || 0 }, open: { get: () => A.openMistakes().length } });
    P.on = (type, fn, o) => { (type === 'resize' ? window : root).addEventListener(type, fn, o); };
    let base = 0, t0 = 0;
    P.D = { chap: planNames(), papers: A.PAPERS.filter(p => p.date >= day).map(p => [p.date, nameOf(p.sub), p.p, p.name.replace(/\s*\(.*\)\s*$/, ''), A.daysBetween(day, p.date) + 1]), ready: A.S.map(s => { const c = A.ragCounts(s.id); return [s.name, Math.round(A.readiness(s.id) * 100), A.gradeLetter(s.id) || '–', c.g, c.a, c.r, c.none]; }) };
    P.EX = P.D.papers.map(p => ({ d: p[0], sub: p[1], p: p[2][0], name: p[3], left: p[4] - 1 })); if (!P.EX.length) P.EX.push({ d: day, sub: 'your last paper', p: '', name: 'Every paper is finished', left: 0 });
    P.WK = {}; for (let i = -1; i < 80; i++) { const d = A.addDays(day, i); P.WK[d] = blocksOf(d).map(b => [b.a, b.z, b.sub, b.sub === 'Basketball' ? 'Basketball' : b.t, b.rate]); }
    P.BL = BL; P.TODAY = day; P.STILL = false; P.CALM = matchMedia('(prefers-reduced-motion:reduce)').matches; P.Q = new URLSearchParams(''); P.CH = BL.find(b => b.ch)?.st || [];
    P.DAY0 = BL[0].a; P.DAY1 = Math.max(...BL.map(b => b.z)); P.TOTAL = A.lock?.chapters.length || 89;
    P.$ = (s, r = root) => r.querySelector(s); P.$$ = (s, r = root) => [...r.querySelectorAll(s)];
    P.sec = () => P.moved ? base + (performance.now() - t0) / 1000 : nowAt().s; P.min = () => P.sec() / 60;
    P.at = (m = P.min()) => BL.findIndex(b => m >= b.a && m < b.z); P.up = (m = P.min()) => BL.findIndex(b => b.a > m); P.cur = () => { const i = P.at(); return i >= 0 ? i : P.up(); };
    P.done = new Set(BL.map((b, i) => b.done ? i : -1).filter(i => i >= 0)); P.locked = () => A.lock ? A.lock.chapters.filter(A.lockDone).length : 0;
    P.clk = hm; P.ap = m => hm(m) + (m % 1440 < 720 ? ' am' : ' pm'); P.mmss = s => { s = Math.max(0, Math.ceil(s - 1e-6)); return s >= 6000 ? P.say(s / 60) : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    P.say = m => { m = Math.max(1, Math.round(m)); return m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min'; };
    P.date = (s, o = { day: 'numeric', month: 'short' }) => new Date(s + 'T12:00').toLocaleDateString('en-GB', o);
    P.steps = (b, m = P.min()) => { const sum = b.st.reduce((x, s) => x + s[0], 0) || 1, k = (b.z - b.a) / sum; let f = b.a; return b.st.map(s => { const a = f, z = f += s[0] * k; return { m: s[0], t: s[1], a, z, p: Math.max(0, Math.min(1, (m - a) / (z - a || 1))), on: m >= a && m < z }; }); };
    P.isL = (sub, i) => !!planNames().filter(c => c[0] === sub)[i]?.[4];
    /* the words once the day's last block is over */
    P.night = () => {
      let d = day, B = []; for (let i = 0; i < 9 && !B.length; i++) { d = A.addDays(d, 1); B = blocksOf(d); }
      const left = BL.filter((b, i) => !b.rest && !P.done.has(i)).length, when = d === A.addDays(day, 1) ? 'Tomorrow' : A.fmtDate(d, { weekday: 'long' });
      return { t: left ? `${left} ${left === 1 ? 'block' : 'blocks'} not ticked off` : 'That’s today done', d: B.length ? `${when} starts ${B[0].it ? '' : `at ${hm(B[0].a)} `}with ${B[0].t}.` : 'Nothing else is planned.' };
    };
    /* after the last block each design moves on to the next day's first one, which can be started early */
    { let d = day, B = []; for (let i = 0; i < 9 && !B.length; i++) { d = A.addDays(d, 1); B = blocksOf(d); } const when = d === A.addDays(day, 1) ? 'Tomorrow' : A.fmtDate(d, { weekday: 'long' }); P.next = B.length ? { ...B[0], next: true, when, soon: B[0].it ? when : `${when} at ${hm(B[0].a)}` } : null; }
    P.pick = s => !s.over ? [s.k, s.b] : P.next ? [-1, P.next] : [BL.length - 1, BL.at(-1)];
    P.lead = b => (b.next ? b.soon + ': ' : '') + P.name(b); P.name = b => b.n ? `${b.sub}, ${/[–-]/.test(b.n) ? 'Chapters' : 'Chapter'} ${b.n}` : b.sub;
    P.goLabel = b => !b.start || b.rest ? '' : P.going ? 'Open timer' : b.next ? 'Start it early' : b.ch ? 'Start chapter timer' : 'Start timer'; P.lockLabel = (b, i) => b.rest || b.next ? '' : P.done.has(i) ? (b.ch ? 'Locked. Undo' : 'Done. Undo') : b.ch ? 'Mark as locked' : 'Mark as done';
    P.state = () => { const m = P.min(), i = P.at(m), j = P.up(m), k = i >= 0 ? i : j, b = BL[k]; return { m, i, k, b, live: i >= 0, over: k < 0, left: b ? (i >= 0 ? b.z * 60 - P.sec() : b.a * 60 - P.sec()) : 0, p: b && i >= 0 ? (m - b.a) / (b.z - b.a) : 0 }; };
    P.nav = (c = '') => `<nav class="${c}" aria-label="Pages">${[['home', 'Home'], ['plan', 'Plan'], ['syllabus', 'Syllabus'], ['chapters', 'Practise'], ['focus', 'Focus'], ['insights', 'Stats']].map(([v, n], i) => `<a href="#${v}"${i ? '' : ' class="on" aria-current="page"'}${v === 'chapters' ? ' data-prac' : ''}>${n}</a>`).join('')}</nav>`;
    /* measuring, noise and colour, as the designs were drawn with */
    P.fit = (el, max, min, lines = 1) => { let lo = min, hi = max; const ok = s => { el.style.fontSize = s + 'px'; const lh = parseFloat(getComputedStyle(el).lineHeight); return el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= lh * lines + lh * .45; }; if (ok(hi)) return hi; while (hi - lo > 1) { const s = (lo + hi) / 2; ok(s) ? lo = s : hi = s; } el.style.fontSize = Math.floor(lo) + 'px'; return lo; };
    P.box = (e, x = 0, y = 0) => { const r = document.createRange(); r.selectNodeContents(e); const q = r.getBoundingClientRect(), o = page.getBoundingClientRect(); return [q.left - o.left - x, q.top - o.top - y, q.right - o.left + x, q.bottom - o.top + y]; };
    P.rng = (s = 7) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    P.hx = c => { if (c.r != null) return c; const n = parseInt(c.slice(1), 16); return { r: n >> 16, g: n >> 8 & 255, b: n & 255 }; }; P.rgba = (c, o = 1) => { c = P.hx(c); return `rgb(${c.r | 0} ${c.g | 0} ${c.b | 0}/${o})`; };
    const l_ = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, g_ = v => 255 * Math.max(0, Math.min(1, v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055));
    P.lab = c => { c = P.hx(c); const r = l_(c.r), g = l_(c.g), b = l_(c.b), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
    P.mixc = (a, b, t) => { const x = P.lab(a), y = P.lab(b), [L, U, V] = x.map((v, i) => v + (y[i] - v) * t), l = (L + .3963377774 * U + .2158037573 * V) ** 3, m = (L - .1055613458 * U - .0638541728 * V) ** 3, s = (L - .0894841775 * U - 1.291485548 * V) ** 3; return { r: g_(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s), g: g_(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s), b: g_(-.0041960863 * l - .7034186147 * m + 1.707614701 * s) }; };
    /* moving through the day, and ticking things off for real */
    P.jump = (mm, still) => { P.moved = !still; base = mm * 60; t0 = performance.now(); P.draw(); };
    P.lock = i => { const b = BL[i]; if (!b || b.rest) return; if (b.it) A.toggleItem(day, b.it); else if (A.lockTick(b.id) && b.ch) A.toast(`${b.t} is locked`); b.done = !P.done.has(i); b.done ? P.done.add(i) : P.done.delete(i); key = sign(); P.draw(i); A.render.home(); };
    P.start = b => { if (P.going) { location.hash = '#focus'; return; } A.startFocus(undefined, b.sid, (b.n ? `Ch ${b.n} ` : '') + b.t); };
    page.innerHTML = def.html.replace(/%due%/g, P.due).replace(/%open%/g, P.open);
    const out = def.run(P); page.insertAdjacentHTML('beforeend', `<button class="md" type="button" data-moodbtn aria-haspopup="dialog">${btn()}</button>`); P.draw = () => { out.draw(); ground(); }; P.tick = out.tick; P.k = P.cur(); return P;
  };
  const CHEV = '<svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const btn = () => (asked() ? 'Mood: ' + OF[id()][1] : 'Mood for today?') + CHEV;
  /* where the button sits in each design, and the room the design leaves for it */
  const SPOT = { horizon: '30px;56px', elements: '14px;max(36px,min(48px,calc((100vw - 1450px)*99)))', poster: '25px;56px', player: '21px;56px', scoreboard: '22px;56px', exam: '22px;56px', ascent: '22px;28px', tickets: '24px;56px', desk: '20px;max(40px,min(56px,calc((100vw - 1400px)*99)))' }, ROOM = 'header{padding-right:196px}.act>*{white-space:nowrap}', OWN = { elements: '@media(max-width:1500px){#cd a{display:none}#cd{white-space:nowrap}.lg button{white-space:nowrap;font-size:13px;gap:5px}header b{white-space:nowrap}}', poster: 'header>b{display:none}@media(max-width:1500px){header{padding-right:176px}nav{gap:10px;font-size:16.5px}.act{font-size:17px}.act>*{padding:0 12px}.act .go{padding:0 15px}}', exam: '.top nav{margin-right:176px}', ascent: 'header{padding-right:0}.page .md{background:#fffefa;border-color:transparent;box-shadow:0 2px 10px rgb(29 43 54/.22)}', tickets: 'header{padding-right:0}@media(max-width:1500px){a,button{white-space:nowrap}.act{font-size:15px}}' };
  const sign = () => { const n = nowAt(); return n.d + JSON.stringify(st.plans[n.d]?.done || []) + !!A.lock + A.openMistakes().length + !!document.querySelector('#pill:not([hidden])'); };
  /* two designs change their ground with the subject; the page under them follows */
  const ground = () => { const v = page?.isConnected && { poster: '--g', player: '--tint' }[id()]; const c = v && getComputedStyle(page).getPropertyValue(v).trim(); c ? doc.style.setProperty('--pg', c) : doc.style.removeProperty('--pg'); };
  const size = () => { if (!host) return; host.style.marginLeft = '0'; host.style.width = doc.clientWidth + 'px'; host.style.marginLeft = -host.getBoundingClientRect().left + 'px'; };
  const mount = async force => {
    const m = id(), on = A.view === 'home' && m !== 'dial', box = document.querySelector('#home-root'); doc.toggleAttribute('data-moodhome', on);
    if (!on) { if (m === 'dial' && host) { host.remove(); host = live = null; } return; }
    font(m); await code(m); const def = A.moodPages[m]; if (!def || A.view !== 'home' || id() !== m) return;
    if (!host?.isConnected) {
      host = document.createElement('section'); host.id = 'mood'; host.setAttribute('aria-label', 'Now'); box.prepend(host); live = null;
    }
    if (live && !force && shown === m && key === sign()) return;
    const fresh = document.createElement('section'); fresh.id = 'mood'; fresh.setAttribute('aria-label', 'Now'); host.replaceWith(fresh); host = fresh; size();
    const root = host.attachShadow({ mode: 'open' }), sheet = document.createElement('style');
    sheet.textContent = def.css + `:host{display:block}.page{position:relative;height:100svh;min-height:660px;overflow:hidden}[data-go]:empty,[data-lock]:empty{display:none!important}.page .md{position:absolute;z-index:6;top:${SPOT[m].split(';')[0]};right:${SPOT[m].split(';')[1]};display:flex;align-items:center;gap:7px;height:36px;padding:0 14px 0 16px;border:1px solid color-mix(in srgb,currentColor 24%,transparent);border-radius:99px;font-size:15px;font-weight:500;line-height:1;letter-spacing:0;white-space:nowrap;transition:background-color .15s}.page .md:hover{background:color-mix(in srgb,currentColor 12%,transparent)}${ROOM}${OWN[m] || ''}`;
    page = document.createElement('div'); page.className = 'page'; root.append(sheet, page); shown = m; key = sign();
    try {
      const P = live = make(m, root); wire(P);
      P.draw(); ground(); /* the faces only exist once their stylesheet is in */ Promise.resolve(font(m)).then(() => Promise.all(P.fonts.map(f => document.fonts.load(f)))).catch(() => {}).then(() => document.fonts.ready).then(() => { if (live === P) { P.draw(); ground(); } });
    } catch (e) { console.error('mood', m, e); live = null; host.remove(); host = null; doc.removeAttribute('data-moodhome'); }
  };
  const wire = P => P.root.addEventListener('click', e => {
    const x = e.target.closest('[data-moodbtn],[data-prac],[data-go],[data-lock],[data-jump],[data-now],a[href="#"]'); if (!x) return;
    if (x.matches('a[href="#"],[data-moodbtn]')) e.preventDefault();
    if (x.dataset.moodbtn != null) return openPick(x);
    const s = P.state(), k = s.over ? P.BL.length - 1 : s.k;
    if (x.dataset.go != null) P.start(P.pick(s)[1]); else if (x.dataset.lock != null) P.lock(x.dataset.lock === '' ? k : +x.dataset.lock);
    else if (x.dataset.jump != null) { const i = +x.dataset.jump, b = P.BL[i]; i === P.at(nowAt().s / 60) ? P.jump(0, true) : P.jump(b.a + (b.z - b.a) * .3); } else if (x.dataset.now != null) P.jump(0, true);
  });

  /* ---------- the picker ---------- */
  let from = null; const pick = document.createElement('div'); pick.id = 'moodpick'; pick.hidden = true; pick.setAttribute('role', 'dialog'); pick.setAttribute('aria-label', 'What’s your mood today?'); document.body.append(pick);
  const drawPick = () => {
    const c = id(), th = A.setting('theme', 'auto');
    pick.innerHTML = `<div class="mp-h"><h2>What’s your mood today?</h2><div class="seg" role="group" aria-label="Theme">${[['light', 'Light'], ['dark', 'Dark'], ['auto', 'Auto']].map(([v, n]) => `<button type="button" data-th="${v}" class="${th === v ? 'on' : ''}" aria-pressed="${th === v}">${n}</button>`).join('')}</div></div>
      <div class="mp-g">${LIST.map(([m, feel, name]) => `<button type="button" data-pick="${m}" class="${m === c ? 'on' : ''}" aria-pressed="${m === c}"><img src="mood-${m}.jpg" alt="" width="320" height="180"><b>${feel}</b><span>${name}</span></button>`).join('')}</div>`;
  };
  const openPick = el => { from = el; drawPick(); pick.hidden = false; pick.querySelector('.mp-g .on')?.focus({ preventScroll: true }); };
  const closePick = back => { if (pick.hidden) return; pick.hidden = true; if (back) (from?.isConnected ? from : document.querySelector('#moodbtn'))?.focus?.({ preventScroll: true }); };
  const label = () => { const b = document.querySelector('#moodbtn'); if (b) { b.innerHTML = btn(); b.setAttribute('aria-label', asked() ? `Mood: ${OF[id()][1]}. Change it` : 'What’s your mood today?'); } };
  const wear = () => { const m = id(); if (m === 'dial') delete doc.dataset.mood; else doc.dataset.mood = m; font(m); label(); };
  A.setMood = m => { if (!OF[m]) return; A.setSetting('mood', m); A.setSetting('moodDay', A.today()); wear(); if (A.view === 'home') { A.render.home(); scrollTo(0, 0); } mount(true); };
  pick.addEventListener('click', e => {
    const p = e.target.closest('[data-pick]'), t = e.target.closest('[data-th]');
    if (p) { A.setMood(p.dataset.pick); closePick(true); } else if (t) { A.setTheme(t.dataset.th); drawPick(); pick.querySelector(`[data-th=${t.dataset.th}]`).focus(); }
  });
  document.addEventListener('pointerdown', e => { if (!e.composedPath().some(x => x === pick || x.dataset?.moodbtn != null)) closePick(); });
  document.addEventListener('keydown', e => {
    if (pick.hidden) return; if (e.key === 'Escape') { e.preventDefault(); return closePick(true); }
    const L = [...pick.querySelectorAll('[data-pick]')], i = L.indexOf(document.activeElement), d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -5, ArrowDown: 5 }[e.key]; if (i >= 0 && d) { e.preventDefault(); L[i + d]?.focus(); }
  });
  document.querySelector('#moodbtn')?.addEventListener('click', e => pick.hidden ? openPick(e.currentTarget) : closePick(true));

  /* ---------- keeping it in step with the site ---------- */
  A.moods = {
    list: LIST, id, sync() { wear(); closePick(); mount(); },
    tick() { if (!live || document.hidden) return; if (sign() !== key) return mount(true); const k = live.cur(); if (k !== live.k || !live.tick) { live.k = k; live.draw(); } else live.tick(); }
  };
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { size(); if (host?.isConnected) live?.draw(); }, 80); });
  addEventListener('scroll', () => doc.toggleAttribute('data-past', scrollY > innerHeight * .8), { passive: true });
  const route = A.route; A.route = () => { route(); A.moods.sync(); };
  wear();
})();
