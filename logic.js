'use strict';
// Reine Rechen- und Prüffunktionen, ohne Zugriff auf die Oberfläche.
const L = (() => {
  // Gespeicherte Namen der Körperpartien in Anzeigereihenfolge; groupName gibt die Beschriftung, damit ältere Daten gültig bleiben
  const GROUPS = ['Brust', 'Rücken', 'Schultern', 'Arme', 'Rumpf', 'Beine und Po', 'Sonstiges'], groupName = g => ({ Schultern: 'Schulter', 'Beine und Po': 'Beine & Po' })[g] || g;
  // Je Übung: Name, Ausführung und, wenn er anders lautete, der frühere Name. Aus dem früheren Namen entsteht die Kennung: nie ändern, daran hängen Verlauf, Routinen und Animation
  const LH = 'Langhantel', KH = 'Kurzhantel', MA = 'Maschine', KZ = 'Kabelzug', KG = 'Körpergewicht', UG = LH + ' im Untergriff', ARTS = [LH, UG, LH + ' im Obergriff', LH + ' im Kreuzgriff', KH, 'SZ-Stange', MA, 'Multipresse', KZ, 'Kettlebell', 'Widerstandsband', KG];
  const lib = {
    'Brust': [['Bankdrücken', LH], ['Bankdrücken', KH, 'Kurzhantel-Bankdrücken'], ['Schrägbankdrücken', LH], ['Brustpresse', MA, 'Brustpresse (Maschine)'], ['Butterfly', MA, 'Butterfly (Maschine)'], ['Fliegende', KZ, 'Fliegende am Kabel'], ['Dips', KG], ['Liegestütze', KG]],
    'Rücken': [['Rudern', LH, 'Langhantelrudern'], ['Rudern', UG, 'Langhantelrudern (Untergriff)'], ['Rudern', KZ, 'Rudern am Kabel'], ['Rudern', MA, 'Rudern (Maschine)'], ['T-Bar-Rudern', LH], ['Latzug', KZ], ['Klimmzüge', KG], ['Kreuzheben', LH], ['Rückenstrecker', KG]],
    'Schultern': [['Schulterdrücken', LH, 'Schulterdrücken (Langhantel)'], ['Schulterdrücken', KH, 'Schulterdrücken (Kurzhantel)'], ['Schulterdrücken', MA, 'Schulterdrücken (Maschine)'], ['Seitheben', KH], ['Reverse Butterfly', MA, 'Reverse Butterfly (Maschine)'], ['Face Pulls', KZ]],
    'Arme': [['Bizepscurls', LH, 'Bizepscurls (Langhantel)'], ['Bizepscurls', KH, 'Bizepscurls (Kurzhantel)'], ['Hammercurls', KH], ['Trizepsdrücken', KZ, 'Trizepsdrücken am Kabel'], ['Trizepsdrücken über Kopf', KZ]],
    'Beine und Po': [['Kniebeuge', LH], ['Frontkniebeuge', LH], ['Beinpresse', MA], ['RDL', LH, 'RDL (Langhantel)'], ['Hip Thrust', LH, 'Hip Thrust (Langhantel)'], ['Bulgarian Split Squats', KH], ['Ausfallschritte', KH], ['Leg Extensions', MA], ['Leg Curls', MA], ['Abduktion', MA + ', vorgelehnt', 'Abduktion (vorgelehnt)'], ['Abduktion', MA + ', zurückgelehnt', 'Abduktion (zurückgelehnt)'], ['Adduktion', MA], ['Wadenheben', MA]],
    'Rumpf': [['Plank', KG], ['Crunches', KZ, 'Crunches am Kabel'], ['Beinheben hängend', KG], ['Pallof Press', KZ]]
  };
  const slug = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const EXOLD = {}, LIB = Object.entries(lib).flatMap(([group, l]) => l.map(([name, art, old = name]) => { const id = slug(old); EXOLD[id] = old; return { id, name, group, step: 2.5, unit: name === 'Plank' ? 'Sek.' : 'Wdh.', art }; }));
  // Name mit Ausführung in einer Zeile, und umgekehrt: ältere Daten und Freunde liefern beides in einem Text
  const full = e => e.art ? `${e.name} (${e.art})` : e.name;
  const exName = (id, name) => {
    const b = LIB.find(e => e.id === id); if (b && [EXOLD[id], full(b)].includes(name)) return { name: b.name, art: b.art };
    const m = /^(.+?) \(([^()]+)\)$/.exec(name), a = m && (/^kabel$/i.test(m[2]) ? KZ : m[2] === 'Langhantel, Untergriff' ? UG : ARTS.find(x => x.toLowerCase() === m[2].toLowerCase())); return a ? { name: m[1], art: a } : { name };
  };

  // Zahl aus Eingabe, Komma oder Punkt; null bei ungültiger Eingabe.
  const num = v => {
    if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? v : null;
    const s = String(v ?? '').trim().replace(',', '.');
    return /^\d{1,4}(\.\d{1,3})?$/.test(s) ? Number(s) : null;
  };
  const fmt = n => n == null ? '' : String(Math.round(n * 100) / 100).replace('.', ',');
  const day = (t = Date.now()) => { const d = new Date(t); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
  const e1rm = (w, r) => !(w > 0 && r > 0) ? null : r === 1 ? w : w * (1 + r / 30); // Epley
  const done = item => item.sets.filter(s => s.done);
  // Satzarten: warm = Aufwärmsatz (zählt nicht für Satzzahl, Rekorde und Empfehlung), fail = Failure-Satz, drop = Dropsatz (zählt nicht für die Empfehlung); ohne Angabe normal
  const KINDS = ['warm', 'fail', 'drop'], work = item => done(item).filter(s => s.kind !== 'warm');
  const plain = s => s.kind !== 'warm' && s.kind !== 'drop', main = item => { const w = work(item), m = w.filter(plain); return m.length ? m : w; };
  // Zu jedem Satz der passende vom letzten Mal: Aufwärmsätze zu Aufwärmsätzen, die übrigen der Reihe nach
  const before = (sets, item) => { const d = item ? done(item) : [], a = d.filter(s => s.kind === 'warm'), b = d.filter(s => s.kind !== 'warm'); let i = 0, j = 0; return sets.map(s => (s.kind === 'warm' ? a[i++] : b[j++]) || null); };
  // Aufwärmsätze: Zahl laut Routine, sonst wie beim letzten Mal; Gewicht und Wiederholungen vom letzten Aufwärmen, dieselbe Routine zuerst
  const warmSets = item => item.sets.filter(s => s.kind === 'warm');
  const warmup = (sessions, plan, wid) => {
    const n = plan.warm ?? (h => h ? warmSets(h.item).length : 0)(last(sessions, plan.ex, wid));
    const hit = [...sessions].sort((a, b) => (b.wid === wid) - (a.wid === wid) || b.start - a.start).flatMap(s => s.items.filter(i => i.ex === plan.ex && warmSets(i).length))[0], w = hit ? warmSets(hit) : [];
    return Array.from({ length: n }, (_, j) => w[j] || null);
  };
  const labels = sets => { let n = 0; return sets.map(s => { if (s.kind !== 'warm') n++; return { warm: 'W', fail: 'F', drop: 'D' }[s.kind] || String(n); }); };

  // Letztes Training dieser Übung: zuerst im selben Workout, sonst nur ersatzweise in einem anderen.
  const last = (sessions, ex, wid, before = Infinity) => {
    const hit = sessions.filter(s => s.start < before).sort((a, b) => b.start - a.start)
      .flatMap(s => s.items.filter(i => i.ex === ex && work(i).length).map(item => ({ s, item })));
    const same = hit.find(h => h.s.wid === wid);
    return same ? { ...same, same: true } : hit[0] ? { ...hit[0], same: false } : null;
  };

  // Doppelte Progression: erst Wiederholungen bis zum oberen Ende, dann mehr Gewicht.
  const advice = (plan, ex, prev) => {
    const u = ex.unit;
    if (!prev || (!prev.same && plan.weight != null))
      return { kind: 'start', weight: plan.weight, reps: Array(plan.sets).fill(plan.lo), text: `Erstes Mal${prev ? ' in dieser Routine' : ''}. Ziel: ${plan.sets} × ${plan.lo} bis ${plan.hi} ${u}` };
    const d = main(prev.item), w = Math.max(...d.map(s => s.w)), top = d.filter(s => s.w === w);
    if (!prev.same)
      return { kind: 'start', weight: w, reps: Array(plan.sets).fill(plan.lo), text: '' };
    if (top.length >= plan.sets && top.every(s => s.r >= plan.hi)) {
      if (!w) return { kind: 'up', weight: 0, reps: top.map(s => s.r), text: `Alle Sätze mit ${plan.hi} ${u} geschafft. Jetzt schwerer machen, zum Beispiel mit Zusatzgewicht` };
      return { kind: 'up', weight: w + ex.step, reps: Array(plan.sets).fill(plan.lo), text: `Alle Sätze mit ${plan.hi} ${u} geschafft. Heute ${fmt(w + ex.step)} kg, wieder ab ${plan.lo} ${u}` };
    }
    return { kind: 'hold', weight: w, reps: Array.from({ length: plan.sets }, (_, i) => top[i]?.r ?? top[top.length - 1].r), text: `${w ? fmt(w) + ' kg halten' : 'Weiter so'}. Erhöhen, sobald alle ${plan.sets} Sätze ${plan.hi} ${u} haben` };
  };

  // Verlauf einer Übung: je Training bester Satz.
  const series = (sessions, ex) => [...sessions].sort((a, b) => a.start - b.start).flatMap(s => {
    const d = s.items.filter(i => i.ex === ex).flatMap(work);
    if (!d.length) return [];
    const e = Math.max(...d.map(x => e1rm(x.w, x.r) || 0));
    return [{ t: s.start, w: Math.max(...d.map(x => x.w)), e: e || null, r: Math.max(...d.map(x => x.r)) }];
  });

  // Grundnahrungsmittel: gerundete Richtwerte je 100 g oder ml, bei Stück je Stück: kcal, Eiweiß, Kohlenhydrate, Fett.
  // Die letzten drei Werte (gesättigte Fettsäuren, Ballaststoffe, Zucker) beruhen auf: Max Rubner-Institut (2025), Bundeslebensmittelschlüssel 4.0, CC BY 4.0.
  // Angepasst: gerundet; gesättigte Fettsäuren nach ihrem Anteil am Fett und Zucker nach seinem Anteil an den Kohlenhydraten umgerechnet; Banane, Apfel und Brötchen auf das Stück (120, 138 und 57 g). Molkeneiweiß: Anteil wie bei Milchfett, Zucker unbekannt. Olivenöl: von 100 g auf 100 ml umgerechnet (Dichte 0,915 g je ml, letzter Wert).
  const BASE = [
    ['Haferflocken', 370, 13, 59, 7, 'g', 60, 1.4, 11, 0.8], ['Magerquark', 67, 12, 4, 0.2, 'g', 250, 0.1, 0, 4], ['Skyr natur', 63, 11, 4, 0.2, 'g', 200, 0.1, 0.2, 3.9], ['Joghurt natur 3,5 %', 65, 3.5, 4.5, 3.5, 'g', 150, 2.3, 0, 4.5], ['Milch 1,5 %', 47, 3.4, 4.9, 1.5, 'ml', 200, 1, 0, 4.9], ['Körniger Frischkäse', 98, 12, 3, 4, 'g', 200, 2.1, 0, 3], ['Gouda', 356, 25, 0, 28, 'g', 30, 20, 0, 0],
    ['Ei (Größe M)', 80, 7, 0.5, 5.5, 'Stück', 1, 1.5, 0, 0.5], ['Hähnchenbrust, roh', 106, 23, 0, 1.5, 'g', 200, 0.3, 0, 0], ['Rinderhack, roh', 220, 20, 0, 15, 'g', 150, 6.8, 0, 0], ['Lachs, roh', 200, 20, 0, 13, 'g', 150, 2.8, 0, 0], ['Thunfisch im eigenen Saft', 110, 25, 0, 1, 'g', 130, 0.4, 0, 0], ['Tofu', 130, 14, 2, 8, 'g', 150, 1.3, 1.3, 0],
    ['Reis, roh', 350, 7, 78, 0.8, 'g', 80, 0.2, 2.5, 0.3], ['Nudeln, roh', 355, 12, 71, 1.5, 'g', 100, 0.2, 3.4, 2.1], ['Kartoffeln', 76, 2, 16, 0.1, 'g', 250, 0, 1.4, 0.8], ['Vollkornbrot', 210, 7, 39, 1.3, 'g', 50, 0.2, 10, 0.8], ['Brötchen', 160, 5, 32, 1, 'Stück', 1, 0.2, 2.1, 1.8], ['Linsen, trocken', 330, 24, 50, 1.5, 'g', 70, 0.2, 17.6, 1.5], ['Kidneybohnen, Dose', 105, 8, 15, 0.6, 'g', 120, 0, 11.2, 0.9],
    ['Banane', 110, 1.3, 25, 0.3, 'Stück', 1, 0.1, 2.4, 21.9], ['Apfel', 80, 0.5, 18, 0.2, 'Stück', 1, 0.1, 3.1, 16.1], ['Beeren, gemischt', 45, 1, 8, 0.4, 'g', 125, 0, 3.5, 7.1], ['Brokkoli', 34, 3.5, 3, 0.4, 'g', 200, 0.1, 3, 1.8], ['Tomaten', 18, 1, 2.6, 0.2, 'g', 150, 0, 1.3, 2.6], ['Avocado', 160, 2, 2, 15, 'g', 80, 3.1, 4.1, 2],
    ['Mandeln', 600, 21, 6, 52, 'g', 30, 4.5, 10, 5.6], ['Erdnussmus', 610, 26, 12, 50, 'g', 20, 7.7, 8.4, 5.9], ['Olivenöl', 805, 0, 0, 91.5, 'ml', 10, 11, 0, 0, 0.915], ['Molkeneiweiß-Pulver', 385, 78, 6, 6, 'g', 30, 3.9, 0]
  ].map(([name, kcal, p, c, f, unit, portion, sat, fib, sug = null, dens]) => ({ id: 'b-' + slug(name), name, kcal, p, c, f, sat, fib, sug, unit, portion, ...(dens ? { dens } : {}) }));
  // Bis 2.16.0 galten die Werte für Olivenöl fälschlich je 100 ml; nur noch zum Ergänzen älterer Einträge
  const OLD = { ...BASE.find(b => b.dens), kcal: 880, f: 100, sat: 12 };
  const MACROS = ['kcal', 'p', 'c', 'f'];
  // Gesättigte Fettsäuren, Ballaststoffe und Zucker sind freiwillig: null heißt unbekannt, nicht 0.
  const EXTRA = ['sat', 'fib', 'sug'], single = u => u === 'Stück' || u === 'Portion';
  const portion = (food, amount) => Object.fromEntries([...MACROS, ...EXTRA].map(k => [k, food[k] == null ? null : Math.round(food[k] * amount / (single(food.unit) ? 1 : 100) * 10) / 10]));
  // Ergänzt fehlende Angaben älterer Einträge, wenn sie unverändert von einem Grundnahrungsmittel stammen. Der gespeicherte Eintrag bleibt, wie er ist.
  const fill = e => {
    const o = Object.fromEntries(EXTRA.map(k => [k, e[k] ?? null])); if (EXTRA.every(k => o[k] != null)) return o;
    const p = e.amount && [...BASE, OLD].filter(x => x.id === e.food && x.unit === e.unit).map(b => portion(b, e.amount)).find(q => MACROS.every(k => Math.abs(q[k] - e[k]) < .11));
    return p ? Object.fromEntries(EXTRA.map(k => [k, o[k] ?? p[k]])) : o;
  };
  // Einheiten zum Eintragen und ihre Größe in g oder ml; gespeichert wird immer auch die Menge in der Grundeinheit. Ohne hinterlegte Dichte zählt 1 ml als 1 g.
  const VIA = ['g', 'kg', 'ml', 'L', 'Portion'], unitsOf = f => single(f.unit) ? [f.unit] : VIA, sizeOf = (f, u) => single(f.unit) ? 1 : u === 'Portion' ? f.portion : (u === 'kg' || u === 'L' ? 1000 : 1) / (f.dens && (u === 'g' || u === 'kg') ? f.dens : 1);
  const inBase = (f, cnt, u) => Math.round(cnt * sizeOf(f, u) * 1000) / 1000;
  // Rezept als Lebensmittel mit Nährwerten je Portion; fehlt eine freiwillige Angabe bei einer Zutat, bleibt sie unbekannt.
  // Fehlt einer Zutat eine Angabe, zählt sie als 0; nur wenn keine Zutat eine hat, bleibt der Wert unbekannt
  const recipeFood = r => { const l = r.items.map(i => ({ ...i, ...fill(i) })); return { id: r.id, name: r.name, ...Object.fromEntries([...MACROS, ...EXTRA].map(k => [k, l.every(i => i[k] == null) ? null : Math.round(l.reduce((a, i) => a + (i[k] ?? 0), 0) / r.portions * 10) / 10])), unit: 'Portion', portion: 1 }; };
  // Summen über die Einträge: gesättigt, ungesättigt (übriges Fett), Fett ohne Angabe, Ballaststoffe und Zahl der Einträge ohne Ballaststoffangabe
  const extras = list => list.reduce((a, e) => { const x = fill(e); if (x.sat == null) a.rest += e.f; else { a.sat += x.sat; a.uns += Math.max(0, e.f - x.sat); } if (x.fib == null) a.miss += e.kcal > 0 ? 1 : 0; else a.fib += x.fib; return a; }, { sat: 0, uns: 0, rest: 0, fib: 0, miss: 0 });
  const FIBER = 30; // g am Tag, Richtwert der DGE für Erwachsene: mindestens 30 g
  // Dosis aus Eingabe, bis 1.000.000. Dreiergruppen nach einem Punkt sind Tausender, bei I.E. auch nach einem Komma (iPhone-Tastatur); null bei ungültiger Eingabe.
  const dose = (v, unit) => {
    let s = String(v ?? '').replace(/\s/g, ''); if ((unit === 'I.E.' ? /^\d{1,3}([.,]\d{3})+$/ : /^\d{1,3}(\.\d{3})+(,\d{1,3})?$/).test(s)) s = s.replace(unit === 'I.E.' ? /[.,]/g : /\./g, '');
    const n = /^\d{1,7}([.,]\d{1,3})?$/.test(s) ? Number(s.replace(',', '.')) : 0; return n > 0 && n <= 1e6 ? n : null;
  };
  const DOSES = ['g', 'mg', 'µg', 'I.E.'];
  const SUPPS = [['kreatin', 'Kreatin', 'g'], ['magnesium', 'Magnesium', 'mg'], ['vitamin-d', 'Vitamin D', 'I.E.']].map(([id, name, unit]) => ({ id, name, on: true, own: false, dose: null, unit, week: false }));
  // Wöchentliche Supplements gelten von Montag bis Sonntag als genommen, sobald sie an einem Tag abgehakt sind.
  const monday = d => shift(d, -((new Date(d + 'T12:00').getDay() + 6) % 7));
  const inTurn = (x, d, t) => t.id === x.id && (x.week ? monday(t.d) === monday(d) : t.d === d);
  const isTaken = (s, x, d) => s.taken.some(t => inTurn(x, d, t));
  const toggle = (s, x, d) => isTaken(s, x, d) ? s.taken.filter(t => !inTurn(x, d, t)) : [...s.taken, { d, id: x.id }];
  const suppList = s => s.supps || SUPPS;
  const total = list => Object.fromEntries(MACROS.map(k => [k, Math.round(list.reduce((a, x) => a + x[k], 0) * 10) / 10]));
  const shift = (d, n) => { const [y, m, t] = d.split('-').map(Number); return day(new Date(y, m - 1, t + n, 12).getTime()); };

  const isPhoto = v => typeof v === 'string' && v.length < 4e5 && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(v);
  const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && shift(v, 0) === v;
  const age = (b, today = day()) => today.slice(0, 4) - b.slice(0, 4) - (today.slice(5) < b.slice(5) ? 1 : 0);

  // Prüft die Angaben zum Profil und nennt je Feld den Fehler.
  const check = (o, today = day()) => {
    const e = {}, a = isDate(o.bday) ? age(o.bday, today) : null;
    if (!o.name.trim()) e.name = 'Wie soll die App dich nennen?';
    if (a == null || a < 10 || a > 110) e.bday = 'Bitte prüfe deinen Geburtstag.';
    if (!(num(o.height) >= 100 && num(o.height) <= 250)) e.height = 'Bitte gib deine Größe zwischen 100 und 250 cm ein.';
    if (!['m', 'w'].includes(o.sex)) e.sex = 'Bitte wähle etwas aus.';
    if ('kg' in o && !(num(o.kg) >= 20 && num(o.kg) <= 400)) e.kg = 'Bitte gib dein Gewicht zwischen 20 und 400 kg ein.';
    return e;
  };

  // Nächstes Workout: das in der Liste folgende nach dem zuletzt trainierten.
  const next = (workouts, sessions) => {
    const w = workouts.filter(x => x.items.length), l = [...sessions].sort((a, b) => b.start - a.start).find(s => w.some(x => x.id === s.wid));
    return w.length ? w[l ? (w.findIndex(x => x.id === l.wid) + 1) % w.length : 0] : null;
  };

  // act, aim, kcal, p, c, f: Tagesziele bis Version 1.5.0. Werden nicht mehr angezeigt, bleiben aber erhalten.
  const PROFILE = { name: '', photo: '', height: null, bday: null, sex: '', act: 1.6, aim: '', kcal: null, p: null, c: null, f: null };
  const REMIND = [7, 14, 30, 90]; // Tage bis zur Erinnerung ans Backup
  // Kreise der Übersicht als Anteil, ab 1 voll; Supplements und Skincare nur, wenn es an dem Tag welche gibt
  const rings = (s, d) => {
    const k = kcalDay(s, d), goal = Math.round(k.macros?.p || 0), l = suppList(s).filter(x => x.on), sk = skinDay(s, d), n = s.skinOn ? sk.am.n + sk.pm.n : 0;
    return { move: last7(s, d) / MOVE, food: goal ? Math.round(k.ate.p) / goal : 0, ...(l.length ? { pill: l.filter(x => isTaken(s, x, d)).length / l.length } : {}), ...(n ? { drop: (sk.am.done + sk.pm.done) / n } : {}), goal };
  };
  const allFull = (s, d) => { const { goal, ...r } = rings(s, d); return Object.values(r).every(x => x >= 1); };
  // Streak: full sammelt abgeschlossene Tage mit vollen Kreisen. Einmal geschaffte Tage bleiben, auch wenn sich Ziele oder Routinen später ändern;
  // Nachträge zählen noch. Geprüft wird ab gestern rückwärts bis zum ersten Tag mit Lücke; d ist heute und zählt erst morgen.
  const settle = (s, d) => { const f = new Set(s.full); for (let q = shift(d, -1); f.has(q) || allFull(s, q); q = shift(q, -1)) f.add(q); return f.size === s.full.length ? s.full : [...f].sort(); };
  const streak = (s, d) => { let n = 0; while (s.full.includes(shift(d, -1 - n))) n++; return n; };
  const empty = () => ({ app: 'trainings-app', v: 1, exercises: [], workouts: [], sessions: [], active: null, body: [], phases: [], targets: [], burn: [], fiber: [], supps: null, taken: [], cardio: [], rest: [], skin: [], skinDone: [], water: [], waterGoals: [], full: [], places: [], foods: [], favs: [], recipes: [], log: [], profile: { ...PROFILE }, backup: null, remind: 14, skinOn: true, share: null });

  // Ernährungsphasen: Jeder Eintrag gilt ab seinem Datum bis zum nächsten. 'none' beendet eine Phase ohne neues Ziel.
  const AIMS = ['cut', 'maintain', 'bulk', 'none'];
  const tidy = a => [...a].sort((x, y) => x.d.localeCompare(y.d)).filter((x, i, l) => x.aim !== (i ? l[i - 1].aim : 'none'));
  // Trägt ein Ziel ab d ein. Läuft dort schon dasselbe Ziel, wird dessen Beginn auf d verschoben.
  const setPhase = (phases, d, aim) => {
    const cur = phases.filter(x => x.d <= d).pop();
    return tidy([...phases.filter(x => x.d !== d && !(x === cur && x.aim === aim)), { d, aim }]);
  };
  // Makros in g zu einem Kalorienziel K. Gespeichert werden nur Protein und Fett; die Kohlenhydrate sind immer der Rest, so stimmt die Summe stets.
  const split = (K, p, f) => { p = Math.min(p, K / 4); f = Math.min(f, (K - 4 * p) / 9); return { p, c: Math.max(0, (K - 4 * p - 9 * f) / 4), f }; };
  // Startwert: 2 g Protein je kg Körpergewicht (höchstens 35 % der kcal, ohne Gewicht 25 %) und rund 30 % der kcal aus Fett.
  const startSplit = (K, kg) => {
    const p = kg ? Math.min(Math.round(kg * 2 / 5) * 5, Math.floor(K * .35 / 4)) : Math.round(K * .25 / 20) * 5; let f = Math.round(K * .3 / 9);
    while (K % 1 === 0 && (K - 9 * f) % 4) f--;
    return split(K, p, f);
  };
  // Setzt einen Makronährstoff fest. Protein und Fett gleichen über die Kohlenhydrate aus, Kohlenhydrate über das Fett, und erst wenn das nicht reicht, über den dritten.
  const setMacro = (K, m, k, g) => k === 'p' ? split(K, g, m.f) : k === 'f' ? split(K, Math.min(m.p, (K - 9 * g) / 4), g) : (K - 4 * m.p - 4 * g >= 0 ? { p: m.p, c: g, f: (K - 4 * m.p - 4 * g) / 9 } : { p: (K - 4 * g) / 4, c: g, f: 0 });
  // Kalorienziel: gilt ab seinem Datum bis zum nächsten Eintrag, 0 bedeutet kein Ziel. Ohne Eintrag gilt ein Ziel aus Version 1.5.0 oder älter.
  const kcalDay = (s, d) => {
    const t = s.targets.filter(x => x.d <= d).pop() || { d, kcal: s.profile.kcal || 0, p: s.profile.p, f: s.profile.f }, goal = t.kcal;
    const burned = s.burn.find(x => x.d === d)?.kcal || 0, list = s.log.filter(x => x.d === d), ate = total(list), eaten = ate.kcal, own = (s.fiber || []).filter(x => x.d <= d).pop()?.g ?? null;
    const body = [...s.body].sort((x, y) => x.d.localeCompare(y.d)), kg = (body.filter(x => x.d <= t.d).pop() || body[0])?.kg, st = goal ? startSplit(goal, kg) : null;
    return { goal, burned, eaten, ate, more: extras(list), fiber: own ?? FIBER, macros: goal ? split(goal, t.p ?? st.p, t.f ?? st.f) : null, left: goal ? goal + burned - eaten : null, part: goal ? Math.min(1, eaten / (goal + burned)) : 0 };
  };
  // Durchschnittlich gegessene Kalorien vor dem Tag d: die 7 Tage davor oder (week) die Tage dieser Woche ab Montag. Tage ohne Eintrag zählen nicht mit
  const eatenAvg = (s, d, week) => {
    const from = week ? monday(d) : shift(d, -7), list = []; for (let q = shift(d, -1); q >= from; q = shift(q, -1)) { const l = s.log.filter(x => x.d === q); list.push({ d: q, kcal: l.length ? total(l).kcal : null }); }
    const on = list.filter(x => x.kcal != null); return { list, n: on.length, avg: on.length ? on.reduce((a, x) => a + x.kcal, 0) / on.length : null };
  };
  // Getrunkenes Wasser eines Tages; ein Ziel gilt ab seinem Tag, bis ein neues eingetragen wird
  const WATER = 2500, waterDay = (s, d) => ({ ml: s.water.find(x => x.d === d)?.ml || 0, goal: s.waterGoals.filter(x => x.d <= d).pop()?.ml || WATER });
  // Fertige Trainings der letzten 7 Tage bis einschließlich d; ab MOVE ist das Bewegungsziel erreicht
  const MOVE = 3, last7 = (s, d) => { const from = shift(d, -6); return s.sessions.filter(x => { const q = day(x.start); return q >= from && q <= d; }).length; };
  const setDay = (a, d, o) => [...a.filter(x => x.d !== d), { d, ...o }].sort((x, y) => x.d.localeCompare(y.d));
  // Zusammenfassung eines beendeten Trainings. Volumen = Gewicht mal Wiederholungen, ohne Übungen auf Zeit (timed).
  // Energie grob geschätzt: MET mal Körpergewicht mal Stunden, Ruheumsatz enthalten; 5 MET für Krafttraining mit Kniebeugen und Kreuzheben (2024 Adult Compendium of Physical Activities, Code 02052).
  // Ohne Körpergewicht oder ab 4 Stunden (vermutlich vergessen zu beenden) keine Angabe.
  const MET = 5, summary = (x, kg, timed = () => false) => {
    const h = x.end ? (x.end - x.start) / 36e5 : 0, kcal = kg && h > 0 && h < 4 ? Math.round(MET * kg * h) : 0;
    return { sets: x.items.reduce((a, i) => a + work(i).length, 0), volume: Math.round(x.items.filter(i => !timed(i)).flatMap(done).reduce((a, q) => a + q.w * q.r, 0)), kcal: kcal || null };
  };
  // Rekorde: je Übung und Satz, ob er einen Pokal bekommt. Verglichen wird mit allen früheren Trainings; beim ersten Mal zählt nichts, Aufwärm- und Dropsätze nie.
  // Immer: höheres Gewicht. Mit Gewicht auch höheres Satzvolumen (Gewicht × Wiederholungen), ohne Gewicht mehr Wiederholungen, auf Zeit mehr Sekunden bei gleichem Gewicht.
  // Failure-Sätze mit Gewicht zusätzlich nur bei höherem Satzvolumen, auf Zeit Gewicht × Sekunden.
  // Je Übung und Training gewinnt für jede dieser Arten nur der beste Satz; ist einer in mehreren der beste, bleibt es ein Pokal.
  const cups = (sessions, x, timed = () => false) => {
    const past = sessions.filter(s => s.id !== x.id && s.start < x.start).flatMap(s => s.items), top = (l, f) => Math.max(0, ...l.map(f)), win = new Set(), vol = q => q.w * q.r;
    for (const ex of new Set(x.items.map(i => i.ex))) {
      const own = x.items.filter(i => i.ex === ex), time = own.some(timed), real = l => l.flatMap(work).filter(q => q.kind !== 'drop' && q.r > 0), base = real(past.filter(i => i.ex === ex)); if (!base.length) continue;
      const kg = top(base, q => q.w), most = top(base, vol), more = q => vol(q) > most + 1e-9, now = real(own).filter(q => q.kind !== 'fail' || !q.w || more(q));
      const best = (l, ...by) => { const b = l.reduce((a, q) => { if (!a) return q; const f = by.find(g => Math.abs(g(q) - g(a)) > 1e-9); return f && f(q) > f(a) ? q : a; }, null); if (b) win.add(b); };
      const longer = q => { const same = base.filter(o => o.w === q.w); return same.length > 0 && q.r > top(same, o => o.r); };
      best(now.filter(q => q.w > kg + 1e-9), q => q.w, q => q.r);
      if (time) best(now.filter(longer), q => q.r, q => q.w); else { best(now.filter(q => q.w > 0 && more(q)), vol, q => q.w); best(now.filter(q => !q.w && longer(q)), q => q.r); }
    }
    return x.items.map(i => i.sets.map(q => win.has(q)));
  };
  // Zahl der Rekordsätze, also der Pokale
  const records = (sessions, x, timed) => cups(sessions, x, timed).flat().filter(Boolean).length;
  // Skincare: Ein Schritt gilt ab from und bis vor to. Ändert sich der Plan, endet der alte Schritt heute und ein neuer beginnt, damit vergangene Tage stimmen.
  const SKIN = ['Reinigung', 'Peeling', 'Toner', 'Serum', 'Wirkstoff', 'Augenpflege', 'Feuchtigkeitspflege', 'Sonnenschutz', 'Maske', 'Sonstiges'];
  const skinDue = (s, d, t) => s.skin.filter(x => x[t] && x.from <= d && (!x.to || d < x.to) && x.days.includes((new Date(d + 'T12:00').getDay() + 6) % 7));
  const skinHas = (s, d, id, t) => s.skinDone.some(o => o.d === d && o.id === id && o.t === t);
  const skinPaused = (s, d, id, t) => s.skinDone.some(o => o.d === d && o.id === id && o.t === t && o.p);
  // Reihenfolge beim Antippen: offen, erledigt, Pause (p), wieder offen. Eine Pause gilt für Woche und Kreis als erledigt.
  const skinToggle = (s, d, id, t) => { const me = o => o.d === d && o.id === id && o.t === t; return !skinHas(s, d, id, t) ? [...s.skinDone, { d, id, t }] : skinPaused(s, d, id, t) ? s.skinDone.filter(o => !me(o)) : s.skinDone.map(o => me(o) ? { d, id, t, p: true } : o); };
  // Kalenderwoche nach ISO 8601: die Woche gehört zu dem Jahr, in dem ihr Donnerstag liegt
  const isoWeek = d => { const th = shift(monday(d), 3); return Math.floor(Math.round((new Date(th + 'T12:00') - new Date(th.slice(0, 4) + '-01-01T12:00')) / 864e5) / 7) + 1; };
  const skinDay = (s, d) => Object.fromEntries(['am', 'pm'].map(t => { const l = skinDue(s, d, t); return [t, { n: l.length, done: l.filter(x => skinHas(s, d, x.id, t)).length }]; }));
  const skinSave = (s, x, id, today, from) => {
    const old = s.skin.find(o => o.id === x.id);
    if (!old) return { skin: [...s.skin, { ...x, id, from, to: null }], skinDone: s.skinDone };
    const start = x.from ?? old.from;
    const same = old.am === x.am && old.pm === x.pm && String(old.days) === String(x.days);
    if (same || old.from >= today || start >= today) return { skin: s.skin.map(o => o === old ? { ...x, from: start, to: null } : o), skinDone: s.skinDone };
    return { skin: s.skin.flatMap(o => o === old ? [{ ...old, from: start, to: today }, { ...x, id, from: today, to: null }] : [o]), skinDone: s.skinDone.map(o => o.id === x.id && o.d >= today ? { ...o, id } : o) };
  };
  const skinDrop = (s, id, today) => {
    const past = s.skin.some(o => o.id === id && o.from < today);
    return { skin: past ? s.skin.map(o => o.id === id ? { ...o, to: today } : o) : s.skin.filter(o => o.id !== id), skinDone: s.skinDone.filter(o => o.id !== id || (past && o.d < today)) };
  };
  // Bewegung eines Tages: beendete Trainings oder ein eingetragener Ruhetag (zählt nur ohne Training). Früher eingetragene Cardio-Minuten bleiben gespeichert, werden aber nicht mehr angezeigt.
  const moved = (s, d) => { const count = s.sessions.filter(x => day(x.start) === d).length, trained = count > 0, rest = !trained && s.rest.some(x => x.d === d); return { d, count, trained, rest, ok: trained || rest }; };
  // Montag bis Sonntag der Woche, in der at liegt; d ist heute. Vergangene Tage ohne Eintrag gelten ab dem ersten Tag mit Daten als Ruhetag.
  const week = (s, d, at = d) => { const first = [...s.sessions.map(x => day(x.start)), ...[...s.cardio, ...s.rest, ...s.log, ...s.taken].map(x => x.d)].sort()[0]; return Array.from({ length: 7 }, (_, i) => { const m = moved(s, shift(monday(at), i)); return { ...m, rest: m.rest || (!m.ok && m.d < d && first != null && m.d >= first) }; }); };
  // Zerlegt den Zeitraum in Abschnitte; end ist der erste Tag, der nicht mehr dazugehört.
  const spans = (phases, from, to) => {
    const stop = shift(to, 1), l = [{ d: '0000-01-01', aim: 'none' }, ...phases];
    return l.map((p, i) => ({ aim: p.aim, from: p.d > from ? p.d : from, end: l[i + 1] && l[i + 1].d < stop ? l[i + 1].d : stop })).filter(s => s.from < s.end);
  };
  // Veränderung innerhalb eines Abschnitts, vom ersten bis zum letzten Eintrag; Tempo erst ab zwei Wochen.
  const trend = (body, s) => {
    const b = body.filter(x => x.d >= s.from && x.d < s.end).sort((x, y) => x.d.localeCompare(y.d)); if (b.length < 2) return null;
    const diff = b[b.length - 1].kg - b[0].kg, days = Math.round((Date.parse(b[b.length - 1].d) - Date.parse(b[0].d)) / 864e5);
    return { diff, week: days >= 14 ? diff / days * 7 : null };
  };

  // Gemerkte Orte sind eine eigene Liste; nur Stände ohne diese Liste (vor 3.9.0) übernehmen die Orte ihrer Trainings
  const placesOf = s => [...new Set([...s.sessions, s.active].map(x => x?.place).filter(Boolean))];

  // Freunde: eigene Schlüssel und Verbindungen. Beschädigtes schaltet nur diese Funktion ab, der übrige Stand bleibt lesbar.
  const share = o => {
    const id = v => typeof v === 'string' && /^[0-9A-HJKMNP-TV-Z]{12}$/.test(v), b = (v, k) => typeof v === 'string' && v.length === k && /^[\w-]+$/.test(v), t = (v, k = 60) => typeof v === 'string' ? v.slice(0, k) : '', z = v => Number.isFinite(v) && v > 0 ? v : 0, l = v => Array.isArray(v) ? v : [];
    if (!o || !id(o.id) || !b(o.pub, 87) || !b(o.tok, 43) || !['d', 'x', 'y'].every(k => b(o.key?.[k], 43))) return null;
    const ok = q => q && id(q.id) && b(q.pub, 87);
    return { id: o.id, pub: o.pub, key: { d: o.key.d, x: o.key.x, y: o.key.y }, tok: o.tok, by: id(o.by) ? o.by : '', n: z(o.n), friends: l(o.friends).filter(ok).map(q => ({ id: q.id, pub: q.pub, name: t(q.name), st: q.st === 'ok' ? 'ok' : 'asked', like: t(q.like), likes: [...new Set([...l(q.likes).map(v => t(v)), t(q.like)])].filter(Boolean).slice(-2000), seen: z(q.seen) })), asks: l(o.asks).filter(ok).map(q => ({ id: q.id, pub: q.pub, name: t(q.name), n: z(q.n) })), out: l(o.out).filter(ok).map(q => ({ id: q.id, pub: q.pub, t: q.t === 'bye' ? 'bye' : 'ask' })), del: l(o.del).filter(id) };
  };

  // Prüft fremde oder gespeicherte Daten und übernimmt nur bekannte Felder.
  const clean = x => {
    if (!x || x.app !== 'trainings-app' || x.v !== 1) throw new Error('Das ist keine Datei dieser App.');
    const bad = what => { throw new Error(`Die Datei ist beschädigt (${what}).`); };
    const arr = (a, w) => a === undefined ? [] : Array.isArray(a) ? a : bad(w);
    const str = (v, w) => typeof v === 'string' && v.trim() && v.length <= 200 ? v.trim() : bad(w);
    const n = (v, w) => typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : bad(w);
    const int = (v, w) => Number.isInteger(v) && v > 0 && v < 1000 ? v : bad(w);
    const opt = (v, w) => v == null ? null : n(v, w);
    const date = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : bad('Datum');
    const days = (a, w) => arr(a, w).map(o => ({ d: date(o.d), kcal: n(o.kcal, w) })).sort((p, q) => p.d.localeCompare(q.d));
    const UNITS = ['g', 'ml', 'Stück', 'Portion'], pr = x.profile && typeof x.profile === 'object' ? x.profile : {};
    const mac = o => Object.fromEntries(MACROS.map(k => [k, n(o[k], 'Nährwerte')]));
    const via = o => VIA.includes(o.via) && typeof o.cnt === 'number' && Number.isFinite(o.cnt) && o.cnt > 0 ? { via: o.via, cnt: o.cnt } : {}; // Angabe wie eingetippt, etwa 2 Portionen
    const ext = o => Object.fromEntries(EXTRA.map(k => [k, opt(o[k], 'Nährwerte')]));
    const session = s => ({
      id: str(s.id, 'Training'), wid: str(s.wid, 'Training'), name: str(s.name, 'Training'), start: n(s.start, 'Zeit'), end: opt(s.end, 'Zeit'), place: typeof s.place === 'string' ? s.place.trim().slice(0, 60) : '',
      items: arr(s.items, 'Training').map(i => ({
        ex: str(i.ex, 'Übung'), name: str(i.name, 'Übung'), sets_: int(i.plan?.sets, 'Plan'), lo: int(i.plan?.lo, 'Plan'), hi: int(i.plan?.hi, 'Plan'), weight: opt(i.plan?.weight, 'Plan'),
        sets: arr(i.sets, 'Sätze').map(t => ({ w: opt(t.w, 'Gewicht'), r: opt(t.r, 'Wiederholungen'), done: t.done === true && t.w != null && t.r != null, ...(KINDS.includes(t.kind) ? { kind: t.kind } : {}) }))
      })).map(({ sets_, lo, hi, weight, ...i }) => ({ ...i, plan: { sets: sets_, lo, hi, weight } }))
    });
    const out = {
      app: 'trainings-app', v: 1,
      exercises: arr(x.exercises, 'Übungen').map(e => ({ id: str(e.id, 'Übung'), name: str(e.name, 'Übung'), group: GROUPS.includes(e.group) ? e.group : 'Sonstiges', step: n(e.step, 'Schritt') || 2.5, unit: e.unit === 'Sek.' ? 'Sek.' : 'Wdh.', ...(typeof e.art === 'string' && e.art.trim() ? { art: e.art.trim().slice(0, 40) } : {}), ...(e.gone === true ? { gone: true } : {}) })),
      workouts: arr(x.workouts, 'Workouts').map(w => ({ id: str(w.id, 'Workout'), name: str(w.name, 'Workout'), items: arr(w.items, 'Workout').map(i => ({ ex: str(i.ex, 'Übung'), sets: int(i.sets, 'Sätze'), lo: int(i.lo, 'Bereich'), hi: int(i.hi, 'Bereich'), weight: opt(i.weight, 'Gewicht'), ...(Number.isInteger(i.warm) && i.warm >= 0 && i.warm <= 20 ? { warm: i.warm } : {}) })) })),
      sessions: arr(x.sessions, 'Trainings').map(session),
      active: x.active ? session(x.active) : null,
      foods: arr(x.foods, 'Lebensmittel').map(o => ({ id: str(o.id, 'Lebensmittel'), name: str(o.name, 'Lebensmittel'), ...mac(o), ...ext(o), unit: UNITS.includes(o.unit) ? o.unit : 'g', portion: n(o.portion, 'Portion') || 100, ...((o.unit === 'ml' ? 'g' : 'ml') === o.pu && (o.unit === 'g' || o.unit === 'ml') ? { pu: o.pu } : {}), brand: typeof o.brand === 'string' ? o.brand.slice(0, 80) : '', code: /^\d{8,14}$/.test(o.code) ? o.code : '', src: o.src === 'off' || o.src === 'bls' ? o.src : '' })),
      favs: arr(x.favs, 'Favoriten').map(o => str(o, 'Favoriten')),
      recipes: arr(x.recipes, 'Rezepte').map(o => ({ id: str(o.id, 'Rezepte'), name: str(o.name, 'Rezepte'), portions: n(o.portions, 'Rezepte') || 1, items: arr(o.items, 'Rezepte').map(i => ({ food: i.food == null ? null : str(i.food, 'Rezepte'), name: str(i.name, 'Rezepte'), amount: n(i.amount, 'Rezepte'), unit: UNITS.includes(i.unit) ? i.unit : 'g', ...via(i), ...mac(i), ...ext(i) })) })),
      log: arr(x.log, 'Ernährung').map(o => ({ id: str(o.id, 'Ernährung'), d: date(o.d), meal: [0, 1, 2, 3].includes(o.meal) ? o.meal : 3, food: o.food == null ? null : str(o.food, 'Ernährung'), name: str(o.name, 'Ernährung'), amount: opt(o.amount, 'Menge'), unit: UNITS.includes(o.unit) ? o.unit : 'g', ...via(o), ...mac(o), ...ext(o) })),
      profile: { name: typeof pr.name === 'string' ? pr.name.slice(0, 60) : '', photo: isPhoto(pr.photo) ? pr.photo : '', height: opt(pr.height, 'Größe'), bday: isDate(pr.bday) ? pr.bday : null, sex: ['m', 'w', 'd'].includes(pr.sex) ? pr.sex : '', act: [1.4, 1.6, 1.8].includes(pr.act) ? pr.act : 1.6, aim: ['hold', 'gain', 'lose'].includes(pr.aim) ? pr.aim : '', kcal: opt(pr.kcal, 'Ziel'), p: opt(pr.p, 'Ziel'), c: opt(pr.c, 'Ziel'), f: opt(pr.f, 'Ziel') },
      body: arr(x.body, 'Körpergewicht').map(b => ({ d: date(b.d), kg: n(b.kg, 'Körpergewicht') })),
      phases: tidy(arr(x.phases, 'Ernährungsziel').map(o => ({ d: date(o.d), aim: AIMS.includes(o.aim) ? o.aim : bad('Ernährungsziel') }))),
      targets: days(x.targets, 'Kalorienziel').map(t => { const o = x.targets.find(y => y.d === t.d); return { ...t, p: opt(o.p, 'Kalorienziel'), f: opt(o.f, 'Kalorienziel') }; }), burn: days(x.burn, 'Verbrauch'),
      fiber: arr(x.fiber, 'Ballaststoffe').map(o => ({ d: date(o.d), g: opt(o.g, 'Ballaststoffe') })).sort((p, q) => p.d.localeCompare(q.d)),
      supps: x.supps == null ? null : arr(x.supps, 'Supplements').map(o => ({ id: str(o.id, 'Supplements'), name: str(o.name, 'Supplements'), on: o.on !== false, own: o.own === true, dose: opt(o.dose, 'Supplements'), unit: DOSES.includes(o.unit) ? o.unit : SUPPS.find(q => q.id === o.id)?.unit || 'mg', week: o.week === true })),
      taken: arr(x.taken, 'Supplements').map(o => ({ d: date(o.d), id: str(o.id, 'Supplements') })),
      cardio: arr(x.cardio, 'Cardio').map(o => ({ d: date(o.d), min: n(o.min, 'Cardio') })).filter(o => o.min > 0).sort((p, q) => p.d.localeCompare(q.d)),
      rest: [...new Set(arr(x.rest, 'Ruhetage').map(o => date(o.d)))].sort().map(d => ({ d })),
      water: arr(x.water, 'Wasser').map(o => ({ d: date(o.d), ml: n(o.ml, 'Wasser') })).sort((p, q) => p.d.localeCompare(q.d)),
      full: [...new Set(arr(x.full, 'Streak').map(d => date(d)))].sort(),
      places: arr(x.places, 'Orte').map(o => typeof o === 'string' ? o.trim().slice(0, 60) : bad('Orte')),
      waterGoals: arr(x.waterGoals, 'Wasser').map(o => ({ d: date(o.d), ml: n(o.ml, 'Wasser') })).sort((p, q) => p.d.localeCompare(q.d)),
      skin: arr(x.skin, 'Skincare').map(o => ({ id: str(o.id, 'Skincare'), step: SKIN.includes(o.step) ? o.step : 'Sonstiges', name: typeof o.name === 'string' ? o.name.trim().slice(0, 60) : '', ...(typeof o.brand === 'string' && o.brand.trim() ? { brand: o.brand.trim().slice(0, 60) } : {}), am: o.am === true, pm: o.pm === true, days: [0, 1, 2, 3, 4, 5, 6].filter(n => arr(o.days, 'Skincare').includes(n)), from: date(o.from), to: o.to == null ? null : date(o.to) })),
      skinDone: arr(x.skinDone, 'Skincare').map(o => ({ d: date(o.d), id: str(o.id, 'Skincare'), t: o.t === 'pm' ? 'pm' : 'am', ...(o.p === true ? { p: true } : {}) })),
      backup: opt(x.backup, 'Backup'), remind: REMIND.includes(x.remind) ? x.remind : 14, skinOn: x.skinOn !== false, share: share(x.share)
    };
    out.places = x.places === undefined ? placesOf(out) : [...new Set(out.places.filter(Boolean))]; return out;
  };

  // Führt zwei Stände zusammen; bei gleicher Kennung gewinnt die geladene Datei.
  const merge = (a, b) => {
    const by = (x, y, k) => [...new Map([...x, ...y].map(o => [o[k], o])).values()];
    return { ...a, share: a.share || b.share || null, exercises: by(a.exercises, b.exercises, 'id'), workouts: by(a.workouts, b.workouts, 'id'), sessions: by(a.sessions, b.sessions, 'id'), body: by(a.body, b.body, 'd'), phases: tidy(by(a.phases, b.phases, 'd')), targets: by(a.targets, b.targets, 'd').sort((p, q) => p.d.localeCompare(q.d)), burn: by(a.burn, b.burn, 'd'), fiber: by(a.fiber, b.fiber, 'd').sort((p, q) => p.d.localeCompare(q.d)), supps: a.supps && b.supps ? by(a.supps, b.supps, 'id') : b.supps || a.supps, taken: [...new Map([...a.taken, ...b.taken].map(o => [o.d + ' ' + o.id, o])).values()], cardio: by(a.cardio, b.cardio, 'd').sort((p, q) => p.d.localeCompare(q.d)), rest: by(a.rest, b.rest, 'd').sort((p, q) => p.d.localeCompare(q.d)), water: by(a.water, b.water, 'd').sort((p, q) => p.d.localeCompare(q.d)), full: [...new Set([...a.full, ...b.full])].sort(), places: [...new Set([...a.places, ...b.places])], waterGoals: by(a.waterGoals, b.waterGoals, 'd').sort((p, q) => p.d.localeCompare(q.d)), skin: by(a.skin, b.skin, 'id'), skinDone: [...new Map([...a.skinDone, ...b.skinDone].map(o => [[o.d, o.id, o.t].join(' '), o])).values()], foods: by(a.foods, b.foods, 'id'), favs: [...new Set([...a.favs, ...b.favs])], recipes: by(a.recipes, b.recipes, 'id'), log: by(a.log, b.log, 'id'), profile: Object.fromEntries(Object.entries(a.profile).map(([k, v]) => [k, v === null || v === '' ? b.profile[k] : v])), active: a.active || b.active };
  };

  return { rings, allFull, settle, streak, GROUPS, groupName, REMIND, LIB, ARTS, EXOLD, full, exName, BASE, MACROS, EXTRA, SUPPS, DOSES, recipeFood, VIA, unitsOf, sizeOf, inBase, dose, monday, isTaken, toggle, suppList, fill, extras, FIBER, portion, total, shift, age, isPhoto, check, next, num, fmt, day, e1rm, done, work, main, plain, isoWeek, skinPaused, waterDay, last7, MOVE, labels, before, warmup, warmSets, last, advice, series, tidy, setPhase, split, startSplit, setMacro, kcalDay, eatenAvg, setDay, summary, cups, records, SKIN, skinDue, skinHas, skinToggle, skinDay, skinSave, skinDrop, moved, week, spans, trend, empty, clean, merge };
})();
