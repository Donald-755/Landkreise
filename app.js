/* Kreise Deutschlands – Lern-App (Neobrutalismus-Version) */
'use strict';
(function () {
  const G = window.GEO;
  if (!G) return; // Hinweis kommt aus index.html
  const VERSION = '3.1';
  const K = G.kreise;
  K.forEach((k, i) => { k.i = i; k.city = k.t !== 'Landkreis'; });

  // ============================================================
  // Stammdaten
  // ============================================================
  const LAENDER = {
    BW: 'Baden-Württemberg', BY: 'Bayern', BE: 'Berlin', BB: 'Brandenburg', HB: 'Bremen', HH: 'Hamburg',
    HE: 'Hessen', MV: 'Mecklenburg-Vorpommern', NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen',
    RP: 'Rheinland-Pfalz', SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt', SH: 'Schleswig-Holstein', TH: 'Thüringen'
  };
  const RB = { // NUTS-2 → [Name, Land, heute bestehend]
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
  const FILTERS = { all: 'Alle Kreise', lk: 'Nur Landkreise', ks: 'Nur kreisfreie Städte' };

  // Regionen
  const REGIONS = [{ key: 'DE', name: 'Ganz Deutschland', group: 'de', test: () => true }];
  Object.keys(LAENDER).sort((a, b) => LAENDER[a].localeCompare(LAENDER[b], 'de'))
    .forEach(c => REGIONS.push({ key: 'L:' + c, name: LAENDER[c], group: 'land', test: k => k.l === c }));
  ['BW', 'BY', 'HE', 'NW'].forEach(l => Object.keys(RB).filter(r => RB[r][1] === l && RB[r][2]).forEach(r =>
    REGIONS.push({ key: 'R:' + r, name: RB[r][0], sub: 'Regierungsbezirk · ' + LAENDER[l], land: l, group: 'rb', test: k => k.r === r })));
  Object.keys(RB).filter(r => !RB[r][2]).forEach(r =>
    REGIONS.push({ key: 'R:' + r, name: RB[r][0], sub: 'ehem. Bezirk · ' + LAENDER[RB[r][1]], land: RB[r][1], group: 'old', test: k => k.r === r }));
  const RK = Object.fromEntries(REGIONS.map(r => [r.key, r]));
  REGIONS.forEach(r => { r.all = K.filter(r.test).map(k => k.i); });
  const regionLabel = r => r.group === 'rb' ? 'RB ' + r.name : r.group === 'old' ? r.name + ' (ehem.)' : r.name;

  // ============================================================
  // Speicher
  // ============================================================
  const store = {
    get(k, d) { try { const v = localStorage.getItem('kreise3.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('kreise3.' + k, JSON.stringify(v)); } catch (e) { /* privat/voll */ } }
  };
  const settings = Object.assign({ region: 'DE', filter: 'all', len: 0, tries: 3, intro: true }, store.get('settings', {}));
  if (![1, 2, 3].includes(settings.tries)) settings.tries = 3;
  if (!RK[settings.region]) settings.region = 'DE';
  let stats = store.get('stats', {});     // NUTS-ID → [gesehen, auf Anhieb, Fehler]
  let records = store.get('records', {}); // mode:region:filter → {pct, ms, n, date}
  let rounds = store.get('rounds', 0);
  const saveSettings = () => store.set('settings', settings);

  // Lernstand je Kreis: 0 neu, 1 schwach, 2 geübt, 3 sicher
  function level(k) {
    const s = stats[k.id]; if (!s || !s[0]) return 0;
    const r = s[1] / s[0];
    if (s[1] >= 2 && r >= 0.75) return 3;
    return r >= 0.5 ? 2 : 1;
  }

  // ============================================================
  // Hilfsfunktionen
  // ============================================================
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, a) => { const e = document.createElementNS(NS, tag); for (const n in a) e.setAttribute(n, a[n]); return e; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmt = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const ftest = f => f === 'lk' ? (k => !k.city) : f === 'ks' ? (k => k.city) : (() => true);
  const poolFor = (rk, f) => RK[rk].all.filter(i => ftest(f)(K[i]));
  const bbox = idx => idx.reduce((b, i) => { const q = K[i].b; return [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])]; }, [1e9, 1e9, -1e9, -1e9]);
  const typLabel = k => k.t === 'Stadtkreis' ? 'Stadtkreis (kreisfrei)' : k.t === 'Kreisfreie Stadt' ? 'Kreisfreie Stadt' :
    (/^(Region|Städteregion|Regionalverband) /.test(k.n) ? 'Landkreis (Kommunalverband)' : 'Landkreis');
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

  // Eingabe-Erkennung
  const norm = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\bsankt\b/g, 'st').replace(/[^a-z0-9]/g, '');
  const expand = s => s.replace(/\ba\. ?d\. /g, 'an der ').replace(/\bi\. ?d\. /g, 'in der ')
    .replace(/\ba\. /g, 'am ').replace(/\bi\. /g, 'im ').replace(/\bOPf\.?/g, 'Oberpfalz');
  const aliasCount = {};
  K.forEach(k => {
    const base = k.n.replace(/^(Landkreis|Region|Städteregion|Regionalverband|Kreis) /, '');
    const set = new Set([norm(k.n), norm(expand(k.n)), norm(base), norm(expand(base)), norm(base.replace(/\s*\(.*?\)/g, '')),
      norm('Landkreis ' + base), norm('Kreis ' + base), norm('LK ' + base)]);
    if (k.city) { set.add(norm('Stadt ' + base)); set.add(norm(base + ' Stadt')); }
    k.alias = [...set]; k.alias.forEach(a => { aliasCount[a] = (aliasCount[a] || 0) + 1; });
  });
  const matches = (k, v) => { const n = norm(v); return !!n && (n === norm(k.n) || (k.alias.includes(n) && aliasCount[n] === 1)); };

  // ============================================================
  // Karten-Komponente (Zoomen, Verschieben, Tippen)
  // ============================================================
  class MapView {
    constructor(svg, o) {
      this.svg = svg; this.o = Object.assign({ padR: 10, onTap: () => {} }, o);
      this.vb = { x: 0, y: 0, w: G.w, h: G.h }; this.fitBox = [0, 0, G.w, G.h];
      this.moved = false; this.labelsOn = false; this.ptrs = new Map(); this.gest = null; this.tap = null;
      const gk = sv('g', {}); svg.appendChild(gk);
      this.paths = K.map(k => { const p = sv('path', { d: k.d, class: 'k', 'data-i': k.i }); gk.appendChild(p); return p; });
      if (o.rb !== false) svg.appendChild(sv('path', { d: G.lines.rb, class: 'rb-lines' }));
      svg.appendChild(sv('path', { d: G.lines.land, class: 'land-lines' }));
      svg.appendChild(sv('path', { d: G.lines.outline, class: 'outline' }));
      this.gL = sv('g', { class: 'labels' }); svg.appendChild(this.gL);
      this.gM = sv('g', { class: 'marks' }); svg.appendChild(this.gM);
      this.apply();
      this.bind();
      let last = null;
      new ResizeObserver(() => {
        const z = this.size(); if (z.w < 2 || z.h < 2) return;
        if (last && Math.abs(last.w - z.w) < 1 && Math.abs(last.h - z.h) < 1) return;
        last = z;
        if (!this.moved) return this.fit(this.fitBox);
        const cx = this.vb.x + this.vb.w / 2, cy = this.vb.y + this.vb.h / 2;
        this.vb.h = this.vb.w * z.h / z.w; this.vb.x = cx - this.vb.w / 2; this.vb.y = cy - this.vb.h / 2; this.apply();
      }).observe(svg);
    }
    size() { const r = this.svg.getBoundingClientRect(); return { w: r.width || 1, h: r.height || 1, l: r.left, t: r.top }; }
    scale() { return this.size().w / this.vb.w; }
    apply() {
      const v = this.vb; this.svg.setAttribute('viewBox', v.x + ' ' + v.y + ' ' + v.w + ' ' + v.h);
      const s = this.scale();
      this.gM.querySelectorAll('circle').forEach(c => {
        const ks = +c.dataset.ks * s;
        c.setAttribute('r', Math.max(18, ks * 0.7) / s);
        c.style.display = ks > 36 && !c.classList.contains('failmark') ? 'none' : '';
      });
      if (this.labelsOn) {
        const placed = [];
        this.gL.querySelectorAll('text').forEach(t => {
          t.setAttribute('font-size', 11.5 / s); t.setAttribute('stroke-width', 3.5 / s);
          const w = t.textContent.length * 6.6, x = +t.getAttribute('x') * s, y = +t.getAttribute('y') * s;
          const b = [x - w / 2, y - 7, x + w / 2, y + 7];
          const ok = +t.dataset.w * s > w * 0.75 && !placed.some(q => q[0] < b[2] && b[0] < q[2] && q[1] < b[3] && b[1] < q[3]);
          if (ok) placed.push(b);
          t.style.display = ok ? '' : 'none';
        });
      }
    }
    fit(b) {
      this.fitBox = b;
      const z = this.size(), PL = 12, PR = this.o.padR, PT = 12, PB = 12;
      const bw = Math.max(b[2] - b[0], 20), bh = Math.max(b[3] - b[1], 20);
      const s = Math.min((z.w - PL - PR) / bw, (z.h - PT - PB) / bh);
      const mx = (PL + z.w - PR) / 2, my = (PT + z.h - PB) / 2;
      Object.assign(this.vb, { x: (b[0] + b[2]) / 2 - mx / s, y: (b[1] + b[3]) / 2 - my / s, w: z.w / s, h: z.h / s });
      this.apply();
    }
    reset(b) { this.moved = false; this.fit(b); }
    maxW() { const z = this.size(); return Math.max(G.w, G.h * z.w / z.h) * 1.4; }
    zoomAt(f, sx, sy) {
      const z = this.size(); if (sx == null) { sx = z.w / 2; sy = z.h / 2; }
      const v = this.vb, px = v.x + sx / z.w * v.w, py = v.y + sy / z.h * v.h;
      const w = Math.min(this.maxW(), Math.max(25, v.w / f)), h = w * z.h / z.w;
      Object.assign(v, { x: px - sx / z.w * w, y: py - sy / z.h * h, w, h });
      this.moved = true; this.apply();
    }
    bind() {
      const svg = this.svg;
      svg.addEventListener('wheel', e => { e.preventDefault(); const z = this.size(); this.zoomAt(Math.exp(-e.deltaY * 0.0022), e.clientX - z.l, e.clientY - z.t); }, { passive: false });
      const start = () => {
        const z = this.size(), pts = [...this.ptrs.values()];
        const mx = pts.reduce((s, p) => s + p.x, 0) / pts.length - z.l, my = pts.reduce((s, p) => s + p.y, 0) / pts.length - z.t;
        this.gest = { vb: Object.assign({}, this.vb), ax: this.vb.x + mx / z.w * this.vb.w, ay: this.vb.y + my / z.h * this.vb.h,
          d: pts.length > 1 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0 };
      };
      svg.addEventListener('pointerdown', e => {
        try { svg.setPointerCapture(e.pointerId); } catch (_) { /* egal */ }
        this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        this.tap = this.ptrs.size === 1 ? { x: e.clientX, y: e.clientY, t: Date.now() } : null;
        start();
      });
      svg.addEventListener('pointermove', e => {
        if (!this.ptrs.has(e.pointerId)) return;
        this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.tap && Math.hypot(e.clientX - this.tap.x, e.clientY - this.tap.y) < 8) return;
        this.tap = null; this.moved = true;
        const z = this.size(), pts = [...this.ptrs.values()], g = this.gest;
        const mx = pts.reduce((s, p) => s + p.x, 0) / pts.length - z.l, my = pts.reduce((s, p) => s + p.y, 0) / pts.length - z.t;
        let w = g.vb.w;
        if (pts.length > 1 && g.d > 0) w = g.vb.w * g.d / Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        w = Math.min(this.maxW(), Math.max(25, w)); const h = w * z.h / z.w;
        Object.assign(this.vb, { x: g.ax - mx / z.w * w, y: g.ay - my / z.h * h, w, h });
        this.apply();
      });
      const end = e => {
        if (!this.ptrs.has(e.pointerId)) return;
        this.ptrs.delete(e.pointerId);
        if (e.type === 'pointerup' && this.tap && !this.ptrs.size && Date.now() - this.tap.t < 700) {
          const t = document.elementFromPoint(e.clientX, e.clientY);
          if (t && t.dataset && t.dataset.i != null && svg.contains(t)) this.o.onTap(+t.dataset.i);
        }
        this.tap = null;
        if (this.ptrs.size) start();
      };
      svg.addEventListener('pointerup', end);
      svg.addEventListener('pointercancel', end);
    }
    mark(i, cls) {
      const k = K[i], c = sv('circle', { cx: k.c[0], cy: k.c[1], class: cls || 'pulse' });
      c.dataset.ks = Math.max(k.b[2] - k.b[0], k.b[3] - k.b[1]);
      this.gM.appendChild(c); this.apply();
    }
    clearMarks() { this.gM.textContent = ''; }
    ensureVisible(i) {
      const b = K[i].b, v = this.vb;
      if (b[2] - b[0] > v.w || b[3] - b[1] > v.h) return this.fit(this.fitBox);
      let dx = 0, dy = 0;
      if (b[0] < v.x) dx = b[0] - v.x - v.w * 0.06; else if (b[2] > v.x + v.w) dx = b[2] - v.x - v.w + v.w * 0.06;
      if (b[1] < v.y) dy = b[1] - v.y - v.h * 0.06; else if (b[3] > v.y + v.h) dy = b[3] - v.y - v.h + v.h * 0.06;
      if (dx || dy) { v.x += dx; v.y += dy; this.apply(); }
    }
    setLabels(on, pool) {
      this.labelsOn = on; this.gL.textContent = '';
      if (!on) return;
      const area = i => (K[i].b[2] - K[i].b[0]) * (K[i].b[3] - K[i].b[1]);
      pool.slice().sort((a, b) => area(b) - area(a)).forEach(i => {
        const k = K[i], t = sv('text', { x: k.c[0], y: k.c[1] });
        t.textContent = k.n.replace(/^Landkreis /, 'Lkr. '); t.dataset.w = (k.b[2] - k.b[0]) * 1.1;
        this.gL.appendChild(t);
      });
      this.apply();
    }
  }

  // ============================================================
  // Intro-Animation (ca. 5 Sekunden, antippen überspringt)
  // ============================================================
  const intro = $('#intro'), introMap = $('#intro-map');
  let introRAF = 0;
  function buildIntro() {
    introMap.textContent = '';
    introMap.setAttribute('viewBox', '0 0 ' + G.w + ' ' + G.h);
    introMap.appendChild(sv('path', { d: G.lines.outline, class: 'sh' }));
    const T0 = 1.15, T1 = 2.75; // Zeitfenster, in dem die Kreise erscheinen (s)
    const delays = K.map(k => {
      const y = k.c[1] / G.h;
      return T0 + Math.min(1, Math.max(0, y + (Math.random() - 0.5) * 0.12)) * (T1 - T0);
    });
    K.forEach((k, i) => {
      const band = k.c[1] < G.h / 3 ? 0 : k.c[1] < 2 * G.h / 3 ? 1 : 2;
      const p = sv('path', { d: k.d, class: 'k b' + band }); p.style.animationDelay = delays[i].toFixed(3) + 's';
      introMap.appendChild(p);
    });
    introMap.appendChild(sv('path', { d: G.lines.outline, class: 'ol' }));
    const sorted = delays.slice().sort((x, y) => x - y), cnt = $('#intro-count'), t0 = performance.now();
    cancelAnimationFrame(introRAF);
    const tick = now => {
      const t = (now - t0) / 1000; let n = 0;
      while (n < sorted.length && sorted[n] + 0.1 <= t) n++;
      cnt.textContent = String(n).padStart(3, '0');
      if (n < sorted.length && !intro.classList.contains('gone')) introRAF = requestAnimationFrame(tick);
    };
    introRAF = requestAnimationFrame(tick);
  }
  function endIntro() { intro.classList.add('gone'); cancelAnimationFrame(introRAF); }
  function playIntro() {
    intro.classList.remove('skip'); intro.classList.add('gone'); void intro.offsetWidth;
    buildIntro(); intro.classList.remove('gone');
  }
  intro.addEventListener('animationend', e => { if (e.target === intro) endIntro(); });
  intro.addEventListener('click', () => { if (!intro.classList.contains('gone')) intro.classList.add('skip'); });
  if (!intro.classList.contains('gone')) buildIntro();
  $('#intro-toggle').checked = settings.intro !== false;
  $('#intro-toggle').addEventListener('change', e => { settings.intro = e.target.checked; saveSettings(); });
  $('#intro-replay').addEventListener('click', playIntro);

  // ============================================================
  // Navigation
  // ============================================================
  let tab = 'play';
  function showTab(t) {
    tab = t;
    $$('.view').forEach(v => { v.hidden = v.id !== 'view-' + t; });
    $$('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
    if (t === 'play') renderPlay();
    if (t === 'regions') renderRegions();
    if (t === 'stats') renderStats();
    const v = $('#view-' + t); if (v) v.scrollTop = 0;
  }
  $$('.tab').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));

  // ============================================================
  // Spielen-Ansicht
  // ============================================================
  const mini = $('#cur-mini');
  function drawMini(svg, rkey) {
    svg.textContent = '';
    const r = RK[rkey], on = new Set(r.all), sub = r.group === 'rb' || r.group === 'old';
    const show = sub ? RK['L:' + r.land].all : K.map(k => k.i);
    if (sub) {
      const b = bbox(show), p = 20;
      svg.setAttribute('viewBox', (b[0] - p) + ' ' + (b[1] - p) + ' ' + (b[2] - b[0] + 2 * p) + ' ' + (b[3] - b[1] + 2 * p));
    } else svg.setAttribute('viewBox', '0 0 ' + G.w + ' ' + G.h);
    show.forEach(i => svg.appendChild(sv('path', { d: K[i].d, class: 'k' + (sub ? '' : ' ns') + (on.has(i) ? ' on' : '') })));
    if (!sub) { svg.appendChild(sv('path', { d: G.lines.land, class: 'ol thin' })); svg.appendChild(sv('path', { d: G.lines.outline, class: 'ol' })); }
    if (r.group === 'land' && r.all.length <= 6) { // kleine Länder zusätzlich einkreisen
      const cx = r.all.reduce((a, i) => a + K[i].c[0], 0) / r.all.length, cy = r.all.reduce((a, i) => a + K[i].c[1], 0) / r.all.length;
      svg.appendChild(sv('circle', { cx, cy, r: 60 }));
    }
  }
  function regionProgress(idx) {
    const n = idx.length, sure = idx.filter(i => level(K[i]) === 3).length;
    return { n, sure, pct: n ? Math.round(sure / n * 100) : 0 };
  }
  const recKey = (m, r, f) => m + ':' + r + ':' + f;
  function renderPlay() {
    const r = RK[settings.region], pool = poolFor(settings.region, settings.filter);
    drawMini(mini, settings.region);
    $('#cur-name').textContent = r.name;
    const nLk = pool.filter(i => !K[i].city).length, nKs = pool.length - nLk;
    $('#cur-meta').textContent = (r.sub ? r.sub + ' · ' : '') + plural(pool.length, 'Kreis', 'Kreise') +
      (nLk && nKs ? ' (' + plural(nLk, 'Landkreis', 'Landkreise') + ', ' + plural(nKs, 'Stadt', 'Städte') + ')' : '');
    const pr = regionProgress(pool);
    $('#cur-meter').style.width = pr.pct + '%';
    $('#cur-progress').textContent = pr.sure + ' von ' + pr.n + ' sicher gelernt';
    $$('#seg-filter button').forEach(b => b.classList.toggle('on', b.dataset.v === settings.filter));
    $$('#seg-len button').forEach(b => b.classList.toggle('on', +b.dataset.v === settings.len));
    $$('#seg-tries button').forEach(b => b.classList.toggle('on', +b.dataset.v === settings.tries));
    $$('.t-best[data-best]').forEach(el => {
      const rec = records[recKey(el.dataset.best, settings.region, settings.filter)];
      el.textContent = rec ? 'Rekord ' + rec.pct + ' % · ' + fmt(rec.ms) : 'Noch kein Rekord';
    });
    $$('.tile').forEach(t => { t.disabled = pool.length === 0; });
  }
  $('#cur-region').addEventListener('click', () => showTab('regions'));
  $$('#seg-filter button').forEach(b => b.addEventListener('click', () => { settings.filter = b.dataset.v; saveSettings(); renderPlay(); }));
  $$('#seg-len button').forEach(b => b.addEventListener('click', () => { settings.len = +b.dataset.v; saveSettings(); renderPlay(); }));
  $$('#seg-tries button').forEach(b => b.addEventListener('click', () => { settings.tries = +b.dataset.v; saveSettings(); renderPlay(); }));
  $$('.tile').forEach(t => t.addEventListener('click', () => startGame(t.dataset.mode)));

  // ============================================================
  // Gebiete-Ansicht
  // ============================================================
  let regionsBuilt = false;
  function regionCard(r, wide) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'rcard' + (wide ? ' wide' : ''); b.dataset.key = r.key;
    const s = sv('svg', { 'aria-hidden': 'true', preserveAspectRatio: 'xMidYMid meet' });
    if (r.group === 'de') {
      s.setAttribute('viewBox', '0 0 ' + G.w + ' ' + G.h);
      s.appendChild(sv('path', { d: G.lines.outline }));
      s.appendChild(sv('path', { d: G.lines.land, class: 'ol' }));
    } else {
      const bb = bbox(r.all), p = Math.max(bb[2] - bb[0], bb[3] - bb[1]) * 0.06;
      s.setAttribute('viewBox', (bb[0] - p) + ' ' + (bb[1] - p) + ' ' + (bb[2] - bb[0] + 2 * p) + ' ' + (bb[3] - bb[1] + 2 * p));
      r.all.forEach(i => s.appendChild(sv('path', { d: K[i].d })));
    }
    b.appendChild(s);
    const t = document.createElement('span'); t.style.display = 'flex'; t.style.flexDirection = 'column'; t.style.gap = '3px'; t.style.flex = '1';
    t.innerHTML = '<span class="rn">' + esc(r.name) + '</span><span class="rm"></span><span class="meter"><span></span></span>';
    b.appendChild(t);
    b.addEventListener('click', () => { settings.region = r.key; saveSettings(); showTab('play'); });
    return b;
  }
  function renderRegions() {
    const list = $('#region-list');
    if (!regionsBuilt) {
      regionsBuilt = true;
      const groups = [['de', 'Gesamt'], ['land', 'Bundesländer'], ['rb', 'Regierungsbezirke'], ['old', 'Ehemalige Bezirke']];
      groups.forEach(([g, title]) => {
        const rs = REGIONS.filter(r => r.group === g);
        const sec = document.createElement('section'); sec.className = 'rgroup';
        sec.innerHTML = '<h2 class="h2">' + title + (g !== 'de' ? ' <small>' + rs.length + '</small>' : '') + '</h2>';
        if (g === 'rb' || g === 'old') {
          [...new Set(rs.map(r => r.land))].forEach(l => {
            const h = document.createElement('p'); h.className = 'eyebrow'; h.style.margin = '14px 0 10px'; h.textContent = LAENDER[l];
            sec.appendChild(h);
            const grid = document.createElement('div'); grid.className = 'rgrid';
            rs.filter(r => r.land === l).forEach(r => grid.appendChild(regionCard(r)));
            sec.appendChild(grid);
          });
        } else {
          const grid = document.createElement('div'); grid.className = 'rgrid';
          rs.forEach(r => grid.appendChild(regionCard(r, g === 'de')));
          sec.appendChild(grid);
        }
        list.appendChild(sec);
      });
    }
    $$('.rcard').forEach(c => {
      const r = RK[c.dataset.key], pr = regionProgress(r.all);
      c.classList.toggle('on', r.key === settings.region);
      c.querySelector('.rm').textContent = plural(r.all.length, 'Kreis', 'Kreise') + ' · ' + pr.pct + ' % sicher';
      c.querySelector('.meter span').style.width = pr.pct + '%';
    });
  }

  // ============================================================
  // Statistik-Ansicht
  // ============================================================
  let statMap = null, statSel = null;
  function renderStats() {
    const lv = [0, 0, 0, 0]; K.forEach(k => lv[level(k)]++);
    $('#kpis').innerHTML =
      '<div class="kpi k3"><b>' + lv[3] + '</b><span>sicher</span></div>' +
      '<div class="kpi k2"><b>' + lv[2] + '</b><span>geübt</span></div>' +
      '<div class="kpi k1"><b>' + lv[1] + '</b><span>schwach</span></div>' +
      '<div class="kpi"><b>' + rounds + '</b><span>Runden</span></div>';
    if (!statMap) {
      statMap = new MapView($('#stats-map'), { rb: false, onTap: i => { statSel = i; paintStats(); statInfo(i); } });
    }
    paintStats();
    requestAnimationFrame(() => statMap.reset([0, 0, G.w, G.h]));
    // Schwierigste
    const hard = K.filter(k => stats[k.id] && stats[k.id][2] > 0)
      .sort((a, b) => stats[b.id][2] - stats[a.id][2] || stats[a.id][1] / stats[a.id][0] - stats[b.id][1] / stats[b.id][0]).slice(0, 10);
    $('#hard').innerHTML = hard.length
      ? '<div class="list">' + hard.map(k => '<div class="li"><span class="n">' + esc(k.n) + '<small>' + LAENDER[k.l] + '</small></span><span class="q">' +
        stats[k.id][2] + '× falsch</span></div>').join('') + '</div><button class="btn btn-red btn-block" id="drill" type="button">Diese ' + hard.length + ' üben</button>'
      : '<div class="empty">Noch keine Fehler – spielen Sie eine Runde!</div>';
    if (hard.length) $('#drill').onclick = () => startGame('click', { pool: hard.map(k => k.i), title: 'Schwierigste Kreise' });
    // Rekorde
    const recs = Object.keys(records).map(key => {
      const p = key.split(':'), m = p[0], f = p[p.length - 1], r = p.slice(1, -1).join(':');
      return { m, r, f, v: records[key] };
    }).filter(x => RK[x.r]).sort((a, b) => b.v.date - a.v.date);
    $('#records').innerHTML = recs.length
      ? '<table class="rec"><tr><th>Gebiet</th><th>Modus</th><th class="num">%</th><th class="num">Zeit</th></tr>' +
        recs.map(x => '<tr><td>' + esc(regionLabel(RK[x.r])) + (x.f !== 'all' ? '<br><span class="small">' + FILTERS[x.f] + '</span>' : '') +
          '</td><td>' + MODES[x.m] + '</td><td class="num">' + x.v.pct + '</td><td class="num">' + fmt(x.v.ms) + '</td></tr>').join('') + '</table>'
      : '<div class="empty">Rekorde entstehen bei vollständigen Runden.</div>';
  }
  function paintStats() {
    statMap.paths.forEach((p, i) => p.setAttribute('class', 'k lv' + level(K[i]) + (i === statSel ? ' sel' : '')));
  }
  function statInfo(i) {
    const k = K[i], s = stats[k.id], L = ['neu', 'schwach', 'geübt', 'sicher'][level(k)];
    $('#stats-info').innerHTML = '<b>' + esc(k.n) + '</b> · ' + LAENDER[k.l] + '<br>' +
      (s ? s[0] + '× gefragt, ' + s[1] + '× auf Anhieb richtig, ' + s[2] + '× falsch · ' : 'Noch nicht gefragt · ') + '<b>' + L + '</b>';
  }
  $('#reset').addEventListener('click', () => {
    if (!confirm('Lernstand, Rekorde und Einstellungen wirklich löschen?')) return;
    stats = {}; records = {}; rounds = 0;
    store.set('stats', stats); store.set('records', records); store.set('rounds', 0);
    statSel = null; renderStats();
  });

  // ============================================================
  // Spiel
  // ============================================================
  const gameEl = $('#game');
  const map = new MapView($('#map'), { padR: 62, onTap: i => onTap(i) });
  $('#z-in').onclick = () => map.zoomAt(1.6);
  $('#z-out').onclick = () => map.zoomAt(1 / 1.6);
  $('#z-fit').onclick = () => map.reset(map.fitBox);
  document.addEventListener('gesturestart', e => e.preventDefault());

  let game = null, timer = null, toastT = null;
  function toast(msg, cls) {
    const t = $('#toast'); t.textContent = msg; t.className = 'toast show ' + (cls || '');
    clearTimeout(toastT); toastT = setTimeout(() => { t.className = 'toast'; }, 1500);
  }

  function startGame(mode, opt) {
    opt = opt || {};
    const full = opt.pool ? opt.pool.slice() : poolFor(settings.region, settings.filter);
    if (!full.length) return;
    let order = shuffle(full.slice());
    const partial = !opt.pool && mode !== 'explore' && settings.len > 0 && settings.len < order.length;
    if (partial) order = order.slice(0, settings.len);
    const ranked = !opt.pool && !opt.retry && !partial && mode !== 'explore';
    game = { mode, full, order, pos: 0, tries: 0, max: settings.tries, status: {}, first: 0, wrong: 0, t0: Date.now(), done: false, locked: false,
      ranked, retry: !!opt.retry, region: settings.region, filter: settings.filter, opt };
    const inFull = new Set(full);
    map.paths.forEach((p, i) => p.setAttribute('class', 'k' + (inFull.has(i) ? '' : ' off')));
    map.clearMarks(); map.setLabels(false);
    $('#g-mode').textContent = MODES[mode];
    $('#g-region').textContent = opt.title || (regionLabel(RK[settings.region]) + (settings.filter !== 'all' ? ' · ' + FILTERS[settings.filter] : '') +
      (partial ? ' · ' + order.length + ' zufällige' : ''));
    ['type', 'mc', 'explore'].forEach(m => { $('#p-' + m).hidden = m !== mode; });
    const ex = mode === 'explore';
    $('#g-prompt').hidden = ex; $('#g-bar').hidden = ex; $('#g-timer').hidden = ex;
    if (ex) { $('#ex-info').innerHTML = '<p class="muted">Tippen Sie auf einen Kreis.</p>'; $('#labels-toggle').checked = false; }
    gameEl.hidden = false;
    requestAnimationFrame(() => {
      map.reset(bbox(full));
      if (!ex) next(true);
    });
    clearInterval(timer); $('#g-timer').textContent = '0:00';
    if (!ex) timer = setInterval(() => { if (game && !game.done) $('#g-timer').textContent = fmt(Date.now() - game.t0); }, 250);
  }

  function drawTries() {
    const el = $('#g-tries'); el.innerHTML = '';
    for (let j = 0; j < game.max; j++) { const i = document.createElement('i'); if (j >= game.max - game.tries) i.className = 'used'; el.appendChild(i); }
    el.title = (game.max - game.tries) + ' von ' + game.max + ' Versuchen übrig';
  }
  function useTry() { // Fehlversuch verbuchen; true, wenn keine Versuche mehr übrig
    game.tries++; game.wrong++; drawTries();
    const el = $('#g-tries'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
    return game.tries >= game.max;
  }
  function stats_() {
    const n = game.order.length, a = game.pos;
    $('#g-prog').textContent = Math.min(a + (game.done ? 0 : 1), n) + '/' + n;
    $('#g-score').textContent = a ? Math.round(game.first / a * 100) + '%' : '–';
    $('#g-fill').style.width = (a / n * 100) + '%';
  }

  function next(first) {
    if (!first) game.pos++;
    game.tries = 0; game.locked = false; map.clearMarks(); drawTries();
    map.paths.forEach(p => p.classList.remove('hl', 'blink', 'wrong'));
    stats_();
    if (game.pos >= game.order.length) return finish();
    const k = K[game.order[game.pos]];
    if (game.mode === 'click') {
      $('#g-label').textContent = 'Wo liegt …';
      $('#g-name').innerHTML = esc(k.n) + (k.city && !/^(Berlin|Hamburg)$/.test(k.n) ? ' <small>(Stadt)</small>' : '');
    } else {
      $('#g-label').textContent = game.mode === 'type' ? 'Wie heißt der schwarze Kreis?' : 'Welcher Kreis ist schwarz?';
      $('#g-name').textContent = '?';
      map.paths[k.i].classList.add('hl'); map.mark(k.i); map.ensureVisible(k.i);
      if (game.mode === 'type') { inp.value = ''; suggest(''); }
      if (game.mode === 'mc') renderMC(k);
    }
  }

  function resolve(ok) {
    const i = game.order[game.pos], k = K[i];
    const cls = ok ? ['ok1', 'ok2', 'ok3'][Math.min(game.tries, 2)] : 'fail';
    game.status[i] = cls;
    if (ok && game.tries === 0) game.first++;
    map.paths[i].classList.remove('hl', 'blink'); map.paths[i].classList.add(cls);
    const s = stats[k.id] || [0, 0, 0];
    s[0]++; if (ok && game.tries === 0) s[1]++; else s[2]++;
    stats[k.id] = s; store.set('stats', stats);
  }

  function onTap(i) {
    if (!game) return;
    if (game.mode === 'explore') return explore(i);
    if (game.done || game.locked || game.mode !== 'click') return;
    const p = map.paths[i];
    if (p.classList.contains('off')) return; // Kreise außerhalb des Gebiets sind nicht wählbar
    const target = game.order[game.pos];
    if (i === target) { resolve(true); toast(game.tries ? 'Richtig' : 'Richtig!', 'good'); next(); return; }
    // Jeder andere Tipp kostet einen Versuch – auch auf bereits gelöste Kreise
    const out = useTry();
    if (!game.status[i]) { p.classList.remove('wrong'); void p.getBBox(); p.classList.add('wrong'); setTimeout(() => p.classList.remove('wrong'), 900); }
    if (out) {
      game.locked = true; toast('Gesucht war ' + K[target].n, 'bad');
      map.paths[target].classList.add('blink'); map.mark(target, 'pulse failmark'); map.ensureVisible(target);
      setTimeout(() => { resolve(false); next(); }, 2200);
    } else toast('Das ist ' + K[i].n + (game.status[i] ? ' (schon gelöst)' : '') + ' – noch ' + (game.max - game.tries) + (game.max - game.tries === 1 ? ' Versuch' : ' Versuche'), 'bad');
  }

  // Eintippen
  const inp = $('#type-input');
  function suggest(v) {
    const box = $('#suggest'); box.textContent = '';
    const n = norm(v); if (n.length < 2) return;
    game.full.map(i => K[i]).filter(k => !game.status[k.i] && k.alias.some(a => a.includes(n)))
      .sort((a, b) => (norm(a.n).startsWith(n) ? 0 : 1) - (norm(b.n).startsWith(n) ? 0 : 1) || a.n.localeCompare(b.n, 'de'))
      .slice(0, 4).forEach(k => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = k.n;
        b.onclick = () => { inp.value = k.n; submit(); }; box.appendChild(b);
      });
  }
  inp.addEventListener('input', () => suggest(inp.value));
  $('#type-form').addEventListener('submit', e => { e.preventDefault(); submit(); });
  function submit() {
    if (!game || game.done || game.locked) return;
    const v = inp.value.trim(); if (!v) return;
    const k = K[game.order[game.pos]];
    if (matches(k, v)) { resolve(true); toast('Richtig: ' + k.n, 'good'); next(); return; }
    const out = useTry();
    inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake');
    if (out) reveal(k);
    else { const r = game.max - game.tries; toast('Falsch – noch ' + r + (r === 1 ? ' Versuch' : ' Versuche'), 'bad'); inp.select(); }
  }
  $('#giveup').onclick = () => { if (game && !game.locked && !game.done) { game.wrong++; game.tries = game.max; drawTries(); reveal(K[game.order[game.pos]]); } };
  function reveal(k) {
    game.locked = true; toast('Lösung: ' + k.n, 'bad');
    $('#g-name').textContent = k.n;
    map.clearMarks(); map.mark(k.i, 'pulse failmark');
    setTimeout(() => { resolve(false); inp.value = ''; suggest(''); next(); }, 2200);
  }

  // Auswahl
  function renderMC(k) {
    const d2 = j => (K[j].c[0] - k.c[0]) ** 2 + (K[j].c[1] - k.c[1]) ** 2;
    const ft = ftest(game.filter);
    let cand = game.full.filter(j => j !== k.i).sort((a, b) => d2(a) - d2(b));
    if (cand.length < 3) cand = cand.concat(K.filter(x => x.i !== k.i && ft(x) && !cand.includes(x.i)).map(x => x.i).sort((a, b) => d2(a) - d2(b)));
    const opts = shuffle([k.i].concat(shuffle(cand.slice(0, 6)).slice(0, 3)));
    const box = $('#mc'); box.textContent = '';
    opts.forEach(j => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = K[j].n;
      b.onclick = () => {
        if (game.locked || b.disabled) return;
        if (j === k.i) { b.classList.add('right'); game.locked = true; resolve(true); $('#g-name').textContent = k.n; setTimeout(next, 600); return; }
        b.classList.add('wrongc'); b.disabled = true;
        if (useTry()) {
          game.locked = true; [...box.children].forEach(x => { if (x.textContent === k.n) x.classList.add('right'); });
          $('#g-name').textContent = k.n; setTimeout(() => { resolve(false); next(); }, 1600);
        }
      };
      box.appendChild(b);
    });
  }

  // Erkunden
  function explore(i) {
    const k = K[i], rb = RB[k.r], s = stats[k.id];
    map.paths.forEach(p => p.classList.remove('sel')); map.paths[i].classList.add('sel');
    $('#ex-info').innerHTML = '<h3>' + esc(k.n) + '</h3><dl>' +
      '<dt>Art</dt><dd>' + typLabel(k) + '</dd><dt>Land</dt><dd>' + LAENDER[k.l] + '</dd>' +
      (rb ? '<dt>' + (rb[2] ? 'Bezirk' : 'Region') + '</dt><dd>' + (rb[2] ? 'Regierungsbezirk ' : '') + rb[0] + (rb[2] ? '' : ' (ehem.)') + '</dd>' : '') +
      '<dt>Lernstand</dt><dd>' + ['neu', 'schwach', 'geübt', 'sicher'][level(k)] + (s ? ' (' + s[1] + '/' + s[0] + ' auf Anhieb)' : '') + '</dd></dl>';
  }
  $('#labels-toggle').addEventListener('change', e => map.setLabels(e.target.checked, game.full));

  // Ende
  function finish() {
    game.done = true; clearInterval(timer);
    const ms = Date.now() - game.t0, n = game.order.length, pct = Math.round(game.first / n * 100);
    $('#g-timer').textContent = fmt(ms);
    $('#g-label').textContent = 'Geschafft'; $('#g-name').textContent = pct + ' %';
    rounds++; store.set('rounds', rounds);
    let best = false;
    if (game.ranked) {
      const key = recKey(game.mode, game.region, game.filter), old = records[key];
      if (!old || pct > old.pct || (pct === old.pct && ms < old.ms)) { records[key] = { pct, ms, n, date: Date.now() }; store.set('records', records); best = true; }
    }
    const errs = game.order.filter(i => game.status[i] !== 'ok1');
    $('#r-pct').textContent = pct + ' %';
    $('#r-title').textContent = pct === 100 ? 'Perfekt!' : pct >= 85 ? 'Stark!' : pct >= 60 ? 'Gut gemacht' : pct >= 30 ? 'Weiter üben' : 'Dranbleiben!';
    $('#r-sub').innerHTML = esc(plural(n, 'Kreis', 'Kreise') + ' · ' + MODES[game.mode]) + (best ? ' &nbsp;<span class="newbest">Neuer Rekord</span>' :
      !game.ranked ? ' · <span class="small">zählt nicht als Rekord</span>' : '');
    $('#r-time').textContent = fmt(ms);
    $('#r-first').textContent = game.first + '/' + n;
    $('#r-wrong').textContent = game.wrong;
    $('#r-missed').innerHTML = errs.length ? '<span class="lbl">Nicht auf Anhieb gewusst</span>' + errs.slice(0, 30).map(i => '<span>' + esc(K[i].n) + '</span>').join('') +
      (errs.length > 30 ? '<span>+' + (errs.length - 30) + '</span>' : '') : '';
    $('#r-errors').hidden = !errs.length;
    $('#r-errors').onclick = () => { closeResult(); startGame(game.mode, { pool: errs, retry: true, title: 'Fehler üben' }); };
    setTimeout(() => { $('#result').hidden = false; }, 450);
  }
  function closeResult() { $('#result').hidden = true; }
  $('#r-again').onclick = () => { const m = game.mode, o = game.opt; closeResult(); startGame(m, o.pool ? o : undefined); };
  $('#r-done').onclick = () => { closeResult(); quit(); };
  $('#g-close').onclick = () => quit();
  function quit() { clearInterval(timer); game = null; gameEl.hidden = true; showTab(tab); }

  // ============================================================
  // Start
  // ============================================================
  $('#version').textContent = 'Version ' + VERSION + ' · ' + K.length + ' Kreise';
  showTab('play');
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
