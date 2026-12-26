/* Spanish speaking room: conversation questions and role plays, read aloud, recorded, transcribed by the browser and checked for tenses, connectives and opinions. No AI and no server. */
(() => {
  const { $, $$, esc } = A, st = A.state, SP = window.SPEAK;

  /* ---------- word-based analysis ---------- */
  const tok = s => (s || '').toLowerCase().split(/[^a-záéíóúüñ]+/).filter(Boolean);
  const PRET = ['fui', 'fue', 'fuimos', 'fueron', 'fuiste', 'hice', 'hizo', 'hicimos', 'hicieron', 'tuve', 'tuvo', 'tuvimos', 'estuve', 'estuvo', 'estuvimos', 'pude', 'pudo', 'puse', 'dije', 'dijo', 'vi', 'vio', 'vimos', 'di', 'dio', 'vine', 'vino', 'quise', 'supe', 'traje', 'conduje', 'leí', 'leyó', 'oí'];
  const IMPF_IRR = ['era', 'eras', 'éramos', 'eran', 'iba', 'ibas', 'íbamos', 'iban', 'veía', 'veían', 'había'];
  const NOT_IMPF = new Set(['día', 'tía', 'mía', 'tuya', 'todavía', 'policía', 'alegría', 'compañía', 'energía', 'cafetería', 'librería', 'panadería', 'frutería', 'geografía', 'biología', 'tecnología', 'economía', 'fotografía', 'filosofía', 'psicología', 'química', 'lluvia', 'sandía', 'mayoría', 'categoría', 'batería', 'guía', 'vía', 'cría', 'envía', 'sonría', 'ría', 'tranvía', 'cortesía', 'melodía', 'ortografía', 'farmacia', 'peluquería', 'zapatería', 'carnicería', 'pastelería', 'heladería', 'joyería', 'galería', 'lotería', 'poesía', 'alcaldía', 'avería', 'garantía', 'travesía', 'valentía', 'simpatía', 'tontería', 'fantasía']);
  const NOT_PRET_ARIR = new Set(['así', 'aquí', 'allí', 'ahí', 'sí', 'mí', 'tí', 'ti', 'mi', 'esquí', 'rubí', 'maní', 'jabalí', 'colibrí', 'aí', 'país', 'maíz', 'raíz']);
  const NOT_FUT = new Set(['será', 'jamás', 'además', 'detrás', 'atrás', 'quizás', 'más', 'demás', 'compás', 'está', 'estás', 'mamá', 'papá', 'sofá', 'allá', 'acá', 'ya', 'quedará', 'cuál']);
  const PRES = ['soy', 'eres', 'es', 'somos', 'son', 'estoy', 'estamos', 'tengo', 'tiene', 'tenemos', 'hay', 'vivo', 'vive', 'vivimos', 'hago', 'hace', 'juego', 'juega', 'estudio', 'como', 'bebo', 'salgo', 'leo', 'escucho', 'trabajo', 'prefiero', 'quiero', 'puedo', 'suelo', 'voy', 'gusta', 'gustan', 'encanta', 'llevo', 'ayudo', 'paso', 'veo', 'creo', 'pienso', 'necesito', 'practico', 'monto', 'nado', 'toco', 'celebramos', 'comemos', 'vamos', 'levanto', 'ducho', 'visto', 'desayuno', 'ceno', 'llego', 'empiezo', 'termino'];
  const SUBJ = ['ojalá', 'cuando sea', 'cuando tenga', 'cuando termine', 'cuando acabe', 'para que', 'espero que', 'quiero que', 'es importante que', 'es necesario que', 'aunque sea', 'si tuviera', 'si pudiera', 'si fuera', 'si tuviese', 'si fuese', 'antes de que', 'no creo que', 'dudo que', 'me alegra que', 'es posible que'];
  A.analyseSpanish = text => {
    const lo = ' ' + (text || '').toLowerCase().replace(/\s+/g, ' ') + ' ', w = tok(text), found = {};
    const add = (k, ex) => { (found[k] = found[k] || new Set()).add(ex); };
    w.forEach((x, i) => {
      const nx = w[i + 1] || '';
      if (/(ría|rías|ríamos|rían)$/.test(x) && x.length > 4 && !NOT_IMPF.has(x)) add('conditional', x);
      else if (/^(gustaría|podría|debería|querría|haría|tendría|sería|iría)$/.test(x)) add('conditional', x);
      else if (/(aba|abas|ábamos|aban)$/.test(x) && x.length > 4) add('imperfect', x);
      else if (IMPF_IRR.includes(x) && !(x === 'había' && /(ado|ido|to|cho)$/.test(nx))) add('imperfect', x);
      else if (/[^r](ía|ías|íamos|ían)$/.test(x) && x.length > 4 && !NOT_IMPF.has(x)) add('imperfect', x);
      if (/(ré|rás|rá|remos|rán)$/.test(x) && x.length > 4 && !NOT_FUT.has(x)) add('future', x);
      if (/^(voy|vas|va|vamos|van)$/.test(x) && nx === 'a' && /(ar|er|ir)$/.test(w[i + 2] || '')) add('future', x + ' a ' + w[i + 2]);
      if (PRET.includes(x) || (/(é|ó|í|aste|iste|aron|ieron)$/.test(x) && x.length > 3 && !NOT_PRET_ARIR.has(x) && !/(ré|rá|ría)$/.test(x) && !/^(qué|café|bebé|josé|también|después|está|estó|esté|sé|dé|fé|ató|rió|pié)$/.test(x))) add('preterite', x);
      if (/^(he|has|ha|hemos|han)$/.test(x) && /(ado|ido|to|cho|sto)$/.test(nx)) add('perfect', x + ' ' + nx);
      if (/^(estoy|estás|está|estamos|están)$/.test(x) && /(ando|iendo|yendo)$/.test(nx)) add('present continuous', x + ' ' + nx);
      if (PRES.includes(x) && !(x === 'voy' && nx === 'a')) add('present', x);
    });
    SUBJ.forEach(p => { if (lo.includes(' ' + p + ' ')) add('subjunctive', p); });
    const ORDER = ['present', 'present continuous', 'preterite', 'imperfect', 'perfect', 'future', 'conditional', 'subjunctive'];
    const tenses = ORDER.filter(k => found[k]);
    const conn = SP.connectives.filter(c => lo.includes(' ' + c + ' ') || lo.includes(' ' + c + ','));
    const ops = SP.opinions.filter(c => lo.includes(' ' + c + ' ') || lo.includes(' ' + c + ','));
    return { tenses, ex: Object.fromEntries(tenses.map(k => [k, [...found[k]].slice(0, 3)])), conn, ops, words: w.length };
  };

  /* ---------- state ---------- */
  const sp = { mode: 'conv', area: 'A', qi: 0, rp: 0, prep: 60, phase: 'idle', text: '', rec: null, chunks: [], audioUrl: null, sr: null, t0: 0, timer: null };
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const canRec = !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
  const curQ = () => sp.mode === 'conv' ? SP.areas.find(a => a.id === sp.area).qs[sp.qi] : null;
  const stopAll = () => {
    clearInterval(sp.timer); sp.timer = null;
    try { sp.sr?.stop(); } catch {} sp.sr = null;
    try { if (sp.rec?.state === 'recording') sp.rec.stop(); } catch {}
    try { speechSynthesis.cancel(); } catch {}
  };
  A.leaveSpeak = stopAll;

  A.render.speak = () => {
    const logs = Object.entries(st.speaking).map(([id, l]) => ({ id, ...l })).sort((a, b) => b.at - a.at);
    const area = SP.areas.find(a => a.id === sp.area), q = curQ(), rp = SP.roleplays[sp.rp];
    const done = new Set(logs.map(l => l.q));
    const conv = sp.mode === 'conv', live = sp.phase === 'prep' || sp.phase === 'speak';
    $('#speak-root').innerHTML = `<div class="phead"><div><h1>Spanish speaking</h1>
      <p class="sub">Practise Paper 3 out loud. The site reads each question in Spanish, times your prep, records you and checks which tenses, connectives and opinions you used. ${SR ? '' : 'Live transcripts need Chrome or Edge; in this browser you can type what you said instead.'}</p></div>
      <div class="seg" id="sp-mode"><button data-m="conv" class="${conv ? 'on' : ''}" aria-pressed="${conv}">Conversation</button><button data-m="rp" class="${conv ? '' : 'on'}" aria-pressed="${!conv}">Role play</button></div></div>
      <div class="sp-g"><div class="sp-m">
        ${conv ? `<p class="sp-n">Question ${sp.qi + 1} of ${area.qs.length}, aim to use the <b>${esc(q[1])}</b>${done.has(q[0]) ? ', done before' : ''}</p>
          <div class="qtext" id="sp-q" lang="es">${esc(q[0])}</div>`
        : `<p class="sp-n">Say one sentence for each task. Task 4 usually needs a past tense.</p><ol class="rptasks">${rp.tasks.map(t => `<li>${esc(t)}</li>`).join('')}</ol>`}
        <div class="row">
          ${sp.phase === 'idle' || sp.phase === 'done' ? `<button class="primary" id="sp-go">${conv && sp.prep ? 'Start thinking time' : 'Start speaking'}</button>` : ''}
          ${sp.phase === 'prep' ? '<button class="primary" id="sp-now">Speak now</button>' : ''}
          ${sp.phase === 'speak' ? '<button class="red" id="sp-stop">Stop</button>' : ''}
          ${conv ? '<button class="ghost" id="sp-say">Read it to me</button><button class="ghost" id="sp-next">Next question</button><button class="ghost" id="sp-rand">Random</button>' : ''}
        </div>
        <p class="sp-p" id="sp-phase">${sp.phase === 'prep' ? 'Plan a tense, an opinion and a reason.' : sp.phase === 'speak' ? (canRec ? 'Recording…' : 'Speak now.') + (SR ? ' Live transcript below.' : '') : ''}</p>
      </div><div class="sp-s">
        <div class="wsub sp-d ${live ? 'live' : ''}"><svg viewBox="-100 -100 200 200" id="sp-ring" aria-hidden="true"></svg><p><span class="bigtime" id="sp-time"></span><small>${sp.phase === 'speak' ? 'speaking' : conv && sp.prep ? 'to think' : 'to speak'}</small></p></div>
        <div class="sp-o">${conv ? `<label for="sp-area">Topic area</label><select id="sp-area">${SP.areas.map(a => `<option value="${a.id}" ${a.id === sp.area ? 'selected' : ''}>${a.id}: ${esc(a.name)}</option>`).join('')}</select>
          <label for="sp-prep">Thinking time</label><select id="sp-prep">${[0, 30, 60, 120].map(s => `<option value="${s}" ${s === sp.prep ? 'selected' : ''}>${s ? s + ' seconds' : 'None'}</option>`).join('')}</select>`
        : `<label for="sp-rp">Situation</label><select id="sp-rp">${SP.roleplays.map((r, i) => `<option value="${i}" ${i === sp.rp ? 'selected' : ''}>${esc(r.t)}</option>`).join('')}</select><p class="note">You have 15 minutes’ preparation in the real exam.</p>`}</div>
      </div></div>
      <div class="sp-w"><label for="sp-text">${SR ? 'What you said (fix the transcript if it misheard you)' : 'Type what you said'}</label>
        <textarea id="sp-text" lang="es" spellcheck="false">${esc(sp.text)}</textarea>
        ${sp.audioUrl ? `<audio controls src="${sp.audioUrl}"></audio><p class="note">Recordings stay on this page only and are not saved.</p>` : ''}
        <div class="row"><button id="sp-check">Check my answer</button></div>
        <div id="sp-result" aria-live="polite"></div></div>
      <div class="sp-low"><section><h2>What examiners reward</h2>
        <ul class="tips"><li>Answer the question, then develop it: a reason, an example, a time phrase.</li><li>Use at least three tenses across a conversation: past, present and future. A conditional or subjunctive lifts you further.</li><li>Give opinions with reasons: <i lang="es">creo que… porque…</i></li><li>Link ideas: <i lang="es">además, sin embargo, por eso, aunque</i>.</li><li>Ask a question back in the role play when the task says so.</li></ul></section>
        <section><h2>Your practice</h2>${logs.length ? `<p class="sub">${logs.length} ${logs.length === 1 ? 'answer' : 'answers'}, ${(n => n + (n === 1 ? ' tense' : ' tenses'))(new Set(logs.flatMap(l => l.tenses || [])).size)} used overall, average self-rating ${(logs.reduce((a, l) => a + (l.self || 0), 0) / logs.length).toFixed(1)}/5</p>` + logs.slice(0, 12).map(l => `<details class="essayrow"><summary><span>${esc(A.fmtDate(A.ymd(new Date(l.at))))}</span><b lang="es">${esc(l.q)}</b><span>${l.self || '–'}/5</span></summary><div class="ans" lang="es">${esc(l.text || '(nothing typed)')}</div><p class="sub">Tenses: ${esc((l.tenses || []).join(', ') || 'none')}</p><div class="row"><button class="small" data-delsp="${esc(l.id)}">Delete</button></div></details>`).join('') : '<p class="sub">No answers logged yet.</p>'}</section></div>`;
    tickSpeak();
  };
  /* the small dial counts the thinking time down, then the two minutes you have to speak */
  const turn = (all, gone) => { const r = $('#sp-ring'); if (r) r.innerHTML = A.dial.ticks(60, 5) + A.dial.ring([{ m: all }], gone); };
  const tickSpeak = () => {
    const el = $('#sp-time'); if (!el) return;
    if (!sp.timer || (sp.phase !== 'prep' && sp.phase !== 'speak')) { const p = sp.mode === 'conv' && sp.prep || 120; el.textContent = A.mmss(p); turn(p, 0); return; }
    const s = (Date.now() - sp.t0) / 1000;
    if (sp.phase === 'prep') { const r = sp.prep - s; el.textContent = A.mmss(Math.max(0, r)); turn(sp.prep, s); if (r <= 0) startSpeaking(); }
    else { el.textContent = A.mmss(s); el.classList.toggle('over', s > 120); turn(120, s); }
  };
  const startPrep = () => { sp.phase = 'prep'; sp.t0 = Date.now(); clearInterval(sp.timer); sp.timer = setInterval(tickSpeak, 250); A.render.speak(); };
  const startSpeaking = async () => {
    clearInterval(sp.timer); sp.phase = 'speak'; sp.t0 = Date.now(); sp.chunks = [];
    if (sp.audioUrl) { URL.revokeObjectURL(sp.audioUrl); sp.audioUrl = null; }
    const base = sp.text ? sp.text.trim() + ' ' : '';
    if (canRec) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        sp.rec = new MediaRecorder(stream);
        sp.rec.ondataavailable = e => e.data.size && sp.chunks.push(e.data);
        sp.rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); if (sp.chunks.length) { sp.audioUrl = URL.createObjectURL(new Blob(sp.chunks, { type: sp.rec.mimeType || 'audio/webm' })); if (A.view === 'speak') A.render.speak(); } };
        sp.rec.start();
      } catch { A.toast('Microphone not allowed, so nothing is recorded. You can still type your answer.'); }
    }
    if (SR) {
      try {
        const r = sp.sr = new SR(); r.lang = 'es-ES'; r.continuous = true; r.interimResults = true;
        let finals = '';
        r.onresult = e => { let interim = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; e.results[i].isFinal ? finals += t + ' ' : interim += t; } sp.text = (base + finals + interim).trim(); const ta = $('#sp-text'); if (ta) ta.value = sp.text; };
        r.onend = () => { if (sp.phase === 'speak' && sp.sr === r) { try { r.start(); } catch {} } };
        r.onerror = e => { if (e.error === 'not-allowed') { A.toast('The browser blocked speech recognition. Type what you said instead.'); sp.sr = null; } };
        r.start();
      } catch {}
    }
    sp.timer = setInterval(tickSpeak, 250);
    A.render.speak();
  };
  const stopSpeaking = () => { sp.phase = 'done'; const r = sp.sr; sp.sr = null; try { r?.stop(); } catch {} clearInterval(sp.timer); sp.timer = null; try { if (sp.rec?.state === 'recording') sp.rec.stop(); } catch {} A.render.speak(); };
  const resetQ = () => { stopAll(); sp.phase = 'idle'; sp.text = ''; if (sp.audioUrl) { URL.revokeObjectURL(sp.audioUrl); sp.audioUrl = null; } };

  const check = () => {
    sp.text = $('#sp-text').value; const r = A.analyseSpanish(sp.text), q = curQ();
    const want = q?.[1], LBL = { present: 'present', preterite: 'preterite (past)', imperfect: 'imperfect (past description)', future: 'future', conditional: 'conditional', perfect: 'perfect', subjunctive: 'subjunctive', 'present continuous': 'present continuous' };
    const hit = want && want !== 'opinion' ? r.tenses.includes(want) : want === 'opinion' ? r.ops.length > 0 : null;
    const tips = [];
    if (r.words < 25) tips.push('Say more: aim for 4 to 6 sentences per answer.');
    if (hit === false) tips.push(want === 'opinion' ? 'The question asks for an opinion: try “creo que… porque…”.' : `The question invites the ${LBL[want]}. Try to use it.`);
    if (r.tenses.length < 2) tips.push('Add a second time frame, past or future, to show range.');
    if (!r.conn.length) tips.push('Link ideas with a connective such as “además” or “sin embargo”.');
    if (!r.ops.length) tips.push('Give an opinion with a reason.');
    $('#sp-result').innerHTML = `<div class="ans" style="margin-top:14px"><b>${r.words} words</b>
Tenses: ${r.tenses.length ? r.tenses.map(t => `${LBL[t]} (${r.ex[t].join(', ')})`).join('; ') : 'none spotted'}
Connectives: ${r.conn.join(', ') || 'none'}
Opinions: ${r.ops.join(', ') || 'none'}</div>
      ${tips.length ? `<ul class="tips">${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="sub">Good range. Keep going.</p>'}
      <p class="note">This checks words and endings, not grammar, so it can miss or misread a verb. Use it as a prompt, not a mark.</p>
      <label>How did it go?</label><div class="seg" id="sp-self">${[1, 2, 3, 4, 5].map(n => `<button data-self="${n}">${n}</button>`).join('')}</div>`;
    $('#sp-self').onclick = e => {
      const b = e.target.closest('[data-self]'); if (!b) return;
      A.put('speaking', A.uid(), { mode: sp.mode, q: sp.mode === 'conv' ? q[0] : 'Role play: ' + SP.roleplays[sp.rp].t, area: sp.mode === 'conv' ? sp.area : '', text: sp.text.slice(0, 3000), tenses: r.tenses, conn: r.conn.length, ops: r.ops.length, words: r.words, self: +b.dataset.self, at: Date.now() });
      A.markActive(); A.toast('Logged'); resetQ();
      if (sp.mode === 'conv') sp.qi = (sp.qi + 1) % SP.areas.find(a => a.id === sp.area).qs.length;
      A.render.speak();
    };
  };

  const root = $('#speak-root');
  root.addEventListener('click', e => {
    const m = e.target.closest('#sp-mode [data-m]'); if (m) { resetQ(); sp.mode = m.dataset.m; A.render.speak(); return; }
    const id = e.target.id;
    if (id === 'sp-say') { if (!A.speak(curQ()[0])) A.toast('This browser can’t read aloud.'); }
    if (id === 'sp-go') { sp.text = $('#sp-text').value; sp.mode === 'conv' && sp.prep ? startPrep() : startSpeaking(); if (sp.mode === 'conv' && A.setting('autoRead', 1) == 1) A.speak(curQ()[0]); }
    if (id === 'sp-now') startSpeaking();
    if (id === 'sp-stop') stopSpeaking();
    if (id === 'sp-next') { resetQ(); sp.qi = (sp.qi + 1) % SP.areas.find(a => a.id === sp.area).qs.length; A.render.speak(); }
    if (id === 'sp-rand') { resetQ(); const a = SP.areas[Math.floor(Math.random() * SP.areas.length)]; sp.area = a.id; sp.qi = Math.floor(Math.random() * a.qs.length); A.render.speak(); }
    if (id === 'sp-check') check();
    const d = e.target.closest('[data-delsp]'); if (d) { A.del('speaking', d.dataset.delsp); A.render.speak(); }
  });
  root.addEventListener('change', e => {
    if (e.target.id === 'sp-area') { resetQ(); sp.area = e.target.value; sp.qi = 0; A.render.speak(); }
    if (e.target.id === 'sp-prep') { sp.prep = +e.target.value; if (sp.phase === 'idle' || sp.phase === 'done') { sp.text = $('#sp-text').value; A.render.speak(); $('#sp-prep').focus(); } }
    if (e.target.id === 'sp-rp') { resetQ(); sp.rp = +e.target.value; A.render.speak(); }
  });
  root.addEventListener('input', e => { if (e.target.id === 'sp-text') sp.text = e.target.value; });
  addEventListener('hashchange', () => { if (A.view !== 'speak' && (sp.phase === 'speak' || sp.phase === 'prep')) { stopAll(); sp.phase = 'done'; } });
})();
