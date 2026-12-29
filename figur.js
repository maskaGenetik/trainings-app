/* Übungsfiguren: Daten + Zeichner, ohne Abhängigkeiten. Erzeugt von bau/bauen.py, Quellen in bau/.
   FIGUR.hat(id) · FIGUR.svg(id, {klein, t}) -> SVG-Text · FIGUR.beleben(element, id, {klein}) -> Stoppfunktion
   Maße in cm; Welt: x = nach vorn, y = nach oben, z = zur Seite (rechts/nah = +). */
(function (G) {
'use strict';
/* Gliederlängen (Figur etwa 178 cm). arm2 reicht bis zur Griffmitte. */
const L = { rumpf: 50, arm1: 31, arm2: 32, bein1: 44, bein2: 43, schulterB: 18, hueftB: 9.5 };

/* ---------- Übungsdaten ----------
 s Ansicht: s Seite, v vorn, h hinten · f feste Werte, a Start, m Zwischenhaltung bei t = .5, b Ende
 ab 1: von a nach b wird gesenkt (sonst gehoben) · still Zeitpunkt des Standbilds · ruhe 1: nur Atmen
 hueft [x,y] · neig Rumpfneigung in Grad (+ vor, -90 Rückenlage) · krumm Wölbung (- = Rundrücken) · kopf Kopfneigung · heb Schultergürtel · rumpf Rumpflänge
 hand [x,y,z] Welt | handT [u,v,z] am Rumpf | arm [Abspreizen, Vorführen, Reichweite] | oa, ua [Abspreizen, Vorführen] Ober- und Unterarm | sonst an der Stange st
 fuss [x,y,z] Knöchel | ballen [x,y,z] fester Fußballen mit fussw | bein [Hüfte, Knie, Abspreizen, Abspreizen Unterschenkel]
 ell, ellT, knie: Ausweichrichtung (Welt bzw. ellT am Rumpf: vor, auf, seit) · fussw Fußneigung · Endung 2: nur ferne Seite
 st [u,v] Stange am Rumpf, lot: x-Wert, über dem sie bleibt · rot Arm außenrotiert
 glas 1: Hauptmuskeln am Rumpf scheinen durch den nahen Arm
 vor 1: Arme vor dem Rumpf · bv 1: Beine vor dem Rumpf · sitz 1: Gesäß sitzend · ohne S|W: Beine zählen nicht für den Ausschnitt
 g Geräte [Art, Ebene 0 hinten/1 vor nahem Arm/2 vorn, Punkte...]; Art g Gestell, p Polster, s Stange, c Seil, w Gewicht, o Scheibe, r Rolle, l Langhantel; Vorsatz 2 = gespiegelt
   Punkt [x,y,z] oder [Glied,u,v,dx,dy] oder ['V',px,py,vor,quer]: Hebel von Drehpunkt durch die Hand */
const BODEN = (a, b) => ['b', 0, [a, .6], [b, .6]];
const LIEGE = [['p', 0, [-78, 40.5], [5, 40.5]], ['g', 0, [-68, 38], [-68, 2]], ['g', 0, [-2, 38], [-2, 2]]];
const LEHNE = [['P', 0, [0, 62], [0, 104]]], SITZ = ['p', 0, [-20, 38], [20, 38]];
const HANTELV = ['2s', 2, ['U', 1, 0, -9, 0], ['U', 1, 0, 9, 0]], HV1 = ['2w', 2, ['U', 1, 0, -9, -3], ['U', 1, 0, -9, 3]], HV2 = ['2w', 2, ['U', 1, 0, 9, -3], ['U', 1, 0, 9, 3]];
const HANTELS = [['s', 2, ['U', 1, 0, -9, 0], ['U', 1, 0, 9, 0]], ['w', 2, ['U', 1, 0, -9, -3], ['U', 1, 0, -9, 3]], ['w', 2, ['U', 1, 0, 9, -3], ['U', 1, 0, 9, 3]]];
const BANKF = { hueft: [0, 55], neig: -91, krumm: 2, kopf: -88, fuss: [33, 8, 17], ell: [.12, -1, .35] };
const UEB = {
  'bankdruecken': { s: 's', glas: 1, ab: 1, still: .35, ohne: 'W', f: BANKF, a: { hand: [-49, 113, 38] }, b: { hand: [-33, 71, 38] }, g: [...LIEGE, ['l', 17]] },
  'schraegbankdruecken': { s: 's', glas: 1, ab: 1, still: .25, ohne: 'S', f: { hueft: [0, 50], neig: -52, kopf: -40, fuss: [36, 8, 17], ell: [.12, -1, .35] },
    a: { hand: [-37, 137, 38] }, b: { hand: [-23, 91, 38] },
    g: [['p', 0, [-8, 38], [-60, 79]], ['p', 0, [0, 36], [22, 38]], ['g', 0, [-40, 60], [-46, 2]], ['g', 0, [8, 34], [8, 2]], ['g', 0, [-50, 2], [14, 2]], ['l', 17]] },
  'kurzhantel-bankdruecken': { s: 's', glas: 1, ab: 1, still: .4, ohne: 'W', f: BANKF, a: { hand: [-49, 113, 20] }, b: { hand: [-37, 73, 46] }, g: [...LIEGE, ['o', 0, ['u', 1, 0], 8], ['o', 2, ['U', 1, 0], 9]] },
  'brustpresse-maschine': { s: 's', glas: 1, still: .6, ohne: 'W', f: { hueft: [0, 50], neig: -8, kopf: 0, fuss: [40, 8, 14], ell: [-1, -.35, .8] },
    a: { hand: [20, 86, 34] }, b: { hand: [48, 90, 26] },
    g: [['p', 0, [-14, 44], [-22, 108]], ['p', 0, [-8, 36], [24, 36]], ['g', 0, [6, 34], [6, 2]], ['g', 0, [-24, 2], [30, 2]], ['g', 0, [-18, 40], [-24, 2]], ['s', 0, [34, 150], ['U', 1, 0]], ['g', 0, [-30, 150], [36, 150]], ['g', 0, [-22, 104], [-30, 150]], ['s', 2, ['U', 1, 0, 0, -7], ['U', 1, 0, 0, 7]]] },
  'butterfly-maschine': { s: 'v', still: .35, vor: 1, bv: 1, ohne: 'S', f: { hueft: [0, 50], neig: -3, bein: [70, 70, 14, 4], ell: [-1, -.3, .6] },
    a: { hand: [14, 104, 75] }, m: { hand: [48, 104, 50] }, b: { hand: [55, 104, 8] },
    g: [...LEHNE, SITZ, ['2g', 0, [12, 146], [30, 146]], ['2s', 0, [30, 146], ['U', 1, 0, 0, 40], ['U', 1, 0, 0, 8]], ['2s', 2, ['U', 1, 0, 0, 10], ['U', 1, 0, 0, -11]]] },
  'fliegende-am-kabel': { s: 'v', still: .5, vor: 1, ohne: 'S', f: { neig: 6, hueft: [0, 95], fuss: [0, 8, 13], ell: [-1, .2, .6] },
    a: { hand: [16, 130, 72] }, m: { hand: [46, 116, 46] }, b: { hand: [48, 108, 6] }, g: [BODEN(-90, 90), ['2g', 0, [92, 2], [92, 190]], ['2c', 0, [92, 186], ['U', 1, 0]], ['2s', 2, ['U', 1, 0, -4, -4], ['U', 1, 0, 4, 4]]] },
  'dips': { s: 's', ab: 1, still: .6, f: { hand: [0, 95, 26], bein: [14, 95], fussw: 60, ell: [-1, .3, .3] }, a: { hueft: [-9, 104], neig: 14, kopf: 6 }, b: { hueft: [-4, 86], neig: 34, kopf: 16 },
    g: [['g', 0, [-28, 2, -26], [-28, 95, -26]], ['g', 0, [26, 2, -26], [26, 95, -26]], ['s', 0, [-34, 95, -26], [32, 95, -26]], ['g', 0, [-28, 2, 26], [-28, 95, 26]], ['g', 0, [26, 2, 26], [26, 95, 26]], ['s', 1, [-34, 95, 26], [32, 95, 26]], BODEN(-44, 44)] },
  'liegestuetze': { s: 's', glas: 1, ab: 1, still: .3, f: { hand: [9, 5, 28], fuss: [-126.5, 14, 9.5], fussw: 68, knie: [0, -1, 0], ell: [-.35, .5, 1] }, a: { hueft: [-46.5, 45.8], neig: 68.6, kopf: 58 }, b: { hueft: [-41, 22], neig: 84.5, kopf: 68 }, g: [BODEN(-145, 36)] },
  'langhantelrudern': { s: 's', glas: 1, ohne: 'W', still: .6, f: { hueft: [-22, 86], neig: 64, kopf: 48, fuss: [-2, 8, 14], ell: [-.2, .6, 1] }, a: { hand: [15, 49, 38] }, b: { hand: [9, 79, 38] }, g: [BODEN(-40, 40), ['l', 16]] },
  'langhantelrudern-untergriff': { s: 's', glas: 1, ohne: 'W', still: .6, f: { hueft: [-14, 89], neig: 36, kopf: 22, fuss: [-2, 8, 14], ell: [-1, -.1, .15], unter: 1 }, a: { hand: [14, 69, 24] }, b: { hand: [10, 91, 24] }, g: [BODEN(-40, 40), ['l', 16]] },
  't-bar-rudern': { s: 's', glas: 1, ohne: 'W', still: .6, f: { hueft: [-24, 85], neig: 54, kopf: 38, fuss: [-6, 8, 18], ell: [-1, .6, .3] }, a: { hand: [20, 54, 5] }, b: { hand: [2, 82, 5] },
    g: [BODEN(-80, 50), ['s', 0, ['V', -78, 5, -999, 0], ['V', -78, 5, 26, 0]], ['w', 0, ['V', -78, 5, 20, -14], ['V', -78, 5, 20, 14]], ['w', 0, ['V', -78, 5, 13, -14], ['V', -78, 5, 13, 14]]] },
  'rudern-am-kabel': { s: 's', glas: 1, still: .6, f: { fuss: [78, 30, 12], fussw: -28, knie: [0, 1, 0], ell: [-1, -.35, .3], hueft: [0, 40] }, a: { neig: 20, kopf: 10, hand: [70, 64, 6] }, b: { neig: -6, kopf: 0, hand: [18, 62, 8] },
    g: [['p', 0, [-24, 26], [36, 26]], ['g', 0, [-14, 24], [-14, 2]], ['g', 0, [-14, 5], [112, 5]], ['g', 0, [89, 12], [97, 46]], ['g', 0, [112, 2], [112, 100]], ['c', 0, [112, 62], ['U', 1, 0]], ['s', 2, ['U', 1, 0, 0, -6], ['U', 1, 0, 0, 6]]] },
  'rudern-maschine': { s: 's', glas: 1, still: .6, ohne: 'W', f: { hueft: [0, 52], neig: 5, kopf: 2, fuss: [34, 8, 14], ell: [-1, .1, .9] }, a: { hand: [58, 90, 24] }, b: { hand: [24, 88, 32] },
    g: [['p', 0, [-16, 38], [16, 38]], ['g', 0, [0, 36], [0, 2]], ['g', 0, [-14, 2], [70, 2]], ['p', 0, [22, 74], [22, 100]], ['g', 0, [22, 86], [44, 86], [44, 2]], ['s', 0, [66, 4], ['U', 1, 0]], ['s', 2, ['U', 1, 0, 0, -7], ['U', 1, 0, 0, 7]]] },
  'latzug': { s: 'h', still: .6, ohne: 'S', sitz: 1, f: { hueft: [0, 55], fuss: [40, 8, 11], knie: [1, 0, 0], ell: [-.25, -1, .25], rot: 1 }, a: { neig: -3, heb: 5, hand: [8, 163, 41] }, b: { neig: -12, heb: -1, hand: [13, 108, 41] },
    g: [['c', 0, [0, 230], ['U', 1, 0, -41, 7]], ['2s', 0, ['U', 1, 0, -41, 7], ['U', 1, 0, -34, 0], ['U', 1, 0, 0, 0], ['U', 1, 0, 10, -5]], ['p', 2, [-20, 40], [20, 40]], ['g', 0, [0, 38], [0, 2]]] },
  'klimmzuege': { s: 'h', still: .6, ohne: 'S', f: { hand: [0, 200, 40], bein: [4, 12, 3], ell: [-.2, -1, .3], rot: 1 }, a: { hueft: [0, 91], heb: 5, neig: 0 }, b: { hueft: [-6, 139], heb: -1, neig: -10 },
    g: [['s', 0, [-62, 200], [62, 200]], ['2g', 0, [62, 2], [62, 204]]] },
  'kreuzheben': { s: 's', still: .3, f: { fuss: [-3, 8, 12], ell: [-1, 0, .2] }, a: { hueft: [-34, 57], neig: 61, kopf: 38, hand: [8, 22, 27] }, m: { hueft: [-30, 80], neig: 53, kopf: 30, hand: [9, 52.5, 27] }, b: { hueft: [-3, 94], neig: -1, kopf: 0, hand: [10, 86, 27] },
    g: [BODEN(-46, 46), ['l', 21]] },
  'rueckenstrecker': { s: 's', ohne: 'W', still: .7, f: { hueft: [0, 88], fuss: [-61, 27, 9.5], fussw: 45, knie: [.7, -.7, 0], handT: [.76, 14, 3], ellT: [.7, -1, .5] }, a: { neig: 122, kopf: 118, krumm: -3 }, b: { neig: 44, kopf: 40, krumm: 1 },
    g: [['p', 0, [11, 77], [-7, 59]], ['g', 0, [0, 66], [0, 2]], ['g', 0, [0, 60], [-62, 12]], ['g', 0, [-72, 2], [22, 2]], ['r', 2, [-60, 40], 5], ['g', 0, [-72, 26], [-54, 8]]] },
  'schulterdruecken-maschine': { s: 'v', still: .5, bv: 1, ohne: 'S', f: { hueft: [0, 50], neig: -4, bein: [70, 70, 16, 4], ell: [.1, -1, .5], rot: 1 }, a: { hand: [12, 109, 38] }, b: { hand: [2, 157, 32], heb: 3 },
    g: [...LEHNE, SITZ, ['2g', 0, [58, 40], [58, 78]], ['2g', 0, [20, 40], [58, 40]], ['2s', 0, [58, 78], ['U', 1, 0, 12, 0]], ['2s', 2, ['U', 1, 0, -8, 0], ['U', 1, 0, 12, 0]]] },
  'schulterdruecken-langhantel': { s: 'v', still: .5, ohne: 'S', f: { hueft: [0, 95], fuss: [0, 8, 13], ell: [.2, -1, .3], rot: 1, neig: 0 }, a: { hand: [15, 147, 31] }, b: { hand: [3, 203, 31], heb: 3 },
    g: [BODEN(-40, 40), ['s', 2, ['u', 1, 0, 26, 0], ['U', 1, 0, 26, 0]], ['2w', 2, ['U', 1, 0, 20, -13], ['U', 1, 0, 20, 13]], ['2w', 2, ['U', 1, 0, 26, -9], ['U', 1, 0, 26, 9]]] },
  'schulterdruecken-kurzhantel': { s: 'v', still: .5, bv: 1, ohne: 'S', f: { hueft: [0, 50], neig: -4, bein: [70, 70, 16, 4], ell: [.1, -1, .8], rot: 1 }, a: { hand: [6, 114, 44] }, b: { hand: [2, 157, 22], heb: 3 }, g: [...LEHNE, SITZ, HANTELV, HV1, HV2] },
  'seitheben': { s: 'v', still: .7, ohne: 'S', f: { hueft: [0, 95], fuss: [0, 8, 13], ell: [-1, -.1, 0], neig: 3 }, a: { arm: [9, 8, 61.5] }, b: { arm: [87, 28, 61.5], heb: 1.5 }, g: [BODEN(-38, 38), ['2o', 2, ['U', 1, 0], 7.5]] },
  'reverse-butterfly-maschine': { s: 'h', still: .7, ohne: 'S', sitz: 1, f: { hueft: [0, 55], fuss: [40, 8, 11], knie: [1, 0, 0], neig: 4, ell: [-.5, -.2, 1], rot: 1 }, a: { hand: [58, 103, 14] }, m: { hand: [44, 103, 56] }, b: { hand: [2, 104, 77] },
    g: [['2g', 0, [12, 152], [30, 152]], ['2s', 0, [30, 152], ['U', 1, 0, 0, 40], ['U', 1, 0, 0, -11]], ['p', 2, [-20, 40], [20, 40]], ['g', 0, [0, 38], [0, 2]]] },
  'face-pulls': { s: 'h', still: .7, ohne: 'S', f: { hueft: [0, 95], fuss: [0, 8, 13], ell: [-.3, .1, 1], rot: 1 }, a: { hand: [58, 156, 10], neig: 2 }, m: { hand: [34, 160, 26], neig: -1 }, b: { hand: [6, 172, 38], neig: -4 },
    g: [BODEN(-40, 40), ['g', 0, [0, 2], [0, 215]], ['2s', 0, [0, 182], ['U', 1, 0]], ['r', 0, [0, 182], 5]] },
  'bizepscurls-langhantel': { s: 's', still: .5, ohne: 'S', f: { hueft: [0, 95], fuss: [-1, 8, 11], neig: 0 }, a: { oa: [4, -4], ua: [4, 8] }, b: { oa: [4, 6], ua: [4, 122] }, g: [BODEN(-34, 38), ['l', 11]] },
  'bizepscurls-kurzhantel': { s: 'v', still: .35, vor: 1, ohne: 'S', f: { hueft: [0, 95], fuss: [0, 8, 13], neig: 0 }, a: { oa: [13, -3], ua: [20, 8] }, b: { oa: [13, 6], ua: [-42, 142] }, g: [BODEN(-38, 38), HANTELV, HV1, HV2] },
  'hammercurls': { s: 's', still: .5, ohne: 'S', f: { hueft: [0, 95], fuss: [-1, 8, 11], neig: 0 }, a: { oa: [4, -4], ua: [4, 10] }, b: { oa: [4, 10], ua: [4, 138] },
    g: [BODEN(-34, 38), ['s', 2, ['U', 1, -10], ['U', 1, 10]], ['w', 2, ['U', .92, -10], ['U', 1.08, -10]], ['w', 2, ['U', .92, 10], ['U', 1.08, 10]]] },
  'trizepsdruecken-am-kabel': { s: 's', still: .8, ohne: 'S', f: { hueft: [-4, 95], fuss: [-3, 8, 11], neig: 10, kopf: 6 }, a: { oa: [3, 8], ua: [3, 122] }, b: { oa: [3, 4], ua: [3, 10] },
    g: [BODEN(-34, 70), ['g', 0, [66, 2], [66, 204], [34, 204]], ['c', 0, [34, 200], ['U', 1, 0]], ['r', 0, [34, 202], 4], ['s', 2, ['U', 1, -8], ['U', 1, 8]]] },
  'trizepsdruecken-ueber-kopf': { s: 's', still: .7, ohne: 'S', f: { hueft: [-8, 91], fuss: [12, 8, 11], fuss2: [-28, 8, 11], neig: 24, kopf: 22 }, a: { oa: [2, 180], ua: [2, 290] }, b: { oa: [2, 180], ua: [2, 188] },
    g: [BODEN(-72, 40), ['g', 0, [-70, 2], [-70, 120]], ['c', 0, [-68, 60], ['U', 1, 0]], ['r', 0, [-68, 60], 4], ['s', 2, ['U', 1, -8], ['U', 1, 8]]] },
  'kniebeuge': { s: 's', ab: 1, still: .8, f: { fuss: [-1, 8, 16], st: [.94, -8.5], lot: 2.5, knie: [1, 0, .32], ell: [-1, -1.2, .2] }, a: { hueft: [1, 94], kopf: 2 }, b: { hueft: [-24, 47], kopf: 12 }, g: [BODEN(-34, 36), ['l', 17]] },
  'frontkniebeuge': { s: 's', ab: 1, still: .8, f: { fuss: [-3, 8, 16], fussw: 0, st: [1.06, 9], stz: 30, lot: 6, knie: [1, 0, .32], ell: [1, -.15, -.3] }, a: { hueft: [-2, 94], kopf: 0 }, b: { hueft: [-19, 45], kopf: 4 }, g: [BODEN(-34, 40), ['l', 17]] },
  'beinpresse': { s: 's', ab: 1, still: .6, f: { hueft: [0, 40], neig: -52, kopf: -30, hand: [4, 34, 25], ell: [-.6, -.6, .5], knie: [-.6, 1, .25], fussw: -135 }, a: { fuss: [57, 97, 13] }, b: { fuss: [31, 71, 13] },
    g: [['p', 0, [-10, 27], [-62, 68]], ['p', 0, [-6, 25], [14, 21]], ['g', 0, [-40, 48], [-40, 2]], ['g', 0, [-50, 2], [40, 2], [112, 74]], ['g', 0, [6, 20], [6, 2]], ['g', 0, ['W', 1, 0, 9, 9], ['W', 1, 0, 24, -6]], ['w', 0, ['W', 1, 0, -12, 32], ['W', 1, 0, 31, -11]]] },
  'rdl-langhantel': { s: 's', ab: 1, still: .8, f: { fuss: [-2, 8, 11], ell: [-1, 0, .2] }, a: { hueft: [-2, 94], neig: -1, kopf: 0, hand: [10, 85, 27] }, m: { hueft: [-17, 91.5], neig: 38, kopf: 26, hand: [9, 70, 27] }, b: { hueft: [-29, 85], neig: 74, kopf: 54, hand: [7, 40, 27] }, g: [BODEN(-46, 40), ['l', 15]] },
  'hip-thrust-langhantel': { s: 's', still: .8, f: { fuss: [40, 8, 13], handT: [.06, 14, 30], ell: [-.3, 1, .4], knie: [.3, 1, .1] }, a: { hueft: [-4, 23], neig: -66, kopf: -38 }, b: { hueft: [0, 45], neig: -91, kopf: -62 },
    g: [BODEN(-82, 66), ['p', 0, [-68, 29], [-40, 29]], ['g', 0, [-62, 28], [-62, 2]], ['g', 0, [-46, 28], [-46, 2]], ['l', 11]] },
  'bulgarian-split-squats': { s: 's', ab: 1, still: .8, f: { fuss: [16, 8, 10], fuss2: [-60, 47, 9], fussw2: 158, knie2: [.8, -1, 0], arm: [5, 2, 60], ell: [-1, 0, 0] }, a: { hueft: [-10, 88], neig: 6, kopf: 4 }, b: { hueft: [-20, 52], neig: 16, kopf: 8 },
    g: [BODEN(-90, 44), ['p', 0, [-84, 36], [-52, 36]], ['g', 0, [-80, 34], [-80, 2]], ['g', 0, [-56, 34], [-56, 2]], ...HANTELS] },
  'ausfallschritte': { s: 's', ab: 1, still: .85, f: { ballen2: [13, 0, 9.5], knie2: [1, -.4, 0], arm: [5, 2, 60], ell: [-1, 0, 0] }, a: { hueft: [0, 94], neig: 0, kopf: 0, fuss: [0, 8, 9.5], fussw2: 0 }, m: { hueft: [22, 82], neig: 4, kopf: 2, fuss: [48, 20, 9.5], fussw2: 34 }, b: { hueft: [44, 52], neig: 6, kopf: 2, fuss: [82, 8, 9.5], fussw2: 68 },
    g: [BODEN(-24, 112), ...HANTELS] },
  'leg-extensions': { s: 's', still: .8, f: { hueft: [0, 60], neig: -14, kopf: -4, hand: [6, 52, 25], ell: [-1, -.2, .3] }, a: { bein: [88, 94], fussw: 0 }, b: { bein: [90, 6], fussw: -82 },
    g: [['p', 0, [-10, 46], [32, 46]], ['p', 0, [-15, 54], [-31, 116]], ['g', 0, [8, 44], [8, 2]], ['g', 0, [-22, 2], [34, 2]], ['s', 2, ['W', 0, 0], ['W', .88, 6]], ['r', 2, ['W', .88, 9], 5.5]] },
  'leg-curls': { s: 's', still: .6, f: { hueft: [0, 66], neig: 88, kopf: 62, hand: [66, 38, 22], ell: [-.6, -1, .4] }, a: { bein: [-88, 6], fussw: 85 }, b: { bein: [-88, 112], fussw: 195 },
    g: [['p', 0, [-34, 50], [58, 50]], ['g', 0, [-20, 48], [-20, 2]], ['g', 0, [48, 48], [48, 2]], ['g', 0, [-30, 2], [58, 2]], ['s', 2, ['W', 0, 0], ['W', .86, -5]], ['r', 2, ['W', .86, -9], 5.5]] },
  'abduktion-vorgelehnt': { s: 'h', still: .8, ohne: 'W', sitz: 1, f: { hueft: [0, 55], neig: 42, hand: [48, 74, 16], ell: [-.2, -.6, 1] }, a: { bein: [70, 70, 6, 0] }, b: { bein: [70, 70, 48, 4] },
    g: [['p', 2, [-20, 40], [20, 40]], ['g', 0, [0, 38], [0, -16]], ['2p', 0, ['S', .7, 11], ['S', 1, 11]], ['2g', 0, [0, 6], ['S', .86, 13]]] },
  'abduktion-zurueckgelehnt': { s: 'v', still: .8, ohne: 'W', bv: 1, f: { hueft: [0, 55], neig: -28, hand: [2, 52, 27], ell: [-1, -.4, .6] }, a: { bein: [64, 64, 4, 0] }, b: { bein: [64, 64, 48, 4] },
    g: [['P', 0, [0, 66], [0, 98]], ['p', 0, [-22, 42], [22, 42]], ['g', 0, [0, 38], [0, -16]], ['2p', 2, ['S', .66, 11], ['S', 1, 10]], ['2g', 0, [0, 4], ['S', .86, 13]]] },
  'adduktion': { s: 'v', still: .15, ohne: 'W', bv: 1, f: { hueft: [0, 55], neig: -10, hand: [2, 50, 27], ell: [-1, -.4, .6] }, a: { bein: [62, 62, 50, 4] }, b: { bein: [62, 62, 9, 0] },
    g: [['P', 0, [0, 66], [0, 108]], ['p', 0, [-22, 42], [22, 42]], ['g', 0, [0, 38], [0, -16]], ['2p', 2, ['S', .74, -9], ['S', 1.02, -8]], ['2g', 0, [0, 2], ['S', .9, -10]]] },
  'wadenheben': { s: 'h', still: .8, f: { ballen: [13, 14, 10], handT: [1.02, 16, 27], ellT: [.1, -1, .7], rot: 1 }, a: { hueft: [0, 98.5], fussw: -20 }, b: { hueft: [6, 115.5], fussw: 44 },
    g: [['p', 0, [-22, 9.5], [22, 9.5]], ['2g', 0, [18, 8], [18, 2]], BODEN(-40, 40), ['2p', 0, ['T', 1.1, 11], ['T', 1.1, 25]], ['2g', 0, ['T', 1.1, 27], ['T', 1.1, 44]], ['2g', 0, [46, 2], [46, 178]]] },
  'plank': { s: 's', ruhe: 1, still: 0, f: { hand: [31, 6, 13], ell: [-1, -1, 0], fuss: [-134, 14, 9.5], fussw: 78, knie: [0, -1, 0] }, a: { hueft: [-49, 29.4], neig: 80, kopf: 66, krumm: 0 }, b: { hueft: [-49, 30.2], neig: 80, kopf: 66, krumm: 1.2 }, g: [BODEN(-152, 42)] },
  'crunches-am-kabel': { s: 's', still: .6, f: { hueft: [-10, 50], fuss: [-42, 9, 9.5], fussw: 165, knie: [1, -.7, 0], handT: [1.2, 9, 12], ellT: [1, -.8, .5] }, a: { neig: 8, kopf: 12, krumm: 0, rumpf: 50 }, b: { neig: 82, kopf: 112, krumm: -11, rumpf: 46 },
    g: [BODEN(-66, 80), ['g', 0, [72, 2], [72, 172], [46, 172]], ['r', 0, [46, 170], 4], ['c', 0, [46, 168], ['U', 1, 0]]] },
  'beinheben-haengend': { s: 's', still: .8, ohne: 'W', f: { hand: [0, 206, 22], ell: [-1, 0, .5], heb: 5 }, a: { hueft: [-2, 93], neig: 2, kopf: 2, bein: [2, 6], fussw: 25 }, b: { hueft: [-9, 95], neig: -10, kopf: 6, krumm: -5, bein: [96, 10], fussw: -50 },
    g: [['s', 2, [0, 206, -34], [0, 206, 34]], ['g', 0, [-14, 206], [14, 206]], ['g', 0, [0, 206, -34], [0, 206, 34]]] },
  'pallof-press': { s: 'v', still: .5, vor: 1, ohne: 'S', f: { hueft: [0, 91], fuss: [0, 8, 17], neig: 2, ell: [-.5, -.4, 1] }, a: { hand: [22, 126, 3] }, b: { hand: [58, 134, 3] },
    g: [BODEN(-40, 100), ['g', 0, [96, 2], [96, 180]], ['r', 0, [92, 130], 5], ['c', 2, [92, 130], ['U', 1, 0]], ['o', 2, ['U', 1, 0, -3, 0], 4]] }
};
/* ---------- Umrisse: [u, v] · u 0..1 entlang des Glieds, v quer in cm ----------
 Seite: v + = Körpervorderseite. Vorn/hinten: v + = außen (weg von der Körpermitte). */
const FORM = {
  s: {
    T: [[-.13,3],[-.02,9],[.2,9.6],[.42,9.2],[.62,11.4],[.8,12.6],[.95,9.5],[1.06,5],[1.1,-3],[1.02,-8],[.84,-11],[.62,-10],[.4,-7],[.24,-7.6],[.06,-11.5],[-.12,-9.5]],
    O: [[-.2,0],[-.11,5.2],[.1,7],[.3,5.8],[.55,5.9],[.85,4.4],[1.04,3.6],[1.13,0],[1.03,-3.8],[.7,-5.2],[.4,-6.2],[.1,-7],[-.11,-5.2]],
    U: [[-.12,0],[-.02,4.2],[.2,5],[.5,3.6],[.76,2.7],[.88,3.8],[1.02,4.7],[1.14,2.6],[1.14,-2.6],[1.02,-4.5],[.88,-3.6],[.76,-2.7],[.45,-4],[.18,-5],[-.02,-4]],
    S: [[-.17,1],[-.04,8.3],[.25,10],[.55,8.8],[.86,6.4],[1.03,6],[1.12,1.5],[1.08,-4],[.92,-5.6],[.7,-6.8],[.4,-8.8],[.1,-9.6],[-.1,-7]],
    W: [[-.12,0],[-.02,5.4],[.2,5],[.6,3.8],[.95,3.4],[1.08,0],[.98,-3.2],[.74,-3.9],[.42,-7.4],[.2,-7.8],[0,-5.2]]
  },
  front: {
    T: [[-.17,3],[-.1,12],[0,16.5],[.12,16.3],[.3,13.8],[.44,13.4],[.62,15.4],[.8,17.2],[.95,17],[1.05,13.5],[1.12,8.6],[1.22,5.8],[1.36,5.4]],
    O: [[-.21,0],[-.13,5],[.08,7.4],[.3,6.2],[.6,5.4],[.88,4.4],[1.04,3.8],[1.13,0],[1.03,-3.8],[.75,-4.7],[.45,-5.6],[.1,-6.4],[-.11,-5]],
    U: [[-.13,0],[-.02,4.2],[.2,4.8],[.5,3.7],[.76,2.6],[.88,3.6],[1.02,4.3],[1.14,2.4],[1.14,-2.4],[1.02,-4.3],[.88,-3.6],[.76,-2.6],[.45,-4],[.18,-4.8],[-.02,-4]],
    S: [[-.12,2],[0,7.6],[.25,8.6],[.6,7.2],[.88,5.5],[1.04,5],[1.1,0],[1.02,-4.8],[.88,-5.2],[.6,-6.6],[.3,-8.6],[.06,-8.9],[-.08,-4]],
    W: [[-.1,0],[0,4.8],[.25,6.2],[.6,4.2],[.94,2.9],[1.06,0],[.94,-2.9],[.62,-3.9],[.32,-6.3],[0,-4.7]]
  },
  /* Hüfte: rundet das Gesäß bei jeder Beugung; G = Winkelhalbierende von Rumpf und Oberschenkel */
  huefte: [[.24,-3],[.18,-7.6],[.08,-10.6],[0,-12,'G'],[.1,-10.2,'S'],[.22,-8.8,'S'],[.16,0,'S'],[.02,3]],
  sitz: [[.2,2],[.14,15.6],[0,18.4],[-.14,18.6],[-.22,16],[-.22,2]],
  fussS: [[-4,3],[-7,-4],[-6,-8],[5,-8],[19,-8],[20.5,-6],[14,-3],[5,2.5]],
  fussV: [[-3.4,3],[-4.4,-5],[-3,-8],[5,-8],[6.6,-6],[3.4,2]],
  kopfS: [[-1,11.6],[5.6,9.8],[8.6,4.6],[8.8,1.6],[11,-2.4],[9,-4],[9,-7.6],[6.6,-10.6],[2,-8.6],[-3.4,-7.4],[-8.8,-3.6],[-9.8,3.6],[-7,9.2]],
  kopfV: [[0,11.8],[6,9.8],[8.3,3],[7.4,-4.5],[4,-10],[0,-11.4],[-4,-10],[-7.4,-4.5],[-8.3,3],[-6,9.8]]
};

/* ---------- Muskeln ---------- [Bezugsglied, Punkte]; Punkt mit drittem Wert hängt an einem anderen Glied */
const vornArm = {
  'schulter-seite': ['O', [[-.18,.6],[-.12,5],[.08,7.6],[.28,6.6],[.48,3],[.16,1.4]]],
  'unterarm': ['U', [[0,-3.2],[0,3.4],[.2,4.8],[.5,3.2],[.72,1.8],[.72,-1.8],[.42,-3.6],[.16,-4.4]]]
};
const MUS = {
  s: {
    'brust': ['T', [[.95,0],[.98,8.6],[.82,13.6],[.66,12.5],[.54,8.8],[.58,2],[.76,-3.5]]],
    'brust-oben': ['T', [[.77,13],[.96,9.6],[1.06,4.4],[1.02,-2],[.9,-3],[.8,3]]],
    'schulter-vorn': ['O', [[-.15,2.2],[-.09,5.4],[.1,7.2],[.28,6.1],[.46,3],[.12,2.2]]],
    'schulter-seite': ['O', [[-.19,-1.5],[-.19,1.5],[.12,1.6],[.5,1],[.5,-1],[.12,-1.6]]],
    'schulter-hinten': ['O', [[-.15,-2.2],[-.09,-5.4],[.1,-7.2],[.28,-6.5],[.46,-3],[.12,-2.2]]],
    'trapez': ['T', [[1.3,-4],[1.17,-1],[1.06,1],[.98,-4],[.7,-8.6],[.84,-11.2],[1.02,-8.4],[1.14,-6]]],
    'oberer-ruecken': ['T', [[.97,-8.8],[.84,-11.2],[.62,-10.2],[.55,-5.5],[.68,-.5],[.92,-1]]],
    'lat': ['T', [[.78,-1.5],[.7,-8],[.57,-9.6],[.38,-6.8],[.18,-6.5],[.28,-2.4],[.48,1],[.68,3]]],
    'unterer-ruecken': ['T', [[.62,-9.9],[.5,-8.3],[.38,-6.9],[.22,-7.7],[.03,-11.4],[.02,-5],[.2,1.6],[.42,.8],[.57,-3.4]]],
    'bauch': ['T', [[.6,11.2],[.42,9.4],[.2,9.8],[-.02,9],[0,2.5],[.25,2],[.52,2.6]]],
    'bauch-schraeg': ['T', [[.56,1.9],[.4,1.5],[.15,1.4],[.08,-2],[.2,-6],[.42,-5],[.55,-2]]],
    'hueftbeuger': ['T', [[.22,3.6],[.2,9],[.2,9.8,'S'],[.38,8,'S'],[.3,2.4,'S'],[.04,-.5]]],
    'po': ['T', [[.18,-6],[.09,-10.8],[0,-12.3,'G'],[.1,-10.6,'S'],[.25,-9,'S'],[.2,-3,'S'],[.03,.5]]],
    'po-seite': ['T', [[.22,-4],[.22,2.5],[.12,5.5],[0,3.5],[-.08,0],[0,-4],[.1,-6.5]]],
    'quadrizeps': ['S', [[.04,3],[.06,9],[.28,10.3],[.56,9],[.88,6.5],[1.02,5.8],[.96,2.4],[.7,.8],[.35,.4]]],
    'beinbeuger': ['S', [[.12,-9.6],[.4,-9],[.7,-7],[.98,-5.4],[.98,-3],[.7,-1],[.4,-1],[.18,-2.5]]],
    'adduktoren': ['S', [[0,-6],[.06,7.6],[.35,8.5],[.72,4],[.6,-6],[.2,-9]], 'fern'],
    'waden': ['W', [[.02,-5],[.18,-8],[.4,-7.9],[.62,-5.2],[.76,-3.4],[.5,-1],[.2,-.4],[.04,-1.5]]],
    'bizeps': ['O', [[.3,3],[.42,6],[.6,6.1],[.93,4],[.96,1.5],[.6,.8],[.38,1]]],
    'trizeps': ['O', [[.26,-5.8],[.42,-6.4],[.7,-5.4],[1,-3.9],[.93,-1],[.6,-.2],[.36,-1.6]]],
    'unterarm': vornArm.unterarm
  },
  v: {
    'brust': ['T', [[.95,1],[1,8],[.98,14],[.24,-1,'O'],[.24,-5.5,'O'],[.72,13],[.64,8],[.66,1]]],
    'brust-oben': ['T', [[.96,1],[1.03,7],[1.03,13],[.14,-2,'O'],[.9,13],[.87,7],[.85,1]]],
    'schulter-vorn': ['O', [[-.17,-.6],[-.1,-4.8],[.1,-6.2],[.26,-4.6],[.46,1.6],[.14,.6]]],
    'schulter-seite': vornArm['schulter-seite'],
    'trapez': ['T', [[1.23,5],[1.18,6.2],[1.12,8.8],[1.05,14],[1.02,11],[1.07,5],[1.16,2.6]]],
    'lat': ['T', [[.8,17],[.62,15.4],[.42,13.2],[.5,11],[.68,12.5]]],
    'bizeps': ['O', [[.32,-2],[.46,2.8],[.66,3.2],[.94,1],[.92,-2],[.64,-4.2],[.42,-4.6]]],
    'trizeps': ['O', [[.44,4],[.6,5.4],[.95,4],[.7,3]]],
    'unterarm': vornArm.unterarm,
    'bauch': ['T', [[.6,.7],[.6,6.4],[.34,6.6],[.08,5],[-.04,.7]]],
    'bauch-schraeg': ['T', [[.6,8.5],[.58,14.6],[.42,13.2],[.22,14.6],[.12,14.5],[.2,8.4],[.4,8]]],
    'hueftbeuger': ['T', [[.16,9],[.12,14],[.12,3,'S'],[.26,-1,'S'],[0,6]]],
    'po-seite': ['T', [[.26,10],[.21,14.8],[.08,17],[-.04,17],[.3,8.8,'S'],[.22,2,'S'],[.04,8]]],
    'quadrizeps': ['S', [[.08,2],[.2,8],[.5,7.6],[.84,5],[.94,1],[.88,-4.4],[.64,-5.6],[.34,-2.4]]],
    'adduktoren': ['S', [[-.02,-4],[.06,-8.6],[.3,-8.5],[.62,-6.4],[.4,-3.4],[.14,-.6]]],
    'waden': ['W', [[.06,-4.4],[.3,-6.4],[.56,-4.6],[.5,-3],[.26,-3]]]
  },
  h: {
    'trapez': ['T', [[1.34,.4],[1.32,5],[1.12,8.8],[1.05,14.5],[.97,13],[.86,5.5],[.56,.4]]],
    'oberer-ruecken': ['T', [[.94,11.5],[.96,16],[.8,17],[.73,13],[.66,2.6],[.84,6.8]]],
    'lat': ['T', [[.63,1.6],[.7,12],[.77,16],[.16,-5.4,'O'],[.62,15.6],[.44,13.4],[.24,10],[.16,6],[.34,5],[.52,2.4]]],
    'unterer-ruecken': ['T', [[.5,.5],[.48,2.6],[.3,4.6],[.1,5],[.02,.5]]],
    'po': ['T', [[.08,.7],[.13,7],[.06,14],[-.06,16],[-.2,13],[-.25,7],[-.2,.7]]],
    'po-seite': ['T', [[.3,6.5],[.24,14.2],[.1,16.4],[0,16.6],[.06,13.6],[.15,7]]],
    'beinbeuger': ['S', [[.22,-4.5],[.2,6.5],[.5,6.6],[.84,4.8],[1,3.6],[.86,0],[1,-3.8],[.82,-4.8],[.52,-5]]],
    'adduktoren': ['S', [[.1,-8.6],[.3,-8.4],[.52,-7],[.36,-5],[.12,-4.6]]],
    'waden': ['W', [[.02,-2.6],[.02,2.6],[.22,5.9],[.44,5],[.6,1],[.64,-1],[.5,-5],[.28,-6]]],
    'trizeps': ['O', [[.24,-4],[.34,4],[.58,4.8],[.78,3.8],[.96,0],[.78,-4],[.5,-5]]],
    'schulter-hinten': ['O', [[-.17,-.6],[-.1,-4.8],[.1,-6.2],[.26,-4.6],[.46,1.6],[.14,.6]]],
    'schulter-seite': vornArm['schulter-seite'],
    'unterarm': vornArm.unterarm
  }
};
/* Außenrotierter Arm in Vorder-/Rückansicht (Zug und Druck über Kopf): Beugeseite zeigt nach oben/außen */
const ROT = {
  'bizeps': ['O', [[.42,2.4],[.5,6],[.68,6.2],[.95,4.2],[.97,1.6],[.7,1.6]]],
  'schulter-hinten': ['O', [[-.18,1],[-.12,-4],[.08,-5.2],[.24,-3.6],[.4,0],[.24,4],[.04,5.6],[-.12,4.4]]],
  'schulter-vorn': ['O', [[-.18,1],[-.12,-4],[.08,-5.2],[.24,-3.6],[.4,0],[.24,3],[.04,3.4]]],
  'schulter-seite': ['O', [[-.18,2.4],[-.1,5.4],[.08,7.6],[.28,6.4],[.42,3],[.22,4.2],[.04,4.6]]],
  'trizeps': ['O', [[.26,-1],[.36,-5.6],[.62,-5.4],[1,-3.8],[.95,-.8],[.6,-.4]]]
};
/* Reihenfolge der Muskeln: großflächige zuerst */
const REIHE = 'lat oberer-ruecken unterer-ruecken trapez bauch-schraeg bauch brust brust-oben adduktoren beinbeuger quadrizeps waden po po-seite hueftbeuger trizeps bizeps unterarm schulter-hinten schulter-vorn schulter-seite'.split(' ');

const HUEFTE = ['po', 'po-seite', 'hueftbeuger'];   // in der Seitenansicht über Rumpf und Oberschenkel gezeichnet

/* Haupt- und Hilfsmuskeln, per Skript aus muskeln.json */
const MUSKELN = {
  'bankdruecken': {"haupt":["brust"],"hilfs":["schulter-vorn","trizeps"]},
  'schraegbankdruecken': {"haupt":["brust-oben"],"hilfs":["brust","schulter-vorn","trizeps"]},
  'kurzhantel-bankdruecken': {"haupt":["brust"],"hilfs":["schulter-vorn","trizeps"]},
  'brustpresse-maschine': {"haupt":["brust"],"hilfs":["schulter-vorn","trizeps"]},
  'butterfly-maschine': {"haupt":["brust"],"hilfs":["schulter-vorn"]},
  'fliegende-am-kabel': {"haupt":["brust"],"hilfs":["schulter-vorn"]},
  'dips': {"haupt":["brust"],"hilfs":["trizeps","schulter-vorn"]},
  'liegestuetze': {"haupt":["brust"],"hilfs":["trizeps","schulter-vorn"]},
  'langhantelrudern': {"haupt":["oberer-ruecken","lat"],"hilfs":["schulter-hinten","trapez","bizeps"]},
  'langhantelrudern-untergriff': {"haupt":["oberer-ruecken","lat"],"hilfs":["bizeps","trapez","schulter-hinten"]},
  't-bar-rudern': {"haupt":["oberer-ruecken","lat"],"hilfs":["schulter-hinten","trapez","bizeps"]},
  'rudern-am-kabel': {"haupt":["oberer-ruecken","lat"],"hilfs":["schulter-hinten","trapez","bizeps","unterer-ruecken"]},
  'rudern-maschine': {"haupt":["oberer-ruecken","lat"],"hilfs":["schulter-hinten","trapez","bizeps"]},
  'latzug': {"haupt":["lat"],"hilfs":["oberer-ruecken","bizeps","schulter-hinten","trapez"]},
  'klimmzuege': {"haupt":["lat"],"hilfs":["oberer-ruecken","bizeps","schulter-hinten","trapez"]},
  'kreuzheben': {"haupt":["po","unterer-ruecken","beinbeuger"],"hilfs":["quadrizeps","adduktoren","trapez","unterarm"]},
  'rueckenstrecker': {"haupt":["unterer-ruecken"],"hilfs":["po","beinbeuger"]},
  'schulterdruecken-maschine': {"haupt":["schulter-vorn"],"hilfs":["schulter-seite","trizeps","trapez"]},
  'schulterdruecken-langhantel': {"haupt":["schulter-vorn"],"hilfs":["schulter-seite","trizeps","trapez","brust-oben"]},
  'schulterdruecken-kurzhantel': {"haupt":["schulter-vorn"],"hilfs":["schulter-seite","trizeps","trapez"]},
  'seitheben': {"haupt":["schulter-seite"],"hilfs":["schulter-vorn","trapez"]},
  'reverse-butterfly-maschine': {"haupt":["schulter-hinten"],"hilfs":["oberer-ruecken","trapez"]},
  'face-pulls': {"haupt":["schulter-hinten"],"hilfs":["oberer-ruecken","trapez"]},
  'bizepscurls-langhantel': {"haupt":["bizeps"],"hilfs":["unterarm"]},
  'bizepscurls-kurzhantel': {"haupt":["bizeps"],"hilfs":["unterarm"]},
  'hammercurls': {"haupt":["unterarm","bizeps"],"hilfs":[]},
  'trizepsdruecken-am-kabel': {"haupt":["trizeps"],"hilfs":[]},
  'trizepsdruecken-ueber-kopf': {"haupt":["trizeps"],"hilfs":[]},
  'kniebeuge': {"haupt":["quadrizeps"],"hilfs":["po","adduktoren","waden"]},
  'frontkniebeuge': {"haupt":["quadrizeps"],"hilfs":["po","adduktoren","waden"]},
  'beinpresse': {"haupt":["quadrizeps"],"hilfs":["po","adduktoren","waden"]},
  'rdl-langhantel': {"haupt":["beinbeuger"],"hilfs":["po","adduktoren","unterer-ruecken"]},
  'hip-thrust-langhantel': {"haupt":["po"],"hilfs":["beinbeuger","quadrizeps"]},
  'bulgarian-split-squats': {"haupt":["quadrizeps"],"hilfs":["po","adduktoren","waden"]},
  'ausfallschritte': {"haupt":["quadrizeps"],"hilfs":["po","adduktoren","waden"]},
  'leg-extensions': {"haupt":["quadrizeps"],"hilfs":[]},
  'leg-curls': {"haupt":["beinbeuger"],"hilfs":["waden"]},
  'abduktion-vorgelehnt': {"haupt":["po-seite"],"hilfs":["po"]},
  'abduktion-zurueckgelehnt': {"haupt":["po-seite"],"hilfs":["po"]},
  'adduktion': {"haupt":["adduktoren"],"hilfs":[]},
  'wadenheben': {"haupt":["waden"],"hilfs":[]},
  'plank': {"haupt":["bauch"],"hilfs":["bauch-schraeg"]},
  'crunches-am-kabel': {"haupt":["bauch"],"hilfs":["bauch-schraeg"]},
  'beinheben-haengend': {"haupt":["hueftbeuger","bauch"],"hilfs":["bauch-schraeg"]},
  'pallof-press': {"haupt":["bauch-schraeg"],"hilfs":["bauch"]}
};
/* Ausschnitte [Mitte x, Mitte y, Breite] groß und klein, berechnet: Kopf, Hände und Gerät bleiben immer im Kreis */
const AUSSCHNITT = {"bankdruecken":[-12.3,-65.2,150.6,-14.8,-74.6,145.7],"schraegbankdruecken":[-2.5,-77.2,169.8,-25.6,-93.7,125.7],"kurzhantel-bankdruecken":[-12.3,-59.7,150.6,-15,-64.8,140.3],"brustpresse-maschine":[16.8,-74.2,163.5,13.6,-94,124.1],"butterfly-maschine":[0,-65,174,0.1,-113.5,167],"fliegende-am-kabel":[0,-94.8,202.4,0,-129.1,175.3],"dips":[-4.5,-92.2,195.6,-11.7,-98.6,180.5],"liegestuetze":[-48.6,-37.1,190,-49.3,-33.6,185.4],"langhantelrudern":[7.6,-64.3,143.6,17.5,-83.5,112.2],"langhantelrudern-untergriff":[4.1,-78.5,172.1,15.7,-101.1,122.3],"t-bar-rudern":[-16,-68.9,153.3,-19,-70.7,181.1],"rudern-am-kabel":[44,-61.8,148,44,-75.8,147.9],"rudern-maschine":[27,-66,147,33.5,-68.3,148.8],"latzug":[0,-84.7,182.5,0.1,-111.2,147.1],"klimmzuege":[0,-108,235.8,0.2,-157.1,155.7],"kreuzheben":[-5.7,-87.1,189.1,0.6,-86.9,182.8],"rueckenstrecker":[4.3,-76,166.9,20.4,-90.7,139.5],"schulterdruecken-maschine":[0,-73.1,190.1,-0.1,-107.2,137.6],"schulterdruecken-langhantel":[0,-109,230.9,0,-162.7,159.1],"schulterdruecken-kurzhantel":[0,-73.3,190.4,0,-105.7,134.6],"seitheben":[0,-88.1,189.1,0,-138.3,162.6],"reverse-butterfly-maschine":[0,-75.7,176.4,-0.1,-113.4,170.9],"face-pulls":[0,-107.3,227.4,0,-140,113.2],"bizepscurls-langhantel":[18.1,-87.7,190,-1.6,-123.1,112.5],"bizepscurls-kurzhantel":[0,-88.2,189.2,0.1,-117.7,123.2],"hammercurls":[14.4,-87.7,190,-3.7,-125.7,107.6],"trizepsdruecken-am-kabel":[24.1,-101.8,218.3,7.6,-125.5,105.5],"trizepsdruecken-ueber-kopf":[-19.5,-102.1,218.8,1.8,-144.6,128.3],"kniebeuge":[-3.1,-86.4,188.1,4.5,-86.4,182.7],"frontkniebeuge":[0.2,-87,189.3,0.1,-86.8,182.8],"beinpresse":[24.4,-66.3,187.3,12.6,-86.6,157.1],"rdl-langhantel":[2.9,-87.2,189,1.8,-87,182.7],"hip-thrust-langhantel":[-8.7,-36.3,156.2,-8.2,-28.6,158.3],"bulgarian-split-squats":[-23.9,-84,182.6,0.1,-80.8,182.3],"ausfallschritte":[43.3,-84.2,195,46.7,-85.8,209.9],"leg-extensions":[34.7,-70.9,149.9,29.7,-78.4,161.4],"leg-curls":[-8.1,-60.2,191.3,-7.8,-66.3,184.9],"abduktion-vorgelehnt":[0,-52.4,148.9,0,-68.4,110.4],"abduktion-zurueckgelehnt":[0,-56.7,157.5,-0.1,-72.9,118.5],"adduktion":[0,-59.5,164.8,0,-76.3,124.4],"wadenheben":[0,-99.6,207.3,0,-104.7,190.2],"plank":[-53.3,-22.8,194.6,-53.1,-12.1,188],"crunches-am-kabel":[2.9,-86.8,184.4,-7.9,-57,154.1],"beinheben-haengend":[35.7,-101,235.1,1,-127.7,192.5],"pallof-press":[-30.8,-89.7,192.5,0,-127.4,96]};

/* ---------- Rechnen ---------- */
const g2r = Math.PI / 180, S = Math.sin, C = Math.cos, SZ = [-1, 1], klemm = v => Math.max(0, Math.min(1, v));
const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/* Zwischenwert: ohne m gerade Strecke, mit m Parabel durch die Zwischenhaltung */
const wert = (a, m, b, t) => Array.isArray(a) ? a.map((v, i) => wert(v, m && m[i], b[i], t)) : m === undefined ? a + (b - a) * t : a * (1 - t) * (1 - 2 * t) + 4 * m * t * (1 - t) + b * t * (2 * t - 1);
/* Richtung aus Abspreizen und Vorführen, 0/0 = hängend */
const richt = (ab, vo, sz) => { const a = ab * g2r, v = vo * g2r; return [S(v), -C(a) * C(v), sz * S(a) * C(v)]; };
/* Zweigliedrige inverse Kinematik im Raum; p = Richtung, in die das Mittelgelenk zeigt */
function ik(A, B, l1, l2, p) {
  const d = add(B, A, -1); let r = Math.hypot(...d); const e = d.map(v => v / r), max = l1 + l2 - .05, zuWeit = Math.max(0, r - max);
  if (zuWeit) { r = max; B = add(A, e, r); }
  const h = (l1 * l1 - l2 * l2 + r * r) / (2 * r), q = Math.sqrt(Math.max(0, l1 * l1 - h * h)), n = add(p, e, -dot(p, e));
  return { M: add(add(A, e, h), n, q / (Math.hypot(...n) || 1)), E: B, zuWeit };
}
function haltung(id, t) {
  const U = UEB[id], P = Object.assign({}, U.f);
  for (const k in U.a) P[k] = wert(U.a[k], U.m && U.m[k], k in U.b ? U.b[k] : U.a[k], t);
  const H = [...P.hueft, 0], ru = P.rumpf || L.rumpf, [su, sv] = P.st || [0, 0];
  if (P.lot !== undefined) P.neig = (Math.asin((P.lot - H[0]) / Math.hypot(su * ru, sv)) - Math.atan2(sv, su * ru)) / g2r;
  const w = (P.neig || 0) * g2r, auf = [S(w), C(w), 0], vor = [C(w), -S(w), 0], N = add(H, auf, ru);
  const amRumpf = (u, v, z) => add(add(add(H, auf, u * ru), vor, v), [0, 0, 1], z), h = { P, H, N, ru };
  for (const sz of SZ) {
    const p = k => sz < 0 && k + 2 in P ? P[k + 2] : P[k], m = v => [v[0], v[1], v[2] * sz];
    const Sch = add(add(N, auf, P.heb || 0), [0, 0, sz], L.schulterB), Hue = add(H, [0, 0, sz], L.hueftB), eT = P.ellT;
    let arm, bein, B;
    if (P.oa) { const M = add(Sch, richt(...P.oa, sz), L.arm1); arm = { M, E: add(M, richt(...P.ua, sz), L.arm2), zuWeit: 0 }; }
    else {
      const z = P.arm ? add(Sch, richt(P.arm[0], P.arm[1], sz), P.arm[2]) : P.hand ? m(P.hand) : P.handT ? amRumpf(P.handT[0], P.handT[1], P.handT[2] * sz) : amRumpf(su, sv, (P.stz || 36) * sz);
      arm = ik(Sch, z, L.arm1, L.arm2, eT ? add(add([0, 0, eT[2] * sz], vor, eT[0]), auf, eT[1]) : m(P.ell || [-1, -1, 0]));
    }
    const fw = p('fussw') || 0;
    if (P.bein) { const [hb, kb, ab, au] = P.bein, M = add(Hue, richt(0, hb, sz), 0), a = (ab || 0) * g2r, x = hb * g2r;
      const K = add(M, [S(x) * C(a), -C(x) * C(a), sz * S(a)], L.bein1); bein = { M: K, E: add(K, richt(au === undefined ? ab || 0 : au, hb - kb, sz), L.bein2), zuWeit: 0 }; }
    else {
      B = p('ballen'); const f = fw * g2r;
      bein = ik(Hue, m(B ? [B[0] - 13 * C(f) + 8 * S(f), B[1] + 8 * C(f) + 13 * S(f), B[2]] : p('fuss')), L.bein1, L.bein2, m(p('knie') || [1, 0, .15]));
    }
    h[sz] = { Sch, Ell: arm.M, Hand: arm.E, Hue, Knie: bein.M, Fuss: bein.E, zuWeit: Math.max(arm.zuWeit, bein.zuWeit), fw, fh: B ? (bein.E[1] - B[1]) / 8 : 1 };
  }
  h.stange = P.st ? amRumpf(su, sv, 0) : h[1].Hand;
  return h;
}

/* ---------- Zeichnen ---------- */
const f1 = n => '' + Math.round(n * 10) / 10;
/* geschlossene weiche Kurve durch die Punkte (Catmull-Rom -> Bézier) */
function weich(p) {
  const n = p.length, k = 1 / 6; let d = 'M' + f1(p[0][0]) + ' ' + f1(p[0][1]);
  for (let i = 0; i < n; i++) {
    const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n];
    d += 'C' + [b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (e[0] - b[0]) * k, c[1] - (e[1] - b[1]) * k, c[0], c[1]].map(f1).join(' ');
  }
  return d + 'Z';
}
const zug = p => 'M' + p.map(q => f1(q[0]) + ' ' + f1(q[1])).join('L');
const kreis = (c, r) => 'M' + f1(c[0] - r) + ' ' + f1(c[1]) + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0Z';
/* Bezugssystem eines Glieds auf dem Bild. l3 = wahre Länge (für Überstände bei Verkürzung), q = Vorzeichen quer, bw = Wölbung */
function rahmen(a, b, l3, q, bw) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || .01, ex = dx / l, ey = dy / l;
  return (u, v) => {
    const s = u < 0 ? u * l3 : u > 1 ? l + (u - 1) * l3 : u * l, c = klemm(u), w = (v + (bw || 0) * 4 * c * (1 - c)) * q;
    return [a[0] + ex * s - ey * w, a[1] + ey * s + ex * w];
  };
}
const KLASSE = { ruhe: 'm', hilfs: 'n', haupt: 'h', b: 'l', g: 'gl', p: 'gp', P: 'gb', s: 'st', c: 'ka', w: 'w', o: 'g', r: 'gr' };
/* Liste [Klasse, Pfad, Kennung] in Zeichenreihenfolge; Aufbau hängt nicht von t ab */
function formen(id, t, klein) {
  const U = UEB[id], M = MUSKELN[id], h = haltung(id, t), P = h.P, seite = U.s === 's', F = FORM[seite ? 's' : 'front'], sp = U.s === 'v' ? -1 : 1, out = [];
  /* Bildebene: y nach unten; Seitenansicht leicht schräg, damit die ferne Seite sichtbar bleibt */
  const pr = seite ? p => [p[0] - .14 * (p[2] || 0), -(p[1] - .06 * (p[2] || 0))] : p => [sp * p[2], -p[1]];
  const zu = (k, d, w) => out.push(['fg-' + k, d, w]), T = rahmen(pr(h.H), pr(h.N), h.ru, 1, seite ? P.krumm : 0), R = {};
  for (const sz of SZ) {
    const g = h[sz], q = seite ? -1 : -sz * sp, K = pr(g.Knie), X = pr(g.Hue), o = T(0, 0), p = T(1, 0), l = Math.hypot(K[0] - X[0], K[1] - X[1]) || 1, m = Math.hypot(p[0] - o[0], p[1] - o[1]);
    R[sz] = { T: seite ? T : (u, v) => T(u, v * sz * sp), O: rahmen(pr(g.Sch), pr(g.Ell), L.arm1, q), U: rahmen(pr(g.Ell), pr(g.Hand), L.arm2, q), S: rahmen(X, K, L.bein1, q), W: rahmen(K, pr(g.Fuss), L.bein2, q),
      G: rahmen(X, [X[0] + (K[0] - X[0]) / l + (o[0] - p[0]) / m, X[1] + (K[1] - X[1]) / l + (o[1] - p[1]) / m], 10, -1) };
  }
  const flaeche = (sz, g, pt) => weich(pt.map(p => R[sz][p[2] || g](p[0], p[1])));
  /* art: k Körper, r mit Trennlinie, f ferne Seite */
  const teil = (sz, k, art) => { const d = flaeche(sz, k, F[k]); if (art === 'r') zu('r', d, k); zu(art === 'f' ? 'f' : 'k', d, k); };
  const fuss = (sz, art) => {
    const g = h[sz], c = pr(g.Fuss), w = seite ? g.fw * g2r : 0, q = seite ? 1 : sz * sp;
    zu(art, weich((seite ? FORM.fussS : FORM.fussV).map(p => [c[0] + q * (p[0] * C(w) + p[1] * S(w)), c[1] - (p[1] * C(w) - p[0] * S(w)) * (seite || p[1] > 0 ? 1 : g.fh)])), 'W');
  };
  /* ruhende Muskeln nur im großen Bild als leise Zeichnung; im kleinen fallen sie weg */
  const KL = klein ? ['hilfs', 'haupt'] : ['ruhe', 'hilfs', 'haupt'], hat = (kl, m) => kl === 'ruhe' ? !M.haupt.includes(m) && !M.hilfs.includes(m) : M[kl].includes(m);
  const muskel = (sz, teile, kls, huefte, zusatz = '') => {
    for (const kl of kls || KL) if (KL.includes(kl)) for (const m of REIHE) {
      const def = (P.rot && !seite && ROT[m]) || MUS[U.s][m];
      if (!def || !hat(kl, m) || !teile.includes(def[0]) || (seite || huefte) && !huefte === HUEFTE.includes(m)) continue;
      const fern = seite && sz < 0;
      if (fern ? kl === 'ruhe' || !def[2] && 'TSW'.includes(def[0]) : def[2]) continue;
      zu(KLASSE[kl] + (fern && !def[2] ? ' fg-x' : zusatz), flaeche(sz, def[0], def[1]), 'm:' + m);
    }
  };
  const kopf = () => {
    const w = seite ? (P.kopf || 0) * g2r : 0, n = (P.neig || 0) * g2r, q = seite ? 1.6 : 0, i = (w + n) / 2, b = T(1.04, seite ? -1 : 0), hl = seite ? 18 : 6 + 12 * C(n);
    const c = [b[0] + (seite ? S(i) * 18 : 0) + C(w) * q, b[1] - (seite ? C(i) * 18 : hl) + S(w) * q];
    if (seite) zu('hals', zug([T(.97, -1.5), [c[0] - C(w) * 2.6 - S(w) * 3, c[1] - S(w) * 2.6 + C(w) * 3]]));
    const d = weich((seite ? FORM.kopfS : FORM.kopfV).map(p => [c[0] + p[0] * C(w) + p[1] * S(w), c[1] + p[0] * S(w) - p[1] * C(w)]));
    if (!seite) zu('r', d, 'kopf');
    zu('k', d, 'kopf');
  };
  /* Geräte einer Ebene */
  const punkt = (p, sz) => {
    if (p[0] === 'V') { const a = [p[1], -p[2]], b = pr(h[1].Hand), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), e = Math.max(p[3], -l); return [b[0] + dx / l * e + dy / l * p[4], b[1] + dy / l * e - dx / l * p[4]]; }
    if (typeof p[0] === 'string') { const n = p[0].toUpperCase(), z = n === p[0] ? sz : -sz, q = R[z][n](p[1], p[2]), f = seite ? 1 : z * sp; return [q[0] + f * (p[3] || 0), q[1] - (p[4] || 0)]; }
    return seite ? pr(p) : [p[0] * sz * sp, -p[1]];
  };
  const geraet = e => {
    for (const g of U.g) {
      if (g[0] === 'l') {
        const s = h.stange, sb = (z, l) => { const c = pr([s[0], s[1], z]); if (l) zu('st', zug([pr([s[0], s[1], z < 0 ? z : 0]), pr([s[0], s[1], z < 0 ? 0 : z])]), 'ger'); zu('s', kreis(c, g[1]), 'ger'); zu('g', kreis(c, 2.6), 'ger'); };
        if (!e && !klein) sb(-52, 1);                  // ferne Scheibe nur im großen Bild, klein stört sie
        if (e === 1) zu('st', zug([pr([s[0], s[1], 0]), pr([s[0], s[1], 52])]), 'ger');
        if (e === 2) sb(52);
        continue;
      }
      if (g[1] !== e) continue;
      const z2 = g[0][0] === '2', a = z2 ? g[0][1] : g[0], fest = 'gpPbcr'.includes(a) ? 'fest' : 'ger';
      for (const sz of z2 ? SZ : [1]) if (a === 'o' || a === 'r') { const c = punkt(g[2], sz); zu(KLASSE[a], kreis(c, g[3]), fest); zu('gm', kreis(c, a === 'o' ? 2.6 : 1.6), fest); } else zu(KLASSE[a], zug(g.slice(2).map(p => punkt(p, sz))), a === 'c' || a === 'b' ? 'seil' : fest);
    }
  };
  geraet(0);
  if (seite) {
    teil(-1, 'U', 'f'); teil(-1, 'O', 'f'); muskel(-1, 'OU');
    fuss(-1, 'f'); teil(-1, 'W', 'f'); teil(-1, 'S', 'f'); muskel(-1, 'SW');
    kopf(); teil(1, 'T'); muskel(1, 'T');
    fuss(1, 'k'); teil(1, 'W'); teil(1, 'S', 'r'); zu('k', flaeche(1, 'T', FORM.huefte), 'S');
    /* Gesäß und Hüftbeuger liegen über Rumpf UND Oberschenkel */
    muskel(1, 'T', ['ruhe'], 1); muskel(1, 'SW'); muskel(1, 'T', ['hilfs', 'haupt'], 1);
    geraet(1);
    teil(1, 'O', 'r'); muskel(1, 'O'); teil(1, 'U', 'r'); muskel(1, 'U');
    /* Röntgenblick: Hauptmuskeln am Rumpf scheinen durch den nahen Arm */
    if (U.glas) { muskel(1, 'T', ['haupt'], 0, ' fg-y'); muskel(1, 'OU', ['hilfs', 'haupt']); }
  } else {
    const beine = () => { for (const s of SZ) if (U.bv) { fuss(s, 'k'); teil(s, 'W', 'r'); muskel(s, 'W'); teil(s, 'S', 'r'); muskel(s, 'S'); } else { fuss(s, 'k'); teil(s, 'W'); teil(s, 'S'); muskel(s, 'SW'); } };
    const arme = () => { for (const s of SZ) { teil(s, 'O', 'r'); if (U.vor) muskel(s, 'O'); teil(s, 'U', U.vor ? 'r' : 'k'); if (U.vor) muskel(s, 'U'); } };
    if (!U.bv) beine();
    if (!U.vor) arme();
    zu('k', weich(F.T.map(p => T(p[0], p[1])).concat(F.T.map(p => T(p[0], -p[1])).reverse())), 'T');
    if (U.sitz) for (const s of SZ) zu('k', flaeche(s, 'T', FORM.sitz), 'T');
    kopf();
    for (const s of SZ) muskel(s, 'T');
    if (U.bv) { beine(); for (const s of SZ) muskel(s, 'T', ['hilfs', 'haupt'], 1); }
    if (U.vor) arme(); else for (const s of SZ) muskel(s, 'OU');
  }
  geraet(2);
  return out;
}
function svg(id, opt) {
  const k = !!(opt && opt.klein), b = AUSSCHNITT[id].slice(k ? 3 : 0), t = opt && opt.t !== undefined ? opt.t : UEB[id].still;
  return '<svg class="fg-svg' + (k ? ' fg-klein' : '') + '" viewBox="' + [b[0] - b[2] / 2, b[1] - b[2] / 2, b[2], b[2]].map(f1).join(' ') + '" aria-hidden="true">' + formen(id, t, k).map(e => '<path class="' + e[0] + '" d="' + e[1] + '"/>').join('') + '</svg>';
}

/* ---------- Bewegen ---------- Bilder werden je Übung bei Bedarf einmal berechnet; danach nur noch d-Attribute tauschen */
const BILDER = 24, HEBEN = 1100, HALTEN = 400, SENKEN = 1600, PAUSE = 1200, RUNDE = 4300;
const speicher = {}, aktiv = new Set(), dabei = new WeakMap(); let laeuft = 0, zuletzt = 0, sicht, nr = 0;
const bild = (id, k, n) => { const b = speicher[id + k] || (speicher[id + k] = []); return b[n] || (b[n] = formen(id, n / BILDER, k).map(e => e[1])); };
/* Stand 0..1 zur Zeit z: Pause bei a, Weg nach b, Halten, Weg zurück */
function stand(id, z) {
  const U = UEB[id], weich2 = x => .5 - .5 * C(klemm(x) * Math.PI); let x = z % RUNDE;
  if (U.ruhe) return .5 - .5 * C(x / RUNDE * 2 * Math.PI);
  const hin = U.ab ? SENKEN : HEBEN, her = U.ab ? HEBEN : SENKEN; x -= PAUSE;
  return x < hin + HALTEN ? weich2(x / hin) : 1 - weich2((x - hin - HALTEN) / her);
}
function takt(z) {
  laeuft = 0; if (!aktiv.size || document.hidden) return;
  if (z - zuletzt > 38) {                             // höchstens etwa 26 Bilder je Sekunde
    zuletzt = z;
    for (const a of aktiv) {
      if (!a.el.isConnected) { a.stopp(); continue; }
      const n = Math.round(stand(a.id, z + a.versatz) * BILDER); if (n === a.n) continue;
      const d = bild(a.id, a.k, n); a.n = n;
      for (let i = 0; i < d.length; i++) if (a.d[i] !== d[i]) a.p[i].setAttribute('d', a.d[i] = d[i]);
    }
  }
  weiter();
}
function weiter() { if (!laeuft && aktiv.size && !document.hidden) laeuft = requestAnimationFrame(takt); }
function beleben(el, id, opt) {
  if (dabei.has(el)) dabei.get(el).stopp();
  if (!UEB[id]) return () => {};
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches, versatz = (opt && opt.nr !== undefined ? opt.nr : nr++) % 5 * 1700;
  el.innerHTML = svg(id, { klein: opt && opt.klein, t: ruhig ? undefined : Math.round(stand(id, performance.now() + versatz) * BILDER) / BILDER });
  if (ruhig) return () => {};
  const p = [...el.querySelectorAll('path')], a = { el, id, k: !!(opt && opt.klein), p, d: p.map(x => x.getAttribute('d')), n: -1, versatz };
  a.stopp = () => { if (dabei.get(el) !== a) return; dabei.delete(el); aktiv.delete(a); sicht.unobserve(el); };
  if (!sicht) {
    sicht = new IntersectionObserver(l => {
      for (const e of l) { const b = dabei.get(e.target); if (!b) continue; if (e.isIntersecting) { b.da = 1; aktiv.add(b); } else { aktiv.delete(b); if (b.da && !b.el.isConnected) b.stopp(); } }
      weiter();
    });
    document.addEventListener('visibilitychange', weiter);
  }
  dabei.set(el, a); sicht.observe(el);
  return a.stopp;
}
G.FIGUR = { hat: id => Object.prototype.hasOwnProperty.call(UEB, id), svg, beleben };
})(typeof window === 'undefined' ? globalThis : window);
