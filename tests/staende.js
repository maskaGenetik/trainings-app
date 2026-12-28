'use strict';
// Speicherstände früherer Versionen mit Beispieldaten. Alte Einträge nie ändern, nur neue ergänzen.
const STAENDE = (() => {
  const plan = { sets: 3, lo: 5, hi: 8, weight: 40 }, set = (w, r) => ({ w, r, done: true });
  const basis = {
    app: 'trainings-app', v: 1, exercises: [{ id: 'eigen-1', name: 'Eigene Übung', group: 'Arme', step: 1.25, unit: 'Wdh.' }],
    workouts: [{ id: 'w1', name: 'Oberkörper', items: [{ ex: 'latzug', ...plan }, { ex: 'eigen-1', ...plan, weight: null }] }],
    sessions: [{ id: 's1', wid: 'w1', name: 'Oberkörper', start: 1766000000000, end: 1766005000000, items: [{ ex: 'latzug', name: 'Latzug', plan, sets: [set(40, 8), set(40, 7)] }] }],
    active: { id: 's2', wid: 'w1', name: 'Oberkörper', start: 1766400000000, end: null, items: [{ ex: 'latzug', name: 'Latzug', plan, sets: [set(42.5, 5), { w: 42.5, r: null, done: false }] }] },
    body: [{ d: '2025-12-01', kg: 90 }, { d: '2025-12-20', kg: 89.4 }], backup: 1766000000000
  };
  const essen = {
    foods: [{ id: 'f-1', name: 'Eintopf', kcal: 60, p: 3, c: 8, f: 1.5, unit: 'g', portion: 300 }],
    log: [{ id: 'l1', d: '2025-12-20', meal: 1, food: 'f-1', name: 'Eintopf', amount: 300, unit: 'g', kcal: 180, p: 9, c: 24, f: 4.5 }, { id: 'l2', d: '2025-12-20', meal: 3, food: null, name: 'Schnelleintrag', amount: null, unit: 'g', kcal: 250, p: 0, c: 0, f: 0 }]
  };
  const profil = { name: 'Alex', height: 190.5, bday: '1990-06-15', sex: 'm', act: 1.8, aim: 'gain', kcal: 3000, p: 160, c: 380, f: 95 };
  return {
    '1.0.0': basis,
    '1.1.0': { ...basis, ...essen, profile: { name: 'Alex', height: 190.5, birth: 1990, sex: 'm', act: 1.8, aim: 'gain', kcal: 3000, p: 160, c: 380, f: 95 } },
    '1.2.0': { ...basis, ...essen, profile: profil },
    '1.3.0 und 1.4.0': { ...basis, ...essen, profile: { ...profil, photo: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==' } },
    '1.4.0 mit früherer Auswahl divers': { ...basis, ...essen, profile: { ...profil, sex: 'd', photo: '' } },
    '1.8.0': { ...basis, ...essen, phases: [{ d: '2025-10-01', aim: 'bulk' }, { d: '2025-12-10', aim: 'cut' }], profile: profil },
    '2.1.0': { ...basis, ...essen, phases: [{ d: '2025-10-01', aim: 'bulk' }], targets: [{ d: '2025-10-01', kcal: 3100 }, { d: '2025-12-10', kcal: 0 }], burn: [{ d: '2025-12-20', kcal: 420 }], profile: profil },
    '2.3.0': { ...basis, ...essen, phases: [{ d: '2025-10-01', aim: 'bulk' }], targets: [{ d: '2025-10-01', kcal: 3100, p: 180, f: 88.5 }, { d: '2025-12-10', kcal: 0, p: null, f: null }], burn: [{ d: '2025-12-20', kcal: 420 }], profile: profil },
    '2.10.0': { ...basis, foods: [{ ...essen.foods[0], sat: 0.5, fib: 2.2 }], log: [{ ...essen.log[0], sat: 1.5, fib: 6.6 }, { ...essen.log[1], sat: null, fib: null }], phases: [{ d: '2025-10-01', aim: 'bulk' }], targets: [{ d: '2025-10-01', kcal: 3100, p: 180, f: 88.5 }], burn: [{ d: '2025-12-20', kcal: 420 }], fiber: [{ d: '2025-10-01', g: 40 }, { d: '2025-12-10', g: null }], supps: [{ id: 'kreatin', name: 'Kreatin', on: true, own: false }, { id: 'magnesium', name: 'Magnesium', on: false, own: false }, { id: 's-1', name: 'Eigenes', on: true, own: true }], taken: [{ d: '2025-12-20', id: 'kreatin' }, { d: '2025-12-20', id: 's-1' }], profile: profil },
    '2.12.0': { ...basis, ...essen, phases: [{ d: '2025-10-01', aim: 'bulk' }], targets: [{ d: '2025-10-01', kcal: 3100, p: 180, f: 88.5 }], burn: [], fiber: [{ d: '2025-10-01', g: 35 }], supps: [{ id: 'kreatin', name: 'Kreatin', on: true, own: false, dose: 5, unit: 'g', week: false }, { id: 's-1', name: 'Eigenes', on: true, own: true, dose: 1000, unit: 'I.E.', week: true }], taken: [{ d: '2025-12-20', id: 'kreatin' }, { d: '2025-12-20', id: 's-1' }], profile: profil },
    '2.15.0': { ...basis, foods: [{ ...essen.foods[0], sat: 0.5, fib: 2.2, sug: 1, brand: 'Marke', code: '4006381333931', src: '' }], favs: ['f-1', 'b-apfel'], recipes: [{ id: 'r-1', name: 'Auflauf', portions: 2, items: [{ food: 'f-1', name: 'Eintopf', amount: 300, unit: 'g', kcal: 180, p: 9, c: 24, f: 4.5, sat: 1.5, fib: 6.6, sug: 3 }] }], log: [{ id: 'l1', d: '2025-12-20', meal: 1, food: 'r-1', name: 'Auflauf', amount: 1.5, unit: 'Portion', kcal: 135, p: 6.8, c: 18, f: 3.4, sat: 1.1, fib: 5, sug: 2.3 }], phases: [], targets: [], burn: [], fiber: [], supps: null, taken: [], profile: profil },
    '2.16.0': { ...basis, ...essen, log: [{ id: 'l1', d: '2025-12-20', meal: 1, food: 'f-1', name: 'Eintopf', amount: 500, unit: 'g', via: 'kg', cnt: 0.5, kcal: 300, p: 15, c: 40, f: 7.5, sat: null, fib: null, sug: null }], recipes: [{ id: 'r-1', name: 'Auflauf', portions: 2, items: [{ food: 'f-1', name: 'Eintopf', amount: 200, unit: 'g', via: 'Portion', cnt: 2, kcal: 120, p: 6, c: 16, f: 3, sat: null, fib: null, sug: null }] }], phases: [], targets: [], burn: [], fiber: [], supps: null, taken: [], profile: profil },
    '2.19.0': { ...basis, ...essen, cardio: [{ d: '2025-12-19', min: 25 }, { d: '2025-12-20', min: 45 }], phases: [], targets: [], burn: [], fiber: [], supps: null, taken: [], profile: profil },
    '2.20.0': { ...basis, ...essen, cardio: [{ d: '2025-12-19', min: 25 }], rest: [{ d: '2025-12-20' }], phases: [], targets: [], burn: [], fiber: [], supps: null, taken: [], profile: profil },
    '2.22.0': { ...basis, ...essen, sessions: basis.sessions.map(s => ({ ...s, place: 'Studio Nord' })), phases: [], targets: [], burn: [], fiber: [], supps: null, taken: [], profile: profil },
    '2.24.0': { ...basis, remind: 30, ...essen, sessions: basis.sessions.map(s => ({ ...s, place: 'Studio Nord' })), phases: [], targets: [], burn: [], fiber: [], supps: null, taken: [], profile: profil },
    '2.27.0': { ...basis, remind: 30, skin: [{ id: 'h-1', step: 'Serum', name: 'Muster', am: true, pm: false, days: [0, 2, 4], from: '2025-12-01', to: '2025-12-20' }, { id: 'h-2', step: 'Reinigung', name: '', am: true, pm: true, days: [0, 1, 2, 3, 4, 5, 6], from: '2025-12-20', to: null }], skinDone: [{ d: '2025-12-19', id: 'h-1', t: 'am' }, { d: '2025-12-20', id: 'h-2', t: 'pm' }], ...essen, sessions: basis.sessions.map(s => ({ ...s, place: 'Studio Nord' })), phases: [], targets: [], burn: [], fiber: [], supps: null, taken: [], profile: profil },
    '2.30.0': { ...basis, skinOn: false, remind: 30, skin: [{ id: 'h-1', step: 'Serum', name: 'Muster', am: true, pm: false, days: [0, 2, 4], from: '2025-12-01', to: '2025-12-20' }, { id: 'h-2', step: 'Reinigung', name: '', am: true, pm: true, days: [0, 1, 2, 3, 4, 5, 6], from: '2025-12-20', to: null }], skinDone: [{ d: '2025-12-19', id: 'h-1', t: 'am' }, { d: '2025-12-20', id: 'h-2', t: 'pm' }], ...essen, sessions: basis.sessions.map(s => ({ ...s, place: 'Studio Nord' })), phases: [], targets: [], burn: [], fiber: [], supps: null, taken: [], profile: profil },
    '2.33.0': { ...basis, skinOn: false, remind: 30, skin: [{ id: 'h-1', step: 'Serum', name: 'Muster', am: true, pm: false, days: [0, 2, 4], from: '2025-12-01', to: '2025-12-20' }, { id: 'h-2', step: 'Reinigung', name: '', am: true, pm: true, days: [0, 1, 2, 3, 4, 5, 6], from: '2025-12-20', to: null }], skinDone: [{ d: '2025-12-19', id: 'h-1', t: 'am' }, { d: '2025-12-20', id: 'h-2', t: 'pm' }], ...essen, sessions: basis.sessions.map(s => ({ ...s, place: 'Studio Nord', items: s.items.map(i => ({ ...i, sets: ['warm', 'fail', 'drop'].map(kind => ({ ...set(40, 8), kind })) })) })), phases: [], targets: [], burn: [], fiber: [], supps: null, taken: [], profile: profil }
  };
})();
