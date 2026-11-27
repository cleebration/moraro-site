/**
 * Weichensteller (Auftrag 446): Tagesstrecke für alle gleich, Serie, Teilen-Text, DE/EN.
 * Der Kern des Spiels hat keine DOM-Abhängigkeit und wird direkt importiert.
 */
import assert from "node:assert";
import { readFileSync } from "node:fs";
import * as W from "../public/assets/spiele/weichensteller.js";

let bestanden = 0;
const ok = (b, t) => { assert.ok(b, t); console.log("  ✓ " + t); bestanden++; };
console.log("\nSpiel Weichensteller\n");

const a = W.erzeuge(W.dailySeed("2026-11-27")), b = W.erzeuge(W.dailySeed("2026-11-27")), c = W.erzeuge(W.dailySeed("2026-11-28"));
assert.deepStrictEqual(a, b);
assert.notDeepStrictEqual(a, c);
ok(true, "Tagesstrecke: gleicher Tag = gleiche Strecke, anderer Tag = andere");
assert.notDeepStrictEqual(W.erzeuge(), W.erzeuge());
ok(true, "freies Spiel bleibt zufällig");

for (let i = 0; i < 40; i++) {
  const st = W.erzeuge(i % 2 ? undefined : W.dailySeed("2027-01-" + String(1 + i).padStart(2, "0")));
  assert.strictEqual(st.feld.length, W.H); assert.ok(st.feld.every((z) => z.length === W.B));
  assert.ok(st.startR >= 0 && st.startR < W.H && st.zielR >= 0 && st.zielR < W.H);
  assert.ok(!W.geloest(st), "Strecke startet ungelöst");
}
ok(true, "40 Strecken: Maße stimmen, Start/Ziel im Feld, beginnen ungelöst");

// Lösbarkeit: Tiefensuche über Drehungen entlang des Weges vom Start (klein genug bei 6×5)
function loesbar(st) {
  const f = st.feld.map((z) => z.slice());
  const rot = (m) => ((m << 1) | (m >> 3)) & 15;
  const D = { 1: [-1, 0, 4], 2: [0, 1, 8], 4: [1, 0, 1], 8: [0, -1, 2] };
  const besucht = new Set();
  function geh(r, c, von) {
    if (r < 0 || r >= W.H || c < 0 || c >= W.B || besucht.has(r + "," + c)) return false;
    besucht.add(r + "," + c);
    let m = f[r][c];
    for (let k = 0; k < 4; k++, m = rot(m)) {
      if (!(m & von)) continue;
      const aus = m & ~von;
      if (r === st.zielR && c === W.B - 1 && aus === 2) { besucht.delete(r + "," + c); return true; }
      const [dr, dc, gg] = D[aus];
      if (geh(r + dr, c + dc, gg)) { besucht.delete(r + "," + c); return true; }
    }
    besucht.delete(r + "," + c); return false;
  }
  return geh(st.startR, 0, 8);
}
for (const tag of ["2026-11-27", "2026-11-28", "2026-12-24", "2027-02-28"]) assert.ok(loesbar(W.erzeuge(W.dailySeed(tag))), tag + " lösbar");
ok(true, "Tagesstrecken sind lösbar");

const st = {};
W.addDailyWin(st, "2026-11-27", 14); assert.strictEqual(st.daily.streak, 1);
W.addDailyWin(st, "2026-11-27", 9); assert.strictEqual(st.daily.streak, 1); assert.strictEqual(st.daily.geloest, 1);
W.addDailyWin(st, "2026-11-28", 11); assert.strictEqual(st.daily.streak, 2); assert.strictEqual(st.daily.besteZuege, 11);
W.addDailyWin(st, "2026-12-01", 20); assert.strictEqual(st.daily.streak, 1); assert.strictEqual(st.daily.best, 2); assert.strictEqual(st.daily.geloest, 3);
assert.strictEqual(W.currentStreak(st, "2026-12-02"), 1); assert.strictEqual(W.currentStreak(st, "2026-12-03"), 0);
assert.strictEqual(W.prevDay("2026-03-01"), "2026-02-28"); assert.strictEqual(W.prevDay("2027-01-01"), "2026-12-31");
ok(true, "Serie: Tage in Folge, kein Doppelzählen, reißt bei Lücke");

assert.strictEqual(W.dayKey(new Date("2026-11-27T23:30:00Z")), "2026-11-28");
assert.strictEqual(W.dayKey(new Date("2026-07-01T21:59:00Z")), "2026-07-01");
assert.strictEqual(W.dayKey(new Date("2026-07-01T22:01:00Z")), "2026-07-02");
ok(true, "Tageswechsel nach Wiener Zeit (Winter- und Sommerzeit)");

const de = W.teilText("de", "tag", "2026-11-27", 14, 3), en = W.teilText("en", "tag", "2026-11-27", 14, 1);
assert.ok(de.includes("27.11.2026") && de.includes("14 Züge") && de.includes("3 Tage") && de.endsWith("https://moraro.world/weichensteller"), de);
assert.ok(en.includes("2026-11-27") && en.includes("14 moves") && !en.includes("days"), en);
assert.ok(W.teilText("de", "frei", null, 7, 0).includes("7 Zügen"));
ok(true, "Teilen-Text DE/EN mit Datum, Zügen, Serie und Link");

assert.deepStrictEqual(Object.keys(W.TXT.de).sort(), Object.keys(W.TXT.en).sort());
for (const k of Object.keys(W.TXT.de)) assert.strictEqual(typeof W.TXT.de[k], typeof W.TXT.en[k], k);
ok(true, "DE und EN haben dieselben Texte");
assert.strictEqual(W.sprache({ cookie: "x=1; cleeb_lang=en", documentElement: { lang: "de" } }), "en");
assert.strictEqual(W.sprache({ cookie: "cleeb_lang=de", documentElement: { lang: "en" } }), "de");
assert.strictEqual(W.sprache({ cookie: "", documentElement: { lang: "de" } }), "de");
assert.strictEqual(W.sprache({ cookie: "", documentElement: { lang: "en-GB" } }), "en");
ok(true, "Sprache: Cookie cleeb_lang vor Seitensprache");

const q = readFileSync(new URL("../public/assets/spiele/weichensteller.js", import.meta.url), "utf8");
assert.ok(!/fetch\(|sendBeacon|XMLHttpRequest/.test(q), "Spiel sendet nichts");
const ds = readFileSync(new URL("../src/pages/datenschutz.html", import.meta.url), "utf8");
for (const k of q.match(/'moraro-weichen-[a-z]+'/g)) assert.ok(ds.includes(k.slice(1, -1)), "Datenschutz nennt " + k);
ok(true, "keine Netzwerkaufrufe; alle Speicher-Schlüssel im Datenschutztext");

console.log(`\n${bestanden} Prüfungen bestanden\n`);
