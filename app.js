/* Chantis Boong-Manager – Oberfläche. Spiellogik liegt in logik.js. */
'use strict';
const VERSION = '1.0';
const SAVE_KEY = 'chantis-boong-manager-v1';
const $ = sel => document.querySelector(sel);
const inhalt = () => $('#inhalt');
let S = null;                 // Spielstand (logik.js-State) oder null = Startbildschirm
let ansicht = 'start';        // aktuelle Hauptansicht
let tabStatus = { mannschaft: 'mannschaft', vertraege: 'trikot', schreibtisch: 'schreibtisch', stadion: 'stadion', uebersicht: 'tabelle' };
let startAuswahl = { trainer: 0, verein: 12, schwierigkeit: 1 }; // 0=gut 1=mittel 2=schlecht
const SCHWIERIGKEITEN = [['gut', 'leicht'], ['mittel', 'mittel'], ['schlecht', 'schwer']];
let config = { ballTempo: 'mittel', ton: true };

/* ---------- Helfer ---------- */
function esc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function dmF(n) { return L.dm(Math.round(n)); }
function toast(text, lang) {
  const t = $('#toast'); t.textContent = text; t.classList.remove('versteckt');
  clearTimeout(toast._z); toast._z = setTimeout(() => t.classList.add('versteckt'), lang || 2600);
}
function dialog(titel, html, knoepfe) {
  const bg = $('#dialogHintergrund'), box = $('#dialogBox');
  box.innerHTML = '<div class="dialogTitel">' + esc(titel) + '</div><div class="dialogInhalt">' + html +
    '<div class="flexZeile" style="margin-top:12px;justify-content:flex-end">' +
    (knoepfe || [{ text: 'OK' }]).map((k, i) => '<button class="w95knopf" data-dialog="' + i + '">' + esc(k.text) + '</button>').join('') + '</div></div>';
  bg.classList.remove('versteckt');
  box.querySelectorAll('[data-dialog]').forEach(b => b.addEventListener('click', () => {
    bg.classList.add('versteckt');
    const k = (knoepfe || [{ text: 'OK' }])[Number(b.dataset.dialog)];
    if (k && k.fn) k.fn();
  }));
}
function statusLinks(text) { $('#statusLinks').textContent = text; }
function statusRechts() {
  $('#statusRechts').textContent = S ? (L.eigenerVerein(S)[0] + ' · Kapital: ' + dmF(S.kapital) + ' DM · Saison ' + L.saisonName(S)) : '';
}

/* ---------- Speichern / Laden ---------- */
function speichern(still) {
  if (!S) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); if (!still) toast('💾 Gespeichert!'); }
  catch (e) { toast('Speichern fehlgeschlagen: ' + e.message, 4000); }
}
function laden() {
  try { const roh = localStorage.getItem(SAVE_KEY); return roh ? JSON.parse(roh) : null; }
  catch (e) { return null; }
}
function hatSpeicherstand() { return !!localStorage.getItem(SAVE_KEY); }

/* ---------- Eigene SVG-Comic-Zeichnungen ---------- */
function wappenSVG(verein, groesse) {
  const [name, kurz, , , f1, f2] = verein;
  const g = groesse || 74;
  return '<svg class="karikatur" width="' + g + '" height="' + g + '" viewBox="0 0 100 100" role="img" aria-label="Wappen ' + esc(name) + '">' +
    '<path d="M50 4 L90 16 V52 C90 76 72 90 50 97 C28 90 10 76 10 52 V16 Z" fill="' + f1 + '" stroke="#222" stroke-width="3"/>' +
    '<path d="M50 12 L82 22 V52 C82 71 68 83 50 89 C32 83 18 71 18 52 V22 Z" fill="' + f2 + '" opacity="0.35"/>' +
    '<circle cx="50" cy="46" r="17" fill="' + f1 + '" stroke="#222" stroke-width="2.5"/>' +
    '<text x="50" y="52" text-anchor="middle" font-size="13" font-weight="bold" fill="' + (f1 === '#ffffff' ? '#111' : '#fff') + '" font-family="Tahoma">' + esc(kurz) + '</text>' +
    '<text x="50" y="82" text-anchor="middle" font-size="8.5" font-weight="bold" fill="#222" font-family="Tahoma">' + esc(name.split(' ')[0].slice(0, 10)) + '</text></svg>';
}
function managerSVG(typId, groesse) {
  const g = groesse || 110;
  const basis = (haut, haar, extra) =>
    '<svg class="karikatur" width="' + g + '" height="' + g + '" viewBox="0 0 100 100" role="img">' +
    '<rect width="100" height="100" fill="#d8404f"/>' +
    '<ellipse cx="50" cy="58" rx="26" ry="30" fill="' + haut + '" stroke="#222" stroke-width="2"/>' +
    haar +
    '<circle cx="41" cy="54" r="3" fill="#222"/><circle cx="59" cy="54" r="3" fill="#222"/>' +
    '<path d="M44 72 Q50 77 56 72" stroke="#222" stroke-width="2.5" fill="none"/>' +
    '<path d="M46 62 Q50 64 54 62" stroke="#a66" stroke-width="1.6" fill="none"/>' + extra + '</svg>';
  switch (typId) {
    case 'dame': return basis('#f2c79b', '<path d="M22 52 Q20 16 50 14 Q80 16 78 52 L70 52 Q72 26 50 24 Q28 26 30 52 Z" fill="#191919"/>', '<rect x="63" y="66" width="16" height="5" rx="2" fill="#7a4a21" transform="rotate(18 63 66)"/><circle cx="28" cy="66" r="4" fill="#ffd75e" stroke="#222"/><circle cx="72" cy="66" r="4" fill="#ffd75e" stroke="#222"/>');
    case 'sonny': return basis('#f6cf9f', '<path d="M24 44 Q28 18 52 16 Q74 18 76 40 Q64 26 50 27 Q34 28 24 44 Z" fill="#e8c832"/>', '<path d="M36 70 Q50 80 64 70" stroke="#222" stroke-width="2.5" fill="none"/><rect x="30" y="88" width="40" height="10" fill="#2277cc"/>');
    case 'prof': return basis('#eec39a', '<circle cx="50" cy="30" r="17" fill="#ddd"/>' , '<circle cx="41" cy="54" r="8" fill="none" stroke="#222" stroke-width="2"/><circle cx="59" cy="54" r="8" fill="none" stroke="#222" stroke-width="2"/><path d="M49 54 h2" stroke="#222" stroke-width="2"/><path d="M42 76 h16" stroke="#222" stroke-width="2.5"/><rect x="30" y="88" width="40" height="10" fill="#555"/>');
    case 'urgestein': return basis('#e5b98c', '<path d="M24 40 Q50 12 76 40 L76 30 Q50 6 24 30 Z" fill="#8a8a8a"/>', '<path d="M34 66 Q50 60 66 66 L66 71 Q50 66 34 71 Z" fill="#ccc"/><rect x="28" y="86" width="44" height="12" fill="#6e4a2f"/>');
    case 'managerin': return basis('#f2c79b', '<path d="M24 50 Q22 20 50 18 Q78 20 76 50 L68 50 Q70 28 50 27 Q30 28 32 50 Z" fill="#a8321e"/>', '<circle cx="41" cy="54" r="2.6" fill="#124"/><circle cx="59" cy="54" r="2.6" fill="#124"/><path d="M43 73 Q50 76 57 73" stroke="#a00" stroke-width="2.6" fill="none"/><rect x="30" y="88" width="40" height="10" fill="#222"/>');
    default: return basis('#f0c08e', '<path d="M22 38 Q50 8 78 38 L78 44 L22 44 Z" fill="#2277cc"/><rect x="46" y="6" width="26" height="8" rx="3" fill="#2277cc" transform="rotate(24 46 6)"/>', '<path d="M38 71 Q50 66 62 73" stroke="#222" stroke-width="2.5" fill="none"/><circle cx="50" cy="84" r="3" fill="#c00"/>');
  }
}
function spielerSVG(sp, verein, groesse) {
  const g = groesse || 44;
  const haut = ['#f6cf9f', '#e5b98c', '#c98d5f', '#8a5a33'][Math.abs(sp.id * 7) % 4];
  const haarF = ['#191919', '#6e4a2f', '#e8c832', '#a8321e', '#888'][Math.abs(sp.id * 3) % 5];
  return '<svg width="' + g + '" height="' + g + '" viewBox="0 0 60 60" aria-hidden="true">' +
    '<rect x="14" y="38" width="32" height="20" rx="5" fill="' + verein[4] + '" stroke="#222" stroke-width="2"/>' +
    '<ellipse cx="30" cy="24" rx="13" ry="15" fill="' + haut + '" stroke="#222" stroke-width="2"/>' +
    '<path d="M17 20 Q19 8 30 8 Q41 8 43 20 Q36 12 30 12 Q24 12 17 20Z" fill="' + haarF + '"/>' +
    '<circle cx="25" cy="23" r="1.7" fill="#222"/><circle cx="35" cy="23" r="1.7" fill="#222"/>' +
    '<path d="M26 31 Q30 33 34 31" stroke="#222" stroke-width="1.6" fill="none"/></svg>';
}
function stadionSVG(klein) {
  return '<svg class="karikatur" viewBox="0 0 200 110" width="100%" role="img" aria-label="Stadion">' +
    '<rect width="200" height="110" fill="#7ec8f7"/><ellipse cx="100" cy="70" rx="88" ry="34" fill="#c96f2e"/>' +
    '<ellipse cx="100" cy="66" rx="80" ry="29" fill="#e8e0c8"/><ellipse cx="100" cy="64" rx="56" ry="19" fill="#3d9e46"/>' +
    '<rect x="88" y="18" width="24" height="14" fill="#ddd" stroke="#333"/><rect x="20" y="30" width="4" height="20" fill="#333"/><path d="M24 30 l14 5 l-14 5z" fill="#e33"/>' +
    '<rect x="176" y="30" width="4" height="20" fill="#333"/><path d="M176 30 l-14 5 l14 5z" fill="#ff3"/></svg>';
}

/* ---------- Navigation ---------- */
function zeige(ansichtNeu) {
  ansicht = ansichtNeu;
  document.querySelectorAll('#aktionsLeiste .aktion[data-ziel]').forEach(b => b.classList.toggle('aktiv', b.dataset.ziel === ansichtNeu));
  if (!S && ansichtNeu !== 'start') { renderStart(); return; }
  switch (ansichtNeu) {
    case 'start': renderStart(); break;
    case 'uebersicht': renderUebersicht(); break;
    case 'mannschaft': renderMannschaft(); break;
    case 'spiel': renderSpiel(); break;
    case 'vertraege': renderVertraege(); break;
    case 'schreibtisch': renderSchreibtisch(); break;
    case 'stadion': renderStadion(); break;
    case 'saisonende': renderSaisonende(); break;
    case 'config': renderConfig(); break;
    case 'ende': renderEnde(); break;
    default: renderUebersicht();
  }
  statusRechts();
  inhalt().scrollTop = 0;
}
document.querySelectorAll('#aktionsLeiste .aktion[data-ziel]').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.ziel === 'saisonende' && S && S.status !== 'saisonende') { toast('Das Saisonende ist erst nach dem letzten Spieltag da.'); return; }
  zeige(b.dataset.ziel);
}));
$('#knopfSpeichern').addEventListener('click', () => { speichern(); });
$('#knopfInfo').addEventListener('click', () => zeigeInfo());

function zeigeInfo() {
  dialog('Boong?! – Info', '<div style="text-align:center">' + managerSVG('sonny', 90) +
    '<h3>Chantis Boong-Manager</h3><p class="klein">Die ultimatiefe Fußballsimulation · Version ' + VERSION + '</p>' +
    '<p style="margin-top:8px">Ein Fußball-Manager im Retro-Stil von 1996: 18 Bundesliga-Vereine, DFB-Pokal, DM-Wirtschaft, Wetten, Cheerleader und das gefürchtete Manag-o-meter.</p>' +
    (S ? '<p class="klein" style="margin-top:8px">Manager: ' + esc(S.managerName) + ' · ' + esc(L.eigenerVerein(S)[0]) + ' · Saison ' + L.saisonName(S) + ' · Tabellenplatz ' + L.eigenerPlatz(S) + ' · Manag-o-meter ' + Math.round(S.managOMeter) + ' %</p>' : '') +
    '<p class="klein" style="margin-top:8px">Eigene Neuauflage für Chanti – alle Grafiken und Texte neu erstellt, die Spielidee ehrt das Vorbild von 1996.</p></div>');
}

/* ---------- Startbildschirm ---------- */
function renderStart() {
  ansicht = 'start';
  const hatSave = hatSpeicherstand();
  const v = LIGA_VEREINE[startAuswahl.verein];
  const mt = MANAGER_TYPEN[startAuswahl.trainer];
  inhalt().innerHTML =
    '<div id="startBild">' +
    '<div class="startKopf"><span class="boong">Boong?!</span><span class="unter">Die ultimatiefe Fußballsimulation</span></div>' +
    '<div class="flexZeile" style="margin-top:12px">' +
      '<div style="width:190px">' +
        '<div class="portraetBox">' + managerSVG(mt.id, 120) + '<div class="klein mutig">' + esc(mt.name) + '</div><div class="klein">' + esc(mt.beschreibung) + '</div></div>' +
        '<div class="flexZeile" style="justify-content:center;margin-top:5px"><button class="w95knopf pfeilKnopf" id="trainerZurueck">◀</button><span class="w95knopf" style="cursor:default">TRAINER</span><button class="w95knopf pfeilKnopf" id="trainerVor">▶</button></div>' +
        '<input type="text" id="managerName" maxlength="24" placeholder="Dein Managername" value="' + esc(laden() ? (laden().managerName || '') : '') + '" style="width:100%;margin-top:6px;background:#cfe8ff">' +
      '</div>' +
      '<div class="waechst">' +
        '<div class="w95feld" style="text-align:center;background:#fdfdf5">' + mannschaftsFotoSVG() + '<div class="schwarzLeiste">CHANTIS MANAGER-SCHMIEDE PRÄSENTIERT</div></div>' +
        '<div class="flexZeile" style="margin-top:10px;align-items:flex-start">' +
          '<div style="width:150px;text-align:center"><div class="portraetBox">' + wappenSVG(v, 92) + '</div>' +
          '<div class="flexZeile" style="justify-content:center;margin-top:5px"><button class="w95knopf pfeilKnopf" id="vereinZurueck">◀</button><span class="w95knopf" style="cursor:default">VEREIN</span><button class="w95knopf pfeilKnopf" id="vereinVor">▶</button></div>' +
          '<div class="vereinsNameFeld">' + esc(v[0]) + '</div><div class="klein">Stärke: ' + v[2] + ' · Trainer-Legende: ' + esc(v[3]) + '</div></div>' +
          '<div class="waechst">' +
            '<div class="w95vertieft"><b>SCHWIERIGKEITSGRAD</b><div class="flexZeile" style="margin-top:5px"><button class="w95knopf pfeilKnopf" id="schwZurueck">◀</button><span class="w95knopf mutig" style="cursor:default;min-width:90px;text-align:center">' + SCHWIERIGKEITEN[startAuswahl.schwierigkeit][0] + '</span><button class="w95knopf pfeilKnopf" id="schwVor">▶</button></div>' +
            '<p class="klein" style="margin-top:6px">„gut“ = starke, frische Mannschaft · „mittel“ = normal · „schlecht“ = untertrainiert und überteuert. Auf „gut“ zeigt der Transfermarkt auch die Form der Spieler.</p></div>' +
            '<div class="flexZeile" style="margin-top:12px">' +
              '<button class="w95knopf gross rot" id="knopfStop">STOP</button>' +
              (hatSave ? '<button class="w95knopf gross" id="knopfLaden">📀 LADEN</button>' : '') +
              '<button class="w95knopf gross gruen" id="knopfStart">▶ START</button>' +
            '</div>' +
            (hatSave ? '<p class="klein" style="margin-top:6px">⚠️ START löscht den vorhandenen Speicherstand – es gibt nur EINEN Speicherstand, wie 1996 üblich.</p>' : '') +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div></div>';
  const blättern = (id, delta, feld, max) => { const el = $(id); if (el) el.addEventListener('click', () => { startAuswahl[feld] = (startAuswahl[feld] + delta + max) % max; renderStart(); }); };
  blättern('#trainerZurueck', -1, 'trainer', MANAGER_TYPEN.length);
  blättern('#trainerVor', 1, 'trainer', MANAGER_TYPEN.length);
  blättern('#vereinZurueck', -1, 'verein', LIGA_VEREINE.length);
  blättern('#vereinVor', 1, 'verein', LIGA_VEREINE.length);
  blättern('#schwZurueck', -1, 'schwierigkeit', 3);
  blättern('#schwVor', 1, 'schwierigkeit', 3);
  const nameEl = $('#managerName');
  if (nameEl) nameEl.addEventListener('change', () => { /* Name wird beim Start gelesen */ });
  const ladenKnopf = $('#knopfLaden');
  if (ladenKnopf) ladenKnopf.addEventListener('click', () => {
    const daten = laden();
    if (daten) { S = daten; toast('Spielstand geladen. Willkommen zurück, Chef!'); zeige('uebersicht'); }
    else toast('Kein Speicherstand gefunden.');
  });
  $('#knopfStop').addEventListener('click', () => toast('Gestoppt. Der Präsident wartet schon ungeduldig …'));
  $('#knopfStart').addEventListener('click', () => {
    const name = (nameEl && nameEl.value.trim()) || 'Trainer';
    const starten = () => {
      S = L.neuerSpielstand(name, MANAGER_TYPEN[startAuswahl.trainer].id, startAuswahl.verein, SCHWIERIGKEITEN[startAuswahl.schwierigkeit][1], Date.now());
      speichern(true);
      toast('Saison ' + L.saisonName(S) + ' – ' + name + ' übernimmt ' + L.eigenerVerein(S)[0] + '!');
      zeige('uebersicht');
    };
    if (hatSave) dialog('Speicherstand überschreiben?', '<p>START löscht den vorhandenen Speicherstand endgültig. Wirklich neu anfangen?</p>', [
      { text: 'Abbrechen' }, { text: 'Ja, neu starten', fn: starten }]);
    else starten();
  });
  statusLinks('Wähle Trainer, Verein und Schwierigkeitsgrad – dann START.');
}
function mannschaftsFotoSVG() {
  let spieler = '';
  for (let i = 0; i < 7; i++) {
    const x = 28 + i * 34;
    spieler += '<g transform="translate(' + x + ',0)"><rect x="-11" y="34" width="22" height="26" rx="5" fill="' + ['#e33', '#33c', '#3a3', '#ec3', '#93c', '#e83', '#39c'][i] + '" stroke="#222" stroke-width="1.6"/>' +
      '<ellipse cx="0" cy="22" rx="10" ry="12" fill="' + ['#f6cf9f', '#e5b98c', '#c98d5f', '#8a5a33'][i % 4] + '" stroke="#222" stroke-width="1.6"/>' +
      '<path d="M-10 16 Q0 4 10 16 Q4 9 0 10 Q-5 9 -10 16Z" fill="' + ['#191919', '#6e4a2f', '#e8c832', '#a8321e'][i % 4] + '"/></g>';
  }
  return '<svg class="karikatur" viewBox="0 0 270 74" width="100%" role="img" aria-label="Mannschaftsfoto">' +
    '<rect width="270" height="74" fill="#7ec8f7"/><rect y="52" width="270" height="22" fill="#3d9e46"/>' + spieler + '</svg>';
}

/* ---------- Übersicht ---------- */
function meterBalkenHTML() {
  const m = Math.round(S.managOMeter);
  const farbe = m >= 75 ? 'meterRot' : (m >= 45 ? 'meterGelb' : 'meterGruen');
  return '<div class="klein mutig">Manag-o-meter (voll = Entlassung!)</div>' +
    '<div class="balkenAussen"><div class="balkenInnen ' + farbe + '" style="width:' + m + '%"></div><div class="balkenText">' + m + ' %</div></div>';
}
function naechsterTerminHTML() {
  const t = L.aktuellerTermin(S);
  if (!t) return '<p><b>Die Saison ist vorbei.</b> Weiter geht es über „Saisonende“ rechts.</p>';
  if (t.typ === 'liga') {
    const st = S.spieltage[t.spieltag - 1];
    const p = st.paarungen.find(x => x.heim === S.vereinIdx || x.gast === S.vereinIdx);
    const heim = LIGA_VEREINE[p.heim], gast = LIGA_VEREINE[p.gast];
    return '<p><b>Nächstes Spiel:</b> Liga-Spieltag ' + t.spieltag + '<br>' + esc(heim[0]) + ' – ' + esc(gast[0]) + (p.heim === S.vereinIdx ? ' (Heimspiel)' : ' (Auswärtsspiel)') + '</p>' +
      '<p class="klein">Über „Spiel“ rechts geht es an den Spieltag. Vorher: Aufstellung prüfen, Training einstellen, Wette gefällig?</p>';
  }
  const paarungen = S.pokal.paarungen[S.pokal.runde] || [];
  const eigene = paarungen.find(x => (x.heim.liga && x.heim.idx === S.vereinIdx) || (x.gast.liga && x.gast.idx === S.vereinIdx));
  if (S.pokal.userAlive && eigene) {
    const gegner = (eigene.heim.liga && eigene.heim.idx === S.vereinIdx) ? eigene.gast : eigene.heim;
    return '<p><b>Nächstes Spiel:</b> DFB-Pokal, Runde ' + S.pokal.runde + '<br>' + esc(L.eigenerVerein(S)[0]) + ' – ' + esc(gegner.name) + (eigene.heim.liga && eigene.heim.idx === S.vereinIdx ? ' (Heimspiel)' : ' (Auswärtsspiel)') + '</p>';
  }
  return '<p><b>Pokaltag (Runde ' + S.pokal.runde + ')</b> – dein Team ist leider schon raus. Über „Spiel“ wird die Runde ohne dich simuliert.</p>';
}
function renderUebersicht() {
  const v = L.eigenerVerein(S);
  const tab = tabStatus.uebersicht;
  let rechts = '';
  if (tab === 'tabelle') {
    const t = L.tabelleBerechnen(S);
    rechts = '<table class="tabelle"><tr><th>#</th><th>Verein</th><th>Sp</th><th>S</th><th>U</th><th>N</th><th>Tore</th><th>Pkt</th></tr>' +
      t.map(e => '<tr class="' + (e.idx === S.vereinIdx ? 'eigen' : (e.platz === 1 ? 'platz1' : '')) + '"><td>' + e.platz + '</td><td>' + esc(e.name) + '</td><td>' + e.sp + '</td><td>' + e.s + '</td><td>' + e.u + '</td><td>' + e.n + '</td><td>' + e.tp + ':' + e.tg + '</td><td><b>' + e.punkte + '</b></td></tr>').join('') + '</table>';
  } else if (tab === 'spielplan') {
    const nr = renderUebersicht._spieltag || naechsterLigaSpieltag();
    const st = S.spieltage[nr - 1];
    rechts = '<div class="flexZeile" style="align-items:center"><button class="w95knopf pfeilKnopf" id="planZurueck">◀</button><b>Spieltag ' + nr + ' von 34</b><button class="w95knopf pfeilKnopf" id="planVor">▶</button></div>' +
      '<table class="tabelle" style="margin-top:6px"><tr><th>Heim</th><th>Gast</th><th>Ergeb.</th></tr>' +
      st.paarungen.map(p => '<tr class="' + ((p.heim === S.vereinIdx || p.gast === S.vereinIdx) ? 'eigen' : '') + '"><td>' + esc(LIGA_VEREINE[p.heim][0]) + '</td><td>' + esc(LIGA_VEREINE[p.gast][0]) + '</td><td>' + (p.ergH === null ? '– : –' : p.ergH + ' : ' + p.ergG) + '</td></tr>').join('') + '</table>';
  } else {
    const p = S.pokal;
    const runden = ['R1', 'R2', 'VF', 'HF', 'F'];
    rechts = runden.filter(r => p.paarungen[r]).map(r =>
      '<h3 class="titel">Pokal – Runde ' + r + (p.sieger && r === 'F' ? ' · Sieger: ' + esc(p.sieger) : '') + '</h3>' +
      '<table class="tabelle"><tr><th>Heim</th><th>Gast</th><th>Ergeb.</th></tr>' +
      p.paarungen[r].map(x => {
        const eigen = (x.heim.liga && x.heim.idx === S.vereinIdx) || (x.gast.liga && x.gast.idx === S.vereinIdx);
        return '<tr class="' + (eigen ? 'eigen' : '') + '"><td>' + esc(x.heim.name) + '</td><td>' + esc(x.gast.name) + '</td><td>' + (x.ergH === null ? '– : –' : x.ergH + ' : ' + x.ergG + (x.elfmeter ? ' (' + x.elfmeter.h + ':' + x.elfmeter.a + ' i.E.)' : '')) + '</td></tr>';
      }).join('') + '</table>').join('');
    if (!S.pokal.userAlive) rechts += '<p class="klein" style="margin-top:6px">Dein Team ist aus dem Pokal ausgeschieden. Der Präsident trägt es mit Fassung. Fast.</p>';
  }
  const praesi = S.managOMeter >= 55 ? PRAESIDENT_SPRUECHE_SCHLECHT : PRAESIDENT_SPRUECHE_GUT;
  const spruch = praesi[Math.abs(S.kalenderIdx * 3 + S.saison) % praesi.length].replace('{M}', S.managerName);
  inhalt().innerHTML =
    '<div class="flexZeile">' +
      '<div style="width:200px">' +
        '<div class="portraetBox">' + managerSVG(S.managerTyp, 110) + '<div class="mutig">' + esc(S.managerName) + '</div></div>' +
        '<div style="margin-top:8px">' + meterBalkenHTML() + '</div>' +
        '<div class="w95vertieft" style="margin-top:8px"><b>Kapital: ' + dmF(S.kapital) + ' DM</b><br><span class="klein">Saison ' + L.saisonName(S) + ' · Platz ' + L.eigenerPlatz(S) + '</span></div>' +
        '<div style="margin-top:8px">' + stadionSVG() + '</div>' +
        '<div class="w95feld" style="margin-top:8px"><b>Der Präsident:</b><br><i>' + esc(spruch) + '</i></div>' +
      '</div>' +
      '<div class="waechst">' +
        '<div class="flexZeile" style="align-items:center"><div>' + wappenSVG(v, 56) + '</div><div><h2 class="titel" style="margin:0">' + esc(v[0]) + '</h2><span class="klein">Trainer-Legende: ' + esc(v[3]) + ' · Spielweise: <b>' + S.spielweise + '</b></span></div></div>' +
        '<div class="w95feld" style="margin:8px 0">' + naechsterTerminHTML() + '</div>' +
        '<div class="tabs">' +
          ['tabelle', 'spielplan', 'pokal'].map(t2 => '<button data-tab="' + t2 + '" class="' + (tab === t2 ? 'aktiv' : '') + '">' + ({ tabelle: 'Tabelle', spielplan: 'Spielplan', pokal: 'Pokal' })[t2] + '</button>').join('') +
        '</div><div class="tabInhalt">' + rechts + '</div>' +
      '</div>' +
    '</div>';
  inhalt().querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tabStatus.uebersicht = b.dataset.tab; renderUebersicht(); }));
  const z = $('#planZurueck'), vv = $('#planVor');
  if (z) z.addEventListener('click', () => { renderUebersicht._spieltag = Math.max(1, (renderUebersicht._spieltag || naechsterLigaSpieltag()) - 1); renderUebersicht(); });
  if (vv) vv.addEventListener('click', () => { renderUebersicht._spieltag = Math.min(34, (renderUebersicht._spieltag || naechsterLigaSpieltag()) + 1); renderUebersicht(); });
  statusLinks('Übersicht: Kapital, Tabelle und der nächste Gegner auf einen Blick.');
}
function naechsterLigaSpieltag() {
  const t = L.aktuellerTermin(S);
  if (t && t.typ === 'liga') return t.spieltag;
  for (let i = S.kalenderIdx; i < S.kalender.length; i++) if (S.kalender[i].typ === 'liga') return S.kalender[i].spieltag;
  return 34;
}

/* ---------- Mannschaft / Training / Statistik / Foto ---------- */
function balkenHTML(label, wert, farbe) {
  return '<div style="margin-bottom:6px"><div class="klein mutig">' + label + '</div>' +
    '<div class="balkenAussen"><div class="balkenInnen" style="width:' + Math.round(wert) + '%;background:' + farbe + '"></div><div class="balkenText">' + Math.round(wert) + ' %</div></div></div>';
}
function renderMannschaft() {
  const tab = tabStatus.mannschaft;
  let haupt = '';
  if (tab === 'mannschaft') haupt = mannschaftHTML();
  else if (tab === 'training') haupt = trainingHTML();
  else if (tab === 'statistik') haupt = statistikHTML();
  else haupt = fotoHTML();
  inhalt().innerHTML =
    '<div class="tabs">' + ['mannschaft', 'training', 'statistik', 'foto'].map(t2 => '<button data-tab="' + t2 + '" class="' + (tab === t2 ? 'aktiv' : '') + '">' + ({ mannschaft: 'Mannschaft', training: 'Training', statistik: 'Statistik', foto: 'Foto' })[t2] + '</button>').join('') + '</div>' +
    '<div class="tabInhalt">' + haupt + '</div>';
  inhalt().querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tabStatus.mannschaft = b.dataset.tab; renderMannschaft(); }));
  if (tab === 'mannschaft') mannschaftEvents();
  if (tab === 'training') trainingEvents();
  statusLinks('Mannschaft aufstellen, Training verteilen – der Spieltag wartet.');
}
function spielerKarteHTML(sp) {
  const v = L.eigenerVerein(S);
  const marke = sp.verletzt > 0 ? '<div class="kreuz">✚ verletzt (' + sp.verletzt + ')</div>' : (sp.gesperrt > 0 ? '<div class="kreuz">🟥 gesperrt</div>' : '');
  const steuer = sp.pos === 'T'
    ? '<label class="klein"><input type="radio" name="torwart" data-spieler="' + sp.id + '" ' + (sp.aktiv ? 'checked' : '') + '> spielt</label>'
    : '<label class="klein"><input type="checkbox" data-spieler="' + sp.id + '" ' + (sp.aktiv ? 'checked' : '') + '> spielt</label>';
  return '<div class="spielerKarte ' + (sp.verletzt > 0 ? 'verletzt' : '') + '"><span class="prozent">' + Math.round(L.effektiv(S, sp)) + ' %</span><span class="pos">' + sp.pos + '</span>' +
    spielerSVG(sp, v, 40) + '<div class="mutig">' + esc(sp.name.split(' ').pop()) + '</div>' + marke + steuer + '</div>';
}
function mannschaftHTML() {
  const st = L.aufstellungsStaerke(S);
  const pruef = L.aufstellungGueltig(S);
  const reihen = [['T', 'Torwart'], ['A', 'Abwehr'], ['M', 'Mittelfeld'], ['S', 'Sturm']];
  const teilStaerke = pos => {
    const l = S.kader.filter(sp => sp.pos === pos && sp.aktiv);
    return l.length ? l.reduce((s, sp) => s + L.effektiv(S, sp), 0) / l.length : 0;
  };
  return '<div class="flexZeile">' +
    '<div class="waechst">' +
      '<div class="flexZeile" style="align-items:center"><b>Spielweise:</b>' +
      ['fair', 'aggressiv', 'brutal'].map(w => '<button class="w95knopf" data-weise="' + w + '" ' + (S.spielweise === w ? 'style="border-color:#404040 #fff #fff #404040;font-weight:bold"' : '') + '>' + w + '</button>').join('') +
      '<span class="klein">brutal = mehr Biss, aber mehr Karten, Verletzungen und Sperren</span></div>' +
      '<div class="kartenRaster" style="margin-top:8px">' +
      reihen.map(([pos]) => '<div class="kartenReihe">' + S.kader.filter(sp => sp.pos === pos).map(spielerKarteHTML).join('') + '</div>').join('') +
      '</div>' +
      '<p style="margin-top:8px"><b>Anzahl Spieler: ' + pruef.anzahl + '</b>' + (pruef.ok ? ' ✅ Bereit!' : ' ⚠️ ' + esc(pruef.fehler.join(' · '))) + '</p>' +
      '<button class="w95knopf" id="autoAufstellung">🤖 Auto-Aufstellung' + (S.personal.cotrainer >= 0 ? ' (Co-Trainer ' + PERSONAL.cotrainer[S.personal.cotrainer][0] + ')' : '') + '</button>' +
    '</div>' +
    '<div style="width:300px;flex:0 0 300px;max-width:100%">' +
      balkenHTML('Torwart', teilStaerke('T'), '#7a4a21') + balkenHTML('Abwehr', teilStaerke('A'), '#2a7') +
      balkenHTML('Mittelfeld', teilStaerke('M'), '#27a') + balkenHTML('Sturm', teilStaerke('S'), '#c33') +
      '<div class="w95vertieft" style="text-align:center"><b>Gesamt ' + Math.round(st.gesamt) + ' %</b></div>' +
      '<h3 class="titel">Kaderliste</h3>' +
      '<table class="tabelle gruen"><tr><th>Nr</th><th>Spieler</th><th>P</th><th>T</th><th>A</th><th>M</th><th>S</th><th>%</th></tr>' +
      S.kader.map(sp => '<tr data-kader="' + sp.id + '" style="cursor:pointer" class="' + (sp.aktiv ? '' : '') + '"><td>' + sp.nr + '</td><td>' + esc(sp.name) + (sp.verletzt > 0 ? ' ✚' : '') + (sp.gesperrt > 0 ? ' 🟥' : '') + '</td><td>' + sp.pos + '</td><td>' + sp.tams.T + '</td><td>' + sp.tams.A + '</td><td>' + sp.tams.M + '</td><td>' + sp.tams.S + '</td><td>' + Math.round(sp.form) + '</td></tr>').join('') + '</table>' +
      '<p class="klein">Klick auf einen Spieler = Details, Vertrag verlängern, Name ändern (EDIT).</p>' +
    '</div></div>';
}
function mannschaftEvents() {
  inhalt().querySelectorAll('[data-weise]').forEach(b => b.addEventListener('click', () => { S.spielweise = b.dataset.weise; speichern(true); renderMannschaft(); }));
  inhalt().querySelectorAll('input[data-spieler]').forEach(inp => inp.addEventListener('change', () => {
    const sp = S.kader.find(x => x.id === Number(inp.dataset.spieler));
    if (sp.pos === 'T') { S.kader.filter(x => x.pos === 'T').forEach(x => x.aktiv = false); sp.aktiv = true; }
    else sp.aktiv = inp.checked;
    speichern(true); renderMannschaft();
  }));
  const auto = $('#autoAufstellung');
  if (auto) auto.addEventListener('click', () => { L.standardAufstellung(S); speichern(true); toast('Der Assistent hat die stärkste Elf aufgestellt.'); renderMannschaft(); });
  inhalt().querySelectorAll('[data-kader]').forEach(tr => tr.addEventListener('click', () => spielerDialog(Number(tr.dataset.kader))));
}
function spielerDialog(id) {
  const sp = S.kader.find(x => x.id === id); if (!sp) return;
  const handgeld = sp.gehalt * 6;
  dialog('Spieler: ' + sp.name,
    '<div class="flexZeile"><div>' + spielerSVG(sp, L.eigenerVerein(S), 74) + '</div><div>' +
    '<p><b>' + esc(sp.name) + '</b> · Position ' + sp.pos + ' · Alter ' + sp.alter + '</p>' +
    '<p class="klein">Aktuelle Stärke: ' + Math.round(sp.form) + ' % (Typ-Deckel: ' + sp.typ + ' %)<br>' +
    'Eignung: T ' + sp.tams.T + ' · A ' + sp.tams.A + ' · M ' + sp.tams.M + ' · S ' + sp.tams.S + '<br>' +
    'Gehalt: ' + dmF(sp.gehalt) + ' DM je Spieltag · Vertrag: noch ' + sp.vertrag + ' Spieltage<br>' +
    'Saison: ' + sp.spiele + ' Spiele, ' + sp.tore + ' Tore' + (sp.verletzt > 0 ? '<br>✚ Verletzt für ' + sp.verletzt + ' Spieltag(e)' : '') + (sp.gesperrt > 0 ? '<br>🟥 Gesperrt' : '') + '</p></div></div>' +
    '<h3 class="titel">✏️ EDIT – Name ändern</h3><input type="text" id="spielerNameNeu" maxlength="30" value="' + esc(sp.name) + '" style="width:100%">' +
    '<p class="klein">Achtung: Torhüter-Namen brauchen angeblich die Zustimmung der Masseurin. Sie nickt.</p>' +
    '<h3 class="titel">📜 Vertrag verlängern</h3><p class="klein">Handgeld: ' + dmF(handgeld) + ' DM (6 Monatsgehälter … äh, Spieltagsgehälter). Gehalt bleibt gleich.</p>' +
    '<div class="flexZeile"><button class="w95knopf" id="verlaengern17">+17 Spieltage</button><button class="w95knopf" id="verlaengern34">+34 Spieltage</button></div>',
    [{ text: 'Schließen' }]);
  $('#spielerNameNeu').addEventListener('change', e => { const neu = e.target.value.trim(); if (neu) { sp.name = neu; speichern(true); toast('Name geändert: ' + neu); renderMannschaft(); } });
  const v17 = $('#verlaengern17'), v34 = $('#verlaengern34');
  if (v17) v17.addEventListener('click', () => { const r = L.vertragVerlaengern(S, sp.id, 17); toast(r.ok ? 'Vertrag verlängert!' : r.grund); if (r.ok) { speichern(true); $('#dialogHintergrund').classList.add('versteckt'); renderMannschaft(); } });
  if (v34) v34.addEventListener('click', () => { const r = L.vertragVerlaengern(S, sp.id, 34); toast(r.ok ? 'Vertrag verlängert!' : r.grund); if (r.ok) { speichern(true); $('#dialogHintergrund').classList.add('versteckt'); renderMannschaft(); } });
}
function trainingHTML() {
  const t = S.training;
  const frei = 10 - (t.massage + t.technik + t.kondition);
  const z = S.zustand;
  const szene = t.massage >= t.technik && t.massage >= t.kondition ? 'massage' : (t.technik >= t.kondition ? 'technik' : 'kondition');
  return '<div class="flexZeile">' +
    '<div class="waechst">' +
      '<div class="w95feld" style="text-align:center">' + trainingsSzeneSVG(szene) + '</div>' +
      [['massage', 'Massage und Erholung'], ['technik', 'Technik und Schußtraining'], ['kondition', 'Kondition']].map(([k, label]) =>
        '<div style="margin-top:10px"><b>' + label + ':</b> <span id="twert-' + k + '">' + t[k] + '</span>' +
        '<input type="range" min="0" max="10" step="1" value="' + t[k] + '" data-training="' + k + '"></div>').join('') +
      '<p style="margin-top:6px">Noch freie Einheiten: <b id="trainingFrei">' + frei + '</b> von 10 ' + (frei === 0 ? '✅' : '(bitte alle verteilen)') + '</p>' +
      '<p class="klein">Die Wirkung läuft automatisch an jedem Spieltag: Massage heilt & motiviert, Technik hebt die Spieler-Stärken Richtung Typ-Deckel, Kondition schützt vor Verletzungen und späten Gegentoren.</p>' +
    '</div>' +
    '<div style="width:280px;flex:0 0 280px;max-width:100%">' +
      balkenHTML('Motivation', z.motivation, '#2a2') + balkenHTML('Technik', z.technik, '#27a') +
      balkenHTML('Kondition', z.kondition, '#c33') + balkenHTML('Gesamtzustand', L.gesamtZustand(S), '#7a4a21') +
      '<h3 class="titel">Freundschaftsspiel</h3>' +
      (S.freundschaft
        ? '<div class="w95feld"><p>Angebot von <b>' + esc(S.freundschaft.gegner) + '</b>:<br><b>' + dmF(S.freundschaft.betrag) + ' DM</b> für ein Testspiel.</p><button class="w95knopf gruen" id="freundschaftJa" style="margin-top:6px">Annehmen & spielen</button><p class="klein" style="margin-top:4px">Geld + Form, kostet etwas Kondition.</p></div>'
        : '<div class="w95feld"><p class="klein">Gerade kein Angebot. Die Gegner haben wohl Angst.</p></div>') +
    '</div></div>';
}
function trainingsSzeneSVG(art) {
  if (art === 'massage') return '<svg class="karikatur" viewBox="0 0 240 120" width="100%"><rect width="240" height="120" fill="#bfe8d8"/><rect x="30" y="70" width="180" height="12" fill="#8a5a33"/><ellipse cx="90" cy="62" rx="26" ry="12" fill="#f6cf9f" stroke="#222" stroke-width="2"/><circle cx="170" cy="46" r="14" fill="#e5b98c" stroke="#222" stroke-width="2"/><path d="M156 34 Q170 22 184 34 L184 40 Q170 32 156 40Z" fill="#a8321e"/><text x="120" y="108" text-anchor="middle" font-size="11" font-family="Tahoma">Massage & Erholung – die Wade dankt</text></svg>';
  if (art === 'technik') return '<svg class="karikatur" viewBox="0 0 240 120" width="100%"><rect width="240" height="120" fill="#7ec8f7"/><rect y="86" width="240" height="34" fill="#3d9e46"/><circle cx="120" cy="70" r="10" fill="#fff" stroke="#222" stroke-width="2"/><ellipse cx="120" cy="38" rx="13" ry="15" fill="#f6cf9f" stroke="#222" stroke-width="2"/><rect x="106" y="50" width="28" height="24" rx="5" fill="#e33" stroke="#222" stroke-width="2"/><text x="120" y="110" text-anchor="middle" font-size="11" font-family="Tahoma">Technik & Schußtraining – der Ball gehorcht (fast)</text></svg>';
  return '<svg class="karikatur" viewBox="0 0 240 120" width="100%"><rect width="240" height="120" fill="#f7e3a1"/><rect y="88" width="240" height="32" fill="#c96f2e"/><path d="M20 88 H220" stroke="#fff" stroke-width="3" stroke-dasharray="10 8"/><ellipse cx="80" cy="52" rx="12" ry="14" fill="#e5b98c" stroke="#222" stroke-width="2"/><rect x="68" y="64" width="24" height="20" rx="5" fill="#33c" stroke="#222" stroke-width="2"/><ellipse cx="170" cy="52" rx="12" ry="14" fill="#f6cf9f" stroke="#222" stroke-width="2"/><rect x="158" y="64" width="24" height="20" rx="5" fill="#3a3" stroke="#222" stroke-width="2"/><text x="120" y="110" text-anchor="middle" font-size="11" font-family="Tahoma">Kondition – Runden, bis die Zunge hängt</text></svg>';
}
function trainingEvents() {
  inhalt().querySelectorAll('[data-training]').forEach(inp => inp.addEventListener('input', () => {
    const k = inp.dataset.training;
    const andere = ['massage', 'technik', 'kondition'].filter(x => x !== k).reduce((s, x) => s + S.training[x], 0);
    let wert = Number(inp.value);
    if (andere + wert > 10) wert = 10 - andere;
    S.training[k] = wert; inp.value = wert;
    $('#twert-' + k).textContent = wert;
    $('#trainingFrei').textContent = 10 - (S.training.massage + S.training.technik + S.training.kondition);
    speichern(true);
  }));
  inhalt().querySelectorAll('[data-training]').forEach(inp => inp.addEventListener('change', () => renderMannschaft()));
  const f = $('#freundschaftJa');
  if (f) f.addEventListener('click', () => {
    const r = L.freundschaftAnnehmen(S);
    if (r.ok) { speichern(true); dialog('Freundschaftsspiel', '<p>Ergebnis: <b>' + r.erg.h + ' : ' + r.erg.a + '</b></p><p>Die Kasse klingelt, die Beine sind schwer – so muss das.</p>'); renderMannschaft(); }
    else toast(r.grund);
  });
}
function statistikHTML() {
  const verlauf = S.statistik.verlauf.slice(-14).reverse();
  const top = S.kader.slice().sort((a, b) => b.tore - a.tore).slice(0, 5);
  return '<h3 class="titel">Verlauf (Platz & Kapital je Termin)</h3>' +
    (verlauf.length ? '<table class="tabelle"><tr><th>Termin</th><th>Platz</th><th>Kapital</th></tr>' + verlauf.map(v => '<tr><td>' + esc(v.label) + '</td><td>' + v.platz + '</td><td>' + dmF(v.kapital) + ' DM</td></tr>').join('') + '</table>' : '<p>Noch keine Termine gespielt.</p>') +
    '<h3 class="titel">Torschützen (eigene Mannschaft)</h3>' +
    '<table class="tabelle gruen"><tr><th>Spieler</th><th>Pos</th><th>Spiele</th><th>Tore</th></tr>' + top.map(sp => '<tr><td>' + esc(sp.name) + '</td><td>' + sp.pos + '</td><td>' + sp.spiele + '</td><td>' + sp.tore + '</td></tr>').join('') + '</table>' +
    '<h3 class="titel">Titel & Ehren</h3><p>' + (S.statistik.titel.length ? S.statistik.titel.map(esc).join('<br>') : 'Noch keine. Der Pokalschrank ist leer und staubig.') + '</p>' +
    '<p class="klein">Trainigseinheiten aktuell: Massage ' + S.training.massage + ' · Technik ' + S.training.technik + ' · Kondition ' + S.training.kondition + '</p>';
}
function fotoHTML() {
  const v = L.eigenerVerein(S);
  let figuren = '';
  const sortiert = S.kader.slice().sort((a, b) => a.nr - b.nr);
  sortiert.forEach((sp, i) => {
    const x = 22 + (i % 9) * 27, y = i < 9 ? 6 : 44;
    figuren += '<g transform="translate(' + x + ',' + y + ')"><rect x="-9" y="24" width="18" height="20" rx="4" fill="' + v[4] + '" stroke="#222" stroke-width="1.4"/>' +
      '<ellipse cx="0" cy="15" rx="8.5" ry="10.5" fill="' + ['#f6cf9f', '#e5b98c', '#c98d5f', '#8a5a33'][sp.id % 4] + '" stroke="#222" stroke-width="1.4"/>' +
      '<path d="M-8 11 Q0 2 8 11 Q3 6 0 7 Q-4 6 -8 11Z" fill="' + ['#191919', '#6e4a2f', '#e8c832', '#a8321e'][sp.id % 4] + '"/></g>';
  });
  return '<div class="w95feld" style="text-align:center;background:#fdfdf5"><svg class="karikatur" viewBox="0 0 270 104" width="100%" role="img" aria-label="Mannschaftsfoto"><rect width="270" height="104" fill="#7ec8f7"/><rect y="76" width="270" height="28" fill="#3d9e46"/>' + figuren + '</svg>' +
    '<div class="schwarzLeiste">' + esc(v[0]) + ' · SAISON ' + L.saisonName(S) + ' · MANAGER: ' + esc(S.managerName.toUpperCase()) + '</div>' +
    '<p class="klein" style="margin-top:6px">Hinten links steht einer, der eigentlich schon duschen wollte. Er lächelt trotzdem.</p></div>';
}

/* ---------- Spieltag ---------- */
let match = null; // {ctx, namen, folgen, timer, laeuft, fixture:{...}}
function ton(frequenz, dauer) {
  if (!config.ton) return;
  try {
    const ac = ton._ac || (ton._ac = new (window.AudioContext || window.webkitAudioContext)());
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = frequenz; o.type = 'square'; g.gain.value = 0.05;
    o.connect(g); g.connect(ac.destination); o.start();
    setTimeout(() => o.stop(), dauer || 140);
  } catch (e) { /* kein Ton möglich */ }
}
function aktuellesSpielInfo() {
  const t = L.aktuellerTermin(S);
  if (!t) return null;
  if (t.typ === 'liga') {
    const st = S.spieltage[t.spieltag - 1];
    const p = st.paarungen.find(x => x.heim === S.vereinIdx || x.gast === S.vereinIdx);
    const userHeim = p.heim === S.vereinIdx;
    const gegnerIdx = userHeim ? p.gast : p.heim;
    return { art: 'liga', titel: 'LIGA · SPIELTAG ' + t.spieltag, userHeim, gegnerIdx,
      heimName: LIGA_VEREINE[p.heim][0], gastName: LIGA_VEREINE[p.gast][0],
      gegnerName: LIGA_VEREINE[gegnerIdx][0], gegnerTrainer: LIGA_VEREINE[gegnerIdx][3],
      gegner: { ligaIdx: gegnerIdx } };
  }
  const paarungen = S.pokal.paarungen[S.pokal.runde] || [];
  const eigene = paarungen.find(x => (x.heim.liga && x.heim.idx === S.vereinIdx) || (x.gast.liga && x.gast.idx === S.vereinIdx));
  if (!S.pokal.userAlive || !eigene) return { art: 'pokal-aus', titel: 'DFB-POKAL · RUNDE ' + S.pokal.runde, paarungen };
  const userHeim = eigene.heim.liga && eigene.heim.idx === S.vereinIdx;
  const gegnerTeam = userHeim ? eigene.gast : eigene.heim;
  return { art: 'pokal', titel: 'DFB-POKAL · RUNDE ' + S.pokal.runde, userHeim,
    heimName: eigene.heim.name, gastName: eigene.gast.name, gegnerName: gegnerTeam.name,
    gegnerTrainer: 'der gegnerische Trainer', gegner: gegnerTeam.liga ? { ligaIdx: gegnerTeam.idx } : { staerke: gegnerTeam.staerke } };
}
function renderSpiel() {
  if (match) { renderSpielLive(); return; }
  const info = aktuellesSpielInfo();
  if (S.status === 'gefeuert' || S.status === 'pleite') {
    inhalt().innerHTML = '<div class="w95feld"><h2 class="titel">Die Saison ist für dich vorbei.</h2><p>Schau unter „Ende“ vorbei – dort wartet das (bittere) Fazit.</p></div>';
    return;
  }
  if (!info) {
    inhalt().innerHTML = '<div class="w95feld"><h2 class="titel">Kein Spiel mehr angesetzt.</h2><p>Die Saison ist gespielt – weiter über „Saisonende“ rechts.</p></div>';
    return;
  }
  if (info.art === 'pokal-aus') {
    inhalt().innerHTML = '<h2 class="titel">🏆 DFB-Pokal – Runde ' + S.pokal.runde + '</h2>' +
      '<p>Dein Team ist schon ausgeschieden. Die anderen spielen trotzdem – Ehre, wem Ehre gebührt.</p>' +
      '<table class="tabelle" style="margin-top:8px"><tr><th>Heim</th><th>Gast</th></tr>' +
      info.paarungen.map(p => '<tr><td>' + esc(p.heim.name) + '</td><td>' + esc(p.gast.name) + '</td></tr>').join('') + '</table>' +
      '<button class="w95knopf gross gruen" id="pokalSim" style="margin-top:10px">Runde simulieren ⏩</button>';
    $('#pokalSim').addEventListener('click', () => {
      const vorher = S.pokal.paarungen[S.pokal.runde].length;
      L.pokalSpieltagAbschliessen(S, null, null);
      speichern(true);
      abrechnungsDialog('Pokaltag simuliert', 'Die Runde ' + S.pokal.runde + ' wurde ohne dein Team gespielt (' + vorher + ' Paarungen). Löhne und Sponsoren wurden wie üblich abgerechnet.');
    });
    statusLinks('Pokaltag ohne eigenes Spiel.');
    return;
  }
  const pruef = L.aufstellungGueltig(S);
  const schiri = match ? match.ctx.schiri : null;
  const banden = S.sponsoren.banden.map(b => b ? b.name : null).filter(Boolean);
  inhalt().innerHTML =
    '<div id="anzeigetafel"><div>' + info.titel + '</div><div class="gross">' + esc(info.heimName) + ' 0 : 0 ' + esc(info.gastName) + '</div>' +
    '<div class="klein">Gastgeber links – Seitenwechsel gibt es nicht, „um Verwirrung zu vermeiden“.</div></div>' +
    '<div class="bandenZeile">' + (banden.length ? banden.map(b => '<div class="bande">' + esc(b) + '</div>').join('') : '<div class="bande" style="background:#777">HIER KÖNNTE IHRE WERBUNG STEHEN</div>') + '</div>' +
    '<div id="spielfeld"><div class="linieMitte"></div><div class="kreisMitte"></div><div id="ball" style="left:48%;top:44%">⚽</div></div>' +
    '<div class="flexZeile" style="margin-top:10px">' +
      '<div class="w95feld waechst"><b>🧑‍⚖️ Schiedsrichter</b><br><span id="schiriInfo">Wird beim Anpfiff vorgestellt – seine Einstellung zählt: Strenge Schiris bestrafen die brutale Spielweise.</span><br>' +
      '<span class="klein">Gegner: <b>' + esc(info.gegnerName) + '</b> (Trainer: ' + esc(info.gegnerTrainer) + ') · Deine Spielweise: <b>' + S.spielweise + '</b></span></div>' +
      '<div class="w95feld waechst"><b>Deine Elf</b><br>' + (pruef.ok
        ? '<span class="klein">Aufstellung gültig (11 Spieler). Gesamtstärke: ' + Math.round(L.aufstellungsStaerke(S).gesamt) + ' %</span>'
        : '<span class="klein" style="color:#b00">⚠️ ' + esc(pruef.fehler.join(' · ')) + '</span><br><button class="w95knopf" id="zurAufstellung" style="margin-top:5px">Zur Aufstellung</button>') +
      (S.wette ? '<br><span class="klein">🎲 Deine Wette: ' + dmF(S.wette.betrag) + ' DM auf Sieg (Quote ' + String(S.wette.quote).replace('.', ',') + ')</span>' : '') +
      '</div>' +
    '</div>' +
    '<div style="text-align:center;margin-top:12px"><button class="w95knopf gross gruen" id="anpfiff" ' + (pruef.ok ? '' : 'disabled') + '>▶ 1. Halbzeit anpfeifen</button></div>';
  const zurA = $('#zurAufstellung');
  if (zurA) zurA.addEventListener('click', () => zeige('mannschaft'));
  $('#anpfiff').addEventListener('click', () => matchStarten(info));
  statusLinks('Spieltag: ' + info.heimName + ' gegen ' + info.gastName + '.');
}
function matchStarten(info) {
  const aktiveNamen = S.kader.filter(sp => sp.aktiv).map(sp => sp.name.split(' ').pop());
  const gegnerNamen = [];
  for (let i = 0; i < 6; i++) gegnerNamen.push(SPIELER_NAMEN[Math.floor(Math.random() * SPIELER_NAMEN.length)]);
  const namen = {
    heim: info.heimName, gast: info.gastName,
    heimSpieler: info.userHeim ? aktiveNamen : gegnerNamen,
    gastSpieler: info.userHeim ? gegnerNamen : aktiveNamen,
    userHeim: info.userHeim, userSpielweise: S.spielweise
  };
  const ctx = L.matchErstellen(S, info.gegner, info.art === 'pokal', info.userHeim);
  match = { ctx, namen, info, folgen: { verletzte: 0, rote: 0 }, laeuft: false, gewaehltAktiv: null };
  renderSpielLive();
  toast('Anpfiff! Schiri: ' + ctx.schiri.name + ' (' + ctx.schiri.einstellung + ')');
  matchWeiter();
}
function renderSpielLive() {
  const { ctx, info } = match;
  inhalt().innerHTML =
    '<div id="anzeigetafel"><div>' + info.titel + ' · ' + ctx.minute + '. Minute</div><div class="gross">' + esc(info.heimName) + ' ' + ctx.toreH + ' : ' + ctx.toreA + ' ' + esc(info.gastName) + '</div></div>' +
    '<div id="spielfeld"><div class="linieMitte"></div><div class="kreisMitte"></div><div id="ball" style="left:48%;top:44%">⚽</div></div>' +
    '<div class="flexZeile" style="margin-top:8px;align-items:center">' +
      '<button class="w95knopf" id="matchPause">' + (match.laeuft ? '⏸ Pause' : '▶ Weiter') + '</button>' +
      '<button class="w95knopf" id="matchWechsel">🔄 Wechsel (noch ' + ctx.wechselUebrig + ')</button>' +
      '<span class="klein">Spielweise: <b>' + S.spielweise + '</b></span>' +
      ['fair', 'aggressiv', 'brutal'].map(w => '<button class="w95knopf" data-mweise="' + w + '">' + w + '</button>').join('') +
      '<span class="klein">🧑‍⚖️ ' + esc(ctx.schiri.name) + ' (' + ctx.schiri.einstellung + ')</span>' +
    '</div>' +
    '<div id="wechselPanel"></div>' +
    '<div id="tickerBox"></div>';
  $('#matchPause').addEventListener('click', () => { match.laeuft ? matchPausieren() : matchWeiter(); renderSpielLive(); tickerNeuZeichnen(); });
  $('#matchWechsel').addEventListener('click', () => wechselPanelZeigen());
  inhalt().querySelectorAll('[data-mweise]').forEach(b => b.addEventListener('click', () => {
    S.spielweise = b.dataset.mweise; match.namen.userSpielweise = S.spielweise; speichern(true); renderSpielLive(); tickerNeuZeichnen();
  }));
  tickerNeuZeichnen();
}
function tickerNeuZeichnen() {
  const box = $('#tickerBox'); if (!box || !match) return;
  box.innerHTML = match.ctx.ticker.map(z => '<div class="' + (z.art === 'tor' ? 'tor' : (z.art === 'rotUser' || z.art === 'verletzungUser' || z.art === 'halbzeit' || z.art === 'ende' ? 'wichtig' : '')) + '">' + esc(z.text) + '</div>').join('');
  box.scrollTop = box.scrollHeight;
}
function matchWeiter() {
  if (!match || match.ctx.beendet) return;
  match.laeuft = true;
  const tempo = { langsam: 620, mittel: 360, schnell: 170 }[config.ballTempo] || 360;
  clearInterval(match.timer);
  match.timer = setInterval(matchSchritt, tempo);
}
function matchPausieren() { if (match) { match.laeuft = false; clearInterval(match.timer); } }
function matchSchritt() {
  if (!match || !match.laeuft) return;
  const vorher = { h: match.ctx.toreH, a: match.ctx.toreA };
  const ereignisse = L.matchMinute(S, match.ctx, match.namen);
  ereignisse.forEach(e => {
    match.ctx.ticker.push({ art: e.art, text: e.text });
    if (e.art === 'verletzungUser') match.folgen.verletzte++;
    if (e.art === 'rotUser') match.folgen.rote++;
  });
  const ball = $('#ball');
  if (ball) { ball.style.left = (4 + Math.random() * 90) + '%'; ball.style.top = (6 + Math.random() * 82) + '%'; }
  if (match.ctx.toreH !== vorher.h || match.ctx.toreA !== vorher.a) { ton(660, 220); if (ball) { ball.style.left = '48%'; ball.style.top = '44%'; } }
  const kopf = $('#anzeigetafel .gross');
  if (kopf) kopf.textContent = match.info.heimName + ' ' + match.ctx.toreH + ' : ' + match.ctx.toreA + ' ' + match.info.gastName;
  const kopf2 = $('#anzeigetafel div');
  if (kopf2) kopf2.textContent = match.info.titel + ' · ' + match.ctx.minute + '. Minute';
  tickerNeuZeichnen();
  if (ereignisse.some(e => e.art === 'halbzeit')) {
    matchPausieren();
    halbzeitDialog();
  }
  if (match.ctx.beendet) {
    matchPausieren();
    setTimeout(matchBeenden, 500);
  }
}
function halbzeitDialog() {
  const show = S.cheerStufe > 0
    ? '<p>🎉 <b>Halbzeit-Show!</b> Deine Cheerleader-Truppe (Stufe ' + S.cheerStufe + ') tanzt, die Fans klatschen im Takt.</p>'
    : '<p>🎉 <b>Halbzeit-Show!</b> Keine Cheerleader da – also tanzen die Ersatzspieler. Die Fans klatschen aus Mitleid.</p>';
  dialog('Halbzeit: ' + match.ctx.toreH + ' : ' + match.ctx.toreA,
    show + '<p class="klein">Jetzt ist Zeit für Wechsel (noch ' + match.ctx.wechselUebrig + ') und eine neue Spielweise – Knöpfe unter dem Spielfeld.</p>',
    [{ text: '▶ 2. Halbzeit', fn: () => { matchWeiter(); renderSpielLive(); } }]);
}
function wechselPanelZeigen() {
  const panel = $('#wechselPanel'); if (!panel || !match) return;
  if (match.ctx.wechselUebrig <= 0) { toast('Keine Wechsel mehr übrig (max. 3).'); return; }
  const aktive = S.kader.filter(sp => sp.aktiv);
  const bank = S.kader.filter(sp => !sp.aktiv && !sp.verletzt && !sp.gesperrt);
  panel.innerHTML = '<div class="w95feld" style="margin-top:8px"><b>🔄 Auswechseln:</b> <span class="klein">Erst Spieler auf dem Feld anklicken, dann den Ersatzspieler.</span>' +
    '<div class="flexZeile" style="margin-top:6px"><div class="waechst"><b>Auf dem Feld</b><br>' + aktive.map(sp => '<button class="w95knopf" data-raus="' + sp.id + '">' + esc(sp.name.split(' ').pop()) + ' (' + sp.pos + ', ' + Math.round(L.effektiv(S, sp)) + ' %)</button>').join(' ') + '</div>' +
    '<div class="waechst"><b>Bank</b><br>' + bank.map(sp => '<button class="w95knopf" data-rein="' + sp.id + '">' + esc(sp.name.split(' ').pop()) + ' (' + sp.pos + ', ' + Math.round(L.effektiv(S, sp)) + ' %)</button>').join(' ') + '</div></div></div>';
  panel.querySelectorAll('[data-raus]').forEach(b => b.addEventListener('click', () => { match.gewaehltAktiv = Number(b.dataset.raus); toast('Raus: ' + b.textContent + ' – jetzt Ersatzspieler wählen.'); }));
  panel.querySelectorAll('[data-rein]').forEach(b => b.addEventListener('click', () => {
    if (!match.gewaehltAktiv) { toast('Erst einen Spieler auf dem Feld wählen.'); return; }
    const raus = S.kader.find(sp => sp.id === match.gewaehltAktiv);
    const rein = S.kader.find(sp => sp.id === Number(b.dataset.rein));
    const vorherStaerke = L.aufstellungsStaerke(S).gesamt;
    raus.aktiv = false; rein.aktiv = true;
    if (raus.pos === 'T' && rein.pos !== 'T') { /* Torwartwechsel auf Feldspieler geht nicht */ rein.aktiv = false; raus.aktiv = true; toast('Ins Tor muss ein Torwart!'); return; }
    const nachherStaerke = L.aufstellungsStaerke(S).gesamt;
    const faktor = vorherStaerke > 0 ? nachherStaerke / vorherStaerke : 1;
    if (match.info.userHeim) { match.ctx.lh *= faktor; } else { match.ctx.la *= faktor; }
    match.ctx.wechselUebrig--;
    match.ctx.ticker.push({ art: 'sonst', text: '🔄 Wechsel: ' + rein.name + ' kommt für ' + raus.name + '.' });
    match.gewaehltAktiv = null;
    speichern(true);
    toast('Gewechselt: ' + rein.name + ' ist drin!');
    renderSpielLive();
  }));
}
function matchBeenden() {
  const erg = { h: match.ctx.toreH, a: match.ctx.toreA };
  const info = match.info, folgen = match.folgen;
  const ctxRef = match.ctx;
  match = null;
  let res;
  if (info.art === 'liga') res = L.ligaSpieltagAbschliessen(S, erg, folgen);
  else res = L.pokalSpieltagAbschliessen(S, erg, folgen);
  speichern(true);
  ton(440, 200);
  let extra = '';
  if (info.art === 'pokal' && erg.h === erg.a) extra = '<p>Nach Verlängerung und Elfmeterschießen wurde das Pokalspiel entschieden – Details stehen in der Pokal-Übersicht.</p>';
  if (res && res.ergebnisArt === 'sieg') extra += '<p class="konfetti">🎉⚽🎉</p>';
  abrechnungsDialog('Spielende: ' + info.heimName + ' ' + erg.h + ' : ' + erg.a + ' ' + info.gastName, extra);
}
function abrechnungsDialog(titel, extraHTML) {
  const eintraege = S.bilanzSpieltag;
  const summe = eintraege.reduce((s, e) => s + e.betrag, 0);
  dialog(titel,
    (extraHTML || '') +
    '<h3 class="titel">Bilanz dieses Spieltags</h3>' +
    (eintraege.length ? '<table class="tabelle"><tr><th>Posten</th><th>Betrag</th></tr>' +
      eintraege.map(e => '<tr><td>' + esc(e.text) + '</td><td style="color:' + (e.betrag >= 0 ? '#070' : '#b00') + '">' + (e.betrag >= 0 ? '+' : '') + dmF(e.betrag) + ' DM</td></tr>').join('') +
      '<tr><td><b>Summe</b></td><td><b>' + (summe >= 0 ? '+' : '') + dmF(summe) + ' DM</b></td></tr></table>' : '<p>Keine Buchungen.</p>') +
    '<p style="margin-top:8px"><b>Neues Kapital: ' + dmF(S.kapital) + ' DM</b> · Manag-o-meter: ' + Math.round(S.managOMeter) + ' % · Platz: ' + L.eigenerPlatz(S) + '</p>' +
    (S.letzterSpieltagText ? '<p class="klein">' + esc(S.letzterSpieltagText) + '</p>' : ''),
    [{ text: 'Weiter', fn: () => zeige('uebersicht') }]);
  if (S.status === 'gefeuert') setTimeout(() => zeige('ende'), 300);
  if (S.status === 'pleite') setTimeout(() => zeige('ende'), 300);
}

/* ---------- Verträge ---------- */
let marktBesuchtFuer = -1; // kalenderIdx, für den der Transfermarkt schon besucht wurde
function renderVertraege() {
  const tab = tabStatus.vertraege;
  let haupt = '';
  if (tab === 'trikot') {
    const t = S.sponsoren.trikot;
    haupt = '<h3 class="titel">Trikotwerbung</h3>' +
      (t ? '<div class="w95feld"><b>Aktueller Sponsor:</b> ' + esc(t.name) + ' · ' + dmF(t.proSpieltag) + ' DM je Spieltag · läuft bis Saisonende</div>' : '<div class="w95feld">Noch kein Trikotsponsor. Die Brust ist leer – der Schatzmeister weint.</div>') +
      '<h3 class="titel">Angebote</h3><div class="kartenRaster">' +
      (S.angeboteTrikot.length ? S.angeboteTrikot.map((a, i) => '<div class="angebotKarte"><div class="angebotName">' + esc(a.name) + '</div><div>' + dmF(a.proSpieltag) + ' DM / Spieltag</div><div class="klein">bis Saisonende</div><button class="w95knopf" data-trikot="' + i + '" ' + (t ? 'disabled' : '') + '>Unterschreiben</button></div>').join('') : '<p class="klein">Gerade keine Angebote – nach dem nächsten Spieltag kommen neue.</p>') + '</div>' +
      '<p class="klein">Erfolgreiche Teams bekommen bessere Angebote. Der Vertrag endet automatisch mit der Saison.</p>';
  } else if (tab === 'banden') {
    haupt = '<h3 class="titel">Bandenwerbung (8 Plätze)</h3><div class="kartenRaster">' +
      S.sponsoren.banden.map((b, i) => '<div class="angebotKarte"><div class="klein">Bande ' + (i + 1) + '</div>' + (b ? '<div class="angebotName">' + esc(b.name) + '</div><div>' + dmF(b.proSpieltag) + ' DM / Spieltag</div><div class="klein">noch ' + b.rest + ' Spieltage</div>' : '<div class="angebotName" style="color:#888">— frei —</div>') + '</div>').join('') + '</div>' +
      '<h3 class="titel">Angebote</h3><div class="kartenRaster">' +
      (S.angeboteBanden.length ? S.angeboteBanden.map((a, i) => '<div class="angebotKarte"><div class="angebotName">' + esc(a.name) + '</div><div>' + dmF(a.gesamt) + ' DM gesamt</div><div class="klein">Laufzeit ' + a.dauer + ' Spieltage (' + dmF(Math.round(a.gesamt / a.dauer)) + ' DM/Spieltag)</div><button class="w95knopf" data-bande="' + i + '">Platzieren</button></div>').join('') : '<p class="klein">Gerade keine Angebote – nach dem nächsten Spieltag kommen neue.</p>') + '</div>';
  } else if (tab === 'verpflichten') {
    const tp = S.transfer;
    const besucht = marktBesuchtFuer === S.kalenderIdx;
    haupt = '<h3 class="titel">Spieler verpflichten</h3>' +
      '<p class="klein">Besuche in dieser Phase: <b>' + tp.besuche + ' / 3</b> · Aktionen: <b>' + tp.aktionen + ' / 2</b> (Limits wie im Original: 3 Besuche, 2 Aktionen – die Phase endet mit dem nächsten Spieltag.)</p>' +
      (!besucht
        ? '<div class="w95feld" style="margin-top:8px"><p>Der Transfermarkt ist ein dunkler Flur voller Agenten. Ein Besuch kostet einen deiner 3 Besuche.</p><button class="w95knopf gruen" id="marktBesuch" style="margin-top:6px">🚪 Transfermarkt besuchen</button></div>'
        : '<div class="kartenRaster" style="margin-top:8px">' +
          (S.markt.length ? S.markt.map((m, i) => '<div class="angebotKarte">' + spielerSVG(m, L.eigenerVerein(S), 44) +
            '<div class="angebotName">' + esc(m.name) + '</div><div class="klein">' + m.pos + ' · Alter ' + m.alter + '</div>' +
            '<div>' + (S.schwierigkeit === 'leicht' ? 'Stärke: ' + Math.round(m.form) + ' %' : '<span class="klein">Stärke verborgen (nur auf „gut“ sichtbar)</span>') + '</div>' +
            '<div class="klein">Ablöse: ' + dmF(m.abloese) + ' DM · Handgeld: ' + dmF(m.gehalt * 4) + ' DM · Gehalt: ' + dmF(m.gehalt) + ' DM/Spieltag</div>' +
            '<button class="w95knopf" data-kaufen="' + i + '">Verpflichten</button></div>').join('') : '<p>Der Markt ist leer. Neue Spieler kommen nach dem nächsten Spieltag.</p>') +
          '</div>' + (S.kader.length >= 18 ? '<p class="klein" style="margin-top:6px">⚠️ Dein Kader ist voll (18 Spieler) – erst jemanden abgeben, dann kaufen.</p>' : '')) ;
  } else {
    haupt = '<h3 class="titel">Spieler abgeben</h3><p class="klein">Diese Vereine haben konkrete Angebote für deine Spieler abgegeben (Aktionen-Limit: ' + S.transfer.aktionen + ' / 2 genutzt):</p>' +
      (S.verkaufsAngebote.length ? '<table class="tabelle gruen" style="margin-top:8px"><tr><th>Spieler</th><th>Pos</th><th>Alter</th><th>%</th><th>Käufer</th><th>Ablöse</th><th></th></tr>' +
      S.verkaufsAngebote.map((a, i) => { const sp = S.kader.find(x => x.id === a.spielerId); if (!sp) return ''; return '<tr><td>' + esc(sp.name) + '</td><td>' + sp.pos + '</td><td>' + sp.alter + '</td><td>' + Math.round(sp.form) + '</td><td>' + esc(a.kaeufer) + '</td><td>' + dmF(a.betrag) + ' DM</td><td><button class="w95knopf" data-verkaufen="' + i + '">Verkaufen</button></td></tr>'; }).join('') + '</table>'
      : '<p style="margin-top:8px">Gerade will niemand deine Spieler. Nach dem nächsten Spieltag kommen neue Angebote.</p>');
  }
  inhalt().innerHTML =
    '<div class="tabs">' + [['trikot', 'Trikotwerbung'], ['banden', 'Bandenwerbung'], ['verpflichten', 'Spieler verpflichten'], ['abgeben', 'Spieler abgeben']].map(([k, label]) => '<button data-tab="' + k + '" class="' + (tab === k ? 'aktiv' : '') + '">' + label + '</button>').join('') + '</div>' +
    '<div class="tabInhalt">' + haupt + '</div>';
  inhalt().querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tabStatus.vertraege = b.dataset.tab; renderVertraege(); }));
  inhalt().querySelectorAll('[data-trikot]').forEach(b => b.addEventListener('click', () => {
    const a = S.angeboteTrikot[Number(b.dataset.trikot)];
    if (L.trikotAnnehmen(S, Number(b.dataset.trikot))) { speichern(true); toast('Trikotsponsor: ' + a.name + ' – willkommen auf der Brust!'); renderVertraege(); }
    else toast('Das Angebot ist weg.');
  }));
  inhalt().querySelectorAll('[data-bande]').forEach(b => b.addEventListener('click', () => {
    const a = S.angeboteBanden[Number(b.dataset.bande)];
    if (L.bandeAnnehmen(S, Number(b.dataset.bande))) { speichern(true); toast('Bande belegt: ' + a.name); renderVertraege(); }
    else toast('Kein freier Bandenplatz oder Angebot weg.');
  }));
  const mb = $('#marktBesuch');
  if (mb) mb.addEventListener('click', () => {
    if (L.transferBesuch(S)) { marktBesuchtFuer = S.kalenderIdx; speichern(true); renderVertraege(); }
    else toast('Alle 3 Besuche für diese Phase sind verbraucht.');
  });
  inhalt().querySelectorAll('[data-kaufen]').forEach(b => b.addEventListener('click', () => {
    const m = S.markt[Number(b.dataset.kaufen)];
    const r = L.spielerKaufen(S, Number(b.dataset.kaufen));
    toast(r.ok ? 'Willkommen im Team, ' + (m ? m.name : 'Neuzugang') + '!' : r.grund, 3600);
    if (r.ok) { speichern(true); renderVertraege(); }
  }));
  inhalt().querySelectorAll('[data-verkaufen]').forEach(b => b.addEventListener('click', () => {
    const r = L.spielerVerkaufen(S, Number(b.dataset.verkaufen));
    toast(r.ok ? 'Verkauft! Die Ablöse ist in der Kasse.' : r.grund, 3600);
    if (r.ok) { speichern(true); renderVertraege(); }
  }));
  statusLinks('Verträge: Sponsoren unterschreiben, Spieler kaufen und verkaufen.');
}

/* ---------- Schreibtisch ---------- */
function renderSchreibtisch() {
  const tab = tabStatus.schreibtisch;
  let haupt = '';
  if (tab === 'schreibtisch') {
    haupt = '<div id="schreibtischSzene">' +
      '<div class="schreibtischPlatte"></div>' +
      '<div class="heisseStelle" style="left:6%;top:8%" data-gehe="personal">👤<br>Personalakte</div>' +
      '<div class="heisseStelle" style="left:34%;top:6%" data-gehe="bilanzG">📒<br>Bilanz gesamt</div>' +
      '<div class="heisseStelle" style="left:62%;top:8%" data-gehe="bilanzS">🧾<br>Bilanz Spieltag</div>' +
      '<div class="heisseStelle" style="left:8%;top:52%" data-gehe="wetten">🎲<br>Wetten</div>' +
      '<div class="heisseStelle" style="left:40%;top:56%" data-gehe="memo">📝<br>Memo</div>' +
      '<div class="heisseStelle" style="left:72%;top:52%">☎️<br><span class="klein">Der Präsident ruft<br>nur an, wenn es brennt.</span></div>' +
      '<div style="position:absolute;left:30%;bottom:4%;background:#fff8;border:1px solid #333;padding:3px 8px;font-size:12px">Willkommen im Büro, ' + esc(S.managerName) + '. Alles Wichtige liegt auf dem Schreibtisch.</div>' +
      '</div>';
  } else if (tab === 'personal') {
    haupt = '<h3 class="titel">Personalakte</h3>' +
      '<table class="tabelle"><tr><th></th><th></th></tr>' +
      '<tr><td>Manager</td><td><b>' + esc(S.managerName) + '</b> (' + esc((MANAGER_TYPEN.find(t => t.id === S.managerTyp) || {}).name || '') + ')</td></tr>' +
      '<tr><td>Verein</td><td>' + esc(L.eigenerVerein(S)[0]) + ' · Saison ' + L.saisonName(S) + ' · Platz ' + L.eigenerPlatz(S) + '</td></tr>' +
      '<tr><td>Spielweise</td><td>' + S.spielweise + '</td></tr>' +
      '<tr><td>Manag-o-meter</td><td>' + Math.round(S.managOMeter) + ' %</td></tr></table>' +
      '<h3 class="titel">Personal einstellen</h3>' +
      [['cotrainer', 'Co-Trainer'], ['masseurin', 'Masseurin'], ['sekretaerin', 'Sekretärin'], ['verkauf', 'Verkaufsleiter/in']].map(([key, label]) => {
        const aktuell = S.personal[key];
        return '<div class="w95feld" style="margin-bottom:8px"><b>' + label + ':</b> ' + (aktuell >= 0 ? esc(PERSONAL[key][aktuell][0]) + ' · ' + dmF(PERSONAL[key][aktuell][1]) + ' DM je Spieltag · Qualität: ' + '●'.repeat(PERSONAL[key][aktuell][2]) + '○'.repeat(3 - PERSONAL[key][aktuell][2]) + ' <button class="w95knopf" data-kuendigen="' + key + '">Kündigen</button>' : '<i>vakant</i>') +
          '<div class="flexZeile" style="margin-top:5px">' + PERSONAL[key].map((p, i) => '<button class="w95knopf" data-personal="' + key + ':' + i + '" ' + (aktuell === i ? 'disabled' : '') + '>' + esc(p[0]) + ' (' + dmF(p[1]) + ' DM, Q' + p[2] + ')</button>').join('') + '</div></div>';
      }).join('');
  } else if (tab === 'bilanzG' || tab === 'bilanzS') {
    const liste = tab === 'bilanzG' ? S.bilanzGesamt : S.bilanzSpieltag;
    const titel = tab === 'bilanzG' ? 'Bilanz gesamt (diese Saison)' : 'Bilanz Spieltag (letzter Termin)';
    haupt = '<h3 class="titel">' + titel + '</h3>' +
      (liste.length ? '<table class="tabelle"><tr><th>Posten</th><th>Betrag</th></tr>' +
        liste.map(e => '<tr><td>' + esc(e.text) + '</td><td style="color:' + (e.betrag >= 0 ? '#070' : '#b00') + '">' + (e.betrag >= 0 ? '+' : '') + dmF(e.betrag) + ' DM</td></tr>').join('') +
        '<tr><td><b>Summe</b></td><td><b>' + dmF(liste.reduce((s, e) => s + e.betrag, 0)) + ' DM</b></td></tr></table>' : '<p>Noch keine Buchungen.</p>') +
      '<p style="margin-top:8px"><b>Aktuelles Kapital: ' + dmF(S.kapital) + ' DM</b></p>';
  } else if (tab === 'wetten') {
    const t = L.aktuellerTermin(S);
    const bisherigeWetten = S.bilanzGesamt.filter(e => e.text.indexOf('Wette') === 0 || e.text.indexOf('Wetteinsatz') === 0).length;
    haupt = '<h3 class="titel">🎲 Wetten – nur an Ligaspieltagen</h3>' +
      (S.wette
        ? '<div class="w95feld"><b>Deine laufende Wette:</b> ' + dmF(S.wette.betrag) + ' DM auf Sieg deines Teams (Quote ' + String(S.wette.quote).replace('.', ',') + ', Auszahlung bei Sieg: ' + dmF(S.wette.betrag * S.wette.quote) + ' DM).<br><span class="klein">Eine platzierte Wette steht – wie an jeder anständigen Wettbude.</span></div>'
        : '<p>Quote laut Stadionzeitung für einen Sieg deines Teams im nächsten Ligaspiel: <b>' + String(S.zeitungsQuote).replace('.', ',') + '</b>. Einsatz: 1 bis 99.999 DM.</p>' +
          (t && t.typ === 'liga'
            ? '<div class="flexZeile" style="margin-top:8px"><input type="number" id="wetteBetrag" min="1" max="99999" value="1000" style="width:130px"><button class="w95knopf gruen" id="wetteSetzen">Wette platzieren</button></div><p class="klein">Bei Sieg gibt es Einsatz × Quote zurück, sonst ist der Einsatz weg. Glücksspiel kann süchtig machen – Hilfe: 0800 137 27 00.</p>'
            : '<p class="klein" style="margin-top:6px">Heute ist kein Ligaspieltag – die Wettbude hat zu.</p>')) +
      '<p class="klein" style="margin-top:8px">Wett-Buchungen bisher: ' + bisherigeWetten + ' (Details in der Gesamtbilanz).</p>';
  } else {
    haupt = '<h3 class="titel">📝 Memo – Ereignis-Protokoll</h3>' +
      '<div class="w95feld" style="background:#fffef2">' + (S.memo.length ? S.memo.map(m => '<p style="margin-bottom:5px">• ' + esc(m) + '</p>').join('') : '<p>Noch nichts passiert. Verdächtig ruhig.</p>') + '</div>';
  }
  inhalt().innerHTML =
    '<div class="tabs">' + [['schreibtisch', 'Schreibtisch'], ['personal', 'Personalakte'], ['bilanzG', 'Bilanz gesamt'], ['bilanzS', 'Bilanz Spieltag'], ['wetten', 'Wetten'], ['memo', 'Memo']].map(([k, label]) => '<button data-tab="' + k + '" class="' + (tab === k ? 'aktiv' : '') + '">' + label + '</button>').join('') + '</div>' +
    '<div class="tabInhalt">' + haupt + '</div>';
  inhalt().querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tabStatus.schreibtisch = b.dataset.tab; renderSchreibtisch(); }));
  inhalt().querySelectorAll('[data-gehe]').forEach(el => el.addEventListener('click', () => { tabStatus.schreibtisch = el.dataset.gehe; renderSchreibtisch(); }));
  inhalt().querySelectorAll('[data-personal]').forEach(b => b.addEventListener('click', () => {
    const [key, i] = b.dataset.personal.split(':');
    S.personal[key] = Number(i); speichern(true); toast(PERSONAL[key][Number(i)][0] + ' eingestellt!'); renderSchreibtisch();
  }));
  inhalt().querySelectorAll('[data-kuendigen]').forEach(b => b.addEventListener('click', () => {
    S.personal[b.dataset.kuendigen] = -1; speichern(true); toast('Gekündigt. Die Abfindung war ein warmer Händedruck.'); renderSchreibtisch();
  }));
  const ws = $('#wetteSetzen');
  if (ws) ws.addEventListener('click', () => {
    const betrag = Number($('#wetteBetrag').value);
    const r = L.wettePlatzieren(S, betrag);
    toast(r.ok ? 'Wette platziert: ' + dmF(betrag) + ' DM auf Sieg!' : r.grund);
    if (r.ok) { speichern(true); renderSchreibtisch(); }
  });
  statusLinks('Schreibtisch: Personal, Bilanzen, Wetten und das Memo.');
}

/* ---------- Stadion ---------- */
const STADION_TABS = [['stadion', 'Stadion'], ['tickets', 'Tickets'], ['essen', 'Essbude'], ['fanartikel', 'Fanartikel'], ['vip', 'VIP'], ['cheerleader', 'Cheerleader'], ['studio', 'Medien-Studio'], ['ausbau', 'Stadion-Ausbau'], ['zeitung', 'Stadionzeitung']];
const VIP_KOSTEN = [0, 8000, 20000, 40000];
const CHEER_KOSTEN = [0, 1500, 3500, 7000];
function renderStadion() {
  const tab = tabStatus.stadion;
  const st = S.stadion;
  let haupt = '';
  if (tab === 'stadion') {
    haupt = '<div class="w95feld" style="text-align:center">' + stadionSVG() +
      '<div class="schwarzLeiste">DEIN STADION · KAPAZITÄT ' + dmF(L.stadionKapazitaet(S)) + ' PLÄTZE</div></div>' +
      '<table class="tabelle" style="margin-top:8px"><tr><th>Bereich</th><th>Stufe</th></tr>' +
      '<tr><td>Tribüne (Kapazität)</td><td>' + st.tribuene + ' / 3</td></tr><tr><td>Anzeigetafel</td><td>' + st.anzeigetafel + ' / 3</td></tr><tr><td>Flutlicht</td><td>' + st.licht + ' / 3</td></tr><tr><td>Rasen</td><td>' + st.rasen + ' / 3</td></tr>' +
      '<tr><td>Medien-Studio</td><td>' + st.studio + ' / 3</td></tr><tr><td>VIP-Betreuung</td><td>Stufe ' + S.vipStufe + ' / 3</td></tr><tr><td>Cheerleader</td><td>Stufe ' + S.cheerStufe + ' / 3</td></tr></table>' +
      (st.bau ? '<p class="klein" style="margin-top:6px">🏗️ Es wird gebaut: ' + esc(st.bau.art) + ' – Fortschritt ' + st.bau.fortschritt + ' % (fertig nach ca. 3 Spieltagen).</p>' : '');
  } else if (tab === 'tickets') {
    haupt = '<h3 class="titel">Ticketpreise (DM) – Original-Preisliste von 1996</h3>' +
      '<table class="tabelle"><tr><th>Kategorie</th><th>Preis</th><th></th></tr>' +
      TICKET_PREISE.map(([key, name, standard]) => '<tr><td>' + name + '</td><td><input type="number" min="0" max="2000" value="' + S.preise[key] + '" data-preis="' + key + '" style="width:80px"> DM <span class="klein">(Original: ' + standard + ' DM)</span></td><td><button class="w95knopf" data-preisKnopf="' + key + '">OK</button></td></tr>').join('') + '</table>' +
      '<p class="klein" style="margin-top:6px">Zu teuer = leere Ränge. Zu billig = der Schatzmeister weint. Saisonkarten werden zu Saisonbeginn automatisch verkauft.</p>';
  } else if (tab === 'essen' || tab === 'fanartikel') {
    const istEssen = tab === 'essen';
    const waren = istEssen ? ESSWAREN : FANWAREN;
    const lager = istEssen ? S.lagerEssen : S.lagerFan;
    haupt = '<h3 class="titel">' + (istEssen ? '🌭 Essbude' : '🧣 Fanartikel') + ' – Produzieren & Verkaufen</h3>' +
      '<p class="klein">Pro Ware: Einkaufssumme eingeben und „Produzieren“ klicken (Stückzahl = Betrag ÷ Einkaufspreis). Verkauft wird automatisch an Heimspieltagen – Restbestand bleibt im Lager.</p>' +
      '<table class="tabelle" style="margin-top:8px"><tr><th>Ware</th><th>Einkauf</th><th>Verkauf</th><th>Bestand</th><th>Produzieren</th></tr>' +
      waren.map((w, i) => '<tr><td>' + w[0] + '</td><td>' + String(w[2]).replace('.', ',') + ' DM</td><td>' + w[1] + ' DM</td><td>' + (lager[i] || 0) + '</td><td><input type="number" min="0" step="100" value="1000" data-prodBetrag="' + i + '" style="width:84px"> <button class="w95knopf" data-produzieren="' + i + '">🏭 Produzieren</button></td></tr>').join('') + '</table>';
  } else if (tab === 'vip') {
    haupt = '<h3 class="titel">👔 VIP-Bereich</h3><p>Aktuelle Betreuungs-Stufe: <b>' + S.vipStufe + '</b> von 3 · Kosten je Heimspiel: <b>' + dmF(VIP_KOSTEN[S.vipStufe]) + ' DM</b> (wird mit den VIP-Einnahmen verrechnet).</p>' +
      '<div class="flexZeile" style="margin-top:8px">' + [0, 1, 2, 3].map(s2 => '<button class="w95knopf" data-vip="' + s2 + '" ' + (S.vipStufe === s2 ? 'disabled' : '') + '>Stufe ' + s2 + (s2 ? ' (' + dmF(VIP_KOSTEN[s2]) + ' DM)' : ' (aus)') + '</button>').join('') + '</div>' +
      '<p class="klein" style="margin-top:6px">Bessere Betreuung = mehr VIP-Einnahmen pro Heimspiel. Die Kaviar-Brötchen sind übrigens inklusive.</p>';
  } else if (tab === 'cheerleader') {
    haupt = '<h3 class="titel">💃 Cheerleader</h3>' +
      (S.cheerStufe > 0
        ? '<div class="w95feld"><b>Deine Truppe (Stufe ' + S.cheerStufe + ')</b> tanzt in der Halbzeitpause und lockt Zuschauer an. Kosten: ' + dmF(CHEER_KOSTEN[S.cheerStufe]) + ' DM je Spieltag.</div>'
        : '<div class="w95feld">Keine Cheerleader engagiert. In der Halbzeit tanzen notfalls die Ersatzspieler – Publikumsliebling: der dritte Torwart.</div>') +
      '<div class="flexZeile" style="margin-top:8px">' + [0, 1, 2, 3].map(s2 => '<button class="w95knopf" data-cheer="' + s2 + '" ' + (S.cheerStufe === s2 ? 'disabled' : '') + '>' + (s2 === 0 ? 'Truppe auflösen' : 'Stufe ' + s2 + ' (' + dmF(CHEER_KOSTEN[s2]) + ' DM/Spieltag)') + '</button>').join('') + '</div>' +
      '<p class="klein" style="margin-top:6px">Das Engagieren selbst ist gratis (die Truppe arbeitet für Ruhm und Pommes) – gezahlt wird pro Spieltag.</p>';
  } else if (tab === 'studio') {
    haupt = '<h3 class="titel">🎙️ Medien-Studio</h3><p>Aktuelle Stufe: <b>' + st.studio + '</b> von 3. Einnahmen: ' + (st.studio > 0 ? dmF(st.studio * 8000 + 4000) + ' DM TV-Geld je Spieltag' : 'noch keine') + ', dazu bessere VIP-Einnahmen.</p>' +
      (st.studio < 3 ? '<button class="w95knopf gruen" data-ausbau="studio" style="margin-top:8px" ' + (st.bau ? 'disabled' : '') + '>Ausbauen auf Stufe ' + (st.studio + 1) + ' (' + dmF(L.AUSBAU_KOSTEN.studio[st.studio]) + ' DM)</button>' : '<p class="klein">Voll ausgebaut – hier könnte glatt Fernsehen produziert werden.</p>') +
      (st.bau ? '<p class="klein" style="margin-top:6px">🏗️ Bau läuft: ' + esc(st.bau.art) + ' (' + st.bau.fortschritt + ' %)</p>' : '') +
      '<p class="klein" style="margin-top:6px">Der Ausbau läuft über den Reiter „Stadion-Ausbau“ bzw. diesen Knopf und ist nach ca. 3 Spieltagen fertig.</p>';
  } else if (tab === 'ausbau') {
    const posten = [['anzeigetafel', 'Anzeigetafel'], ['licht', 'Flutlicht'], ['tribuene', 'Tribüne'], ['rasen', 'Rasen'], ['studio', 'Medien-Studio']];
    haupt = '<h3 class="titel">🏗️ Stadion-Ausbau</h3><p class="klein">Jeder Ausbau kostet Geld und erhöht Kapazität bzw. Einnahmen dauerhaft. Der Baufortschritt steigt an jedem Spieltag um etwa ein Drittel – fertig ist bei 100 %. Es kann immer nur ein Bau gleichzeitig laufen.</p>' +
      (st.bau ? '<div class="w95feld" style="margin-bottom:8px"><b>Aktueller Bau:</b> ' + esc(st.bau.art) + '<br>' + balkenFortschritt(st.bau.fortschritt, 100) + '</div>' : '') +
      posten.map(([key, name]) => '<div class="w95feld" style="margin-bottom:8px"><b>' + name + ':</b> Stufe ' + st[key] + ' / 3<br><button class="w95knopf" data-ausbau="' + key + '" ' + ((st.bau || st[key] >= 3) ? 'disabled' : '') + '>Ausbauen (' + dmF(L.AUSBAU_KOSTEN[key][st[key]]) + ' DM)</button></div>').join('');
  } else {
    const praesi = S.managOMeter >= 55 ? PRAESIDENT_SPRUECHE_SCHLECHT : PRAESIDENT_SPRUECHE_GUT;
    const fuehrung = praesi[Math.abs(S.kalenderIdx * 3 + S.saison) % praesi.length].replace('{M}', S.managerName);
    haupt = '<div class="zeitung"><h2>⚽ DIE STADIONZEITUNG ⚽</h2><div class="klein" style="text-align:center">Ausgabe zum Spieltag · Preis: 2 DM · Wahrheitsgehalt: schwankend</div>' +
      '<h3>Unsere Wettquote</h3><p>Sieg deines Teams im nächsten Ligaspiel: <b>' + String(S.zeitungsQuote).replace('.', ',') + '</b> (Wetten am Schreibtisch).</p>' +
      '<h3>Expertentipp</h3><p>' + esc(S.expertenTipp) + '</p>' +
      '<h3>Meinung der Vereinsführung</h3><p>' + esc(fuehrung) + '</p>' +
      '<h3>Neuestes aus dem Verein</h3><p>' + esc(S.memo[0] || 'Noch nichts los im Verein.') + '</p></div>';
  }
  inhalt().innerHTML =
    '<div class="tabs">' + STADION_TABS.map(([k, label]) => '<button data-tab="' + k + '" class="' + (tab === k ? 'aktiv' : '') + '">' + label + '</button>').join('') + '</div>' +
    '<div class="tabInhalt">' + haupt + '</div>';
  inhalt().querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tabStatus.stadion = b.dataset.tab; renderStadion(); }));
  inhalt().querySelectorAll('[data-preisKnopf]').forEach(b => b.addEventListener('click', () => {
    const key = b.dataset.preisKnopf;
    const inp = inhalt().querySelector('[data-preis="' + key + '"]');
    const wert = Math.max(0, Math.min(2000, Number(inp.value) || 0));
    S.preise[key] = wert; speichern(true); toast('Preis gespeichert: ' + wert + ' DM'); renderStadion();
  }));
  inhalt().querySelectorAll('[data-produzieren]').forEach(b => b.addEventListener('click', () => {
    const i = Number(b.dataset.produzieren);
    const inp = inhalt().querySelector('[data-prodBetrag="' + i + '"]');
    const r = L.produzieren(S, tabStatus.stadion === 'essen' ? 'essen' : 'fanartikel', i, Number(inp.value) || 0);
    toast(r.ok ? 'Produziert: ' + r.stueck + ' Stück für ' + dmF(r.kosten) + ' DM!' : r.grund);
    if (r.ok) { speichern(true); renderStadion(); }
  }));
  inhalt().querySelectorAll('[data-vip]').forEach(b => b.addEventListener('click', () => { S.vipStufe = Number(b.dataset.vip); speichern(true); toast('VIP-Betreuung: Stufe ' + S.vipStufe); renderStadion(); }));
  inhalt().querySelectorAll('[data-cheer]').forEach(b => b.addEventListener('click', () => { S.cheerStufe = Number(b.dataset.cheer); speichern(true); toast(S.cheerStufe ? 'Cheerleader Stufe ' + S.cheerStufe + ' engagiert! 💃' : 'Truppe aufgelöst. Die Ersatzspieler üben schon.'); renderStadion(); }));
  inhalt().querySelectorAll('[data-ausbau]').forEach(b => b.addEventListener('click', () => {
    const r = L.ausbauStarten(S, b.dataset.ausbau);
    toast(r.ok ? 'Der Bagger rollt an! (' + dmF(r.kosten) + ' DM)' : r.grund);
    if (r.ok) { speichern(true); renderStadion(); }
  }));
  statusLinks('Stadion: Preise, Produktion, Ausbau und die ehrliche Stadionzeitung.');
}

/* ---------- Saisonende ---------- */
function renderSaisonende() {
  if (S.status === 'gefeuert' || S.status === 'pleite') { zeige('ende'); return; }
  if (S.status !== 'saisonende') {
    inhalt().innerHTML = '<div class="w95feld"><h2 class="titel">Noch läuft die Saison.</h2><p>Das Saisonende kommt nach dem 34. Spieltag und dem Pokalfinale. Aktuell: ' + esc((L.aktuellerTermin(S) || {}).typ === 'liga' ? 'Liga-Spieltag ' + L.aktuellerTermin(S).spieltag : 'Pokalrunde') + '</p></div>';
    return;
  }
  const t = L.tabelleBerechnen(S);
  const platz = L.eigenerPlatz(S);
  const meister = t[0];
  const pokalsieger = S.pokal.sieger;
  inhalt().innerHTML =
    '<div class="w95feld" style="text-align:center;background:#fdfdf5">' +
    '<h2 style="color:#b8860b">🏆 SAISONENDE ' + L.saisonName(S) + ' 🏆</h2>' +
    (platz === 1 ? '<p class="konfetti">🎉🎉🎉</p><p><b>DEUTSCHER MEISTER!</b> Der Präsident weint vor Glück und bestellt eine Runde für alle.</p>' : '<p>Meister: <b>' + esc(meister.name) + '</b> (' + meister.punkte + ' Punkte)</p>') +
    '<p>Dein Team: <b>Platz ' + platz + '</b> · Pokalsieger: <b>' + esc(pokalsieger || '–') + '</b>' + (S.pokal.userWon ? ' – DAS BIST DU! 🎉' : '') + '</p>' +
    '<p class="klein">Endkapital: ' + dmF(S.kapital) + ' DM · Manag-o-meter: ' + Math.round(S.managOMeter) + ' % · Titel bisher: ' + (S.statistik.titel.length ? S.statistik.titel.map(esc).join(', ') : 'keine') + '</p>' +
    '<table class="tabelle" style="margin-top:10px;text-align:left"><tr><th>#</th><th>Verein</th><th>Sp</th><th>Tore</th><th>Pkt</th></tr>' +
    t.map(e => '<tr class="' + (e.idx === S.vereinIdx ? 'eigen' : (e.platz === 1 ? 'platz1' : '')) + '"><td>' + e.platz + '</td><td>' + esc(e.name) + '</td><td>' + e.sp + '</td><td>' + e.tp + ':' + e.tg + '</td><td><b>' + e.punkte + '</b></td></tr>').join('') + '</table>' +
    '<p class="klein" style="margin-top:8px">Abstieg gibt es in dieser Liga nicht – wie im Vorbild von 1996 zählt nur, wer oben steht.</p>' +
    '<button class="w95knopf gross gruen" id="neueSaison" style="margin-top:10px">▶ Neue Saison ' + L.saisonName({ saison: S.saison + 1 }) + ' starten</button>' +
    '<p class="klein">Spieler altern, Verträge laufen aus, Karrieren enden – und frische Jugendspieler klopfen an.</p></div>';
  $('#neueSaison').addEventListener('click', () => {
    L.neueSaison(S); speichern(true);
    toast('Neue Saison! Die Vorbereitung läuft, der Rasen riecht nach Hoffnung.');
    zeige('uebersicht');
  });
  statusLinks('Saisonende – Bilanz ziehen und in die neue Saison starten.');
}

/* ---------- Config ---------- */
function renderConfig() {
  inhalt().innerHTML = '<h2 class="titel">⚙️ Config</h2>' +
    '<div class="w95feld"><b>Ball-Tempo (Spieltag-Animation)</b>' +
    ['langsam', 'mittel', 'schnell'].map(t => '<label style="display:block;margin-top:5px"><input type="radio" name="tempo" value="' + t + '" ' + (config.ballTempo === t ? 'checked' : '') + '> ' + t + '</label>').join('') + '</div>' +
    '<div class="w95feld" style="margin-top:8px"><b>Ton</b><label style="display:block;margin-top:5px"><input type="checkbox" id="cfgTon" ' + (config.ton ? 'checked' : '') + '> Tor-Signalton an</label></div>' +
    '<div class="w95feld" style="margin-top:8px"><b>Schwierigkeit (fest ab Start):</b> ' + S.schwierigkeit + '<br><span class="klein">„gut“ = starke, frische Mannschaft & Form-Anzeige im Transfermarkt · „mittel“ = normal · „schlecht“ = untertrainiert, überteuert, Form verborgen.</span></div>' +
    '<div class="w95feld" style="margin-top:8px"><b>Speicherstand</b><br><button class="w95knopf" id="cfgExport">⬇ Export (JSON)</button> <button class="w95knopf" id="cfgImport">⬆ Import</button> <input type="file" id="cfgImportDatei" accept="application/json" style="display:none">' +
    '<p class="klein" style="margin-top:5px">Version ' + VERSION + ' · Daten liegen nur lokal auf diesem Gerät.</p></div>';
  inhalt().querySelectorAll('input[name="tempo"]').forEach(r => r.addEventListener('change', () => { config.ballTempo = r.value; toast('Ball-Tempo: ' + r.value); }));
  $('#cfgTon').addEventListener('change', e => { config.ton = e.target.checked; });
  $('#cfgExport').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'chantis-boong-manager-spielstand.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  $('#cfgImport').addEventListener('click', () => $('#cfgImportDatei').click());
  $('#cfgImportDatei').addEventListener('change', e => {
    const datei = e.target.files[0]; if (!datei) return;
    datei.text().then(text => {
      try {
        const daten = JSON.parse(text);
        if (!daten || !daten.kader || !daten.spieltage) throw new Error('kein Spielstand');
        S = daten; speichern(true); toast('Spielstand importiert!'); zeige('uebersicht');
      } catch (err) { toast('Import fehlgeschlagen: ' + err.message, 4000); }
    });
  });
  statusLinks('Config: Tempo, Ton und dein Speicherstand.');
}

/* ---------- Ende ---------- */
function renderEnde() {
  let haupt = '';
  if (S.status === 'gefeuert') {
    haupt = '<div style="text-align:center">' + managerSVG('prof', 110) +
      '<h2 style="color:#b00">ENTLASSEN!</h2><p>Das Manag-o-meter ist voll – der Präsident hat dich vor die Tür gesetzt. Die Sekretärin winkt noch. Der Co-Trainer grinst.</p>' +
      '<p class="klein">Erreicht: Saison ' + L.saisonName(S) + ', Platz ' + L.eigenerPlatz(S) + ', Kapital ' + dmF(S.kapital) + ' DM.</p></div>';
  } else if (S.status === 'pleite') {
    haupt = '<div style="text-align:center"><div style="font-size:64px">🏚️</div>' +
      '<h2 style="color:#b00">PLEITE!</h2><p>Die Kasse ist leer, der Gerichtsvollzieher kettet schon die Torpfosten an. Der Verein dankt für nichts.</p>' +
      '<p class="klein">Erreicht: Saison ' + L.saisonName(S) + ', Platz ' + L.eigenerPlatz(S) + '.</p></div>';
  } else {
    haupt = '<h2 class="titel">🚪 Spiel beenden?</h2>' +
      '<p>Dein Spielstand bleibt gespeichert (Autosave). Du kannst jederzeit über den Startbildschirm mit „LADEN“ weitermachen – oder mit „START“ ein neues Spiel beginnen (das löscht den alten Stand).</p>' +
      '<p class="klein" style="margin-top:6px">Bilanz bisher: Saison ' + L.saisonName(S) + ' · Platz ' + L.eigenerPlatz(S) + ' · Kapital ' + dmF(S.kapital) + ' DM · Titel: ' + (S.statistik.titel.length ? S.statistik.titel.map(esc).join(', ') : 'noch keine') + '</p>';
  }
  inhalt().innerHTML = '<div class="w95feld">' + haupt +
    '<div class="flexZeile" style="justify-content:center;margin-top:14px">' +
    '<button class="w95knopf" id="endeWeiter">↩ Weiter spielen</button>' +
    '<button class="w95knopf" id="endeStart">Zum Startbildschirm</button>' +
    '<button class="w95knopf rot" id="endeLoeschen">🗑 Spielstand löschen</button></div></div>';
  $('#endeWeiter').addEventListener('click', () => zeige('uebersicht'));
  $('#endeStart').addEventListener('click', () => { matchPausieren(); match = null; zeige('start'); });
  $('#endeLoeschen').addEventListener('click', () => dialog('Spielstand löschen?', '<p>Der Speicherstand wird endgültig gelöscht. Der Präsident nickt anerkennend.</p>', [
    { text: 'Abbrechen' },
    { text: 'Ja, löschen', fn: () => { localStorage.removeItem(SAVE_KEY); S = null; match = null; toast('Spielstand gelöscht.'); zeige('start'); } }]));
  statusLinks('Ende: weiterspielen, zum Start oder alles löschen.');
}

/* ---------- Update-Mechanik (wie beim Hof-Kapitalisten) ---------- */
async function pruefeUpdate() {
  try {
    const antwort = await fetch('version.json?ts=' + Date.now(), { cache: 'no-store' });
    if (!antwort.ok) return;
    const daten = await antwort.json();
    if (daten && daten.version && daten.version !== VERSION) {
      $('#updateBanner').classList.remove('versteckt');
      $('#updateText').textContent = 'Neue Version ' + daten.version + ' verfügbar (du hast ' + VERSION + ').';
    }
  } catch (e) { /* offline – kein Update-Check möglich */ }
}
$('#updateKnopf').addEventListener('click', async () => {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      for (const r of regs) await r.unregister();
    }
    if ('caches' in window) { const keys = await caches.keys(); for (const k of keys) await caches.delete(k); }
  } catch (e) { /* weiter geht's trotzdem */ }
  location.reload();
});
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => { /* ohne SW läuft die App auch */ });
    pruefeUpdate();
    setInterval(pruefeUpdate, 5 * 60 * 1000);
  });
}

/* ---------- Start der App ---------- */
renderStart();
