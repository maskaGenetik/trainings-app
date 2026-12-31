'use strict';
// Prüft jede Ansicht auf vielen Bildschirmgrößen: nichts ragt heraus, nichts ist abgeschnitten, Tasten sind groß genug.
(async () => {
  const out = document.getElementById('out'), log = [];
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) { out.textContent = 'Läuft nur lokal.'; return; }
  const now = Date.now(), D = 864e5, ids = ['schulterdruecken-kurzhantel', 'langhantelrudern-untergriff', 'reverse-butterfly-maschine'];
  const plan = { sets: 3, lo: 8, hi: 12, weight: 112.5 }, data = L.empty();
  data.workouts = [{ id: 'a', name: 'Oberkörper mit Schwerpunkt Schulterstabilisation', items: [...ids, ...L.LIB.slice(0, 6).map(e => e.id)].map(ex => ({ ex, ...plan })) }, { id: 'b', name: 'Unterkörper', items: [{ ex: 'kniebeuge', ...plan }] }];
  data.sessions = [9, 5, 0].map((n, k) => ({ id: 's' + k, wid: 'b', name: 'Unterkörper', start: now - n * D, end: now - n * D + 5e6, place: ['Donaudampfschifffahrtsgesellschaft Sportzentrum', 'Studio', 'Zuhause'][k], items: ['kniebeuge', ...ids].map(ex => ({ ex, name: ex, plan, sets: [0, 1, 2].map(() => ({ w: 112.5 + k * 2.5, r: 12, done: true })) })) }));
  data.body = [40, 20, 1].map((n, k) => ({ d: L.day(now - n * D), kg: 101.25 + k }));
  data.phases = [{ d: L.day(now - 35 * D), aim: 'bulk' }, { d: L.day(now - 21 * D), aim: 'maintain' }, { d: L.day(now - 10 * D), aim: 'cut' }];
  data.targets = [{ d: L.day(now - 9 * D), kcal: 3250 }]; data.burn = [{ d: L.day(), kcal: 1420 }];
  data.supps = [...L.SUPPS, { id: 's-1', name: 'Magnesiumbisglycinat mit Vitaminkomplexzusatz', on: true, own: true, dose: 100000, unit: 'I.E.', week: true }]; data.taken = [{ d: L.day(), id: 's-1' }]; data.fiber = [{ d: L.day(), g: 145 }];
  data.log = L.BASE.slice(0, 5).map((b, k) => ({ id: 'l' + k, d: L.day(), meal: k % 4, food: b.id, name: b.name + ' Donaudampfschifffahrtsgesellschaft', amount: 1250, unit: b.unit, ...L.portion(b, 1250) }));
  data.water = [{ d: L.day(), ml: 12750 }]; data.waterGoals = [{ d: L.day(), ml: 9750 }];
  data.cardio = [0, 1, 2].map(k => ({ d: L.shift(L.day(), -k), min: 145 }));
  data.skin = L.SKIN.map((step, k) => ({ id: 'h' + k, step, name: k % 3 ? '' : 'Donaudampfschifffahrtsgesellschaft Creme', am: k % 2 === 0, pm: true, days: k % 4 ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4, 5], from: L.shift(L.day(), -20), to: null })); data.skinDone = [0, 1, 2].flatMap(n => data.skin.slice(n).map(x => ({ d: L.shift(L.day(), -n), id: x.id, t: 'pm' })));
  data.recipes = [{ id: 'r-1', name: 'Kartoffelauflauf mit Donaudampfschifffahrtsgesellschaft', portions: 2.5, items: data.log.slice(0, 3).map(({ id, d, meal, ...i }) => i) }]; data.favs = ['r-1'];
  Object.assign(data.profile, { name: 'Maximiliane-Alexandra', bday: '1990-12-30', height: 191.5, sex: 'w', aim: 'hold', kcal: 3250, p: 165, c: 420, f: 95 });
  const views = { Übersicht: [], 'Workout teilen': ['[data-a=shareW]', '#dlg img'], Vorwoche: ['[data-a=week]'], Skincare: ['#tabs [data-id=skin]'], 'Skincare bearbeiten': ['#tabs [data-id=skin]', '[data-a=skinEdit]'], 'Skincare neu': ['#tabs [data-id=skin]', '[data-a=skinEdit]', '[data-a=skinNew]'], 'Skincare Schritt': ['#tabs [data-id=skin]', '[data-a=skinEdit]', '[data-a=skinForm]'], 'Workout ansehen': ['#feed h3 button'], 'Leeres Workout': ['#tabs [data-id=train]', '[data-a=startFree]'], 'Übungen verwalten': ['#tabs [data-id=train]', '[data-a=exs]'], 'Übung neu': ['#tabs [data-id=train]', '[data-a=exs]', '[data-a=newEx]'], Quellen: ['#tabs [data-id=prof]', '[data-a=settings]', '[data-a=sources]'], Ernährung: ['#tabs [data-id=food]'], 'Wasser aufgeklappt': ['#tabs [data-id=food]', '[data-a=meal][data-n="4"]'], Wasser: ['#tabs [data-id=food]', '[data-a=meal][data-n="4"]', '[data-a=water]'], Supplements: ['#tabs [data-id=food]', '[data-a=supps]'], 'Supplement bearbeiten': ['#tabs [data-id=food]', '[data-a=supps]', '[data-a=suppEdit][data-id=s-1]'], Gewichtseinträge: ['#tabs [data-id=food]', '[data-a=weights]'], 'Gewicht ändern': ['#tabs [data-id=food]', '[data-a=weights]', '.went'], 'Gewicht eintragen': ['#tabs [data-id=food]', '[data-a=weigh]'], Zeitraum: ['#tabs [data-id=food]', '[data-a=range]'], 'Tag wählen': ['#tabs [data-id=food]', '[data-a=pickDay]'], Verbrannt: ['#tabs [data-id=food]', '[data-a=setBurn]'], 'Ziele bearbeiten': ['#tabs [data-id=food]', '[data-a=goals]'], Lebensmittel: ['#tabs [data-id=food]', '[data-a=addFood]'], 'Alle Rezepte': ['#tabs [data-id=food]', '[data-a=addFood]', '[data-id=rez]', '[data-a=listAll]'], Rezepte: ['#tabs [data-id=food]', '[data-a=addFood]', '[data-id=rez]'], Rezept: ['#tabs [data-id=food]', '[data-a=addFood]', '[data-id=rez]', '[data-a=takeFood]', '[data-a=editRecipe]'], Scannen: ['#tabs [data-id=food]', '[data-a=addFood]', '[data-a=scan]'], 'Selbst hinzufügen': ['#tabs [data-id=food]', '[data-a=addFood]', '[data-a=newFood]'], Menge: ['#tabs [data-id=food]', '[data-a=addFood]', '[data-a=takeFood]'], Eintrag: ['#tabs [data-id=food]', '[data-a=meal]', '[data-a=entry]'], Aufgeklappt: ['#tabs [data-id=food]', '[data-a=meal]'], Training: ['#tabs [data-id=train]'], 'Vergangenes bearbeiten': ['#feed h3 button', '[data-a=past]'], Bearbeiten: ['#tabs [data-id=train]', '[data-a=editW]'], 'Routine aufgeklappt': ['#tabs [data-id=train]', '[data-a=fold]'], 'Übung wählen': ['#tabs [data-id=train]', '[data-a=editW]', '[data-a=pick]'], 'Eigene Übung': ['#tabs [data-id=train]', '[data-a=editW]', '[data-a=pick]', '[data-a=newEx]'], 'Training starten': ['#tabs [data-id=train]', '[data-a=start]'], Satzliste: ['#tabs [data-id=train]', '[data-a=start]', '#dlg [value=ja]', '.exs .tick'], Satzart: ['#tabs [data-id=train]', '[data-a=start]', '#dlg [value=ja]', '.sn'], 'Training läuft': ['#tabs [data-id=train]', '[data-a=start]', '#dlg [value=ja]', '.live ~ .exs .tick', '#tabs [data-id=train]'], 'Training speichern': ['#tabs [data-id=train]', '[data-a=start]', '#dlg [value=ja]', '.exs .tick', '[data-a=finish]'], Profil: ['#tabs [data-id=prof]'], 'Profil bearbeiten': ['#tabs [data-id=prof]', '[data-a=editProf]'], Einstellungen: ['#tabs [data-id=prof]', '[data-a=settings]'], 'Profil anlegen': [] };
  const sizes = [[320, 568], [344, 882], [360, 640], [375, 667], [393, 852], [412, 915], [440, 956], [844, 390], [768, 1024]].filter((_, i) => !location.hash || i % 2 === +location.hash.slice(1) - 1); // #1 und #2: je die Hälfte der Größen
  const wait = ms => new Promise(r => setTimeout(r, ms)); let n = 0;
  for (const [w, h] of sizes) for (const px of [16, 23]) {
    const f = document.createElement('iframe'); f.style.cssText = `width:${w}px;height:${h}px;border:0`; document.body.append(f);
    for (let [name, steps] of Object.entries(views)) {
      localStorage.setItem('trainings-app:v1', JSON.stringify(name === 'Profil anlegen' ? { ...data, profile: {} } : data)); await new Promise(r => { f.onload = r; f.src = '../index.html?' + n; }); for (let i = 0; i < 80 && !f.contentDocument.querySelector('#v h1'); i++) await wait(10);
      const d = f.contentDocument, W = f.contentWindow; d.documentElement.style.fontSize = px + 'px';
      if (name === 'Profil anlegen') steps = ['[data-a=saveProf]'];
      for (const s of steps) { for (let i = 0; i < 80 && !d.querySelector(s); i++) await wait(5); d.querySelector(s).click(); await wait(5); }
      const dn = d.querySelector('.dayname'); if (dn && steps.length === 1) dn.textContent = 'Donnerstag, 24. September';
      await wait(25); n++;
      const bad = new Set(), at = `${w}×${h} Schrift ${px} ${name}: `, cw = d.documentElement.clientWidth;
      if (d.documentElement.scrollWidth > cw) bad.add('Seite zu breit');
      if (dn && dn.getClientRects().length && (() => { const g = d.createRange(); g.selectNodeContents(dn); return new Set([...g.getClientRects()].map(q => Math.round(q.top))).size > 1 || dn.scrollWidth > dn.clientWidth + 1; })()) bad.add('Datum bricht um');
      d.querySelectorAll('#splash *').forEach(e => { const r = e.getBoundingClientRect(); if (r.top < 0 || r.bottom > h) bad.add('Ladebildschirm zu hoch'); });
      d.querySelectorAll('main *, nav *, #splash *, dialog[open] *').forEach(e => {
        if (e.closest('svg') && e.tagName !== 'svg' || e.matches('.vh')) return;
        const r = e.getBoundingClientRect(); if (!r.width) return; const t = `${e.tagName.toLowerCase()} „${(e.textContent || e.id).trim().slice(0, 24)}“`;
        const row = e.closest('.exos'); if (row ? row === e && (r.right > cw + 1 || r.left < -1) : r.right > cw + 1 || r.left < -1) bad.add('ragt heraus: ' + t);
        if (!['SELECT', 'INPUT', 'I'].includes(e.tagName) && !e.classList.contains('tdn') && !e.classList.contains('exos') && e.scrollWidth > e.clientWidth + 1 && W.getComputedStyle(e).display !== 'inline') bad.add('abgeschnitten: ' + t);
        if (e.tagName === 'INPUT' && !['date', 'text'].includes(e.type === 'text' && !e.inputMode ? 'text' : e.type === 'date' ? 'date' : '') && e.scrollWidth > e.clientWidth + 1) bad.add('Zahl passt nicht: ' + e.id);
        if (e.matches('button,input,select') && (r.height < 43.5 || r.width < (e.closest('.days7,.wd') ? 40 : 43.5))) bad.add(`zu klein (${Math.round(r.width)}×${Math.round(r.height)}): ` + t);
      });
      bad.forEach(b => log.push(at + b));
    }
    f.remove();
  }
  localStorage.clear();
  out.textContent = [...log.slice(0, 40), log.length ? `${log.length} PROBLEME in ${n} Ansichten` : `ALLES PASST (${n} Ansichten)`].join('\n');
  if (location.search === '?melden') fetch('/ergebnis', { method: 'POST', body: out.textContent });
})();
