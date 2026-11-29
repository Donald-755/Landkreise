/* Kreise Deutschlands – Lernanwendung */
'use strict';
(function () {
  const G = window.GEO;
  if (!G) return; // Hinweis erscheint über die Diagnose in index.html
  const K = G.kreise;
  K.forEach((k, i) => { k.i = i; k.city = k.t !== 'Landkreis'; });

  const LAENDER = {
    BW: 'Baden-Württemberg', BY: 'Bayern', BE: 'Berlin', BB: 'Brandenburg', HB: 'Bremen', HH: 'Hamburg',
    HE: 'Hessen', MV: 'Mecklenburg-Vorpommern', NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen',
    RP: 'Rheinland-Pfalz', SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt', SH: 'Schleswig-Holstein', TH: 'Thüringen'
  };
  // Regierungsbezirke (NUTS-2-Ebene). cur=true: heute bestehend
  const RB = {
    DE11: ['Stuttgart', 'BW', 1], DE12: ['Karlsruhe', 'BW', 1], DE13: ['Freiburg', 'BW', 1], DE14: ['Tübingen', 'BW', 1],
    DE21: ['Oberbayern', 'BY', 1], DE22: ['Niederbayern', 'BY', 1], DE23: ['Oberpfalz', 'BY', 1], DE24: ['Oberfranken', 'BY', 1],
    DE25: ['Mittelfranken', 'BY', 1], DE26: ['Unterfranken', 'BY', 1], DE27: ['Schwaben', 'BY', 1],
    DE71: ['Darmstadt', 'HE', 1], DE72: ['Gießen', 'HE', 1], DE73: ['Kassel', 'HE', 1],
    DEA1: ['Düsseldorf', 'NW', 1], DEA2: ['Köln', 'NW', 1], DEA3: ['Münster', 'NW', 1], DEA4: ['Detmold', 'NW', 1], DEA5: ['Arnsberg', 'NW', 1],
    DE91: ['Braunschweig', 'NI', 0], DE92: ['Hannover', 'NI', 0], DE93: ['Lüneburg', 'NI', 0], DE94: ['Weser-Ems', 'NI', 0],
    DEB1: ['Koblenz', 'RP', 0], DEB2: ['Trier', 'RP', 0], DEB3: ['Rheinhessen-Pfalz', 'RP', 0],
    DED2: ['Dresden', 'SN', 0], DED4: ['Chemnitz', 'SN', 0], DED5: ['Leipzig', 'SN', 0]
  };
  const MODES = { click: 'Anklicken', type: 'Eintippen', mc: 'Auswahl', explore: 'Erkunden' };
  const FILTERS = { all: 'Alle', lk: 'Landkreise', ks: 'Kreisfreie Städte' };

  // ---------- Regionen ----------
  const REGIONS = [{ key: 'DE', label: 'Ganz Deutschland', group: '', test: () => true }];
  Object.keys(LAENDER).sort((a, b) => LAENDER[a].localeCompare(LAENDER[b], 'de'))
    .forEach(c => REGIONS.push({ key: 'L:' + c, label: LAENDER[c], group: 'Bundesländer', test: k => k.l === c }));
  ['BW', 'BY', 'HE', 'NW'].forEach(l => Object.keys(RB).filter(r => RB[r][1] === l && RB[r][2])
    .forEach(r => REGIONS.push({ key: 'R:' + r, label: 'RB ' + RB[r][0] + ' (' + l + ')', short: 'Regierungsbezirk ' + RB[r][0],
      group: 'Regierungsbezirke', test: k => k.r === r })));
  Object.keys(RB).filter(r => !RB[r][2])
    .forEach(r => REGIONS.push({ key: 'R:' + r, label: RB[r][0] + ' (' + RB[r][1] + ')', short: 'Region ' + RB[r][0] + ' (ehem. Bezirk)',
      group: 'Ehemalige Bezirke (statistische Regionen)', test: k => k.r === r }));
  const regionByKey = Object.fromEntries(REGIONS.map(r => [r.key, r]));
  const regionName = r => r.short || r.label;

  // ---------- Speicher ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('kreise.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('kreise.' + k, JSON.stringify(v)); } catch (e) { /* ignorieren */ } },
    del(k) { try { localStorage.removeItem('kreise.' + k); } catch (e) { /* ignorieren */ } }
  };
  const settings = Object.assign({ mode: 'click', region: 'DE', filter: 'all' }, store.get('settings', {}));
  if (!regionByKey[settings.region]) settings.region = 'DE';

  // ---------- Hilfen ----------
  const $ = s => document.querySelector(s);
  const SVGNS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => { const e = document.createElementNS(SVGNS, tag); for (const a in attrs) e.setAttribute(a, attrs[a]); return e; };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmtTime = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const typLabel = k => k.t === 'Landkreis' ? (/^(Region|Städteregion|Regionalverband)/.test(k.n) ? 'Landkreis (Kommunalverband)' : 'Landkreis') : (k.t === 'Stadtkreis' ? 'Stadtkreis (kreisfreie Stadt)' : 'Kreisfreie Stadt');
  const displayName = k => k.n;
  const filterTest = f => f === 'lk' ? (k => !k.city) : f === 'ks' ? (k => k.city) : (() => true);
  const poolFor = (region, filter) => K.filter(k => regionByKey[region].test(k) && filterTest(filter)(k)).map(k => k.i);
  const bboxOf = idx => { const b = [1e9, 1e9, -1e9, -1e9]; idx.forEach(i => { const q = K[i].b; b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[2]); b[3] = Math.max(b[3], q[3]); }); return b; };

  // Normalisierung für Eingaben
  const norm = s => s.toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\bsankt\b/g, 'st').replace(/[^a-z0-9]/g, '');
  const expand = s => s.replace(/\ba\. ?d\. /g, 'an der ').replace(/\bi\. ?d\. /g, 'in der ')
    .replace(/\ba\. /g, 'am ').replace(/\bi\. /g, 'im ').replace(/\bOPf\.?/g, 'Oberpfalz');
  const aliasCount = {};
  K.forEach(k => {
    const base = k.n.replace(/^(Landkreis|Region|Städteregion|Regionalverband|Kreis) /, '');
    const set = new Set([norm(k.n), norm(expand(k.n)), norm(base), norm(expand(base)),
      norm(base.replace(/\s*\(.*?\)/g, '')), norm('Landkreis ' + base), norm('Kreis ' + base), norm('LK ' + base)]);
    if (k.city) { set.add(norm('Stadt ' + base)); set.add(norm(base + ' Stadt')); }
    k.alias = [...set];
    k.alias.forEach(a => { aliasCount[a] = (aliasCount[a] || 0) + 1; });
  });
  const matches = (k, input) => {
    const n = norm(input); if (!n) return false;
    if (n === norm(k.n)) return true;
    return k.alias.includes(n) && aliasCount[n] === 1;
  };

  // ---------- Karte (Spiel) ----------
  const svg = $('#map'), gK = $('#g-kreise'), gLabels = $('#g-labels'), gMarks = $('#g-marks');
  const paths = K.map(k => { const p = el('path', { d: k.d, class: 'k', 'data-i': k.i }); gK.appendChild(p); return p; });
  $('#p-rb').setAttribute('d', G.lines.rb);
  $('#p-land').setAttribute('d', G.lines.land);
  $('#p-outline').setAttribute('d', G.lines.outline);

  const vb = { x: 0, y: 0, w: G.w, h: G.h };
  let fitBox = [0, 0, G.w, G.h];
  const wrap = $('#mapwrap');
  const size = () => { const r = svg.getBoundingClientRect(); return { w: r.width || 1, h: r.height || 1, l: r.left, t: r.top }; };
  const scale = () => size().w / vb.w; // Bildschirmpixel pro Karteneinheit
  function applyVB() {
    svg.setAttribute('viewBox', vb.x + ' ' + vb.y + ' ' + vb.w + ' ' + vb.h);
    const s = scale();
    gMarks.querySelectorAll('circle').forEach(c => {
      const ks = +c.dataset.ks * s; // Größe des Kreises in Bildschirmpixeln
      c.setAttribute('r', Math.max(18, ks * 0.7) / s);
      c.style.display = ks > 36 && !c.classList.contains('failmark') ? 'none' : '';
    });
    if (labelsOn) { // Beschriftung: nur wenn Platz, ohne Überlappung (größere Kreise zuerst)
      const placed = [];
      gLabels.querySelectorAll('text').forEach(t => {
        t.setAttribute('font-size', 11 / s); t.setAttribute('stroke-width', 3 / s);
        const w = t.textContent.length * 6.3, x = +t.getAttribute('x') * s, y = +t.getAttribute('y') * s;
        const box = [x - w / 2, y - 7, x + w / 2, y + 7];
        const ok = +t.dataset.w * s > w * 0.75 && !placed.some(q => q[0] < box[2] && box[0] < q[2] && q[1] < box[3] && box[1] < q[3]);
        if (ok) placed.push(box);
        t.style.display = ok ? '' : 'none';
      });
    }
  }
  function fit(b) { // Ausschnitt so wählen, dass b vollständig sichtbar ist (rechts Platz für Zoom-Knöpfe)
    const sz = size(), PL = 10, PR = 60, PT = 10, PB = 10;
    const bw = Math.max(b[2] - b[0], 20), bh = Math.max(b[3] - b[1], 20);
    const s = Math.min((sz.w - PL - PR) / bw, (sz.h - PT - PB) / bh);
    const w = sz.w / s, h = sz.h / s;
    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    // Mittelpunkt von b auf die Mitte des freien Bereichs legen
    const mx = (PL + (sz.w - PR)) / 2, my = (PT + (sz.h - PB)) / 2;
    Object.assign(vb, { x: cx - mx / s, y: cy - my / s, w, h });
    applyVB();
  }
  const maxW = () => Math.max(G.w, G.h * size().w / size().h) * 1.4;
  function zoomAt(f, sx, sy) { // f>1 vergrößern; sx,sy Bildschirmposition relativ zum SVG
    const sz = size(); if (sx == null) { sx = sz.w / 2; sy = sz.h / 2; }
    const px = vb.x + sx / sz.w * vb.w, py = vb.y + sy / sz.h * vb.h;
    const w = Math.min(maxW(), Math.max(25, vb.w / f)), h = w * sz.h / sz.w;
    Object.assign(vb, { x: px - sx / sz.w * w, y: py - sy / sz.h * h, w, h });
    applyVB();
  }
  $('#z-in').onclick = () => { userMoved = true; zoomAt(1.6); };
  $('#z-out').onclick = () => { userMoved = true; zoomAt(1 / 1.6); };
  $('#z-fit').onclick = () => { userMoved = false; fit(fitBox); };
  svg.addEventListener('wheel', e => { e.preventDefault(); userMoved = true; const sz = size(); zoomAt(Math.exp(-e.deltaY * 0.0022), e.clientX - sz.l, e.clientY - sz.t); }, { passive: false });

  // Gesten: Ziehen, Zwei-Finger-Zoom, Tippen
  const ptrs = new Map(); let gest = null, tapCandidate = null;
  function startGesture() {
    const sz = size(), pts = [...ptrs.values()];
    const mx = pts.reduce((s, p) => s + p.x, 0) / pts.length - sz.l, my = pts.reduce((s, p) => s + p.y, 0) / pts.length - sz.t;
    const d = pts.length > 1 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0;
    gest = { vb: Object.assign({}, vb), ax: vb.x + mx / sz.w * vb.w, ay: vb.y + my / sz.h * vb.h, d };
  }
  svg.addEventListener('pointerdown', e => {
    svg.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    tapCandidate = ptrs.size === 1 ? { x: e.clientX, y: e.clientY, t: Date.now() } : null;
    startGesture();
  });
  svg.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (tapCandidate && Math.hypot(e.clientX - tapCandidate.x, e.clientY - tapCandidate.y) < 8) return;
    tapCandidate = null; userMoved = true;
    const sz = size(), pts = [...ptrs.values()];
    const mx = pts.reduce((s, p) => s + p.x, 0) / pts.length - sz.l, my = pts.reduce((s, p) => s + p.y, 0) / pts.length - sz.t;
    let w = gest.vb.w;
    if (pts.length > 1 && gest.d > 0) w = gest.vb.w * gest.d / Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    w = Math.min(maxW(), Math.max(25, w)); const h = w * sz.h / sz.w;
    Object.assign(vb, { x: gest.ax - mx / sz.w * w, y: gest.ay - my / sz.h * h, w, h });
    applyVB();
  });
  const endPtr = e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (e.type === 'pointerup' && tapCandidate && ptrs.size === 0 && Date.now() - tapCandidate.t < 700) {
      const t = document.elementFromPoint(e.clientX, e.clientY);
      if (t && t.dataset && t.dataset.i != null) onTap(+t.dataset.i);
    }
    tapCandidate = null;
    if (ptrs.size) startGesture();
  };
  svg.addEventListener('pointerup', endPtr);
  svg.addEventListener('pointercancel', endPtr);
  // iOS: Seiten-Zoom per Geste verhindern
  document.addEventListener('gesturestart', e => e.preventDefault());
  let userMoved = false, lastSz = null;
  new ResizeObserver(() => {
    const sz = size(); if (!game || sz.w < 2 || sz.h < 2) return;
    if (lastSz && Math.abs(lastSz.w - sz.w) < 1 && Math.abs(lastSz.h - sz.h) < 1) return;
    lastSz = sz;
    if (!userMoved) return fit(fitBox);
    const cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2; vb.h = vb.w * sz.h / sz.w; vb.x = cx - vb.w / 2; vb.y = cy - vb.h / 2; applyVB();
  }).observe(svg);

  // Markierungen
  function mark(i, cls) {
    const k = K[i], c = el('circle', { cx: k.c[0], cy: k.c[1], class: cls || 'pulse' });
    c.dataset.ks = Math.max(k.b[2] - k.b[0], k.b[3] - k.b[1]);
    gMarks.appendChild(c); applyVB();
  }
  const clearMarks = () => { gMarks.textContent = ''; };
  // Ziel sichtbar machen, falls außerhalb des Ausschnitts
  function ensureVisible(i) {
    const b = K[i].b;
    if (b[2] - b[0] > vb.w || b[3] - b[1] > vb.h) return fit(fitBox);
    let dx = 0, dy = 0;
    if (b[0] < vb.x) dx = b[0] - vb.x - vb.w * 0.05; else if (b[2] > vb.x + vb.w) dx = b[2] - vb.x - vb.w + vb.w * 0.05;
    if (b[1] < vb.y) dy = b[1] - vb.y - vb.h * 0.05; else if (b[3] > vb.y + vb.h) dy = b[3] - vb.y - vb.h + vb.h * 0.05;
    if (dx || dy) { vb.x += dx; vb.y += dy; applyVB(); }
  }
  // Beschriftung
  let labelsOn = false;
  function setLabels(on, pool) {
    labelsOn = on; gLabels.textContent = '';
    if (!on) return;
    pool.slice().sort((a, b) => (K[b].b[2] - K[b].b[0]) * (K[b].b[3] - K[b].b[1]) - (K[a].b[2] - K[a].b[0]) * (K[a].b[3] - K[a].b[1])).forEach(i => { const k = K[i], t = el('text', { x: k.c[0], y: k.c[1] }); t.textContent = k.n.replace(/^Landkreis /, 'Lkr. '); t.dataset.w = (k.b[2] - k.b[0]) * 1.1; gLabels.appendChild(t); });
    applyVB();
  }

  // Toast
  let toastT;
  function toast(msg, cls) {
    const t = $('#toast'); t.textContent = msg; t.className = 'toast show ' + (cls || '');
    clearTimeout(toastT); toastT = setTimeout(() => { t.className = 'toast'; }, 1600);
  }

  // ---------- Spiel ----------
  let game = null, timerI = null;
  function showScreen(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id)); }

  function startGame(poolOverride) {
    const { mode, region, filter } = settings;
    const full = poolFor(region, filter);
    const pool = poolOverride || full;
    game = {
      mode, region, filter, pool, full, order: shuffle(pool.slice()), pos: 0, tries: 0, status: {},
      first: 0, wrong: 0, t0: Date.now(), done: false, locked: false, retry: !!poolOverride
    };
    showScreen('screen-game');
    const inPool = new Set(full);
    const regionSet = new Set(poolFor(region, 'all'));
    paths.forEach((p, i) => { p.setAttribute('class', 'k' + (inPool.has(i) ? '' : ' off')); });
    // Kreise außerhalb der Region nach hinten, damit Ränder sauber bleiben
    clearMarks(); setLabels(false);
    $('#gamebar-title').textContent = MODES[mode] + ' · ' + regionByKey[region].label + (filter !== 'all' ? ' · ' + FILTERS[filter] : '');
    ['type', 'mc', 'explore'].forEach(m => { $('#panel-' + m).hidden = m !== mode; });
    $('#prompt').hidden = mode === 'explore';
    document.querySelector('.progressbar').hidden = mode === 'explore';
    $('#timer').hidden = mode === 'explore';
    if (mode === 'explore') { $('#info').innerHTML = '<p class="muted">Tippen Sie auf einen Kreis, um Details anzuzeigen.</p>'; $('#labels-toggle').checked = false; }
    requestAnimationFrame(() => {
      fitBox = bboxOf(full.length ? full : [...regionSet]);
      userMoved = false; lastSz = size(); fit(fitBox);
      if (mode !== 'explore') next(true);
    });
    clearInterval(timerI);
    if (mode !== 'explore') timerI = setInterval(() => { if (game && !game.done) $('#timer').textContent = fmtTime(Date.now() - game.t0); }, 250);
    $('#timer').textContent = '0:00';
  }

  function updateStats() {
    const n = game.order.length, answered = game.pos;
    $('#progress').textContent = Math.min(answered + (game.done ? 0 : 1), n) + ' / ' + n;
    $('#score').textContent = answered ? Math.round(game.first / answered * 100) + ' %' : '– %';
    $('#progressfill').style.width = (answered / n * 100) + '%';
  }

  function next(first) {
    if (!first) game.pos++;
    game.tries = 0; game.locked = false; clearMarks();
    paths.forEach(p => p.classList.remove('hl', 'blink', 'wrong'));
    updateStats();
    if (game.pos >= game.order.length) return finish();
    const k = K[game.order[game.pos]];
    if (game.mode === 'click') {
      $('#prompt-label').textContent = 'Tippen Sie auf:';
      $('#prompt-name').innerHTML = esc(k.n) + (k.city && !/Berlin|Hamburg/.test(k.n) ? ' <small>(Stadt)</small>' : '');
    } else {
      $('#prompt-label').textContent = game.mode === 'type' ? 'Wie heißt der markierte Kreis?' : 'Welcher Kreis ist markiert?';
      $('#prompt-name').textContent = '';
      paths[k.i].classList.add('hl'); mark(k.i); ensureVisible(k.i);
      if (game.mode === 'type') { const inp = $('#type-input'); inp.value = ''; renderSuggest(''); }
      if (game.mode === 'mc') renderMC(k);
    }
  }
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function resolve(ok) { // aktuelles Ziel abschließen
    const i = game.order[game.pos];
    const cls = ok ? ['ok1', 'ok2', 'ok3'][Math.min(game.tries, 2)] : 'fail';
    game.status[i] = cls;
    if (ok && game.tries === 0) game.first++;
    const p = paths[i]; p.classList.remove('hl', 'blink'); p.classList.add(cls);
  }

  function onTap(i) {
    if (!game) return;
    const k = K[i];
    if (game.mode === 'explore') return explore(i);
    if (game.done || game.locked || game.mode !== 'click') return;
    if (paths[i].classList.contains('off') || game.status[i]) return;
    const target = game.order[game.pos];
    if (i === target) { resolve(true); toast('Richtig', 'good'); next(); return; }
    // nur Kreise der aktuellen Runde zählen als Fehlversuch
    if (!game.order.includes(i) && game.retry) { toast(k.n); return; }
    game.tries++; game.wrong++;
    const p = paths[i]; p.classList.remove('wrong'); void p.getBBox(); p.classList.add('wrong');
    setTimeout(() => p.classList.remove('wrong'), 900);
    if (game.tries >= 3) {
      game.locked = true; toast('Das war ' + k.n + '. Gesucht: ' + K[target].n, 'bad');
      paths[target].classList.add('blink'); mark(target, 'pulse failmark'); ensureVisible(target);
      setTimeout(() => { resolve(false); next(); }, 2200);
    } else toast('Das ist ' + k.n, 'bad');
  }

  // Eintippen
  const inp = $('#type-input');
  function renderSuggest(v) {
    const ul = $('#suggest'); ul.textContent = '';
    const n = norm(v); if (n.length < 2) return;
    game.full.map(i => K[i]).filter(k => !game.status[k.i] && k.alias.some(a => a.includes(n)))
      .sort((a, b) => (norm(a.n).startsWith(n) ? 0 : 1) - (norm(b.n).startsWith(n) ? 0 : 1) || a.n.localeCompare(b.n, 'de'))
      .slice(0, 5).forEach(k => {
        const li = document.createElement('li'), b = document.createElement('button');
        b.type = 'button'; b.textContent = k.n; b.onclick = () => { inp.value = k.n; submitType(); };
        li.appendChild(b); ul.appendChild(li);
      });
  }
  inp.addEventListener('input', () => renderSuggest(inp.value));
  $('#type-form').addEventListener('submit', e => { e.preventDefault(); submitType(); });
  function submitType() {
    if (!game || game.done || game.locked) return;
    const v = inp.value.trim(); if (!v) return;
    const k = K[game.order[game.pos]];
    if (matches(k, v)) { resolve(true); toast('Richtig: ' + k.n, 'good'); inp.value = ''; renderSuggest(''); next(); return; }
    game.tries++; game.wrong++;
    inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake');
    if (game.tries >= 3) failReveal(k); else { toast('Leider falsch – noch ' + (3 - game.tries) + ' Versuch' + (game.tries === 2 ? '' : 'e'), 'bad'); inp.select(); }
  }
  $('#giveup').onclick = () => { if (game && !game.locked && !game.done) { game.tries = 3; game.wrong++; failReveal(K[game.order[game.pos]]); } };
  function failReveal(k) {
    game.locked = true; toast('Richtig wäre: ' + k.n, 'bad');
    $('#prompt-name').textContent = k.n;
    clearMarks(); mark(k.i, 'pulse failmark');
    setTimeout(() => { resolve(false); inp.value = ''; renderSuggest(''); next(); }, 2200);
  }

  // Auswahl (Multiple Choice)
  function renderMC(k) {
    const d2 = j => (K[j].c[0] - k.c[0]) ** 2 + (K[j].c[1] - k.c[1]) ** 2;
    const ft = filterTest(game.filter);
    let cand = game.full.filter(j => j !== k.i).sort((a, b) => d2(a) - d2(b));
    if (cand.length < 3) cand = cand.concat(K.filter(x => x.i !== k.i && ft(x) && !cand.includes(x.i)).map(x => x.i).sort((a, b) => d2(a) - d2(b)));
    const near = cand.slice(0, 6); shuffle(near);
    const opts = shuffle([k.i].concat(near.slice(0, 3)));
    const box = $('#mc'); box.textContent = '';
    opts.forEach(j => {
      const b = document.createElement('button'); b.textContent = K[j].n;
      b.onclick = () => {
        if (game.locked || b.disabled) return;
        if (j === k.i) {
          b.classList.add('right'); game.locked = true; resolve(true);
          setTimeout(next, 550);
        } else {
          b.classList.add('wrongc'); b.disabled = true; game.tries++; game.wrong++;
          if (game.tries >= 3) { game.locked = true; [...box.children].forEach(x => { if (x.textContent === k.n) x.classList.add('right'); }); setTimeout(() => { resolve(false); next(); }, 1600); }
        }
      };
      box.appendChild(b);
    });
  }

  // Erkunden
  function explore(i) {
    const k = K[i];
    paths.forEach(p => p.classList.remove('sel'));
    paths[i].classList.add('sel');
    const rb = RB[k.r];
    $('#info').innerHTML = '<h3>' + esc(k.n) + '</h3><dl>' +
      '<dt>Art</dt><dd>' + typLabel(k) + '</dd>' +
      '<dt>Bundesland</dt><dd>' + LAENDER[k.l] + '</dd>' +
      (rb ? '<dt>' + (rb[2] ? 'Regierungsbezirk' : 'Region') + '</dt><dd>' + rb[0] + (rb[2] ? '' : ' (ehem. Bezirk)') + '</dd>' : '') +
      '</dl>';
  }
  $('#labels-toggle').addEventListener('change', e => setLabels(e.target.checked, game.full));

  // Ende
  function finish() {
    game.done = true; clearInterval(timerI);
    const ms = Date.now() - game.t0, n = game.order.length, pct = Math.round(game.first / n * 100);
    $('#timer').textContent = fmtTime(ms);
    $('#prompt-label').textContent = 'Runde beendet'; $('#prompt-name').textContent = pct + ' %';
    let isBest = false;
    if (!game.retry) {
      const key = 'best:' + game.mode + ':' + game.region + ':' + game.filter, old = store.get(key);
      if (!old || pct > old.pct || (pct === old.pct && ms < old.ms)) { store.set(key, { pct, ms, n, date: Date.now() }); isBest = true; }
    }
    const errs = game.order.filter(i => game.status[i] !== 'ok1');
    $('#result').innerHTML =
      '<dt>Punktzahl</dt><dd class="big">' + pct + ' %</dd>' +
      '<dt>Zeit</dt><dd>' + fmtTime(ms) + '</dd>' +
      '<dt>Auf Anhieb richtig</dt><dd>' + game.first + ' von ' + n + '</dd>' +
      '<dt>Fehlversuche</dt><dd>' + game.wrong + '</dd>' +
      (game.retry ? '<dt colspan="2" style="grid-column:1/3;font-weight:400">Wiederholungsrunde – wird nicht als Bestzeit gewertet.</dt>' : '');
    $('#newbest').hidden = !isBest;
    $('#r-errors').hidden = errs.length === 0;
    $('#r-errors').onclick = () => { $('#dlg-result').close(); startGame(errs); };
    setTimeout(() => $('#dlg-result').showModal(), 500);
  }
  $('#r-again').onclick = () => { $('#dlg-result').close(); startGame(); };
  $('#r-menu').onclick = () => { $('#dlg-result').close(); toMenu(); };
  $('#back').onclick = () => toMenu();
  function toMenu() { clearInterval(timerI); game = null; showScreen('screen-menu'); renderMenu(); }

  // ---------- Startseite ----------
  const preview = $('#preview');
  preview.setAttribute('viewBox', '0 0 ' + G.w + ' ' + G.h);
  const pv = K.map(k => { const p = el('path', { d: k.d, class: 'k' }); preview.appendChild(p); return p; });
  preview.appendChild(el('path', { d: G.lines.land, class: 'land-lines', 'vector-effect': 'non-scaling-stroke' }));
  preview.appendChild(el('path', { d: G.lines.outline, class: 'outline', 'vector-effect': 'non-scaling-stroke' }));

  const sel = $('#region');
  let lastGroup = null, og = null;
  REGIONS.forEach(r => {
    if (r.group !== lastGroup) { og = r.group ? document.createElement('optgroup') : sel; if (r.group) { og.label = r.group; sel.appendChild(og); } lastGroup = r.group; }
    const o = document.createElement('option'); o.value = r.key; o.textContent = r.label; og.appendChild(o);
  });

  function renderMenu() {
    document.querySelector('input[name=mode][value=' + settings.mode + ']').checked = true;
    document.querySelector('input[name=filter][value=' + settings.filter + ']').checked = true;
    sel.value = settings.region;
    const pool = new Set(poolFor(settings.region, settings.filter));
    pv.forEach((p, i) => p.classList.toggle('on', pool.has(i)));
    const r = regionByKey[settings.region];
    $('#preview-caption').textContent = regionName(r);
    const nLk = [...pool].filter(i => !K[i].city).length, nKs = pool.size - nLk;
    $('#count').textContent = pool.size + (pool.size === 1 ? ' Kreis' : ' Kreise') + ' · ' + nLk + ' Landkreis' + (nLk === 1 ? '' : 'e') + ', ' + nKs + (nKs === 1 ? ' kreisfreie Stadt' : ' kreisfreie Städte');
    const b = store.get('best:' + settings.mode + ':' + settings.region + ':' + settings.filter);
    $('#best').innerHTML = settings.mode === 'explore' ? 'Im Modus „Erkunden“ wird nicht gewertet.' :
      b ? 'Ihre Bestleistung: <strong>' + b.pct + ' %</strong> in <strong>' + fmtTime(b.ms) + '</strong>' : 'Noch keine Bestleistung für diese Auswahl.';
    const st = $('#start'); st.disabled = pool.size === 0; st.textContent = settings.mode === 'explore' ? 'Karte öffnen' : 'Starten';
  }
  document.querySelectorAll('input[name=mode]').forEach(r => r.addEventListener('change', () => { settings.mode = r.value; store.set('settings', settings); renderMenu(); }));
  document.querySelectorAll('input[name=filter]').forEach(r => r.addEventListener('change', () => { settings.filter = r.value; store.set('settings', settings); renderMenu(); }));
  sel.addEventListener('change', () => { settings.region = sel.value; store.set('settings', settings); renderMenu(); });
  $('#start').onclick = () => startGame();

  // Bestzeiten-Übersicht
  $('#open-records').onclick = () => {
    const rows = REGIONS.flatMap(r => Object.keys(MODES).filter(m => m !== 'explore').flatMap(m => Object.keys(FILTERS).map(f => {
      const b = store.get('best:' + m + ':' + r.key + ':' + f); return b ? { r, m, f, b } : null;
    }))).filter(Boolean);
    $('#records').innerHTML = rows.length ? '<table class="rec"><tr><th>Gebiet</th><th>Modus</th><th class="num">%</th><th class="num">Zeit</th></tr>' +
      rows.map(x => '<tr><td>' + esc(regionName(x.r)) + (x.f !== 'all' ? '<br><span class="small">' + FILTERS[x.f] + '</span>' : '') + '</td><td>' + MODES[x.m] +
        '</td><td class="num">' + x.b.pct + '</td><td class="num">' + fmtTime(x.b.ms) + '</td></tr>').join('') + '</table>'
      : '<p class="muted">Noch keine Bestzeiten gespeichert.</p>';
    $('#dlg-records').showModal();
  };
  $('#records-clear').onclick = () => {
    if (!confirm('Alle gespeicherten Bestzeiten löschen?')) return;
    REGIONS.forEach(r => Object.keys(MODES).forEach(m => Object.keys(FILTERS).forEach(f => store.del('best:' + m + ':' + r.key + ':' + f))));
    $('#dlg-records').close(); renderMenu();
  };
  $('#open-about').onclick = () => $('#dlg-about').showModal();
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());

  renderMenu();

  // ---------- Offline (Service Worker) ----------
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
