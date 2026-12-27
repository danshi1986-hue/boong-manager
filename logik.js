/* Chantis Boong-Manager – reine Spiellogik (ohne DOM), in Node testbar.
   Mechanik nach der Recherche zum Vorbild von 1996: Prozent-Stärken,
   3 Spieler-Typen (80/90/100), Spielweise fair/aggressiv/brutal,
   Manag-o-meter, DM-Wirtschaft, Wetten, Pokal mit 40 Vereinen. */
'use strict';
const D = (typeof require !== 'undefined') ? require('./daten.js') : null;
var LIGA_VEREINE = D ? D.LIGA_VEREINE : window.LIGA_VEREINE;
var POKAL_VEREINE = D ? D.POKAL_VEREINE : window.POKAL_VEREINE;
var SPIELER_NAMEN = D ? D.SPIELER_NAMEN : window.SPIELER_NAMEN;
var VORNAMEN = D ? D.VORNAMEN : window.VORNAMEN;
var SPONSOREN = D ? D.SPONSOREN : window.SPONSOREN;
var ESSWAREN = D ? D.ESSWAREN : window.ESSWAREN;
var FANWAREN = D ? D.FANWAREN : window.FANWAREN;
var EREIGNISSE = D ? D.EREIGNISSE : window.EREIGNISSE;
var SCHIRIS = D ? D.SCHIRIS : window.SCHIRIS;

/* ---------- Zufall (samenbar, mulberry32) ---------- */
function rngAus(state) {
  state.rngSeed = (state.rngSeed + 0x6D2B79F5) >>> 0;
  let t = state.rngSeed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rz(state, min, max) { return min + rngAus(state) * (max - min); }
function ri(state, min, max) { return Math.floor(rz(state, min, max + 1)); }
function wahl(state, arr) { return arr[Math.floor(rngAus(state) * arr.length)]; }
function poisson(state, lambda) {
  const L = Math.exp(-lambda); let k = 0, p = 1;
  do { k++; p *= rngAus(state); } while (p > L && k < 12);
  return k - 1;
}
function dm(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

/* ---------- Spieler-Erzeugung ---------- */
let spielerIdZaehler = 1;
function neuerSpieler(state, pos, basisForm, opts) {
  opts = opts || {};
  const typWurf = rngAus(state);
  const typ = typWurf < 0.34 ? 80 : (typWurf < 0.78 ? 90 : 100);
  const talent = ri(state, 5, 100);
  const form = Math.min(typ, Math.max(18, Math.round(basisForm + rz(state, -12, 8))));
  const alter = opts.alter || ri(state, 18, 34);
  const tams = { T: 12, A: 25, M: 25, S: 25 };
  tams[pos] = ri(state, 78, 100);
  const neben = ['T', 'A', 'M', 'S'].filter(p => p !== pos);
  neben.forEach(p => { tams[p] = p === 'T' ? ri(state, 2, 20) : ri(state, 25, 70); });
  const gehalt = Math.round((typ * (0.45 + form / 100) * 84) / 10) * 10;
  return {
    id: spielerIdZaehler++, nr: 0,
    name: opts.name || wahl(state, VORNAMEN) + ' ' + wahl(state, SPIELER_NAMEN),
    pos, typ, talent, form, alter, gehalt,
    vertrag: ri(state, 20, 68), verletzt: 0, gesperrt: 0,
    tams, aktiv: false, tore: 0, spiele: 0, gelb: 0, rot: 0
  };
}
function kaderErzeugen(state, verein, schwierigkeit) {
  const basis = verein[2] + 8;
  const faktor = schwierigkeit === 'leicht' ? 1.03 : (schwierigkeit === 'mittel' ? 0.95 : 0.85);
  const kader = [];
  const plan = ['T', 'T', 'T', 'A', 'A', 'A', 'A', 'A', 'M', 'M', 'M', 'M', 'M', 'S', 'S', 'S', 'S', 'S'];
  const namen = new Set();
  plan.forEach(pos => {
    let sp;
    do { sp = neuerSpieler(state, pos, basis * faktor); } while (namen.has(sp.name));
    namen.add(sp.name);
    if (schwierigkeit === 'schwer') sp.gehalt = Math.round(sp.gehalt * 1.25 / 10) * 10; // „überteuert“
    kader.push(sp);
  });
  kader.forEach((sp, i) => { sp.nr = i + 1; });
  return kader;
}
function standardAufstellung(state) {
  const k = state.kader;
  k.forEach(sp => sp.aktiv = false);
  const verf = p => k.filter(sp => sp.pos === p && !sp.verletzt && !sp.gesperrt)
                     .sort((a, b) => effektiv(state, b) - effektiv(state, a));
  const nimm = (liste, n) => liste.slice(0, n).forEach(sp => sp.aktiv = true);
  nimm(verf('T'), 1); nimm(verf('A'), 4); nimm(verf('M'), 4); nimm(verf('S'), 2);
  // Falls eine Reihe zu dünn ist (Verletzungen), mit anderen Reihen auffüllen
  let aktive = k.filter(sp => sp.aktiv);
  if (aktive.length < 11) {
    k.filter(sp => !sp.aktiv && !sp.verletzt && !sp.gesperrt)
     .sort((a, b) => effektiv(state, b) - effektiv(state, a))
     .slice(0, 11 - aktive.length).forEach(sp => sp.aktiv = true);
  }
}
function effektiv(state, sp) {
  if (sp.verletzt > 0 || sp.gesperrt > 0) return 0;
  const altersMalus = sp.alter > 32 ? (sp.alter - 32) * 3 : 0;
  return Math.max(5, sp.form - altersMalus) * (0.6 + 0.4 * (sp.tams[sp.pos] / 100));
}

/* ---------- Spieler-Figuren (prozedurale Comic-Zeichnung, v1.1) ----------
   figurParameter bildet die SICHTBARE Stärke (%) auf Körper-Parameter ab:
   schwach = dick, ungepflegt, hängend · stark = athletisch, gepflegt, aufrecht.
   Alle Form-Parameter sind monoton in der Stärke, damit Form-Änderungen
   (Training, Verletzung) an der Figur ablesbar sind. Die individuellen
   Merkmale (Haut, Haar) kommen aus einer stabilen Zufalls-Seed (Spieler-ID),
   damit jeder Spieler bei jedem Anzeigen gleich aussieht. */
function _mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function figurParameter(staerke, seed) {
  const s = Math.max(0, Math.min(100, Number(staerke) || 0));
  // t = Athletik-Faktor: 0 bei ≤35 %, 1 bei ≥95 %, dazwischen linear
  const t = Math.max(0, Math.min(1, (s - 35) / 60));
  const f = 1 - t; // Fett-/Schlapp-Faktor
  const lerp = (a, b) => a + (b - a) * t;
  const rnd = _mulberry32((Math.abs(Math.round(seed || 0)) * 2654435761) >>> 0);
  return {
    staerke: s, t,
    schulterHalb: lerp(19, 30),        // schmale hängende → breite Schultern
    schulterY: lerp(61, 50),           // tief (hängend) → hoch (aufrecht)
    bauchHalb: lerp(37, 18),           // dicker Bauch → flach
    tailleHalb: lerp(31, 17),          // breit → schmale Taille
    kopfRx: lerp(21, 16.5),            // rundes Vollmond-Gesicht → markant
    kopfRy: lerp(21, 19.5),
    doppelkinn: Math.max(0, (0.55 - t) / 0.55),   // Sichtbarkeit 0..1
    stoppeln: Math.max(0, (0.45 - t) / 0.45),     // Stoppelbart-Sichtbarkeit
    schweiss: t < 0.35 ? 1 : 0,
    augenOffen: lerp(0.3, 1),          // müde Schlitze → strahlende Augen
    augenVersatz: f * 2.2,             // schiefer Blick bei Schwäche
    mundArt: t < 0.33 ? 'zahnluecke' : (t < 0.68 ? 'neutral' : 'laecheln'),
    brauenHoch: lerp(-2.5, 1.5),       // hängende → wache Augenbrauen
    armDicke: lerp(6.5, 12),           // dünne Ärmchen → definierte Arme
    bizeps: t,                         // Muskel-Wölbung 0..1
    beinHalb: lerp(8.5, 7),            // kurze dicke → lange definierte Beine
    waden: t,                          // Waden-Wölbung 0..1
    neigung: f * 4,                    // Vorwärts-Neigung (Grad) bei Schwäche
    haut: Math.floor(rnd() * 4),
    haarFarbe: Math.floor(rnd() * 5),
    haarStil: Math.floor(rnd() * 5)    // 0 voll, 1 kurz, 2 Glatze, 3 wirr, 4 Scheitel
  };
}

/* ---------- Spielstand ---------- */
function neuerSpielstand(managerName, managerTyp, vereinIdx, schwierigkeit, seed) {
  const state = {
    version: 1, rngSeed: (seed || Date.now()) >>> 0,
    managerName: managerName || 'Trainer', managerTyp, schwierigkeit,
    vereinIdx, saison: 1, status: 'aktiv',
    kapital: 0, managOMeter: 12,
    kader: [], spielweise: 'fair',
    teamForm: LIGA_VEREINE.map(() => 0),
    training: { massage: 4, technik: 3, kondition: 3 },
    zustand: { motivation: 55, technik: 55, kondition: 55 },
    personal: { cotrainer: -1, masseurin: -1, sekretaerin: -1, verkauf: -1 },
    spieltage: [], kalender: [], kalenderIdx: 0,
    pokal: null, pokalHistorie: [],
    sponsoren: { trikot: null, banden: [null, null, null, null, null, null, null, null] },
    angeboteTrikot: [], angeboteBanden: [],
    transfer: { besuche: 0, aktionen: 0 }, markt: [], verkaufsAngebote: [],
    stadion: { tribuene: 1, anzeigetafel: 0, licht: 0, rasen: 1, studio: 0, bau: null },
    preise: { erm: 5, steh: 10, sitz: 15, trib: 25, ssteh: 150, ssitz: 250, strib: 350, loge: 1000 },
    lagerEssen: ESSWAREN.map(() => 0), lagerFan: FANWAREN.map(() => 0),
    vipStufe: 1, cheerStufe: 1,
    wette: null, freundschaft: null,
    bilanzGesamt: [], bilanzSpieltag: [], memo: [],
    statistik: { verlauf: [], titel: [] }, saisonTermin: 0,
    zeitungsQuote: 2.5, expertenTipp: '',
    letzterSpieltagText: '', saisonStartKapital: 0
  };
  const verein = LIGA_VEREINE[vereinIdx];
  state.kapital = 4200000 + verein[2] * 30000;
  if (schwierigkeit === 'leicht') state.kapital += 500000;
  if (schwierigkeit === 'schwer') state.kapital -= 500000;
  state.saisonStartKapital = state.kapital;
  state.kader = kaderErzeugen(state, verein, schwierigkeit);
  standardAufstellung(state);
  saisonPlanErstellen(state);
  pokalNeuStarten(state);
  marktErzeugen(state);
  sponsorenAngeboteErzeugen(state, true);
  freundschaftsAngebotPruefen(state);
  zeitungErzeugen(state);
  state.bilanzGesamt.push({ text: 'Startkapital', betrag: state.kapital });
  state.bilanzSpieltag.push({ text: 'Startkapital', betrag: state.kapital });
  memo(state, 'Saison ' + saisonName(state) + ' – ' + state.managerName + ' übernimmt ' + verein[0] + '. Viel Glück, Chef!');
  return state;
}
function saisonName(state) { return (1995 + state.saison) + ' / ' + (1996 + state.saison); }
function eigenerVerein(state) { return LIGA_VEREINE[state.vereinIdx]; }

/* ---------- Bilanz & Memo ---------- */
function bilanz(state, text, betrag) {
  const e = { text, betrag: Math.round(betrag) };
  state.bilanzGesamt.push(e); state.bilanzSpieltag.push(e);
  state.kapital += Math.round(betrag);
}
function memo(state, text) { state.memo.unshift(text); if (state.memo.length > 120) state.memo.pop(); }

/* ---------- Spielplan (Round-Robin, 34 Spieltage) ---------- */
function spielplanErstellen() {
  const n = 18;
  const rest = [];
  for (let i = 1; i < n; i++) rest.push(i);
  const runden = [];
  for (let r = 0; r < n - 1; r++) {
    const reihe = [0];
    for (let i = 0; i < n - 1; i++) reihe.push(rest[(i + r) % (n - 1)]);
    const paarungen = [];
    for (let i = 0; i < n / 2; i++) {
      let heim = reihe[i], gast = reihe[n - 1 - i];
      if (r % 2 === 1) { const tmp = heim; heim = gast; gast = tmp; }
      paarungen.push({ heim, gast, ergH: null, ergG: null });
    }
    runden.push(paarungen);
  }
  const alle = [];
  for (let r = 0; r < 17; r++) alle.push({ nr: r + 1, paarungen: runden[r] });
  for (let r = 0; r < 17; r++) {
    alle.push({ nr: 18 + r, paarungen: runden[r].map(p => ({ heim: p.gast, gast: p.heim, ergH: null, ergG: null })) });
  }
  return alle;
}
function saisonPlanErstellen(state) {
  state.spieltage = spielplanErstellen();
  // Kalender: 34 Liga-Spieltags plus Pokalrunden nach Liga-Spieltag 4/10/16/22/28
  const kal = [];
  const pokalNach = { 4: 'R1', 10: 'R2', 16: 'VF', 22: 'HF', 28: 'F' };
  for (let i = 1; i <= 34; i++) {
    kal.push({ typ: 'liga', spieltag: i });
    if (pokalNach[i]) kal.push({ typ: 'pokal', runde: pokalNach[i] });
  }
  state.kalender = kal; state.kalenderIdx = 0;
}
function aktuellerTermin(state) { return state.kalender[state.kalenderIdx] || null; }

/* ---------- Tabelle ---------- */
function tabelleBerechnen(state) {
  const t = LIGA_VEREINE.map((v, i) => ({ idx: i, name: v[0], sp: 0, s: 0, u: 0, n: 0, tp: 0, tg: 0, punkte: 0 }));
  state.spieltage.forEach(st => st.paarungen.forEach(p => {
    if (p.ergH === null) return;
    const h = t[p.heim], g = t[p.gast];
    h.sp++; g.sp++; h.tp += p.ergH; h.tg += p.ergG; g.tp += p.ergG; g.tg += p.ergH;
    if (p.ergH > p.ergG) { h.s++; g.n++; h.punkte += 3; }
    else if (p.ergH < p.ergG) { g.s++; h.n++; g.punkte += 3; }
    else { h.u++; g.u++; h.punkte++; g.punkte++; }
  }));
  t.sort((a, b) => b.punkte - a.punkte || (b.tp - b.tg) - (a.tp - a.tg) || b.tp - a.tp);
  t.forEach((e, i) => e.platz = i + 1);
  return t;
}
function eigenerPlatz(state) {
  const t = tabelleBerechnen(state);
  const e = t.find(x => x.idx === state.vereinIdx);
  return e ? e.platz : 18;
}

/* ---------- Teamstärken ---------- */
function kiStaerke(state, vereinIdx) {
  const v = LIGA_VEREINE[vereinIdx];
  const form = state.teamForm ? (state.teamForm[vereinIdx] || 0) : 0;
  return v[2] + 2 + form + Math.sin(state.kalenderIdx * 7 + vereinIdx * 13) * 1.4;
}
function aufstellungsStaerke(state) {
  const aktive = state.kader.filter(sp => sp.aktiv);
  if (aktive.length === 0) return { gesamt: 0, angriff: 0, abwehr: 0, anzahl: 0 };
  const eff = sp => effektiv(state, sp);
  const tor = aktive.filter(sp => sp.pos === 'T');
  const abw = aktive.filter(sp => sp.pos === 'A');
  const mit = aktive.filter(sp => sp.pos === 'M');
  const stu = aktive.filter(sp => sp.pos === 'S');
  const mittel = l => l.length ? l.reduce((s, sp) => s + eff(sp), 0) / l.length : 40;
  const angriff = (mittel(mit) * 0.45 + mittel(stu) * 0.55);
  const abwehr = (mittel(tor) * 0.4 + mittel(abw) * 0.6);
  let gesamt = aktive.reduce((s, sp) => s + eff(sp), 0) / aktive.length;
  gesamt += (gesamtZustand(state) - 55) / 8;
  let ang = angriff + (gesamtZustand(state) - 55) / 12;
  if (state.spielweise === 'aggressiv') ang += 1.6;
  if (state.spielweise === 'brutal') ang += 3.2;
  return { gesamt, angriff: ang, abwehr, anzahl: aktive.length };
}
function gesamtZustand(state) {
  const z = state.zustand;
  return Math.round((z.motivation + z.technik + z.kondition) / 3);
}

/* ---------- Pokal ---------- */
function pokalNeuStarten(state) {
  // 32 von 40 Teams in Runde 1 (eigener Verein immer dabei), Rest hat Freilos ins Achtelfinale-Feld
  const alle = LIGA_VEREINE.map((v, i) => ({ liga: true, idx: i, name: v[0], staerke: v[2] }))
    .concat(POKAL_VEREINE.map((v, i) => ({ liga: false, idx: i, name: v[0], staerke: v[2] })));
  const eigene = alle[state.vereinIdx];
  const andere = alle.filter(t => t !== eigene);
  // Mischen mit RNG; 32 der 40 Teams spielen die 1. Runde (wie im Vorbild-Screenshot)
  for (let i = andere.length - 1; i > 0; i--) { const j = Math.floor(rngAus(state) * (i + 1)); const tmp = andere[i]; andere[i] = andere[j]; andere[j] = tmp; }
  const teilnehmer = [eigene].concat(andere.slice(0, 31));
  state.pokal = { runde: 'R1', teilnehmer, paarungen: {}, ergebnisse: {}, userAlive: true, sieger: null, userSpiele: {} };
  pokalRundeAuslosen(state, 'R1');
}
function pokalTeamName(t) { return t.name; }
function pokalRundeAuslosen(state, runde) {
  const p = state.pokal;
  let feld;
  if (runde === 'R1') feld = p.teilnehmer.slice();
  else feld = p.ergebnisse[vorrunde(runde)].filter(x => x.sieger).map(x => x.sieger);
  for (let i = feld.length - 1; i > 0; i--) { const j = Math.floor(rngAus(state) * (i + 1)); const tmp = feld[i]; feld[i] = feld[j]; feld[j] = tmp; }
  const paarungen = [];
  for (let i = 0; i < feld.length; i += 2) paarungen.push({ heim: feld[i], gast: feld[i + 1], ergH: null, ergG: null, sieger: null });
  p.paarungen[runde] = paarungen; p.runde = runde;
}
function vorrunde(runde) { return { R2: 'R1', VF: 'R2', HF: 'VF', F: 'HF' }[runde] || null; }
function naechstePokalRunde(runde) { return { R1: 'R2', R2: 'VF', VF: 'HF', HF: 'F', F: null }[runde]; }
function pokalTeamStaerke(state, t) {
  if (t.liga && t.idx === state.vereinIdx) return aufstellungsStaerke(state).gesamt;
  return t.staerke + 6 + rz(state, -3, 3);
}

/* ---------- Spielsimulation ---------- */
function erwarteteTore(angriff, abwehrGegner) {
  return Math.min(4.6, Math.max(0.12, 1.38 * Math.exp((angriff - abwehrGegner) / 16)));
}
function simuliereKISpiel(state, powerH, powerA) {
  // powerH/powerA: {angriff, abwehr}
  const lh = erwarteteTore(powerH.angriff, powerA.abwehr);
  const la = erwarteteTore(powerA.angriff, powerH.abwehr);
  return { h: poisson(state, lh), a: poisson(state, la) };
}
function kiPower(state, vereinIdx, heim) {
  const b = kiStaerke(state, vereinIdx);
  return { angriff: b + (heim ? 1.6 : 0), abwehr: b + (heim ? 1.0 : 0), gesamt: b };
}

/* Interaktiver Match-Kontext für das eigene Spiel (minutenweise) */
function matchErstellen(state, gegner, istPokal, userHeim) {
  const eigene = aufstellungsStaerke(state);
  const gPower = gegner.userTeam ? null : (gegner.ligaIdx !== undefined && gegner.ligaIdx !== null
    ? kiPower(state, gegner.ligaIdx, !userHeim)
    : { angriff: gegner.staerke + 6, abwehr: gegner.staerke + 6, gesamt: gegner.staerke + 6 });
  const heimPower = userHeim ? { angriff: eigene.angriff, abwehr: eigene.abwehr } : gPower;
  const gastPower = userHeim ? gPower : { angriff: eigene.angriff, abwehr: eigene.abwehr };
  return {
    minute: 0, halbzeit: false, beendet: false,
    toreH: 0, toreA: 0, istPokal: !!istPokal, userHeim,
    lh: erwarteteTore(heimPower.angriff, gastPower.abwehr),
    la: erwarteteTore(gastPower.angriff, heimPower.abwehr),
    wechselUebrig: 3, ticker: [], gelb: {}, rot: {},
    schiri: wahl(state, SCHIRIS),
    verlängerung: false, elfmeter: null
  };
}
function matchMinute(state, ctx, namen) {
  // namen: {heim, gast, heimSpieler:[], gastSpieler:[]} für Ticker-Texte
  if (ctx.beendet) return [];
  ctx.minute++;
  const ereignisse = [];
  const rest = 90 - ctx.minute + 1;
  const ph = ctx.lh / Math.max(1, 90) * (ctx.minute > 45 && !ctx.halbzeit ? 1 : 1);
  const pa = ctx.la / 90;
  const nameVon = (seite) => {
    const pool = seite === 'H' ? namen.heimSpieler : namen.gastSpieler;
    return pool.length ? pool[Math.floor(rngAus(state) * pool.length)] : 'Ein Spieler';
  };
  const wurf = rngAus(state);
  if (wurf < ph) { ctx.toreH++; ereignisse.push({ art: 'tor', seite: 'H', text: tickerText(state, 'tor', 'H', namen, nameVon('H')) }); }
  else if (wurf < ph + pa) { ctx.toreA++; ereignisse.push({ art: 'tor', seite: 'A', text: tickerText(state, 'tor', 'A', namen, nameVon('A')) }); }
  else if (wurf < ph + pa + 0.055) { ereignisse.push({ art: 'chance', text: tickerText(state, 'chance', rngAus(state) < 0.5 ? 'H' : 'A', namen, nameVon('H')) }); }
  else if (wurf < ph + pa + 0.075) { ereignisse.push({ art: 'sonst', text: tickerText(state, 'sonst', 'H', namen, nameVon('H')) }); }
  else if (wurf < ph + pa + 0.085) { ereignisse.push({ art: 'ecke', text: tickerText(state, 'ecke', 'H', namen, nameVon('H')) }); }
  else if (wurf < ph + pa + 0.093) {
    const brutalFaktor = (namen.userSpielweise === 'brutal') ? 1.9 : (namen.userSpielweise === 'aggressiv' ? 1.35 : 1);
    if (rngAus(state) < 0.55 * brutalFaktor) {
      const streng = ctx.schiri.einstellung === 'streng' ? 1.5 : (ctx.schiri.einstellung === 'locker' ? 0.55 : 1);
      if (rngAus(state) < 0.16 * streng) ereignisse.push({ art: 'rotUser', text: tickerText(state, 'rot', 'H', namen, nameVon(namen.userHeim ? 'H' : 'A')) });
      else ereignisse.push({ art: 'foul', text: tickerText(state, 'foul', 'H', namen, nameVon('H')) });
    }
  }
  else if (wurf < ph + pa + 0.099) {
    ereignisse.push({ art: 'verletzungUser', text: tickerText(state, 'verletzt', 'H', namen, nameVon(namen.userHeim ? 'H' : 'A')) });
  }
  if (ctx.minute === 45) { ctx.halbzeit = true; ereignisse.push({ art: 'halbzeit', text: 'Halbzeit! Es steht ' + ctx.toreH + ' : ' + ctx.toreA + '.' }); }
  if (ctx.minute >= 90) {
    ctx.beendet = true;
    ereignisse.push({ art: 'ende', text: 'Abpfiff! Endstand ' + ctx.toreH + ' : ' + ctx.toreA + '.' });
  }
  return ereignisse;
}
function tickerText(state, art, seite, namen, spielerName) {
  const D2 = (typeof require !== 'undefined') ? require('./daten.js') : window;
  const T = D2.TICKER;
  const heim = namen.heim, gast = namen.gast;
  let pool;
  if (art === 'tor') pool = seite === 'H' ? T.torHeim : T.torGast;
  else pool = T[art] || T.sonst;
  let text = wahl(state, pool);
  text = text.replace('{H}', heim).replace('{G}', gast).replace('{T}', seite === 'H' ? heim : gast).replace('{S}', spielerName);
  return text;
}
/* Pokal-Entscheidung bei Unentschieden: Verlängerung + Elfmeterschießen */
function pokalEntscheidung(state, ctx, powerH, powerA) {
  let h = ctx.toreH, a = ctx.toreA;
  const lh = erwarteteTore(powerH.angriff, powerA.abwehr) / 3;
  const la = erwarteteTore(powerA.angriff, powerH.abwehr) / 3;
  h += poisson(state, lh); a += poisson(state, la);
  let elf = null;
  if (h === a) {
    let ph = 0, pa = 0;
    for (let i = 0; i < 5; i++) { if (rngAus(state) < 0.72) ph++; if (rngAus(state) < 0.7) pa++; }
    while (ph === pa) { if (rngAus(state) < 0.72) ph++; if (rngAus(state) < 0.7) pa++; }
    elf = { h: ph, a: pa };
    return { h, a, siegerSeite: ph > pa ? 'H' : 'A', elf };
  }
  return { h, a, siegerSeite: h > a ? 'H' : 'A', elf };
}

/* ---------- Stadion & Verkauf ---------- */
function stadionKapazitaet(state) { return 14000 + state.stadion.tribuene * 9000 + state.stadion.anzeigetafel * 500; }
function produzieren(state, art, index, betrag) {
  const waren = art === 'essen' ? ESSWAREN : FANWAREN;
  const lager = art === 'essen' ? state.lagerEssen : state.lagerFan;
  const kosten = waren[index][2];
  const stueck = Math.floor(betrag / kosten);
  if (stueck <= 0) return { ok: false, grund: 'Betrag zu klein.' };
  const echteKosten = stueck * kosten;
  if (echteKosten > state.kapital) return { ok: false, grund: 'Nicht genug Kapital.' };
  bilanz(state, 'Produktion ' + waren[index][0], -echteKosten);
  lager[index] += stueck;
  return { ok: true, stueck, kosten: echteKosten };
}
function verkaufNachHeimspiel(state, besucher) {
  // Essbude & Fanshop: Nachfrage hängt von Besuchern, Personal und Spielerstärke ab
  const verkaufsBonus = 1 + (state.personal.verkauf >= 0 ? (PERSONAL_Q(state, 'verkauf') - 1) * 0.18 : 0);
  const talentBonus = 1 + (state.kader.reduce((s, sp) => s + sp.talent, 0) / state.kader.length - 50) / 400;
  let summe = 0;
  const details = [];
  [['essen', ESSWAREN, state.lagerEssen, 0.42], ['fan', FANWAREN, state.lagerFan, 0.3]].forEach(([art, waren, lager, quote]) => {
    waren.forEach((w, i) => {
      if (lager[i] <= 0) return;
      const preisFaktor = Math.max(0.35, 1.25 - w[1] / 60);
      const nachfrage = Math.floor(besucher * quote * preisFaktor * verkaufsBonus * (art === 'fan' ? talentBonus : 1) / waren.length * rz(state, 0.6, 1.4));
      const verkauft = Math.min(lager[i], Math.max(0, nachfrage));
      if (verkauft > 0) { lager[i] -= verkauft; const erloes = verkauft * w[1]; summe += erloes; details.push(w[0] + ': ' + verkauft + '× = ' + dm(erloes) + ' DM'); }
    });
  });
  if (summe > 0) bilanz(state, 'Essbude & Fanshop (Heimspiel)', summe);
  return { summe, details };
}
function PERSONAL_Q(state, rolle) {
  const D2 = (typeof require !== 'undefined') ? require('./daten.js') : window;
  const idx = state.personal[rolle];
  if (idx < 0) return 0;
  return D2.PERSONAL[rolle][idx][2];
}
function ticketEinnahmen(state, gegnerStaerke) {
  const kap = stadionKapazitaet(state);
  const platz = eigenerPlatz(state);
  const preisIndex = (state.preise.steh + state.preise.sitz + state.preise.trib) / 50; // 1.0 = Originalpreise
  let auslastung = 0.76 - (preisIndex - 1) * 0.55 + (10 - platz) * 0.008 + (gegnerStaerke - 55) * 0.006 + state.stadion.anzeigetafel * 0.02 + state.cheerStufe * 0.015;
  auslastung = Math.min(0.99, Math.max(0.3, auslastung));
  const besucher = Math.floor(kap * auslastung);
  const anteile = { erm: 0.14, steh: 0.46, sitz: 0.26, trib: 0.135, loge: 0.005 };
  let einnahmen = 0;
  Object.keys(anteile).forEach(k => { einnahmen += besucher * anteile[k] * state.preise[k]; });
  const vipKosten = [0, 8000, 20000, 40000][state.vipStufe];
  let vipEinnahmen = 0;
  if (state.vipStufe > 0) { vipEinnahmen = vipKosten * (1.25 + auslastung * 0.5 + state.stadion.studio * 0.08); bilanz(state, 'VIP-Betreuung', Math.round(vipEinnahmen - vipKosten)); }
  bilanz(state, 'Ticketverkauf Heimspiel (' + dm(besucher) + ' Zuschauer)', Math.round(einnahmen));
  return { besucher, einnahmen: Math.round(einnahmen) };
}
function saisonkartenVerkauf(state) {
  const kap = stadionKapazitaet(state);
  const faktor = 0.16 + eigenerPlatz(state) * -0.002 + 0.1;
  const stueck = Math.floor(kap * Math.max(0.08, faktor));
  const erloes = Math.floor(stueck * 0.4 * state.preise.ssteh + stueck * 0.35 * state.preise.ssitz + stueck * 0.25 * state.preise.strib);
  bilanz(state, 'Saisonkarten-Verkauf (' + dm(stueck) + ' Stück)', erloes);
  return erloes;
}

/* ---------- Sponsoren ---------- */
function sponsorenAngeboteErzeugen(state, saisonStart) {
  const platz = eigenerPlatz(state);
  const staerke = eigenerVerein(state)[2];
  const sekBonus = 1 + (state.personal.sekretaerin >= 0 ? (PERSONAL_Q(state, 'sekretaerin') - 1) * 0.15 : 0);
  const basis = (staerke - 45) * 1500 + (19 - platz) * 450;
  if (!state.sponsoren.trikot) {
    state.angeboteTrikot = [];
    const n = ri(state, 1, 3);
    for (let i = 0; i < n; i++) {
      state.angeboteTrikot.push({ name: wahl(state, SPONSOREN), proSpieltag: Math.round((basis * rz(state, 0.75, 1.35) * sekBonus) / 100) * 100 });
    }
  }
  state.angeboteBanden = [];
  const freieBanden = state.sponsoren.banden.filter(b => !b).length;
  if (freieBanden > 0) {
    const maxNeu = Math.min(freieBanden, saisonStart ? 4 : ri(state, 0, 3));
    for (let i = 0; i < maxNeu; i++) {
      const dauer = ri(state, 4, 10);
      state.angeboteBanden.push({ name: wahl(state, SPONSOREN), dauer, gesamt: Math.round(basis * dauer * rz(state, 0.10, 0.18) * sekBonus / 100) * 100 });
    }
  }
}
function trikotAnnehmen(state, idx) {
  const a = state.angeboteTrikot[idx]; if (!a) return false;
  state.sponsoren.trikot = { name: a.name, proSpieltag: a.proSpieltag };
  state.angeboteTrikot = [];
  memo(state, 'Trikotwerbung: ' + a.name + ' ziert ab sofort die Brust (' + dm(a.proSpieltag) + ' DM je Spieltag).');
  return true;
}
function bandeAnnehmen(state, idx) {
  const a = state.angeboteBanden[idx]; if (!a) return false;
  const slot = state.sponsoren.banden.findIndex(b => !b);
  if (slot < 0) return false;
  state.sponsoren.banden[slot] = { name: a.name, rest: a.dauer, proSpieltag: Math.round(a.gesamt / a.dauer) };
  state.angeboteBanden.splice(idx, 1);
  memo(state, 'Bandenwerbung: ' + a.name + ' für ' + a.dauer + ' Spieltage (' + dm(a.gesamt) + ' DM gesamt).');
  return true;
}

/* ---------- Transfermarkt ---------- */
function marktErzeugen(state) {
  state.markt = [];
  const posListe = ['T', 'A', 'A', 'M', 'M', 'S', 'A', 'M', 'S', 'T', 'M', 'S', 'A', 'S'];
  const namen = new Set(state.kader.map(sp => sp.name));
  posListe.forEach(pos => {
    let sp; let versuche = 0;
    do { sp = neuerSpieler(state, pos, rz(state, 45, 78)); versuche++; } while (namen.has(sp.name) && versuche < 20);
    namen.add(sp.name);
    sp.abloese = abloese(state, sp);
    state.markt.push(sp);
  });
  verkaufsAngeboteErzeugen(state);
}
function abloese(state, sp) {
  const altersFaktor = sp.alter <= 24 ? 1.25 : (sp.alter <= 29 ? 1.0 : (sp.alter <= 32 ? 0.62 : 0.3));
  return Math.round(sp.gehalt * 21 * (sp.form / 68) * altersFaktor / 100) * 100;
}
function verkaufsAngeboteErzeugen(state) {
  state.verkaufsAngebote = [];
  const kandidat = state.kader.filter(sp => rngAus(state) < 0.4);
  kandidat.slice(0, 5).forEach(sp => {
    state.verkaufsAngebote.push({ spielerId: sp.id, betrag: Math.round(abloese(state, sp) * rz(state, 0.8, 1.2) / 100) * 100, kaeufer: wahl(state, LIGA_VEREINE)[0] });
  });
}
function transferBesuch(state) {
  if (state.transfer.besuche >= 3) return false;
  state.transfer.besuche++;
  return true;
}
function spielerKaufen(state, marktIdx) {
  if (state.transfer.aktionen >= 2) return { ok: false, grund: 'Maximal 2 Aktionen je Spieltag erlaubt.' };
  if (state.kader.length >= 18) return { ok: false, grund: 'Der Kader ist voll (max. 18 Spieler).' };
  const sp = state.markt[marktIdx]; if (!sp) return { ok: false, grund: 'Spieler nicht mehr da.' };
  const handgeld = sp.gehalt * 4;
  const gesamt = sp.abloese + handgeld;
  if (gesamt > state.kapital) return { ok: false, grund: 'Zu teuer für die Vereinskasse.' };
  bilanz(state, 'Verpflichtung ' + sp.name + ' (Ablöse + Handgeld)', -gesamt);
  delete sp.abloese;
  sp.nr = Math.max(0, ...state.kader.map(x => x.nr)) + 1;
  sp.vertrag = ri(state, 34, 68);
  state.kader.push(sp);
  state.markt.splice(marktIdx, 1);
  state.transfer.aktionen++;
  memo(state, 'Neuzugang: ' + sp.name + ' (' + sp.pos + ') unterschreibt. Ablöse + Handgeld: ' + dm(gesamt) + ' DM.');
  return { ok: true };
}
function spielerVerkaufen(state, angebotIdx) {
  if (state.transfer.aktionen >= 2) return { ok: false, grund: 'Maximal 2 Aktionen je Spieltag erlaubt.' };
  const a = state.verkaufsAngebote[angebotIdx]; if (!a) return { ok: false, grund: 'Angebot weg.' };
  const idx = state.kader.findIndex(sp => sp.id === a.spielerId);
  if (idx < 0) return { ok: false, grund: 'Spieler nicht mehr im Kader.' };
  if (state.kader.length <= 12) return { ok: false, grund: 'Der Kader wäre zu dünn.' };
  const sp = state.kader[idx];
  bilanz(state, 'Verkauf ' + sp.name + ' an ' + a.kaeufer, a.betrag);
  state.kader.splice(idx, 1);
  state.verkaufsAngebote.splice(angebotIdx, 1);
  state.transfer.aktionen++;
  memo(state, 'Abgang: ' + sp.name + ' wechselt zu ' + a.kaeufer + ' für ' + dm(a.betrag) + ' DM.');
  return { ok: true };
}
function vertragVerlaengern(state, spielerId, spieldauer) {
  const sp = state.kader.find(x => x.id === spielerId); if (!sp) return { ok: false, grund: 'Spieler weg.' };
  const handgeld = sp.gehalt * 6;
  if (handgeld > state.kapital) return { ok: false, grund: 'Handgeld zu teuer.' };
  bilanz(state, 'Vertragsverlängerung ' + sp.name + ' (Handgeld)', -handgeld);
  sp.vertrag += spieldauer;
  memo(state, sp.name + ' verlängert um ' + spieldauer + ' Spieltage (Handgeld ' + dm(handgeld) + ' DM).');
  return { ok: true };
}

/* ---------- Training ---------- */
function trainingAnwenden(state) {
  const t = state.training;
  const z = state.zustand;
  const masseurinQ = state.personal.masseurin >= 0 ? PERSONAL_Q(state, 'masseurin') : 0;
  z.motivation = clamp(z.motivation + t.massage * 1.1 + masseurinQ * 1.5 - 2.2, 5, 98);
  z.technik = clamp(z.technik + t.technik * 1.25 - 2.2, 5, 98);
  z.kondition = clamp(z.kondition + t.kondition * 1.4 - 2.6, 5, 98);
  state.kader.forEach(sp => {
    if (sp.verletzt > 0) {
      if (rngAus(state) < 0.3 + t.massage * 0.05 + masseurinQ * 0.08) sp.verletzt--;
      return;
    }
    // Form bewegt sich Richtung Typ-Deckel, Technik-Training hilft
    const ziel = sp.typ;
    const schritt = (ziel - sp.form) * (0.0013 * t.technik) + rz(state, -0.5, 0.5);
    sp.form = Math.round(clamp(sp.form + schritt, 15, sp.typ));
  });
}
function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

/* ---------- Zeitung, Wetten, Freundschaftsspiel ---------- */
function zeitungErzeugen(state) {
  const termin = aktuellerTermin(state);
  if (termin && termin.typ === 'liga') {
    const st = state.spieltage[termin.spieltag - 1];
    const p = st.paarungen.find(x => x.heim === state.vereinIdx || x.gast === state.vereinIdx);
    if (p) {
      const gegner = p.heim === state.vereinIdx ? p.gast : p.heim;
      const diff = kiStaerke(state, state.vereinIdx) - kiStaerke(state, gegner) + (p.heim === state.vereinIdx ? 2.5 : -2.5);
      const siegChance = clamp(0.42 + diff * 0.022, 0.1, 0.8);
      state.zeitungsQuote = Math.round((1 / siegChance) * 0.92 * 10) / 10;
    }
  }
  const D2 = (typeof require !== 'undefined') ? require('./daten.js') : window;
  state.expertenTipp = wahl(state, D2.EXPERTEN_TIPPS);
}
function wettePlatzieren(state, betrag) {
  const termin = aktuellerTermin(state);
  if (!termin || termin.typ !== 'liga') return { ok: false, grund: 'Wetten gibt es nur an Liga-Spieltagen.' };
  if (state.wette) return { ok: false, grund: 'Für diesen Spieltag läuft schon eine Wette.' };
  betrag = Math.floor(betrag);
  if (betrag <= 0 || betrag > 99999) return { ok: false, grund: 'Erlaubt sind 1 bis 99.999 DM.' };
  if (betrag > state.kapital) return { ok: false, grund: 'Nicht genug Kapital.' };
  bilanz(state, 'Wetteinsatz (eigener Sieg, Quote ' + String(state.zeitungsQuote).replace('.', ',') + ')', -betrag);
  state.wette = { betrag, quote: state.zeitungsQuote };
  return { ok: true };
}
function freundschaftsAngebotPruefen(state) {
  state.freundschaft = rngAus(state) < 0.45 ? { betrag: ri(state, 18, 95) * 1000, gegner: wahl(state, POKAL_VEREINE)[0] } : null;
}
function freundschaftAnnehmen(state) {
  if (!state.freundschaft) return { ok: false, grund: 'Kein Angebot da.' };
  const f = state.freundschaft;
  const eigene = aufstellungsStaerke(state).gesamt;
  const gegnerPower = 52;
  const erg = simuliereKISpiel(state, { angriff: eigene, abwehr: eigene }, { angriff: gegnerPower, abwehr: gegnerPower });
  bilanz(state, 'Freundschaftsspiel gegen ' + f.gegner + ' (' + erg.h + ':' + erg.a + ')', f.betrag);
  state.zustand.kondition = clamp(state.zustand.kondition - 4, 5, 98);
  state.zustand.motivation = clamp(state.zustand.motivation + (erg.h > erg.a ? 4 : 1), 5, 98);
  memo(state, 'Freundschaftsspiel gegen ' + f.gegner + ': ' + erg.h + ':' + erg.a + ' – ' + dm(f.betrag) + ' DM in die Kasse.');
  state.freundschaft = null;
  return { ok: true, erg };
}

/* ---------- Zufalls-Ereignis ---------- */
function zufallsEreignis(state) {
  if (rngAus(state) > 0.34) return null;
  const ev = wahl(state, EREIGNISSE);
  const kandidaten = state.kader.filter(sp => !sp.verletzt);
  const sp = kandidaten.length ? wahl(state, kandidaten) : null;
  const text = ev.text.replace('{S}', sp ? sp.name : 'Ein Spieler');
  if (sp) {
    if (ev.effekt === 'verletzt' || ev.effekt === 'durchgebrannt') sp.verletzt = Math.max(sp.verletzt, ev.effekt === 'verletzt' ? ri(state, 1, 3) : 2);
    if (ev.effekt === 'form_minus') sp.form = Math.max(15, sp.form - ri(state, 3, 8));
    if (ev.effekt === 'motivation') sp.form = Math.min(sp.typ, sp.form + 3);
  }
  if (ev.effekt === 'kondition') state.zustand.kondition = clamp(state.zustand.kondition - 6, 5, 98);
  if (ev.effekt === 'kondition_plus') state.zustand.kondition = clamp(state.zustand.kondition + 5, 5, 98);
  if (ev.effekt === 'motivation') state.zustand.motivation = clamp(state.zustand.motivation + 4, 5, 98);
  if (ev.effekt === 'praesident') state.managOMeter = clamp(state.managOMeter + 4, 0, 100);
  if (ev.effekt === 'fanshop') { const b = ri(state, 4, 18) * 1000; bilanz(state, 'Fanshop-Sonderverkauf (Werbespot)', b); }
  memo(state, '📰 ' + text);
  return text;
}

/* ---------- Aufstellung prüfen ---------- */
function aufstellungGueltig(state) {
  const aktive = state.kader.filter(sp => sp.aktiv);
  const fehler = [];
  aktive.forEach(sp => { if (sp.verletzt > 0) fehler.push(sp.name + ' ist verletzt'); if (sp.gesperrt > 0) fehler.push(sp.name + ' ist gesperrt'); });
  const torhueter = aktive.filter(sp => sp.pos === 'T').length;
  if (torhueter !== 1) fehler.push('Genau 1 Torwart muss spielen (aktuell ' + torhueter + ')');
  if (aktive.length !== 11) fehler.push('Es müssen 11 Spieler aufgestellt sein (aktuell ' + aktive.length + ')');
  return { ok: fehler.length === 0, anzahl: aktive.length, fehler };
}
function matchFolgenAnwenden(state, folgen) {
  const aktive = state.kader.filter(sp => sp.aktiv && sp.pos !== 'T');
  const alleAktiven = state.kader.filter(sp => sp.aktiv);
  for (let i = 0; i < (folgen.verletzte || 0); i++) {
    const pool = alleAktiven.filter(sp => !sp.verletzt);
    if (pool.length) { const sp = wahl(state, pool); sp.verletzt = ri(state, 1, 3); memo(state, '🚑 ' + sp.name + ' fällt ' + sp.verletzt + ' Spieltag(e) verletzt aus.'); }
  }
  for (let i = 0; i < (folgen.rote || 0); i++) {
    const pool = aktive.filter(sp => !sp.gesperrt);
    if (pool.length) { const sp = wahl(state, pool); sp.gesperrt = 1; memo(state, '🟥 Rote Karte: ' + sp.name + ' ist für den nächsten Spieltag gesperrt.'); }
  }
}

/* ---------- Spieltag abschließen (Liga) ---------- */
function ligaSpieltagAbschliessen(state, userErg, folgen) {
  const termin = aktuellerTermin(state);
  const st = state.spieltage[termin.spieltag - 1];
  state.bilanzSpieltag = [];
  let userHeim = false, gegnerIdx = -1;
  st.paarungen.forEach(p => {
    if (p.heim === state.vereinIdx || p.gast === state.vereinIdx) {
      p.ergH = userErg.h; p.ergG = userErg.a;
      userHeim = p.heim === state.vereinIdx;
      gegnerIdx = userHeim ? p.gast : p.heim;
      const eigeneTore = userHeim ? userErg.h : userErg.a;
      const gegnerTore = userHeim ? userErg.a : userErg.h;
      state.kader.filter(sp => sp.aktiv).forEach(sp => sp.spiele++);
      state.kader.filter(sp => sp.aktiv && sp.pos === 'S').forEach(sp => { /* Tore grob dem Sturm gutschreiben */ });
      if (eigeneTore > 0) { const sturm = state.kader.filter(sp => sp.aktiv && (sp.pos === 'S' || sp.pos === 'M')); if (sturm.length) for (let i = 0; i < eigeneTore; i++) wahl(state, sturm).tore++; }
    } else {
      const erg = simuliereKISpiel(state, kiPower(state, p.heim, true), kiPower(state, p.gast, false));
      p.ergH = erg.h; p.ergG = erg.a;
    }
  });
  if (folgen) matchFolgenAnwenden(state, folgen);
  const eigeneTore = userHeim ? userErg.h : userErg.a, gegnerTore = userHeim ? userErg.a : userErg.h;
  const ergebnisArt = eigeneTore > gegnerTore ? 'sieg' : (eigeneTore === gegnerTore ? 'remis' : 'niederlage');
  if (userHeim) {
    const t = ticketEinnahmen(state, LIGA_VEREINE[gegnerIdx][2]);
    verkaufNachHeimspiel(state, t.besucher);
  }
  // Wette abrechnen
  if (state.wette) {
    if (ergebnisArt === 'sieg') { const gewinn = Math.round(state.wette.betrag * state.wette.quote); bilanz(state, 'Wette gewonnen! Auszahlung', gewinn); memo(state, '🎲 Wette gewonnen: ' + dm(gewinn) + ' DM Auszahlung!'); }
    else memo(state, '🎲 Wette verloren. Der Einsatz ist weg – die Zeitung grinst.');
    state.wette = null;
  }
  allgemeinerAbschluss(state, ergebnisArt, userHeim);
  state.letzterSpieltagText = 'Liga-Spieltag ' + termin.spieltag + ': ' + eigenerVerein(state)[0] + ' ' + (userHeim ? userErg.h + ':' + userErg.a : userErg.a + ':' + userErg.h) + ' gegen ' + LIGA_VEREINE[gegnerIdx][0];
  kalenderWeiter(state);
  return { ergebnisArt };
}

/* ---------- Spieltag abschließen (Pokal) ---------- */
const POKAL_PRAEMIEN = { R1: 150000, R2: 250000, VF: 400000, HF: 600000, F: 1200000 };
function pokalSpieltagAbschliessen(state, userErg, folgen) {
  const runde = state.pokal.runde;
  const paarungen = state.pokal.paarungen[runde];
  state.bilanzSpieltag = [];
  let userHeim = false, userSpielt = false, userWeiter = false, gegnerName = '';
  paarungen.forEach(p => {
    const istUser = (p.heim.liga && p.heim.idx === state.vereinIdx) || (p.gast.liga && p.gast.idx === state.vereinIdx);
    if (istUser && userErg) {
      userSpielt = true;
      userHeim = p.heim.liga && p.heim.idx === state.vereinIdx;
      p.ergH = userErg.h; p.ergG = userErg.a;
      gegnerName = userHeim ? p.gast.name : p.heim.name;
      if (userErg.h === userErg.a) {
        const eigener = aufstellungsStaerke(state);
        const gPower = { angriff: (userHeim ? p.gast.staerke : p.heim.staerke) + 6, abwehr: (userHeim ? p.gast.staerke : p.heim.staerke) + 6 };
        const hp = userHeim ? { angriff: eigener.angriff, abwehr: eigener.abwehr } : gPower;
        const ap = userHeim ? gPower : { angriff: eigener.angriff, abwehr: eigener.abwehr };
        const e = pokalEntscheidung(state, { toreH: p.ergH, toreA: p.ergG }, hp, ap);
        p.ergH = e.h; p.ergG = e.a; p.elfmeter = e.elf;
        p.sieger = e.siegerSeite === 'H' ? p.heim : p.gast;
      } else p.sieger = p.ergH > p.ergG ? p.heim : p.gast;
      userWeiter = p.sieger && p.sieger.liga && p.sieger.idx === state.vereinIdx;
      state.kader.filter(sp => sp.aktiv).forEach(sp => sp.spiele++);
    } else {
      const ph = { angriff: p.heim.staerke + 6, abwehr: p.heim.staerke + 6 };
      const pa = { angriff: p.gast.staerke + 6, abwehr: p.gast.staerke + 6 };
      const erg = simuliereKISpiel(state, ph, pa);
      p.ergH = erg.h; p.ergG = erg.a;
      if (erg.h === erg.a) { const e = pokalEntscheidung(state, { toreH: erg.h, toreA: erg.a }, ph, pa); p.ergH = e.h; p.ergG = e.a; p.elfmeter = e.elf; p.sieger = e.siegerSeite === 'H' ? p.heim : p.gast; }
      else p.sieger = erg.h > erg.a ? p.heim : p.gast;
    }
  });
  state.pokal.ergebnisse[runde] = paarungen;
  if (folgen) matchFolgenAnwenden(state, folgen);
  let ergebnisArt = 'spielfrei';
  if (userSpielt) {
    ergebnisArt = userWeiter ? 'sieg' : 'niederlage';
    if (userHeim) { const t = ticketEinnahmen(state, 52); verkaufNachHeimspiel(state, t.besucher); }
    if (userWeiter) {
      const praemie = POKAL_PRAEMIEN[runde] || 100000;
      bilanz(state, 'Pokal-Prämie (' + runde + ' gewonnen)', praemie);
      memo(state, '🏆 Pokal: ' + runde + ' gewonnen gegen ' + gegnerName + '! Prämie: ' + dm(praemie) + ' DM.');
      if (runde === 'F') { state.statistik.titel.push('Pokalsieger ' + saisonName(state)); state.pokal.sieger = eigenerVerein(state)[0]; }
    } else {
      memo(state, 'Pokal-Aus in Runde ' + runde + ' gegen ' + gegnerName + '. Die Fans pfeifen leise.');
      state.pokal.userAlive = false;
      if (runde === 'F') bilanz(state, 'Pokal-Prämie (Finalist)', 700000);
    }
  }
  allgemeinerAbschluss(state, ergebnisArt, userHeim);
  // Nächste Runde auslosen, sobald ihr Spieltag kommt – hier vorbereiten:
  const naechste = naechstePokalRunde(runde);
  if (naechste && state.pokal.ergebnisse[runde]) pokalRundeAuslosen(state, naechste);
  if (runde === 'F') {
    const finale = paarungen[0];
    state.pokal.sieger = finale.sieger ? finale.sieger.name : null;
  }
  state.letzterSpieltagText = userSpielt ? ('Pokal ' + runde + ': gegen ' + gegnerName + (userWeiter ? ' weiter!' : ' ausgeschieden')) : ('Pokaltag ' + runde + ' (spielfrei)');
  kalenderWeiter(state);
  return { ergebnisArt, userWeiter };
}

/* ---------- Gemeinsamer Abschluss: Löhne, Sponsoren, Training, Meter ---------- */
function allgemeinerAbschluss(state, ergebnisArt, userHeim) {
  // Gehälter
  const loehne = state.kader.reduce((s, sp) => s + sp.gehalt, 0);
  bilanz(state, 'Spielergehälter', -loehne);
  const D2 = (typeof require !== 'undefined') ? require('./daten.js') : window;
  let personalKosten = 0;
  Object.keys(state.personal).forEach(rolle => {
    const idx = state.personal[rolle];
    if (idx >= 0) personalKosten += D2.PERSONAL[rolle][idx][1];
  });
  if (personalKosten > 0) bilanz(state, 'Personal-Gehälter', -personalKosten);
  bilanz(state, 'Stadion-Unterhalt & Betrieb', -Math.round(stadionKapazitaet(state) * 1.6));
  if (state.cheerStufe > 0) bilanz(state, 'Cheerleader-Truppe', -[0, 1500, 3500, 7000][state.cheerStufe]);
  // Sponsoren
  if (state.sponsoren.trikot) bilanz(state, 'Trikotwerbung ' + state.sponsoren.trikot.name, state.sponsoren.trikot.proSpieltag);
  state.sponsoren.banden = state.sponsoren.banden.map(b => {
    if (!b) return null;
    bilanz(state, 'Bandenwerbung ' + b.name, b.proSpieltag);
    b.rest--;
    return b.rest > 0 ? b : null;
  });
  if (state.stadion.studio > 0) bilanz(state, 'TV-Einnahmen (Studio)', state.stadion.studio * 8000 + 4000);
  // Stadion-Baufortschritt
  if (state.stadion.bau) {
    const bau = state.stadion.bau;
    bau.fortschritt += 34;
    if (bau.fortschritt >= 100) { state.stadion[bau.art]++; memo(state, '🏟️ Ausbau fertig: ' + bau.art + ' ist jetzt auf Stufe ' + state.stadion[bau.art] + '!'); state.stadion.bau = null; }
  }
  // Training wirkt
  trainingAnwenden(state);
  // Sperren abgelten, Verträge ticken
  state.kader.forEach(sp => { if (sp.gesperrt > 0) sp.gesperrt--; if (sp.vertrag > 0) sp.vertrag--; });
  // Zustands-Folgen des Ergebnisses
  if (ergebnisArt === 'sieg') state.zustand.motivation = clamp(state.zustand.motivation + 5, 5, 98);
  if (ergebnisArt === 'niederlage') state.zustand.motivation = clamp(state.zustand.motivation - 5, 5, 98);
  // Manag-o-meter
  let delta = 0;
  if (ergebnisArt === 'sieg') delta -= 6;
  if (ergebnisArt === 'remis') delta += 1;
  if (ergebnisArt === 'niederlage') delta += userHeim ? 5 : 3;
  const platz = eigenerPlatz(state);
  if (platz >= 16) delta += 2;
  if (platz <= 3) delta -= 2;
  if (state.kapital < 0) delta += 8;
  if (state.kapital < -250000) delta += 6;
  if (state.kapital > 1000000) delta -= 2; // volle Kasse = geduldiger Präsident
  if (state.kapital > 3000000) delta -= 1;
  state.managOMeter = clamp(state.managOMeter + delta, 0, 100);
  if (state.managOMeter >= 100) state.status = 'gefeuert';
  if (state.kapital < -600000) state.status = 'pleite';
  // KI-Teamform: langsame Zufallsbewegung mit Rückstellung zur Mitte
  if (!state.teamForm) state.teamForm = LIGA_VEREINE.map(() => 0);
  state.teamForm = state.teamForm.map(f => clamp((f + rz(state, -0.46, 0.55)) * 0.99, -5, 6));
  // Statistik-Verlauf
  state.saisonTermin = (state.saisonTermin || 0) + 1;
  state.statistik.verlauf.push({ label: 'Saison ' + state.saison + ' · Termin ' + state.saisonTermin, platz, kapital: state.kapital });
  // Neues rundherum
  state.transfer = { besuche: 0, aktionen: 0 };
  sponsorenAngeboteErzeugen(state, false);
  freundschaftsAngebotPruefen(state);
  zeitungErzeugen(state);
  zufallsEreignis(state);
}
function kalenderWeiter(state) {
  state.kalenderIdx++;
  if (state.kalenderIdx >= state.kalender.length) state.status = state.status === 'aktiv' ? 'saisonende' : state.status;
}

/* ---------- Bot-Spieltag für Tests & Co-Trainer ---------- */
function botSpieltag(state) {
  // Stellt gültig auf (Co-Trainer-Logik) und spielt den aktuellen Termin schnell.
  // Der Bot verhält sich wie ein vernünftiger Manager: Er nimmt Sponsoren-Angebote an.
  if (!state.sponsoren.trikot && state.angeboteTrikot.length) {
    let bester = 0;
    state.angeboteTrikot.forEach((a, i) => { if (a.proSpieltag > state.angeboteTrikot[bester].proSpieltag) bester = i; });
    trikotAnnehmen(state, bester);
  }
  while (state.angeboteBanden.length && state.sponsoren.banden.some(b => !b)) {
    if (!bandeAnnehmen(state, 0)) break;
  }
  const pruef = aufstellungGueltig(state);
  if (!pruef.ok) standardAufstellung(state);
  const termin = aktuellerTermin(state);
  if (!termin) return null;
  if (termin.typ === 'liga') {
    const st = state.spieltage[termin.spieltag - 1];
    const p = st.paarungen.find(x => x.heim === state.vereinIdx || x.gast === state.vereinIdx);
    const userHeim = p.heim === state.vereinIdx;
    const gegner = userHeim ? p.gast : p.heim;
    const eigene = aufstellungsStaerke(state);
    const gP = kiPower(state, gegner, !userHeim);
    const erg = simuliereKISpiel(state,
      userHeim ? { angriff: eigene.angriff, abwehr: eigene.abwehr } : gP,
      userHeim ? gP : { angriff: eigene.angriff, abwehr: eigene.abwehr });
    return ligaSpieltagAbschliessen(state, { h: erg.h, a: erg.a }, { verletzte: rngAus(state) < 0.3 ? 1 : 0, rote: rngAus(state) < 0.08 ? 1 : 0 });
  }
  // Pokal
  const paarungen = state.pokal.paarungen[state.pokal.runde];
  const p = state.pokal.userAlive ? paarungen.find(x => (x.heim.liga && x.heim.idx === state.vereinIdx) || (x.gast.liga && x.gast.idx === state.vereinIdx)) : null;
  if (!p) return pokalSpieltagAbschliessen(state, null, null);
  const userHeim = p.heim.liga && p.heim.idx === state.vereinIdx;
  const gegner = userHeim ? p.gast : p.heim;
  const eigene = aufstellungsStaerke(state);
  const gP = { angriff: gegner.staerke + 6, abwehr: gegner.staerke + 6 };
  const erg = simuliereKISpiel(state,
    userHeim ? { angriff: eigene.angriff, abwehr: eigene.abwehr } : gP,
    userHeim ? gP : { angriff: eigene.angriff, abwehr: eigene.abwehr });
  return pokalSpieltagAbschliessen(state, { h: erg.h, a: erg.a }, { verletzte: rngAus(state) < 0.3 ? 1 : 0, rote: 0 });
}

/* ---------- Saisonende & neue Saison ---------- */
function saisonAbschlussInfo(state) {
  const t = tabelleBerechnen(state);
  return { tabelle: t, meister: t[0], eigenerPlatz: eigenerPlatz(state), pokalSieger: state.pokal ? state.pokal.sieger : null };
}
function neueSaison(state) {
  const info = saisonAbschlussInfo(state);
  if (info.eigenerPlatz === 1) { state.statistik.titel.push('Deutscher Meister ' + saisonName(state)); state.managOMeter = Math.max(5, state.managOMeter - 25); }
  state.saison++;
  // Altern, Karriereenden, Vertragsenden
  const abgaenge = [];
  state.kader = state.kader.filter(sp => {
    sp.alter++;
    if (sp.vertrag <= 0) { abgaenge.push(sp.name + ' (Vertrag ausgelaufen)'); return false; }
    const renteChance = sp.alter >= 34 ? (sp.alter - 33) * 0.3 : 0;
    if (rngAus(state) < renteChance) { abgaenge.push(sp.name + ' (Karriereende mit ' + sp.alter + ')'); return false; }
    sp.form = Math.round(clamp(sp.form + rz(state, -6, 4), 15, sp.typ));
    sp.verletzt = 0; sp.gesperrt = 0; sp.aktiv = false;
    return true;
  });
  abgaenge.forEach(t => memo(state, '👋 Abgang: ' + t + ' – keine müde Mark mehr für den Verein.'));
  // Jugendspieler nachziehen
  let nr = Math.max(0, ...state.kader.map(sp => sp.nr));
  while (state.kader.length < 16) {
    const pos = ['T', 'A', 'M', 'S'][state.kader.length % 4];
    const jung = neuerSpieler(state, pos, rz(state, 38, 55), { alter: ri(state, 17, 20) });
    jung.nr = ++nr; jung.vertrag = ri(state, 40, 80);
    state.kader.push(jung);
    memo(state, '🌱 Jugendspieler ' + jung.name + ' (' + jung.pos + ', ' + jung.alter + ') rückt in den Kader auf.');
  }
  // Trikotsponsor läuft aus
  if (state.sponsoren.trikot) { memo(state, 'Der Trikotvertrag mit ' + state.sponsoren.trikot.name + ' ist ausgelaufen.'); state.sponsoren.trikot = null; }
  state.spieltage = []; state.pokal = null; state.saisonTermin = 0;
  saisonPlanErstellen(state);
  pokalNeuStarten(state);
  marktErzeugen(state);
  sponsorenAngeboteErzeugen(state, true);
  standardAufstellung(state);
  state.bilanzSpieltag = [];
  saisonkartenVerkauf(state);
  state.saisonStartKapital = state.kapital;
  state.status = 'aktiv';
  memo(state, '🔁 Neue Saison ' + saisonName(state) + '! Die Fans träumen schon wieder.');
  return info;
}

/* ---------- Stadion-Ausbau ---------- */
const AUSBAU_KOSTEN = { anzeigetafel: [120000, 260000, 480000], licht: [90000, 200000, 390000], tribuene: [300000, 650000, 1100000], rasen: [60000, 150000, 300000], studio: [150000, 320000, 600000] };
function ausbauStarten(state, art) {
  if (state.stadion.bau) return { ok: false, grund: 'Es wird schon gebaut (' + state.stadion.bau.art + ').' };
  const stufe = state.stadion[art];
  if (stufe >= 3) return { ok: false, grund: 'Schon auf höchster Stufe.' };
  const kosten = AUSBAU_KOSTEN[art][stufe];
  if (kosten > state.kapital) return { ok: false, grund: 'Zu teuer (' + dm(kosten) + ' DM).' };
  bilanz(state, 'Stadion-Ausbau: ' + art + ' Stufe ' + (stufe + 1), -kosten);
  state.stadion.bau = { art, fortschritt: 0 };
  return { ok: true, kosten };
}

const API = {
    rngAus, rz, ri, wahl, poisson, dm, clamp,
    neuerSpielstand, saisonName, eigenerVerein, bilanz, memo,
    spielplanErstellen, tabelleBerechnen, eigenerPlatz,
    kiStaerke, aufstellungsStaerke, gesamtZustand, effektiv, standardAufstellung, figurParameter,
    pokalNeuStarten, pokalRundeAuslosen, naechstePokalRunde, pokalTeamStaerke,
    erwarteteTore, simuliereKISpiel, kiPower, matchErstellen, matchMinute, pokalEntscheidung,
    stadionKapazitaet, produzieren, verkaufNachHeimspiel, ticketEinnahmen, saisonkartenVerkauf,
    sponsorenAngeboteErzeugen, trikotAnnehmen, bandeAnnehmen,
    marktErzeugen, abloese, transferBesuch, spielerKaufen, spielerVerkaufen, vertragVerlaengern,
    trainingAnwenden, zeitungErzeugen, wettePlatzieren, freundschaftAnnehmen, freundschaftsAngebotPruefen,
    zufallsEreignis, aufstellungGueltig, matchFolgenAnwenden,
    ligaSpieltagAbschliessen, pokalSpieltagAbschliessen, botSpieltag,
    saisonAbschlussInfo, neueSaison, ausbauStarten, AUSBAU_KOSTEN, aktuellerTermin, POKAL_PRAEMIEN
  };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.L = API;
