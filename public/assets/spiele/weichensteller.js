// cleebration Markenspiel (weichensteller) – eine Datei, keine Abhängigkeiten. Claude, Chat MyProj Eggstra, 08.11.2026.
// Ausbau Auftrag 446 (Leitstand, 27.11.2026): Tagesstrecke, Serie/Statistik, Teilen, DE/EN – Spielmechanik unverändert.
const lies = (k, f) => { try { const v = localStorage.getItem(k); return v == null ? f : JSON.parse(v) } catch { return f } };
const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} };
const mischen = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
let actx = null;
function audio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch { actx = null } return actx }
function ton(f, dauer = .15, typ = 'triangle', laut = .2, wann = 0) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + wann, o = a.createOscillator(), g = a.createGain();
  o.type = typ; o.frequency.value = f; g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(.0001, t + dauer);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dauer + .02);
}
const $ = (s, el = document) => el.querySelector(s);
const CSS = `
.sp{background:var(--sp-bg,#16131F);color:var(--sp-ink,#F5F2FF);border-radius:18px;padding:18px;display:flex;flex-direction:column;gap:12px;font-family:var(--sp-font-body,system-ui,sans-serif);max-width:760px;margin:0 auto;min-height:380px}
.sp-hud{display:flex;flex-wrap:wrap;gap:8px;font-size:.88rem}
.sp-hud span{background:rgba(255,255,255,.1);padding:4px 10px;border-radius:8px;font-variant-numeric:tabular-nums}
.sp-mitte{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center}
.sp-hinweis{font-size:.88rem;opacity:.75;margin:0}
.sp-btn{font:700 1rem var(--sp-font-body,system-ui,sans-serif);border:0;border-radius:12px;padding:11px 20px;cursor:pointer;background:var(--sp-akzent,#E8443A);color:var(--sp-akzent-ink,#fff)}
.sp-btn:focus-visible,.sp button:focus-visible{outline:3px solid var(--sp-akzent2,#F2A30E);outline-offset:2px}
.sp canvas{display:block;width:100%;height:auto;border-radius:12px;touch-action:manipulation;user-select:none;-webkit-user-select:none;max-width:100%}
.sp-gross{font-family:var(--sp-font-display,inherit);font-size:clamp(1.3rem,5vw,2rem);line-height:1.15}
@media(prefers-reduced-motion:reduce){.sp *{transition:none!important;animation:none!important}}
`;
function stil(extra = '') {
  if (!document.getElementById('sp-stil')) { const s = document.createElement('style'); s.id = 'sp-stil'; s.textContent = CSS; document.head.appendChild(s) }
  if (extra) { const s = document.createElement('style'); s.textContent = extra; document.head.appendChild(s) }
}
function leinwand(cv, w, h) { const c = cv.getContext('2d'); if (!c) return null; const d = Math.min(devicePixelRatio || 1, 2); cv.width = w * d; cv.height = h * d; c.scale(d, d); if (!c.roundRect) c.roundRect = function (x, y, ww, hh) { this.rect(x, y, ww, hh) }; return c }
// MoRaRo – Weichensteller: Gleisstücke drehen, bis der Zug vom grünen zum roten Bahnhof durchkommt.
// Ausbau Auftrag 446: Tagesstrecke (für alle gleich, Wiener Datum), Serie/Statistik, Teilen, DE/EN.
const N = 1, E = 2, S = 4, W = 8;
const rot = m => ((m << 1) | (m >> 3)) & 15;
const gegen = { 1: 4, 2: 8, 4: 1, 8: 2 };
const schritt = { 1: [-1, 0], 2: [0, 1], 4: [1, 0], 8: [0, -1] };
export const B = 6, H = 5;

// ---------- Kern (ohne DOM, getestet in test/weichensteller.test.mjs) ----------
export function hash(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
export function seedRng(a) { a >>>= 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const ZONE = 'Europe/Vienna';
export function dayKey(d = new Date()) {
  try { return new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d) }
  catch { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
}
export function prevDay(key) { const [y, m, d] = key.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10) }
export const dailySeed = day => hash('weichensteller|' + day);
export const datumText = (day, L) => { const [y, m, d] = day.split('-'); return L === 'en' ? `${y}-${m}-${d}` : `${+d}.${+m}.${y}` };

function erzeugeEinmal(R) {
  const startR = Math.floor(R() * H);
  let r = startR, c = 0; const pfad = [[r, c]]; const besucht = new Set([r + ',' + c]);
  while (c < B - 1) {
    const m = [[r, c + 1], [r, c + 1]];
    if (r > 0 && !besucht.has((r - 1) + ',' + c)) m.push([r - 1, c]);
    if (r < H - 1 && !besucht.has((r + 1) + ',' + c)) m.push([r + 1, c]);
    [r, c] = m[Math.floor(R() * m.length)]; besucht.add(r + ',' + c); pfad.push([r, c]);
  }
  const zielR = r;
  const feld = Array.from({ length: H }, () => Array.from({ length: B }, () => (R() < .5 ? N | S : N | E)));
  pfad.forEach(([pr, pc], k) => {
    const vor = k === 0 ? [pr, pc - 1] : pfad[k - 1], nach = k === pfad.length - 1 ? [pr, pc + 1] : pfad[k + 1];
    const ri = ([ar, ac]) => ar < pr ? N : ar > pr ? S : ac > pc ? E : W;
    feld[pr][pc] = ri(vor) | ri(nach);
  });
  for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) { let m = feld[y][x]; for (let k = 1 + Math.floor(R() * 3); k > 0; k--) m = rot(m); feld[y][x] = m }
  return { feld, startR, zielR };
}
export function verbunden(st) {
  const { feld, startR } = st, ok = new Set(), q = [];
  if (feld[startR][0] & W) { q.push([startR, 0]); ok.add(startR + ',0') }
  while (q.length) {
    const [r, c] = q.shift();
    for (const d of [N, E, S, W]) {
      if (!(feld[r][c] & d)) continue;
      const [dr, dc] = schritt[d], nr = r + dr, nc = c + dc;
      if (nr < 0 || nr >= H || nc < 0 || nc >= B || !(feld[nr][nc] & gegen[d]) || ok.has(nr + ',' + nc)) continue;
      ok.add(nr + ',' + nc); q.push([nr, nc]);
    }
  }
  return ok;
}
export const geloest = (st, ok = verbunden(st)) => !!(ok.has(st.zielR + ',' + (B - 1)) && (st.feld[st.zielR][B - 1] & E));
// seed == null: jedes Mal anders · seed gesetzt: für alle dieselbe Strecke
export function erzeuge(seed) {
  const R = seed == null ? Math.random : seedRng(seed);
  let st = erzeugeEinmal(R); while (geloest(st)) st = erzeugeEinmal(R);
  return st;
}
export const dreh = (st, r, c) => { st.feld[r][c] = rot(st.feld[r][c]) };
// Serie: Tage in Folge mit gelöster Tagesstrecke
export function addDailyWin(stat, day, zuege) {
  stat.daily = stat.daily || { last: null, streak: 0, best: 0, geloest: 0, besteZuege: 0 };
  const d = stat.daily;
  if (d.last === day) return stat;
  d.streak = d.last === prevDay(day) ? d.streak + 1 : 1;
  d.last = day; d.geloest = (d.geloest || 0) + 1;
  if (d.streak > (d.best || 0)) d.best = d.streak;
  if (zuege > 0 && (!d.besteZuege || zuege < d.besteZuege)) d.besteZuege = zuege;
  return stat;
}
export function currentStreak(stat, today) { const d = stat && stat.daily; if (!d || !d.last) return 0; return (d.last === today || d.last === prevDay(today)) ? d.streak : 0 }
export const URL_SPIEL = 'https://moraro.world/weichensteller';
export function teilText(L, modus, day, zuege, serie) {
  const T = TXT[L] || TXT.de;
  return (modus === 'tag' ? T.shareTag(datumText(day, L), zuege, serie) : T.shareFrei(zuege)) + '\n' + URL_SPIEL;
}
export function sprache(doc = globalThis.document) {
  try { const m = (doc.cookie || '').match(/(?:^|; )cleeb_lang=(de|en)/); if (m) return m[1] } catch {}
  try { const l = (doc.documentElement.lang || 'de').toLowerCase(); return l.startsWith('en') ? 'en' : 'de' } catch { return 'de' }
}
export const TXT = {
  de: {
    strecke: n => 'Strecke ' + n, zuege: n => 'Züge ' + n, geschafft: n => 'Geschafft ' + n, serie: n => 'Serie ' + n,
    tag: 'Tagesstrecke', frei: 'Freies Spiel', modi: 'Spielart', sprache: 'Sprache',
    hinweis: 'Tippe Gleise an, um sie zu drehen. Verbinde den grünen Bahnhof links mit dem roten rechts.',
    dayline: d => 'Tagesstrecke vom ' + d + ' – heute für alle dieselbe.',
    gewonnen: 'Freie Fahrt!', inZuegen: n => 'In ' + n + ' Zügen gestellt.', weiter: 'Nächste Strecke', zumFreien: 'Freies Spiel',
    doneToday: 'Heute schon gestellt ✓ – morgen gibt es eine neue Strecke.',
    streakLine: n => n > 1 ? n + ' Tage in Folge 🔥' : 'Serie gestartet – morgen weiter!',
    statLine: (g, s, b, z) => 'Tagesstrecken gelöst: ' + g + ' · Serie: ' + s + ' · längste Serie: ' + b + (z ? ' · beste Zugzahl: ' + z : ''),
    teilen: 'Teilen', kopiert: 'Ergebnis kopiert ✓', nichtKopiert: 'Kopieren nicht möglich',
    aria: (r, c) => 'Gleis Reihe ' + r + ', Spalte ' + c + ' drehen',
    shareTag: (d, z, s) => 'Weichensteller · Tagesstrecke ' + d + ' · ' + z + ' Züge' + (s > 1 ? ' · ' + s + ' Tage in Folge' : ''),
    shareFrei: z => 'Weichensteller · Strecke in ' + z + ' Zügen gestellt'
  },
  en: {
    strecke: n => 'Track ' + n, zuege: n => 'Moves ' + n, geschafft: n => 'Solved ' + n, serie: n => 'Streak ' + n,
    tag: 'Daily track', frei: 'Free play', modi: 'Game mode', sprache: 'Language',
    hinweis: 'Tap track pieces to rotate them. Connect the green station on the left with the red one on the right.',
    dayline: d => 'Daily track for ' + d + ' – the same for everyone today.',
    gewonnen: 'All clear!', inZuegen: n => 'Set in ' + n + ' moves.', weiter: 'Next track', zumFreien: 'Free play',
    doneToday: 'Already solved today ✓ – a new track comes tomorrow.',
    streakLine: n => n > 1 ? n + ' days in a row 🔥' : 'Streak started – come back tomorrow!',
    statLine: (g, s, b, z) => 'Daily tracks solved: ' + g + ' · streak: ' + s + ' · longest streak: ' + b + (z ? ' · fewest moves: ' + z : ''),
    teilen: 'Share', kopiert: 'Result copied ✓', nichtKopiert: 'Copying not possible',
    aria: (r, c) => 'Rotate track row ' + r + ', column ' + c,
    shareTag: (d, z, s) => 'Weichensteller · daily track ' + d + ' · ' + z + ' moves' + (s > 1 ? ' · ' + s + ' days in a row' : ''),
    shareFrei: z => 'Weichensteller · track set in ' + z + ' moves'
  }
};

// ---------- Oberfläche ----------
const K_REK = 'moraro-weichen-geschafft', K_TAG = 'moraro-weichen-tag', K_STAT = 'moraro-weichen-statistik', K_MODUS = 'moraro-weichen-modus';
export function mount(root) {
  stil(`.gl-feld{display:grid;gap:4px;width:100%;max-width:540px;margin:0 auto}
.gl-feld button{aspect-ratio:1;max-width:100%;padding:0;border:0;border-radius:6px;background:rgba(255,255,255,.07);cursor:pointer;transition:transform .15s}
.gl-feld button:active{transform:scale(.94)}.gl-feld svg{display:block;width:100%;height:100%}
.gl-kopf{display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center}
.gl-modi{display:flex;flex-wrap:wrap;gap:6px}
.gl-modi button,.gl-lang{font:600 .88rem var(--sp-font-body,system-ui,sans-serif);border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:6px 12px;background:transparent;color:inherit;cursor:pointer}
.gl-modi button[aria-pressed="true"]{background:var(--sp-akzent2,#C9A24A);border-color:var(--sp-akzent2,#C9A24A);color:#1C1B19}
.gl-knoepfe{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.gl-knoepfe .sp-btn.zwei{background:transparent;border:1px solid rgba(255,255,255,.35);color:inherit}`);
  root.classList.add('sp');
  let L = sprache(), T = TXT[L];
  let modus = lies(K_MODUS, 'tag') === 'frei' ? 'frei' : 'tag';
  let st, zuege, level = 1, rek = lies(K_REK, 0), fertig = false, heute, meldung = '';
  let stat = lies(K_STAT, {}); if (!stat || typeof stat !== 'object') stat = {};

  function ladeTag() {
    heute = dayKey(); st = erzeuge(dailySeed(heute)); zuege = 0; fertig = false; meldung = '';
    const g = lies(K_TAG, null);
    if (g && g.day === heute && Array.isArray(g.feld) && g.feld.length === H && g.feld.every(z => Array.isArray(z) && z.length === B)) { st.feld = g.feld; zuege = +g.zuege || 0 }
  }
  function neuFrei() { st = erzeuge(); zuege = 0; fertig = false; meldung = '' }
  const merkeTag = () => { if (modus === 'tag') schreib(K_TAG, { day: heute, feld: st.feld, zuege }) };
  function starte() { modus === 'tag' ? ladeTag() : neuFrei() }

  function kachel(m, an, r, c) {
    const f = an ? 'var(--sp-akzent2,#C9A24A)' : 'rgba(255,255,255,.45)';
    let s;
    if (m === (N | S) || m === (E | W)) {
      const p = { 1: [50, 0], 2: [100, 50], 4: [50, 100], 8: [0, 50] };
      s = [N, E, S, W].filter(d => m & d).map(d => `<line x1="50" y1="50" x2="${p[d][0]}" y2="${p[d][1]}" stroke="${f}" stroke-width="14" stroke-linecap="round"/>`).join('');
    } else {
      const e = { 3: ['50,0', '100,50'], 6: ['100,50', '50,100'], 12: ['50,100', '0,50'], 9: ['0,50', '50,0'] }[m];
      s = `<path d="M${e[0]} Q50,50 ${e[1]}" fill="none" stroke="${f}" stroke-width="14" stroke-linecap="round"/>`;
    }
    const sr = (c === 0 && r === st.startR) ? '<rect x="0" y="36" width="10" height="28" fill="#2E9E5B"/>' : (c === B - 1 && r === st.zielR) ? '<rect x="90" y="36" width="10" height="28" fill="var(--sp-akzent,#B3261E)"/>' : '';
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${s}${sr}</svg>`;
  }
  function statZeile() {
    const d = stat.daily || {};
    return T.statLine(d.geloest || 0, currentStreak(stat, heute || dayKey()), d.best || 0, d.besteZuege || 0);
  }
  function zeichne() {
    const ok = verbunden(st); fertig = geloest(st, ok);
    const hud = modus === 'tag'
      ? `<span>${datumText(heute, L)}</span><span>${T.zuege(zuege)}</span><span>${T.serie(currentStreak(stat, heute))}</span>`
      : `<span>${T.strecke(level)}</span><span>${T.zuege(zuege)}</span><span>${T.geschafft(rek)}</span>`;
    const unten = fertig
      ? `<p class="sp-gross">${T.gewonnen}</p><p class="sp-hinweis">${T.inZuegen(zuege)}${modus === 'tag' ? ' ' + T.streakLine(currentStreak(stat, heute)) : ''}</p>
         <div class="gl-knoepfe"><button type="button" class="sp-btn" data-teilen>${T.teilen}</button>${modus === 'tag' ? `<button type="button" class="sp-btn zwei" data-frei>${T.zumFreien}</button>` : `<button type="button" class="sp-btn zwei" data-weiter>${T.weiter}</button>`}</div>
         ${modus === 'tag' ? `<p class="sp-hinweis">${T.doneToday}</p><p class="sp-hinweis">${statZeile()}</p>` : ''}`
      : `<p class="sp-hinweis">${modus === 'tag' ? T.dayline(datumText(heute, L)) + ' ' : ''}${T.hinweis}</p>`;
    root.lang = L;
    root.innerHTML = `<div class="gl-kopf"><div class="gl-modi" role="group" aria-label="${T.modi}"><button type="button" data-modus="tag" aria-pressed="${modus === 'tag'}">${T.tag}</button><button type="button" data-modus="frei" aria-pressed="${modus === 'frei'}">${T.frei}</button></div>
      <button type="button" class="gl-lang" data-lang aria-label="${T.sprache}: ${L === 'de' ? 'English' : 'Deutsch'}">${L === 'de' ? 'EN' : 'DE'}</button></div>
      <div class="sp-hud">${hud}</div>
      <div class="sp-mitte"><div class="gl-feld" style="grid-template-columns:repeat(${B},1fr)">
      ${st.feld.map((z, r) => z.map((m, c) => `<button type="button" data-r="${r}" data-c="${c}" aria-label="${T.aria(r + 1, c + 1)}"${fertig ? ' disabled' : ''}>${kachel(m, ok.has(r + ',' + c), r, c)}</button>`).join('')).join('')}</div>
      ${unten}<p class="sp-hinweis" data-meldung aria-live="polite">${meldung}</p></div>`;
    root.querySelectorAll('.gl-feld button').forEach(b => b.onclick = () => {
      if (fertig) return;
      if (modus === 'tag' && heute !== dayKey()) { ladeTag(); zeichne(); return }
      dreh(st, +b.dataset.r, +b.dataset.c); zuege++; ton(520, .06, 'square', .05); merkeTag();
      if (geloest(st)) {
        rek++; schreib(K_REK, rek);
        if (modus === 'tag') { addDailyWin(stat, heute, zuege); schreib(K_STAT, stat) }
        [523, 659, 784].forEach((f, k) => ton(f, .2, 'triangle', .15, k * .1));
      }
      zeichne();
    });
    root.querySelectorAll('[data-modus]').forEach(b => b.onclick = () => { if (b.dataset.modus === modus) return; modus = b.dataset.modus; schreib(K_MODUS, modus); starte(); zeichne() });
    $('[data-lang]', root).onclick = () => { L = L === 'de' ? 'en' : 'de'; T = TXT[L]; meldung = ''; zeichne(); $('[data-lang]', root).focus() };
    const w = $('[data-weiter]', root); if (w) w.onclick = () => { level++; neuFrei(); zeichne() };
    const fr = $('[data-frei]', root); if (fr) fr.onclick = () => { modus = 'frei'; schreib(K_MODUS, modus); neuFrei(); zeichne() };
    const t = $('[data-teilen]', root); if (t) t.onclick = () => teile();
  }
  async function teile() {
    const text = teilText(L, modus, heute, zuege, currentStreak(stat, heute));
    try { if (navigator.share) { await navigator.share({ text }); return } } catch (e) { if (e && e.name === 'AbortError') return }
    try { await navigator.clipboard.writeText(text); meldung = T.kopiert } catch { meldung = T.nichtKopiert }
    const m = $('[data-meldung]', root); if (m) m.textContent = meldung;
  }
  heute = dayKey(); starte(); zeichne();
  return () => {};
}
