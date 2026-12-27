/* Chantis Boong-Manager – statische Daten.
   Vereinsnamen und Stärkewerte der Saison 1996/97 sind Fakten (Recherche).
   Alle Trainer-, Spieler-, Sponsoren- und sonstigen Namen sowie alle Texte
   sind eigene Erfindungen im satirischen Geist des Vorbilds. */
'use strict';

/* Liga-Vereine: [Anzeigename, Kurzname, Stärke (INI-Fakt), eigene Trainer-Parodie, Farben] */
var LIGA_VEREINE = [
  ['DORTMUND',   'BVB', 60, 'Kalle Klappe',      '#f7d117', '#111111'],
  ['BAYERN',     'FCB', 60, 'Baron Breitseite',  '#dc052d', '#ffffff'],
  ['SCHALKE',    'S04', 59, 'Papa Schluffen',    '#004d9d', '#ffffff'],
  ['GLADBACH',   'BMG', 59, 'Steffi Fummel',     '#ffffff', '#111111'],
  ['HAMBURG',    'HSV', 58, 'Uwe Seehund',       '#003a8c', '#ffffff'],
  ['ROSTOCK',    'FCH', 58, 'Hanse-Peter',       '#0a3d91', '#ffffff'],
  ['KARLSRUHE',  'KSC', 57, 'Winni Wirbel',      '#003399', '#ffffff'],
  ['MÜNCHEN 1860','TSV', 57, 'Sepp Löwenherz',   '#5aa7e8', '#ffffff'],
  ['FREIBURG',   'SCF', 56, 'Ecki Waldrand',     '#e2001a', '#ffffff'],
  ['STUTTGART',  'VFB', 56, 'Fritz Vordermann',  '#ffffff', '#e32219'],
  ['ST. PAULI',  'FCSP',55, 'K. Hafen-Schulze',  '#6e4a2f', '#ffffff'],
  ['BREMEN',     'SVW', 55, 'Trixie Fischkopp',  '#1d9053', '#ffffff'],
  ['DÜSSELDORF', 'F95', 54, 'Pat Rostig',        '#e30613', '#ffffff'],
  ['KÖLN',       'FC',  54, 'Kain Daumen',       '#ed1c24', '#ffffff'],
  ['LEVERKUSEN', 'B04', 53, 'Tante Pille',       '#e32221', '#ffffff'],
  ['BOCHUM',     'VFL', 53, 'Wolle Pott',        '#005ca9', '#ffffff'],
  ['BIELEFELD',  'DSC', 52, 'Ecki Querpass',     '#004b9b', '#ffffff'],
  ['DUISBURG',   'MSV', 52, 'Fred Zebra',        '#003da5', '#ffffff']
];

/* Nur Pokal-Vereine (Fakten: Namen + Stärke aus der Recherche) */
var POKAL_VEREINE = [
  ['KAISERSLAUTERN', 'FCK', 51, 'Teufel Toni'],
  ['FRANKFURT',      'SGE', 51, 'Adler Ade'],
  ['UERDINGEN',      'KFC', 51, 'Seiden-Sepp'],
  ['ZWICKAU',        'FSV', 50, 'Wagen-Willi'],
  ['UNTERHACHING',   'SPV', 50, 'Haching-Hans'],
  ['MANNHEIM',       'SVW', 50, 'Dagmar Dribbel'],
  ['JENA',           'FCC', 50, 'Zeiss-Zorro'],
  ['LEIPZIG',        'VFB', 50, 'Messe-Max'],
  ['LÜBECK',         'VFB', 50, 'Marzipan-Marta'],
  ['MEPPEN',         'SVM', 50, 'Ems-Ede'],
  ['WOLFSBURG',      'VFL', 50, 'Werk-Wolfgang'],
  ['BERLIN',         'HER', 50, 'Oma Hertha'],
  ['MAINZ',          'FSV', 50, 'Fasnachts-Franz'],
  ['CHEMNITZ',       'CFC', 49, 'Karl-Marx-Kurt'],
  ['KICKERS',        'SKS', 49, 'Kick-Karl'],
  ['GÜTERSLOH',      'FCG', 49, 'Gurken-Gustav'],
  ['ESSEN',          'RWE', 49, 'Ruhr-Rudi'],
  ['OLDENBURG',      'VFB', 49, 'Hunte-Heini'],
  ['HANNOVER',       'H96', 49, 'Leine-Lothar'],
  ['NÜRNBERG',       'FCN', 49, 'Bratwurst-Benno'],
  ['WATTENSCHEID',   'SGW', 49, 'Lohr-Luise'],
  ['ANGUILLA',       'ANG', 40, 'Karibik-Kevin']
];

/* Eigener Fantasie-Namenspool für Spieler (alberne Nachnamen, wie im Vorbild üblich) */
var SPIELER_NAMEN = [
  'Klopstock','Ballackermann','Grasfresser','Mauerblümchen','Torfabrik','Schlenzer','Bolzer','Fummel',
  'Querpfeife','Stolper','Rasenmäher','Kopfball-Ungeheuer','Flankengott','Abseits-Andi','Grätsche','Pfosten',
  'Latte','Netzerich','Dribbler','Schussel','Fehlpass','Einwurf-Ede','Konter-Karl','Libero-Lars',
  'Mittelkreis','Banane','Kullerball','Traumtor','Eigentor-Egon','Nachspielzeit','Verlängerung','Elfmeter-Elch',
  'Kopfstoß','Fallrückzieher','Hackentrick','Tunnel-Tom','Wandspiel','Doppelpass','Steilpass-Stefan','Flügel-Flitzer',
  'Brechstange','Luftloch','Rückpass-Ronny','Sonnenschuss','Regen-Ralle','Matsch-Manni','Kunstrasen-Kurt','Ascheplatz',
  'Torjäger','Abstauber','Joker-Jens','Bankdrücker','Stammplatz','Trainingsweltmeister','Kabinen-Kalle','Duschen-Dieter',
  'Halbzeit-Hugo','Anstoß-Andreas','Schlusspfiff','Pokal-Paule','Derbysieger','Auswärtsschreck','Heim-Macht','Flutlicht-Fritz',
  'Knie-Knacker','Wade-Willi','Zehen-Zorro','Fersen-Ferdinand','Sohlen-Sammy','Schnürsenkel','Stollen-Stan','Trikot-Timo',
  'Balljunge','Platzwart','Zeugwart-Zacharias','Busfahrer-Bodo','Fan-Freddy','Trommel-Till','Fahnen-Fritz','Block-Benny',
  'Kurven-Karl','Sprecher-Sven','Wurst-Walter','Bier-Berti','Pommes-Peer','Sonnen-Siggi','Regen-Rudi','Nebel-Nils',
  'Winter-Werner','Sommer-Sandro','Frühling-Fred','Herbst-Horst','Montags-Malte','Freitags-Finn','Sonntags-Sönke','Feiertags-Felix',
  'Turbo-Torsten','Langsam-Ludwig','Blitz-Bruno','Schnecken-Siegfried','Raketen-Ralf','Diesel-Dennis','Benzin-Boris','Elektro-Erik',
  'Käptn-Klaus','Vize-Viktor','Chef-Christian','Boss-Björn','Sir-Simon','Don-Dario','Graf-Gregor','Baron-Ben'
];

var VORNAMEN = [
  'Andy','Benno','Chris','Didi','Ede','Fritz','Gerd','Heini','Ingo','Jens','Kalle','Lars','Manni','Nils','Otto',
  'Peer','Quirin','Rudi','Siggi','Tom','Uwe','Volker','Willi','Xaver','Yannick','Zacharias','Bruno','Dieter','Emil','Fredo'
];

/* Manager-Porträt-Typen (eigene Comic-Figuren, per SVG gezeichnet) */
var MANAGER_TYPEN = [
  { id: 'dame',    name: 'Die Vorsitzende',  beschreibung: 'Raucht Zigarre, kennt jeden Trick.' },
  { id: 'sonny',   name: 'Der Sonnyboy',     beschreibung: 'Grinst sich durch jede Krise.' },
  { id: 'prof',    name: 'Der Professor',    beschreibung: 'Rechnet alles dreimal nach.' },
  { id: 'urgestein', name: 'Das Urgestein',  beschreibung: 'War schon da, als der Ball noch eckig war.' },
  { id: 'managerin', name: 'Die Managerin',  beschreibung: 'Eiskalt am Verhandlungstisch.' },
  { id: 'chaot',   name: 'Der Chaot',        beschreibung: 'Improvisiert. Meistens geht es gut.' }
];

/* Schiedsrichter mit Charakter (eigene Figuren) */
var SCHIRIS = [
  { name: 'Reiner Streng',   einstellung: 'streng',  text: 'Verteilt Karten wie Flugblätter.' },
  { name: 'Ludwig Locker',   einstellung: 'locker',  text: 'Lässt fast alles laufen.' },
  { name: 'Peter Pedant',    einstellung: 'streng',  text: 'Pfeift sogar den Einwurf zurück.' },
  { name: 'Fritz Friedlich', einstellung: 'locker',  text: 'Hat seine Karten zu Hause vergessen.' },
  { name: 'Oskar Ordnung',   einstellung: 'mittel',  text: 'Fair, aber wehe dem Meckerer.' },
  { name: 'Willi Wacklig',   einstellung: 'mittel',  text: 'Entscheidet nach Wetterlage.' }
];

/* Eigene Sponsoren-Parodien (Trikot + Banden) */
var SPONSOREN = [
  'KNABBER-KÖNIG', 'BLITZ-BANK', 'SUPER-SUPPE', 'TURBO-TAPETE', 'WURST & SOHN', 'PIZZA-PAUL',
  'AUTO-AAL', 'KÄSE-KURT', 'SEKT-SEPP', 'MÖBEL-MORITZ', 'RADIO RABATZ', 'ZORRO ZAHNPASTA',
  'GUMMI-GUSTAV', 'PFLASTER-PETER', 'SOCKEN-SAM', 'BRETTER-BAUMARKT', 'NUDEL-NORBERT', 'FISCH-FRIEDA',
  'KAKAO-KANAL', 'WETTER-WERNER', 'TAPETEN-TONI', 'ROLLTOR-ROLF', 'GLITZER-GRETE', 'DÖNER-DENIZ'
];

/* Essbude: [Name, Verkaufspreis DM, Einkaufskosten je Stück DM] – Preise laut Recherche */
var ESSWAREN = [
  ['Kaugummi', 1, 0.40], ['Pommes', 3, 1.20], ['Wasser', 2, 0.60], ['Cola', 4, 1.60],
  ['Bier', 5, 2.20], ['Weizenbier', 5, 2.30], ['Würstchen', 4, 1.70], ['Schaschlik', 9, 4.20],
  ['Schnitzel', 10, 4.80], ['½ Hähnchen', 8, 3.90]
];

/* Fanartikel: [Name, Verkaufspreis DM, Einkaufskosten je Stück DM] */
var FANWAREN = [
  ['Bälle', 40, 18], ['Poster', 10, 3], ['Trikots', 100, 45], ['Glitzerstein', 50, 12],
  ['Fahnen', 100, 38], ['Mützen', 40, 15], ['Aufkleber', 10, 2], ['Autogramme', 10, 1],
  ['Schulranzen', 100, 42], ['Computerspiele', 40, 16]
];

/* Eintrittspreise (Original-Liste, DM): [Key, Bezeichnung, Standardpreis] */
var TICKET_PREISE = [
  ['erm',  'Ermäßigte Tageskarte', 5],
  ['steh', 'Tageskarte Stehplatz', 10],
  ['sitz', 'Tageskarte Sitzplatz', 15],
  ['trib', 'Tageskarte Tribüne', 25],
  ['ssteh','Saisonkarte Stehplatz', 150],
  ['ssitz','Saisonkarte Sitzplatz', 250],
  ['strib','Saisonkarte Tribüne', 350],
  ['loge', 'Tageskarte Loge', 1000]
];

/* Personal-Kandidaten: [Rolle, Name, Gehalt je Spieltag, Qualität 1-3] */
var PERSONAL = {
  cotrainer: [
    ['Taktik-Toni', 4200, 2], ['Zettel-Zeuner', 2600, 1], ['Meister Proper', 6800, 3]
  ],
  masseurin: [
    ['Heilende Hilde', 3900, 2], ['Knet-Käthe', 2200, 1], ['Wunder-Wanda', 6100, 3]
  ],
  sekretaerin: [
    ['Flinke Fanny', 2800, 2], ['Ordnungs-Olga', 1800, 1], ['Blitz-Buchhalterin Bea', 4500, 3]
  ],
  verkauf: [
    ['Charme-Carla', 2400, 2], ['Kassen-Klara', 1500, 1], ['Umsatz-Ursula', 3900, 3]
  ]
};

/* Eigene Zufalls-Ereignisse im Ton des Vorbilds (Platzhalter {S} = Spielername) */
var EREIGNISSE = [
  { text: 'Stürmer {S} ist mit der Stadionwurst-Verkäuferin durchgebrannt. Er fehlt 2 Spieltage.', effekt: 'durchgebrannt' },
  { text: 'Die Masseurin hat {S} „richtig rangenommen“. Jetzt ist er verletzt.', effekt: 'verletzt' },
  { text: '{S} hat im Training einen Ball ins Fenster des Präsidenten geschossen. Der Präsident ist sauer.', effekt: 'praesident' },
  { text: 'Der Co-Trainer hat im Rausch das falsche Training angesetzt. Die Kondition leidet.', effekt: 'kondition' },
  { text: 'Ein Fanclub hat {S} zum Ehrenmitglied ernannt. Seine Motivation steigt.', effekt: 'motivation' },
  { text: '{S} wurde nachts an der Essbude erwischt. Zum dritten Mal. Mit Senf.', effekt: 'form_minus' },
  { text: 'Der Schiedsrichter wurde mit den Cheerleadern in der Stadionwanne erwischt. Die Zeitung lacht sich kaputt.', effekt: 'zeitung' },
  { text: '{S} hat einen Werbespot für Socken gedreht. Die Fans lieben ihn, der Fanshop klingelt.', effekt: 'fanshop' },
  { text: 'Der Platzwart hat die Linien mit Mehl statt Kreide gezogen. Die Mannschaft hat alles aufgegessen.', effekt: 'witz' },
  { text: '{S} behauptet, er könne den Ball mit den Ohren stoppen. Das Training prüft das gerade.', effekt: 'witz' },
  { text: 'Ein Storch hat sich im Torpfosten ein Nest gebaut. Der Verein steht jetzt unter Naturschutz.', effekt: 'witz' },
  { text: '{S} hat beim Elfmetertraining den Ball über das Stadiondach geschossen. Er liegt jetzt in der Nachbarstadt.', effekt: 'form_minus' },
  { text: 'Die Sekretärin hat die Gehaltsliste an die Stadionzeitung gefaxt. Aus Versehen. Sagt sie.', effekt: 'praesident' },
  { text: '{S} spendiert der ganzen Mannschaft eine Runde Pommes. Teamgeist +1, Cholesterin +10.', effekt: 'motivation' },
  { text: 'Der Vereinsbus hatte eine Panne. Die Mannschaft ist mit dem Fahrrad angereist und topfit.', effekt: 'kondition_plus' },
  { text: 'Ein Maulwurf hat den Anstoßpunkt untergraben. {S} ist in das Loch gefallen und verletzt.', effekt: 'verletzt' }
];

/* Präsidenten-Sprüche (eigene) */
var PRAESIDENT_SPRUECHE_GUT = [
  '„Trainer {M} macht einen guten Job. Weiter so!“', '„Die Kasse klingelt, die Fans singen. Läuft!“',
  '„Ich habe heute extra die gute Krawatte angezogen.“', '„Wenn das so weitergeht, lasse ich mich tätowieren. Vereinslogo. Groß.“'
];
var PRAESIDENT_SPRUECHE_SCHLECHT = [
  '„Trainer {M} sollte sich warm anziehen. Sehr warm.“', '„Mein Blutdruck kennt nur eine Richtung: nach oben.“',
  '„Ich habe schon mal den Stellenanzeigen-Teil aufgeschlagen. Nur so.“', '„Die Fans pfeifen. Zu Recht, fürchte ich.“'
];

/* Ticker-Bausteine (eigene Texte) */
var TICKER = {
  torHeim: ['TOR für {H}! {S} trifft! Das Stadion bebt!', 'TOR! {S} verwandelt eiskalt für {H}!', 'TOOOR! {S} nagelt den Ball ins Netz! {H} jubelt!'],
  torGast: ['Tor für {G}. {S} trifft. Betretenes Schweigen.', 'TOR für {G}! {S} lässt die Gäste jubeln.', 'Auswärtstor! {S} schockt die Heimfans für {G}.'],
  chance: ['{S} zieht ab – knapp vorbei!', 'Riesenchance für {S}, aber der Torwart hält!', '{S} an den Pfosten! Das war knapp!', '{S} schießt – der Ball streift die Latte!'],
  foul: ['Hartes Einsteigen von {S}. Der Schiri zückt die Karte.', '{S} senst seinen Gegenspieler um. Gelb!', '{S} diskutiert mit dem Schiri. Das gibt selten Punkte.'],
  rot: ['ROTE KARTE für {S}! Der Schiri kennt kein Pardon!', '{S} sieht Rot und darf früher duschen.'],
  verletzt: ['{S} bleibt liegen. Das sieht nicht gut aus.', '{S} muss behandelt werden. Verletzung!'],
  abseits: ['{S} läuft ins Abseits. Schon wieder.', 'Abseits! {S} war einen Schnürsenkel zu früh dran.'],
  ecke: ['Ecke für {T}. Der Ball segelt in den Strafraum … nichts.', '{T} mit einer Ecke – geklärt!'],
  sonst: ['{S} dribbelt sich fest.', 'Das Spiel plätschert dahin wie ein Sonntagsausflug.', '{S} sucht eine Anspielstation. Alle verstecken sich.',
    'Die Fans singen. Der Ball ruht. Fast.', '{S} mit einem Befreiungsschlag bis in die dritte Reihe.', 'Mittelfeldgeplänkel vom Feinsten. Also vom Langweiligsten.']
};

var EXPERTEN_TIPPS = [
  'Unser Experte tippt: Heimsieg. Er hat bisher immer falsch gelegen.',
  'Der Experte meint: „Viele Tore. Oder wenige. Eins von beiden.“',
  'Expertentipp: Wer mehr Tore schießt, gewinnt. Weise Worte.',
  'Der Experte hat geträumt: Es fällt ein Tor in der 67. Minute.',
  'Expertentipp: Unentschieden – der feige Klassiker.'
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { LIGA_VEREINE, POKAL_VEREINE, SPIELER_NAMEN, VORNAMEN, MANAGER_TYPEN, SCHIRIS, SPONSOREN,
    ESSWAREN, FANWAREN, TICKET_PREISE, PERSONAL, EREIGNISSE, PRAESIDENT_SPRUECHE_GUT, PRAESIDENT_SPRUECHE_SCHLECHT,
    TICKER, EXPERTEN_TIPPS };
}
