'use strict';
const KEY = 'trainings-app:v1', VERSION = '2.25.1';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
$('#ver').textContent = `Version ${VERSION}`;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const { fmt, num } = L;
const dstr = (t, o = { day: '2-digit', month: '2-digit', year: 'numeric' }) => new Date(t).toLocaleDateString('de-DE', o);
const noon = d => new Date(d + 'T12:00').getTime();

let S = L.empty(), broken = false;
try { const raw = localStorage.getItem(KEY); if (raw) S = L.clean(JSON.parse(raw)); }
catch (e) { broken = true; }
// Zweite Kopie in der Datenbank des Browsers, falls der erste Speicher geleert wird.
const copy = {
  open: () => new Promise((ok, no) => { const r = indexedDB.open('trainings-app', 1); r.onupgradeneeded = () => r.result.createObjectStore('stand'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }),
  async write(raw) { try { const db = await copy.open(); db.transaction('stand', 'readwrite').objectStore('stand').put(raw, 'aktuell'); db.close(); } catch (e) { /* erster Speicher bleibt maßgeblich */ } },
  async read() { try { const db = await copy.open(); return await new Promise(ok => { const r = db.transaction('stand').objectStore('stand').get('aktuell'); r.onsuccess = () => { ok(r.result); db.close(); }; r.onerror = () => { ok(null); db.close(); }; }); } catch (e) { return null; } }
};
// Entwürfe: angefangenes Workout und Profilformular überstehen das Schließen der App.
const drafts = {
  get(k) { try { return JSON.parse(localStorage.getItem(`${KEY}:${k}`)); } catch (e) { return null; } },
  set(k, v) { try { v ? localStorage.setItem(`${KEY}:${k}`, JSON.stringify(v)) : localStorage.removeItem(`${KEY}:${k}`); } catch (e) { /* nur Komfort */ } },
  workout() { const o = drafts.get('workout'); try { const w = L.clean({ ...L.empty(), workouts: [{ ...o.w, name: o.w.name.trim() || 'Ohne Namen' }] }).workouts[0]; w.name = o.w.name; return { w, isNew: !S.workouts.some(x => x.id === w.id) }; } catch (e) { return null; } }
};
function keep() {
  if (broken) return;
  if (V.w && dirty()) drafts.set('workout', { w: V.w });
  if (V.view === 'setup' && draft) drafts.set('profil', draft);
}
const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const installHint = () => installed() || !matchMedia('(pointer: coarse)').matches ? '' : `<section class="card warn"><h2>Installiere die App zuerst</h2><p>Im Browser können deine Daten verloren gehen, im privaten Modus sogar bei jedem Schließen.</p><p>${/iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 'Tippe in Safari auf „Teilen“ und dann auf <b>„Zum Home-Bildschirm“</b>.' : 'Öffne das Browsermenü und wähle <b>„App installieren“</b>.'} Öffne sie danach nur noch über das neue Symbol. Die installierte App hat einen eigenen Speicher und beginnt dort leer.</p></section>`;
let draft = null; // Eingaben im Profilformular, bis sie gespeichert sind
let V = { tab: 'over' }; // aktuelle Ansicht: Bereich und darin geöffnete Seite

function save() {
  if (broken) return toast('Nicht gespeichert: Der vorhandene Speicher ist nicht lesbar. Siehe „Profil“.');
  const raw = JSON.stringify(S); copy.write(raw);
  try { localStorage.setItem(KEY, raw); }
  catch (e) { toast('Speichern hat nicht geklappt. Bitte in den Einstellungen (Profil, dann Zahnrad) ein Backup erstellen.'); }
}
let tt;
// Kurze Meldung; mit back erscheint zusätzlich „Rückgängig“.
function toast(m, back) {
  const t = $('#toast'), off = () => { t.classList.remove('on', 'act'); t.querySelector('button')?.remove(); };
  t.textContent = m; t.classList.toggle('act', !!back); t.classList.add('on'); clearTimeout(tt); tt = setTimeout(off, back ? 7000 : 3500);
  if (back) { const b = document.createElement('button'); b.textContent = 'Rückgängig'; b.onclick = () => { off(); back(); }; t.append(b); }
}
function ask(title, text, options) { // options: [[Wert, Text, Klasse]]
  return new Promise(res => {
    const d = $('#dlg');
    d.innerHTML = `<h2>${esc(title)}</h2><p>${esc(text)}</p>` + [...options, ['', 'Abbrechen']].map(([v, t, c = '']) => `<button value="${v}" class="${c}">${esc(t)}</button>`).join('');
    d.onclick = e => { const b = e.target.closest('button'); if (b) d.close(b.value); };
    d.oncancel = () => { d.returnValue = ''; };
    d.onclose = () => res(d.returnValue);
    d.returnValue = ''; d.showModal();
  });
}
// Fragt einen einzelnen Wert ab. check liefert eine Fehlermeldung oder nichts; Abbrechen ergibt null.
function askValue({ title, text, label, attr, ok, check }) {
  return new Promise(res => {
    const d = $('#dlg');
    d.innerHTML = `<h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}<label for="dv">${esc(label)}</label><input id="dv" aria-describedby="dve" ${attr}><p class="err" id="dve"></p><button class="main" value="ja">${esc(ok)}</button><button value="">Abbrechen</button>`;
    let out = null; const i = $('#dv');
    const done = () => { const e = check(i.value.trim()); if (e) { $('#dve').textContent = e; i.setAttribute('aria-invalid', 'true'); i.focus(); } else { out = i.value.trim(); d.close(); } };
    d.onclick = e => { const b = e.target.closest('button'); if (b) b.value ? done() : d.close(); };
    d.onkeydown = e => { if (e.key === 'Enter' && e.target === i) { e.preventDefault(); done(); } };
    d.oncancel = null; d.onclose = () => { d.onkeydown = null; res(out); };
    d.showModal();
  });
}

const allEx = () => [...new Map([...L.LIB, ...S.exercises].map(e => [e.id, e])).values()];
const exOf = i => allEx().find(e => e.id === i.ex) || { id: i.ex, name: i.name || i.ex, group: 'Sonstiges', step: 2.5, unit: 'Wdh.' };
const ago = t => { const n = Math.round((noon(L.day()) - noon(L.day(t))) / 864e5); return n <= 0 ? 'heute' : n === 1 ? 'gestern' : `vor ${n} Tagen`; };
const backupDue = () => (S.sessions.length || S.log.length) && (!S.backup || Date.now() - S.backup > S.remind * 864e5);

const seg = on => `<div class="seg"><button data-a="tab" data-id="train" aria-pressed="${on === 'train'}">Workouts</button><button data-a="fort" aria-pressed="${on === 'fort'}">Fortschritt</button></div>`;
const views = {
  train() {
    const w = S.workouts.map(o => {
      const l = S.sessions.filter(s => s.wid === o.id).sort((a, b) => b.start - a.start)[0];
      return `<section class="card"><h2>${esc(o.name)}</h2><p class="soft">${o.items.length} Übungen · ${l ? 'zuletzt ' + ago(l.start) : 'noch nicht trainiert'}</p><p class="soft">${o.items.map(i => esc(exOf(i).name)).join(', ')}</p>
      <div class="row"><button class="main grow" data-a="start" data-id="${esc(o.id)}" ${S.active || !o.items.length ? 'disabled' : ''}>Starten</button><button data-a="editW" data-id="${esc(o.id)}">Bearbeiten</button></div></section>`;
    }).join('');
    const u = drafts.workout();
    return `<h1>Training</h1>${seg('train')}
      ${S.active ? `<section class="card"><h2>${esc(S.active.name)} läuft</h2><p class="soft">Begonnen ${ago(S.active.start)} um ${new Date(S.active.start).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr</p><button class="main wide" data-a="resume">Weiter trainieren</button></section>` : '<button class="wide main" data-a="startFree">Starte leeres Workout</button>'}
      <h2 class="rout">Routinen</h2><button class="wide" data-a="newW">Neue Routine anlegen</button>
      ${u ? `<section class="card"><h2>Nicht gespeichert: ${esc(u.w.name || 'Neue Routine')}</h2><p class="soft">${u.w.items.length} Übungen im Entwurf</p><button class="main wide" data-a="openDraft">Weiter bearbeiten</button><button class="text" data-a="dropDraft">Entwurf verwerfen</button></section>` : ''}
      ${w || '<p class="soft">Noch keine Routinen</p>'}
      ${backupDue() ? '<p class="soft">Deine Daten liegen nur auf diesem Gerät. Leg im Profil wieder ein Backup an.</p>' : ''}`;
  },
  workout() {
    const w = V.w;
    return `<h1>${V.isNew ? 'Neue Routine' : 'Routine bearbeiten'}</h1>
      <label>Name<input id="wname" data-f="wname" maxlength="60" value="${esc(w.name)}" placeholder="z. B. Oberkörper"></label><h3>Übungen</h3>
      ${w.items.map((i, k) => `<section class="card"><div class="row top"><h2>${esc(exOf(i).name)}</h2><div class="row"><button class="icon" data-a="up" data-k="${k}" ${k ? '' : 'disabled'} aria-label="${esc(exOf(i).name)} nach oben">↑</button><button class="icon" data-a="down" data-k="${k}" ${k < w.items.length - 1 ? '' : 'disabled'} aria-label="${esc(exOf(i).name)} nach unten">↓</button></div></div>
        <div class="grid">${[['sets', 'Sätze'], ['lo', 'von ' + exOf(i).unit], ['hi', 'bis ' + exOf(i).unit], ['weight', 'Start kg']].map(([f, t]) => `<label>${t}<input id="i${k}${f}" inputmode="${f === 'weight' ? 'decimal' : 'numeric'}" data-f="plan" data-k="${k}" data-n="${f}" value="${fmt(i[f])}"></label>`).join('')}</div>
        <button class="text" data-a="rmItem" data-k="${k}">Übung entfernen</button></section>`).join('') || '<p class="soft">Noch keine Übung ausgewählt.</p>'}
      <button class="wide" data-a="pick">Übung hinzufügen</button><button class="wide main" data-a="saveW">Routine speichern</button><button class="wide" data-a="leaveW">Abbrechen</button>
      ${V.isNew ? '' : '<button class="text" data-a="delW">Routine löschen</button>'}`;
  },
  pick() {
    return `<h1>Übung auswählen</h1><label>Suchen<input id="q" data-f="q" value="${esc(V.q)}" autocomplete="off"></label><div id="hits">${hits()}</div>
      <h3>Nicht dabei?</h3><button class="wide" data-a="newEx">Eigene Übung anlegen</button><button class="wide" data-a="back">Zurück</button>`;
  },
  exercise() {
    const e = V.e;
    return `<h1>${V.isNewEx ? 'Eigene Übung' : 'Übung anpassen'}</h1>
      <label>Name<input id="ename" maxlength="60" value="${esc(e.name)}"></label><br>
      <label>Bereich<select id="egroup">${L.GROUPS.map(g => `<option ${g === e.group ? 'selected' : ''}>${g}</option>`).join('')}</select></label><br>
      <label>Gezählt wird in<select id="eunit"><option value="Wdh." ${e.unit === 'Wdh.' ? 'selected' : ''}>Wiederholungen</option><option value="Sek." ${e.unit === 'Sek.' ? 'selected' : ''}>Sekunden</option></select></label><br>
      <label>Kleinste Gewichtsstufe in kg<input id="estep" inputmode="decimal" value="${fmt(e.step)}"></label><br>
      <button class="wide main" data-a="saveEx">Speichern</button><button class="wide" data-a="back">Zurück</button>`;
  },
  session() {
    const s = V.past ? S.sessions.find(x => x.id === V.past) : S.active, live = !V.past;
    if (!s) { V = { tab: 'train' }; return views.train(); }
    return `<h1>${esc(s.name)}</h1>${placeBtn(s)}
      ${live ? '' : `<label>Datum<input type="date" id="sdate" data-f="sdate" value="${L.day(s.start)}" max="${L.day()}"></label><br>`}
      ${s.items.map((it, i) => {
        const ex = exOf(it), p = L.last(S.sessions.filter(x => x.id !== s.id), it.ex, s.wid, s.start), a = L.advice(it.plan, ex, p);
        return `<section class="card"><h2>${esc(ex.name)}</h2>
          ${p ? `<p class="soft">Zuletzt am ${dstr(p.s.start)}: ${L.done(p.item).map(x => `${fmt(x.w)} × ${fmt(x.r)}`).join(', ')}</p>` : ''}
          ${live ? `<p class="hint ${a.kind}">${esc(a.text)}</p>` : ''}
          <div class="set head"><span></span><span class="n">kg</span><span class="n">${ex.unit}</span><span></span></div>
          ${it.sets.map((t, j) => `<div class="set ${t.done ? 'done' : ''}" data-s="${i}-${j}"><span class="n">${j + 1}</span>
            <input id="w${i}-${j}" inputmode="decimal" data-f="set" data-n="w" data-i="${i}" data-j="${j}" value="${fmt(t.w)}" aria-label="${esc(ex.name)}, Satz ${j + 1}, Gewicht in kg">
            <input id="r${i}-${j}" inputmode="numeric" data-f="set" data-n="r" data-i="${i}" data-j="${j}" value="${fmt(t.r)}" placeholder="${fmt(a.reps[Math.min(j, a.reps.length - 1)])}" aria-label="${esc(ex.name)}, Satz ${j + 1}, ${ex.unit}">
            <button class="tick" data-a="tick" data-i="${i}" data-j="${j}" aria-pressed="${t.done}" aria-label="Satz ${j + 1} erledigt">✓</button></div>`).join('')}
          <div class="row"><button class="text" data-a="addSet" data-i="${i}">Satz hinzufügen</button>${it.sets.length > 1 ? `<button class="text" data-a="rmSet" data-i="${i}">Letzten Satz entfernen</button>` : ''}</div></section>`;
      }).join('')}
      ${live ? (s.items.length ? '<p class="soft">Lässt du die Wiederholungen leer, übernimmt der Haken die graue Zahl.</p><button class="wide" data-a="pickLive">Übung hinzufügen</button><button class="wide main" data-a="finish">Training beenden</button>' : '<button class="wide main" data-a="pickLive">Übung hinzufügen</button>') + '<button class="text" data-a="discard">Training verwerfen</button>'
      : '<button class="wide main" data-a="fort">Fertig</button><button class="text" data-a="delS">Training löschen</button>'}`;
  },
  fort() {
    const used = allEx().concat(S.sessions.flatMap(s => s.items.map(exOf))).filter((e, k, a) => a.findIndex(x => x.id === e.id) === k && L.series(S.sessions, e.id).length).sort((a, b) => a.name.localeCompare(b.name, 'de'));
    if (!used.length) return `<h1>Training</h1>${seg('fort')}` + '<p>Hier siehst du deinen Verlauf, sobald du das erste Training beendet hast.</p>';
    if (!used.some(e => e.id === V.ex)) V.ex = used[0].id;
    const ex = used.find(e => e.id === V.ex), d = L.series(S.sessions, ex.id), hasE = ex.unit === 'Wdh.' && d.some(p => p.e), m = hasE ? (V.m || 'e') : 'r';
    const pts = d.map(p => ({ t: p.t, v: p[m] })).filter(p => p.v != null), diff = pts[pts.length - 1].v - pts[0].v, unit = m === 'r' ? ex.unit : 'kg', n = V.n || 20;
    const list = [...S.sessions].sort((a, b) => b.start - a.start);
    V.chart = { pts, unit, label: ex.name };
    return `<h1>Training</h1>${seg('fort')}<label>Übung<select id="fex" data-f="fex">${used.map(e => `<option value="${esc(e.id)}" ${e.id === ex.id ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select></label>
      ${hasE ? `<div class="seg"><button data-a="metric" data-id="e" aria-pressed="${m === 'e'}">Geschätztes Maximum</button><button data-a="metric" data-id="w" aria-pressed="${m === 'w'}">Schwerster Satz</button></div>` : ''}
      <svg class="chart" id="chart" role="img"></svg>
      <div class="figs"><div class="soft"><b>${fmt(Math.round(Math.max(...pts.map(p => p.v)) * 10) / 10)}</b>Bestwert (${unit})</div><div class="soft"><b>${diff > 0 ? '+' : diff < 0 ? '−' : ''}${fmt(Math.round(Math.abs(diff) * 10) / 10)}</b>seit Beginn (${unit})</div><div class="soft"><b>${d.length}</b>Trainings</div></div>
      ${m === 'e' ? '<p class="soft">Geschätzt nach der Epley-Formel aus deinem besten Satz. Bei mehr als etwa 10 Wiederholungen wird das ungenau.</p>' : ''}
      <h3>Alle Trainings</h3><div class="list">${list.slice(0, n).map(s => `<button data-a="past" data-id="${esc(s.id)}">${dstr(s.start)} · ${esc(s.name)}<br><span class="soft">${s.items.reduce((a, i) => a + L.done(i).length, 0)} Sätze${s.end ? `, ${Math.max(1, Math.round((s.end - s.start) / 6e4))} Minuten` : ''}</span></button>`).join('')}</div>
      ${list.length > n ? '<button class="wide" data-a="moreS">Mehr anzeigen</button>' : ''}`;
  }
};
function hits() {
  const q = V.q.trim().toLowerCase(), taken = V.from === 'live' ? S.active.items.map(i => i.ex) : V.from === 'more' ? [] : V.w.items.map(i => i.ex);
  const f = allEx().filter(e => !taken.includes(e.id) && (e.name + ' ' + e.group).toLowerCase().includes(q));
  return L.GROUPS.map(g => { const x = f.filter(e => e.group === g); return x.length ? `<h3>${g}</h3><div class="list">${x.map(e => `<button data-a="take" data-id="${esc(e.id)}">${esc(e.name)}</button>`).join('')}</div>` : ''; }).join('') || '<p class="soft">Nichts gefunden.</p>';
}
function draw() {
  const c = $('#chart'); if (!c || !V.chart) return; if (V.chart.fine) return drawFine(c);
  const { pts, unit, label, from, to, spans } = V.chart, W = c.clientWidth, H = 220, l = 44, r = 16, t = spans ? 36 : 28, b = 28;
  const vs = pts.map(p => p.v), pad = Math.max((Math.max(...vs) - Math.min(...vs)) * .15, 1), lo = Math.max(0, Math.min(...vs) - pad), hi = Math.max(...vs) + pad, t0 = from ?? pts[0].t, t1 = to ?? pts[pts.length - 1].t;
  const X = t => t1 === t0 ? (l + W - r) / 2 : l + (t - t0) / (t1 - t0) * (W - l - r), x = p => X(p.t), y = v => H - b - (v - lo) / (hi - lo) * (H - t - b), e = pts[pts.length - 1], r1 = v => fmt(Math.round(v * 10) / 10);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + x(p).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(''), dots = pts.length > 60 ? [e] : pts, ds = { day: '2-digit', month: '2-digit', year: '2-digit' };
  // Je Ernährungsphase ein Farbfeld; die Kurve wird an den Grenzen eingefärbt.
  const zone = (spans || []).map((s, i, a) => ({ ...s, x0: i ? Math.max(l, X(s.t0)) : l, x1: i < a.length - 1 ? X(s.t1) : W - r }));
  c.setAttribute('viewBox', `0 0 ${W} ${H}`);
  c.setAttribute('aria-label', `${label}: von ${r1(pts[0].v)} auf ${r1(e.v)} ${unit}, ${pts.length} ${pts.length === 1 ? 'Eintrag' : 'Einträge'}`);
  c.innerHTML = zone.map((z, i) => `<clipPath id="z${i}"><rect x="${i ? z.x0 : 0}" y="0" width="${Math.max(0, (i < zone.length - 1 ? z.x1 : W) - (i ? z.x0 : 0))}" height="${H}"/></clipPath><rect class="zone ${z.aim}" x="${z.x0}" y="${t - 26}" width="${Math.max(0, z.x1 - z.x0)}" height="${H - t - b + 26}"/>${z.aim !== 'none' && z.x1 - z.x0 > z.name.length * 8 + 10 ? `<text x="${z.x0 + 5}" y="${t - 11}">${z.name}</text>` : ''}`).join('')
    + [lo, (lo + hi) / 2, hi].map(v => `<line class="g" x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${r1(v)}</text>`).join('')
    + (zone.length ? zone : [{ aim: '' }]).map((z, i) => `<g class="${z.aim}" ${zone.length ? `clip-path="url(#z${i})"` : ''}><path class="l" d="${line}"/>${dots.map(p => `<circle cx="${x(p)}" cy="${y(p.v)}" r="${p === e ? 5 : 3}"/>`).join('')}</g>`).join('')
    + `<line class="cross" id="cross" y1="${t}" y2="${H - b}" visibility="hidden"/>`
    + `<text class="now" x="${Math.max(l + 62, Math.min(x(e), W - r))}" y="${y(e.v) + (pts.length > 1 && pts[pts.length - 2].v > e.v ? 22 : -11)}" text-anchor="end">${r1(e.v)} ${unit}</text>`
    + (t1 !== t0 ? `<text x="${l}" y="${H - 6}">${dstr(t0, ds)}</text>` : '') + `<text x="${W - r}" y="${H - 6}" text-anchor="end">${dstr(t1, ds)}</text>`;
  V.chart.at = px => pts.reduce((m, p) => Math.abs(x(p) - px) < Math.abs(x(m) - px) ? p : m);
  V.chart.x = x;
}
// Tippen oder Ziehen im Diagramm zeigt den nächstgelegenen Wert.
const peek = e => {
  const c = e.target.closest?.('#chart'), out = $('#read'); if (V.chart?.fine) return peekFine(e, c); if (!c || !out || !V.chart?.at) return;
  const p = V.chart.at(e.clientX - c.getBoundingClientRect().left), z = V.chart.spans?.find(s => p.t >= s.t0 && p.t < s.t1), k = $('#cross'); k.setAttribute('x1', V.chart.x(p)); k.setAttribute('x2', V.chart.x(p)); k.setAttribute('visibility', 'visible');
  out.textContent = `${dstr(p.t)}: ${fmt(p.v)} ${V.chart.unit}${z && z.aim !== 'none' ? ', ' + z.name : ''}`;
};
document.addEventListener('pointerdown', peek); document.addEventListener('pointermove', peek);
function render(stay) {
  if (!broken && !ready()) V = { tab: 'prof', view: 'setup' };
  $('#tabs').hidden = V.view === 'setup';
  const y = scrollY; V.chart = null;
  $('#v').innerHTML = views[V.view || V.tab]();
  document.querySelectorAll('#tabs button').forEach(b => b.dataset.id === V.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  draw(); scrollTo(0, stay ? y : 0); keep();
}
const ready = () => { const p = S.profile; return !!(p.name && p.bday && p.height && p.sex); };
const go = v => { V = v; render(); };
const newItem = (e, weight = null) => ({ ex: e.id, sets: 3, lo: e.unit === 'Sek.' ? 30 : 5, hi: e.unit === 'Sek.' ? 60 : 8, weight });
function sessionItem(i, wid) {
  const ex = exOf(i), a = L.advice(i, ex, L.last(S.sessions, i.ex, wid));
  return { ex: i.ex, name: ex.name, plan: { sets: i.sets, lo: i.lo, hi: i.hi, weight: i.weight }, sets: Array.from({ length: i.sets }, () => ({ w: a.weight, r: null, done: false })) };
}
const cur = () => V.past ? S.sessions.find(x => x.id === V.past) : S.active;
function checkW() {
  const w = V.w; w.name = $('#wname').value.trim();
  if (!w.name) return 'Gib der Routine einen Namen.';
  if (!w.items.length) return 'Wähle mindestens eine Übung aus.';
  if ($('#v [aria-invalid=true]')) return 'Bitte prüfe die rot markierten Felder.';
  const x = w.items.find(i => i.lo > i.hi); if (x) return `${exOf(x).name}: „von“ darf nicht größer sein als „bis“.`;
}
async function deliver(text, name) {
  const f = new File([text], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return true;
}

const dirty = () => JSON.stringify(S.workouts.find(x => x.id === V.w.id) || { id: V.w.id, name: '', items: [] }) !== JSON.stringify(V.w);
function begin(wid, name, items) {
  if (S.active) return;
  S.active = { id: uid(), wid, name, start: Date.now(), end: null, place: [...S.sessions].sort((a, b) => b.start - a.start)[0]?.place || '', items: items.map(i => sessionItem(i, wid)) };
  save(); go({ tab: 'train', view: 'session' }); navigator.storage?.persist?.();
}
const confirmLeave = async () => await ask('Änderungen verwerfen?', 'Deine Änderungen an dieser Routine gehen verloren.', [['ja', 'Verwerfen', 'main']]) === 'ja' && (drafts.set('workout', null), true);

const actions = {
  async tab(d) { if (V.view === 'workout' && dirty() && !await confirmLeave()) return; go({ tab: d.id }); },
  fort: () => go({ tab: 'train', view: 'fort' }),
  start(d) { const w = S.workouts.find(x => x.id === d.id); begin(w.id, w.name, w.items); },
  // Leeres Workout: eigene Kennung je Training, damit Gewichte immer vom jüngsten Training der Übung kommen
  startFree: () => begin('frei-' + uid(), 'Freies Workout', []),
  openDraft() { const u = drafts.workout(); if (u) go({ tab: 'train', view: 'workout', ...u }); },
  async dropDraft() { if (await ask('Entwurf verwerfen?', 'Die nicht gespeicherte Routine wird gelöscht.', [['ja', 'Verwerfen', 'main']]) !== 'ja') return; drafts.set('workout', null); render(); },
  resume: () => go({ tab: 'train', view: 'session' }),
  newW: () => go({ tab: 'train', view: 'workout', isNew: true, w: { id: uid(), name: '', items: [] } }),
  editW: d => go({ tab: 'train', view: 'workout', w: structuredClone(S.workouts.find(x => x.id === d.id)) }),
  move(k, by) { const a = V.w.items;[a[k], a[k + by]] = [a[k + by], a[k]]; render(true); },
  up: d => actions.move(+d.k, -1), down: d => actions.move(+d.k, 1),
  rmItem(d) { V.w.items.splice(+d.k, 1); render(true); },
  pick() { go({ ...V, view: 'pick', from: 'w', q: '' }); },
  pickLive: () => go({ tab: 'train', view: 'pick', from: 'live', q: '' }),
  // Derzeit ohne Knopf in der App: öffnet die Übungsliste zum Ändern von Name und Gewichtsstufe.
  exList: () => go({ tab: 'prof', view: 'pick', from: 'more', q: '' }),
  back() { go(V.view === 'exercise' ? { ...V, view: 'pick' } : V.from === 'w' ? { ...V, view: 'workout' } : V.from === 'live' ? { tab: 'train', view: 'session' } : { tab: 'prof' }); },
  take(d) {
    const e = allEx().find(x => x.id === d.id);
    if (V.from === 'more') return go({ ...V, view: 'exercise', e: { ...e }, isNewEx: false });
    if (V.from === 'live') { S.active.items.push(sessionItem(newItem(e), S.active.wid)); save(); go({ tab: 'train', view: 'session' }); }
    else { V.w.items.push(newItem(e)); go({ ...V, view: 'workout' }); }
    scrollTo(0, document.body.scrollHeight);
  },
  newEx: () => go({ ...V, view: 'exercise', isNewEx: true, e: { id: 'eigen-' + uid(), name: V.q.trim(), group: 'Sonstiges', step: 2.5, unit: 'Wdh.' } }),
  saveEx() {
    const name = $('#ename').value.trim(), step = num($('#estep').value), e = { ...V.e, name, group: $('#egroup').value, unit: $('#eunit').value, step };
    if (!name) return toast('Gib der Übung einen Namen.');
    if (!step) return toast('Die Gewichtsstufe muss größer als 0 sein.');
    if (allEx().some(x => x.id !== e.id && x.name.toLowerCase() === name.toLowerCase())) return toast('Eine Übung mit diesem Namen gibt es schon.');
    S.exercises = [...S.exercises.filter(x => x.id !== e.id), e]; save();
    if (V.isNewEx && V.from !== 'more') return actions.take({ id: e.id });
    toast('Übung gespeichert'); go({ ...V, view: 'pick', q: '' });
  },
  saveW() { const m = checkW(); if (m) return toast(m); const k = S.workouts.findIndex(x => x.id === V.w.id); if (k < 0) S.workouts.push(V.w); else S.workouts[k] = V.w; drafts.set('workout', null); save(); toast('Routine gespeichert'); go({ tab: 'train' }); },
  async leaveW() { if (dirty() && !await confirmLeave()) return; go({ tab: 'train' }); },
  async delW() { if (await ask('Routine löschen?', 'Deine bisherigen Trainings und der Verlauf bleiben erhalten.', [['ja', 'Routine löschen', 'main']]) !== 'ja') return; S.workouts = S.workouts.filter(x => x.id !== V.w.id); drafts.set('workout', null); save(); go({ tab: 'train' }); },
  tick(d) {
    const it = cur().items[d.i], t = it.sets[d.j], W = $(`#w${d.i}-${d.j}`), R = $(`#r${d.i}-${d.j}`);
    if (t.done) t.done = false;
    else {
      const w = num(W.value === '' ? '0' : W.value), r = num(R.value || R.placeholder);
      if (w == null || !r || !Number.isInteger(r)) return toast('Bitte prüfe Gewicht und Wiederholungen.');
      Object.assign(t, { w, r, done: true }); W.value = fmt(w); R.value = fmt(r); W.removeAttribute('aria-invalid'); R.removeAttribute('aria-invalid');
    }
    save(); const row = $(`[data-s="${d.i}-${d.j}"]`); row.classList.toggle('done', t.done); row.querySelector('.tick').setAttribute('aria-pressed', t.done);
  },
  addSet(d) { const a = cur().items[d.i].sets; a.push({ w: a[a.length - 1]?.w ?? null, r: null, done: false }); save(); render(true); },
  rmSet(d) { cur().items[d.i].sets.pop(); save(); render(true); },
  async finish() {
    const s = S.active, n = s.items.reduce((a, i) => a + L.done(i).length, 0), open = s.items.reduce((a, i) => a + i.sets.length, 0) - n;
    if (!n) return toast('Hake zuerst mindestens einen Satz ab.');
    if (open && await ask('Training beenden?', `${open} ${open === 1 ? 'Satz ist' : 'Sätze sind'} noch nicht abgehakt und ${open === 1 ? 'wird' : 'werden'} nicht gespeichert.`, [['ja', 'Beenden', 'main']]) !== 'ja') return;
    s.items.forEach(i => { i.sets = L.done(i); }); s.items = s.items.filter(i => i.sets.length); s.end = Date.now(); S.sessions.push(s); S.active = null; save(); toast(`Training gespeichert: ${n} Sätze`); go({ tab: 'train', view: 'fort' });
  },
  async discard() { if (await ask('Training verwerfen?', 'Alle Sätze dieses Trainings werden gelöscht.', [['ja', 'Verwerfen', 'main']]) !== 'ja') return; S.active = null; save(); go({ tab: 'train' }); },
  past: d => go({ tab: 'train', view: 'session', past: d.id }),
  async delS() { if (await ask('Training löschen?', 'Das lässt sich nicht rückgängig machen.', [['ja', 'Training löschen', 'main']]) !== 'ja') return; S.sessions = S.sessions.filter(x => x.id !== V.past); save(); go({ tab: 'train', view: 'fort' }); },
  metric(d) { V.m = d.id; render(true); },
  moreS() { V.n = (V.n || 20) + 20; render(true); },
  async export() { const t = Date.now(); if (await deliver(JSON.stringify({ ...S, backup: t }, null, 1), `Trainings-Backup-${L.day()}.json`)) { S.backup = t; save(); render(true); } },
  raw: () => deliver(localStorage.getItem(KEY) || '', `Trainings-Rohdaten-${L.day()}.json`),
  import() { if (broken) return toast('Sichere zuerst die Rohdatei und beginne dann neu.'); $('#file').value = ''; $('#file').click(); },
  async wipe() { if (await ask('Alle Daten löschen?', 'Routinen, Trainings, Ernährung, Körpergewicht und Profil werden von diesem Gerät gelöscht. Ohne Backup sind sie endgültig weg.', [['ja', 'Alles löschen', 'main']]) !== 'ja') return; broken = false; draft = null; drafts.set('workout', null); drafts.set('profil', null); S = L.empty(); save(); go({ tab: 'over' }); }
};
async function load(text) {
  let d; try { d = L.clean(JSON.parse(text)); } catch (e) { return toast(e instanceof SyntaxError ? 'Diese Datei kann ich nicht lesen.' : e.message); }
  const has = S.workouts.length || S.sessions.length || S.body.length || S.log.length || S.foods.length || S.active;
  const how = has ? await ask('Backup importieren', `Die Datei enthält ${d.workouts.length} Routinen, ${d.sessions.length} Trainings, ${d.log.length} Mahlzeiten-Einträge und ${d.body.length} Gewichtseinträge. „Ersetzen“ löscht deinen jetzigen Stand.`, [['merge', 'Zu meinen Daten hinzufügen', 'main'], ['replace', 'Meine Daten ersetzen']]) : 'replace';
  if (!how) return;
  S = how === 'merge' ? L.merge(S, d) : { ...d, profile: d.profile.name ? d.profile : S.profile }; if (ready()) { draft = null; drafts.set('profil', null); } save(); toast('Backup importiert'); go({ tab: 'over' });
}

document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) actions[b.dataset.a](b.dataset); });
document.addEventListener('input', e => {
  const el = e.target, d = el.dataset, bad = b => b ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid');
  setTimeout(keep);
  if (d.f === 'wname') V.w.name = el.value;
  if (d.f === 'q') { V.q = el.value; $('#hits').innerHTML = hits(); }
  if (d.f === 'plan') { const v = num(el.value), empty = d.n === 'weight' && !el.value.trim(), ok = empty || (d.n === 'weight' ? v != null : Number.isInteger(v) && v > 0 && v <= (d.n === 'sets' ? 20 : 600)); bad(!ok); if (ok) V.w.items[d.k][d.n] = empty ? null : v; }
  if (d.f === 'set') {
    const sets = cur().items[d.i].sets, t = sets[d.j], v = num(el.value), ok = el.value.trim() === '' ? !t.done : v != null && (d.n === 'w' || (Number.isInteger(v) && v > 0));
    bad(!ok); if (!ok) return;
    const old = t[d.n]; t[d.n] = el.value.trim() === '' ? null : v;
    if (d.n === 'w') sets.forEach((x, j) => { if (j > d.j && !x.done && x.w === old) { x.w = t.w; $(`#w${d.i}-${j}`).value = fmt(x.w); } });
    save();
  }
});
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.dataset.f === 'remind') { S.remind = +el.value; save(); }
  if (el.dataset.f === 'fex') { V.ex = el.value; render(true); }
  if (el.dataset.f === 'sdate' && el.value && el.value <= L.day()) { const s = cur(), diff = noon(el.value) - noon(L.day(s.start)); s.start += diff; if (s.end) s.end += diff; save(); }
  if (el.id === 'file' && el.files[0]) load(await el.files[0].text());
});
