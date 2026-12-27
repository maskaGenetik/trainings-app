'use strict';
// Reine Rechen- und Prüffunktionen, ohne Zugriff auf die Oberfläche.
const L = (() => {
  const GROUPS = ['Brust', 'Rücken', 'Schultern', 'Arme', 'Beine und Po', 'Rumpf', 'Sonstiges'];
  const lib = {
    'Brust': ['Bankdrücken', 'Schrägbankdrücken', 'Kurzhantel-Bankdrücken', 'Brustpresse (Maschine)', 'Butterfly (Maschine)', 'Fliegende am Kabel', 'Dips', 'Liegestütze'],
    'Rücken': ['Langhantelrudern', 'Langhantelrudern (Untergriff)', 'T-Bar-Rudern', 'Rudern am Kabel', 'Rudern (Maschine)', 'Latzug', 'Klimmzüge', 'Kreuzheben', 'Rückenstrecker'],
    'Schultern': ['Schulterdrücken (Maschine)', 'Schulterdrücken (Langhantel)', 'Schulterdrücken (Kurzhantel)', 'Seitheben', 'Reverse Butterfly (Maschine)', 'Face Pulls'],
    'Arme': ['Bizepscurls (Langhantel)', 'Bizepscurls (Kurzhantel)', 'Hammercurls', 'Trizepsdrücken am Kabel', 'Trizepsdrücken über Kopf'],
    'Beine und Po': ['Kniebeuge', 'Frontkniebeuge', 'Beinpresse', 'RDL (Langhantel)', 'Hip Thrust (Langhantel)', 'Bulgarian Split Squats', 'Ausfallschritte', 'Leg Extensions', 'Leg Curls', 'Abduktion (vorgelehnt)', 'Abduktion (zurückgelehnt)', 'Adduktion', 'Wadenheben'],
    'Rumpf': ['Plank', 'Crunches am Kabel', 'Beinheben hängend', 'Pallof Press']
  };
  const slug = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const LIB = Object.entries(lib).flatMap(([group, names]) => names.map(name => ({ id: slug(name), name, group, step: 2.5, unit: name === 'Plank' ? 'Sek.' : 'Wdh.' })));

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

  // Letztes Training dieser Übung: zuerst im selben Workout, sonst nur ersatzweise in einem anderen.
  const last = (sessions, ex, wid, before = Infinity) => {
    const hit = sessions.filter(s => s.start < before).sort((a, b) => b.start - a.start)
      .flatMap(s => s.items.filter(i => i.ex === ex && done(i).length).map(item => ({ s, item })));
    const same = hit.find(h => h.s.wid === wid);
    return same ? { ...same, same: true } : hit[0] ? { ...hit[0], same: false } : null;
  };

  // Doppelte Progression: erst Wiederholungen bis zum oberen Ende, dann mehr Gewicht.
  const advice = (plan, ex, prev) => {
    const u = ex.unit;
    if (!prev || (!prev.same && plan.weight != null))
      return { kind: 'start', weight: plan.weight, reps: Array(plan.sets).fill(plan.lo), text: `Erstes Mal in diesem Workout. Ziel: ${plan.sets} × ${plan.lo} bis ${plan.hi} ${u}` };
    const d = done(prev.item), w = Math.max(...d.map(s => s.w)), top = d.filter(s => s.w === w);
    if (!prev.same)
      return { kind: 'start', weight: w, reps: Array(plan.sets).fill(plan.lo), text: 'Gewicht aus einem anderen Workout übernommen, bitte prüfen' };
    if (top.length >= plan.sets && top.every(s => s.r >= plan.hi)) {
      if (!w) return { kind: 'up', weight: 0, reps: top.map(s => s.r), text: `Alle Sätze mit ${plan.hi} ${u} geschafft. Jetzt schwerer machen, zum Beispiel mit Zusatzgewicht` };
      return { kind: 'up', weight: w + ex.step, reps: Array(plan.sets).fill(plan.lo), text: `Alle Sätze mit ${plan.hi} ${u} geschafft. Heute ${fmt(w + ex.step)} kg, wieder ab ${plan.lo} ${u}` };
    }
    return { kind: 'hold', weight: w, reps: Array.from({ length: plan.sets }, (_, i) => top[i]?.r ?? top[top.length - 1].r), text: `${w ? fmt(w) + ' kg halten' : 'Weiter so'}. Erhöhen, sobald alle ${plan.sets} Sätze ${plan.hi} ${u} haben` };
  };

  // Verlauf einer Übung: je Training bester Satz.
  const series = (sessions, ex) => [...sessions].sort((a, b) => a.start - b.start).flatMap(s => {
    const d = s.items.filter(i => i.ex === ex).flatMap(done);
    if (!d.length) return [];
    const e = Math.max(...d.map(x => e1rm(x.w, x.r) || 0));
    return [{ t: s.start, w: Math.max(...d.map(x => x.w)), e: e || null, r: Math.max(...d.map(x => x.r)) }];
  });

  const empty = () => ({ app: 'trainings-app', v: 1, exercises: [], workouts: [], sessions: [], active: null, body: [], backup: null });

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
    const session = s => ({
      id: str(s.id, 'Training'), wid: str(s.wid, 'Training'), name: str(s.name, 'Training'), start: n(s.start, 'Zeit'), end: opt(s.end, 'Zeit'),
      items: arr(s.items, 'Training').map(i => ({
        ex: str(i.ex, 'Übung'), name: str(i.name, 'Übung'), sets_: int(i.plan?.sets, 'Plan'), lo: int(i.plan?.lo, 'Plan'), hi: int(i.plan?.hi, 'Plan'), weight: opt(i.plan?.weight, 'Plan'),
        sets: arr(i.sets, 'Sätze').map(t => ({ w: opt(t.w, 'Gewicht'), r: opt(t.r, 'Wiederholungen'), done: t.done === true && t.w != null && t.r != null }))
      })).map(({ sets_, lo, hi, weight, ...i }) => ({ ...i, plan: { sets: sets_, lo, hi, weight } }))
    });
    return {
      app: 'trainings-app', v: 1,
      exercises: arr(x.exercises, 'Übungen').map(e => ({ id: str(e.id, 'Übung'), name: str(e.name, 'Übung'), group: GROUPS.includes(e.group) ? e.group : 'Sonstiges', step: n(e.step, 'Schritt') || 2.5, unit: e.unit === 'Sek.' ? 'Sek.' : 'Wdh.' })),
      workouts: arr(x.workouts, 'Workouts').map(w => ({ id: str(w.id, 'Workout'), name: str(w.name, 'Workout'), items: arr(w.items, 'Workout').map(i => ({ ex: str(i.ex, 'Übung'), sets: int(i.sets, 'Sätze'), lo: int(i.lo, 'Bereich'), hi: int(i.hi, 'Bereich'), weight: opt(i.weight, 'Gewicht') })) })),
      sessions: arr(x.sessions, 'Trainings').map(session),
      active: x.active ? session(x.active) : null,
      body: arr(x.body, 'Körpergewicht').map(b => ({ d: date(b.d), kg: n(b.kg, 'Körpergewicht') })),
      backup: opt(x.backup, 'Sicherung')
    };
  };

  // Führt zwei Stände zusammen; bei gleicher Kennung gewinnt die geladene Datei.
  const merge = (a, b) => {
    const by = (x, y, k) => [...new Map([...x, ...y].map(o => [o[k], o])).values()];
    return { ...a, exercises: by(a.exercises, b.exercises, 'id'), workouts: by(a.workouts, b.workouts, 'id'), sessions: by(a.sessions, b.sessions, 'id'), body: by(a.body, b.body, 'd'), active: a.active || b.active };
  };

  return { GROUPS, LIB, num, fmt, day, e1rm, done, last, advice, series, empty, clean, merge };
})();
