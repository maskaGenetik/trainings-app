'use strict';
const KEY = 'trainings-app:v1', VERSION = '3.24.2';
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

function save(quiet) { // quiet: vom Abgleich mit Freunden selbst ausgelöst
  if (broken) return toast('Nicht gespeichert: Der vorhandene Speicher ist nicht lesbar. Siehe „Profil“.');
  const raw = JSON.stringify(S); copy.write(raw); if (!quiet) shareSoon();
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
    // Löschen und Verwerfen: X zum Schließen oben rechts, die Aktion als Link
    if (options[0][2] === 'weg') d.innerHTML = `<div class="wform frage"><div class="whead"><h2>${esc(title)}</h2><button class="icon pen" value="" aria-label="Schließen">${ICON('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>${text ? `<p>${esc(text)}</p>` : ''}<button class="quiet mid hot free" value="${options[0][0]}">${esc(options[0][1])}</button></div>`;
    else d.innerHTML = `<h2>${esc(title)}</h2><p>${esc(text)}</p>` + [...options, ['', 'Abbrechen']].map(([v, t, c = '']) => `<button value="${v}" class="${c}">${esc(t)}</button>`).join('');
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
    d.innerHTML = `<div class="wform frage">${winHead(esc(title))}${text ? `<p>${esc(text)}</p>` : ''}<div class="ff"><label class="fl"><span>${esc(label)}</span><input id="dv" aria-describedby="dve" placeholder="${esc(label)}" ${attr}></label></div><p class="err" id="dve"></p>${winSave(esc(ok))}</div>`;
    let out = null; const i = $('#dv');
    const done = () => { const e = check(i.value.trim()); if (e) { $('#dve').textContent = e; i.setAttribute('aria-invalid', 'true'); i.focus(); } else { out = i.value.trim(); d.close(); } };
    d.onclick = e => { const b = e.target.closest('button'); if (b) b.value ? done() : d.close(); };
    d.onkeydown = e => { if (e.key === 'Enter' && e.target === i) { e.preventDefault(); done(); } };
    d.oncancel = null; d.onclose = () => { d.onkeydown = null; res(out); };
    showWin(d);
  });
}

// Übungen aus älteren Daten tragen die Ausführung noch im Namen
const withArt = e => e.art ? e : { ...e, ...L.exName(e.id, e.name) }, artTag = e => e.art ? `<small class="art">${esc(e.art)}</small>` : '', artGroup = e => [e.group && e.group !== 'Sonstiges' ? L.groupName(e.group) : '', e.art].filter(Boolean).join(' · ');
const allEx = () => [...new Map([...L.LIB, ...S.exercises.map(withArt)].map(e => [e.id, e])).values()];
// Gelöschte eigene Übungen, die noch in Trainings oder Routinen stecken, bleiben als „gone“ für Name und Einheit gespeichert
// Die Zählweise gilt für die ganze Übung, auch rückwirkend; nach dem ersten Training ist sie deshalb fest
const trained = id => [S.active, ...S.sessions].some(s => s?.items.some(i => i.ex === id));
const isOwn = e => !L.LIB.some(x => x.id === e.id), ownEx = () => S.exercises.filter(e => !e.gone && isOwn(e)).map(withArt);
const exOf = i => allEx().find(e => e.id === i.ex) || { id: i.ex, art: i.art || '', ...L.exName(i.ex, i.name || i.ex), group: 'Sonstiges', step: 2.5, unit: 'Wdh.' };
const ago = t => { const n = Math.round((noon(L.day()) - noon(L.day(t))) / 864e5); return n <= 0 ? 'heute' : n === 1 ? 'gestern' : `vor ${n} Tagen`; };
const backupDue = () => (S.sessions.length || S.log.length || S.skin.length) && (!S.backup || Date.now() - S.backup > S.remind * 864e5);

const unfolded = new Set(); // Routinen mit aufgeklappter Übungsliste, bis die App neu startet
const FREE = 'Freies Workout', isFree = s => s.wid.startsWith('frei-');
const KIND = { norm: 'Normaler Satz', warm: 'Aufwärmsatz', fail: 'Failure-Satz', drop: 'Dropsatz' };
// Name, falls das Feld leer bleibt
const baseName = s => isFree(s) ? FREE : S.workouts.find(w => w.id === s.wid)?.name || 'Training';
const nameField = (s, id) => `<label>Name<input id="${id}" maxlength="60" autocomplete="off" value="${s.name === FREE ? '' : esc(s.name)}" placeholder="${esc(baseName(s))}"></label>`;
// Laufendes Training: Zeit und Volumen der abgehakten Sätze
const runTime = ms => { const s = Math.max(0, Math.floor(ms / 1e3)); return `${Math.floor(s / 3600)} h ${Math.floor(s / 60) % 60} min ${s % 60} s`; };
const runVol = s => L.summary(s, null, i => exOf(i).unit === 'Sek.').volume.toLocaleString('de-DE') + ' kg';
// Laufendes Training zeigt immer eine Übung (curK); die runden Symbole darüber zeigen den Fortschritt und wechseln die Übung
let curK = null, jump = 0;
const openIx = (s, from = 0) => { const n = s.items.length; for (let q = 0; q < n; q++) { const k = (from + q) % n; if (s.items[k].sets.some(t => !t.done)) return k; } return -1; };
const curIx = s => { const n = s.items.length; if (!n) return -1; if (curK == null) { const k = openIx(s); curK = k < 0 ? n - 1 : k; } return curK = Math.min(curK, n - 1); };
const ringOf = it => { const n = it.sets.length, d = L.done(it).length; return { dash: `${n ? Math.round(d / n * 100) : 0} 100`, on: d > 0, label: `${L.full(exOf(it))}, ${d} von ${n} Sätzen erledigt` }; };
// Kachel des laufenden Trainings, gleich auf Übersicht und Trainingsseite
const runCard = () => `<section class="card runs"><h2>${esc(S.active.name)} läuft</h2><button class="exx" data-a="discard" aria-label="Training verwerfen">${ICON('<path d="M6 6l12 12M18 6L6 18"/>')}</button><p class="soft"><span id="lt" role="timer">${runTime(Date.now() - S.active.start)}</span> · ${S.active.items.length ? (e => esc(e.name) + artTag(e))(exOf(S.active.items[curIx(S.active)])) : 'noch keine Übung'}</p><button class="quiet mid hot free" data-a="resume">Weiter trainieren</button></section>`;
const exIcons = s => `<div class="exos">${s.items.map((it, i) => { const r = ringOf(it); return `<button class="exo" data-a="toEx" data-i="${i}" ${i === curIx(s) ? 'aria-current="true"' : ''} aria-label="${esc(r.label)}">${exPic(it.ex)}<svg class="exr" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28"/><circle class="fg${r.on ? ' on' : ''}" cx="30" cy="30" r="28" pathLength="100" stroke-dasharray="${r.dash}" transform="rotate(-90 30 30)"/></svg></button>`; }).join('')}<button class="exo add" data-a="pickLive" aria-label="Übung hinzufügen">${ICON('<path d="M12 5v14M5 12h14"/>')}</button></div>`;
// Die Reihe der Symbole lässt sich seitlich schieben; die aktuelle Übung rückt in die Mitte
const centerEx = from => { const e = $('.exos'), b = e?.querySelector('[aria-current]'); if (!b) return; e.scrollLeft = from; e.scrollTo({ left: b.offsetLeft - (e.clientWidth - b.offsetWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
const showRing = (s, i) => { const b = $(`.exo[data-i="${i}"]`), r = ringOf(s.items[i]); if (!b) return; b.setAttribute('aria-label', r.label); const c = b.querySelector('.fg'); c.setAttribute('stroke-dasharray', r.dash); c.classList.toggle('on', r.on); };
const runSets = s => s.items.reduce((a, i) => a + L.done(i).length, 0);
const prevText = (t, unit) => !t ? '–' : t.w ? `${fmt(t.w)}\u00a0kg ×\u00a0${fmt(t.r)}` : `${fmt(t.r)}\u00a0${unit}`;
const showLive = () => { if (!$('#lt') || !S.active) return; $('#lt').textContent = runTime(Date.now() - S.active.start); if (!$('#lv')) return; $('#lv').textContent = runVol(S.active); $('#ls').textContent = runSets(S.active); };
setInterval(showLive, 1e3); document.addEventListener('visibilitychange', showLive);
// Felder einer Übung der Routine: Ausführung (gleicher Name, andere Übung mit eigenem Verlauf) und Aufwärmsätze
const sameName = e => allEx().filter(x => x.name.toLowerCase() === e.name.toLowerCase());
const artPick = (i, e) => {
  const mine = e.art || '', twins = sameName(e).filter(x => !x.gone), taken = V.w.items.filter(o => o !== i).map(o => { const x = exOf(o); return x.name.toLowerCase() === e.name.toLowerCase() ? x.art || '' : null; });
  const l = [...new Set([...(!mine || twins.some(x => !x.art) ? [''] : []), ...L.ARTS, ...twins.map(x => x.art || ''), mine])];
  return `<label>Ausführung<select id="iart" data-f="iart">${l.map(a => `<option value="${esc(a)}" ${a === mine ? 'selected' : taken.includes(a) ? 'disabled' : ''}>${esc(a) || 'Keine Angabe'}</option>`).join('')}</select></label>`;
};
const warmPick = (i, k) => { const n = L.warmup(S.sessions, i, V.w.id).length; return `<label class="fl"><span>Aufwärmsätze</span><select id="i${k}warm" data-f="warm" data-k="${k}">${Array.from({ length: Math.max(5, n) + 1 }, (_, v) => `<option ${v === n ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`; };
// Beim Wechsel der Ausführung neu angelegte Übungen, die am Ende niemand braucht, wieder entfernen
const made = new Set(), tidyMade = w => { const used = id => [w, ...S.workouts, S.active, ...S.sessions].some(o => o?.items.some(i => i.ex === id)); for (const id of made) if (!used(id)) { made.delete(id); S.exercises = S.exercises.filter(e => e.id !== id); save(); } };
function setArt(art) {
  const i = V.w.items[V.k], e = exOf(i); let t = sameName(e).find(x => (x.art || '') === art); if (t?.id === i.ex) return;
  if (!t) { t = { id: 'eigen-' + uid(), name: e.name, group: e.group, step: e.step, unit: e.unit, ...(art ? { art } : {}) }; S.exercises.push(t); made.add(t.id); save(); }
  else if (t.gone) { S.exercises = S.exercises.map(x => { if (x.id !== t.id) return x; const { gone, ...r } = x; return r; }); save(); }
  // Das früher eingetragene Startgewicht gehört zur bisherigen Ausführung
  V.wts = { ...V.wts, [i.ex]: i.weight }; i.ex = t.id; i.weight = V.wts[t.id] ?? null;
  tidyMade(V.w); keep(); render(true); $('#iart').focus({ preventScroll: true });
}
const itemText = i => `${i.sets} ${i.sets === 1 ? 'Satz' : 'Sätze'}`;
// Laufendes Training: Pokal statt Satznummer, sobald ein abgehakter Satz ein Rekord ist
const CUP = () => ICON('<path d="M8 4h8v5.5a4 4 0 0 1-8 0zM8 5.5H4.8c0 3 1.2 4.7 3.4 4.7M16 5.5h3.2c0 3-1.2 4.7-3.4 4.7M12 13.5V17M8.5 20h7M10 17h4v3h-4z"/>');
const cupsOf = s => L.cups(S.sessions, s, i => exOf(i).unit === 'Sek.'), snName = (t, j, rec) => `Satz ${j + 1}, ${KIND[t.kind || 'norm']}, ${rec ? 'Rekord, ' : ''}Art ändern`;
function showCups() {
  const s = S.active; if (V.past || !s) return; const c = cupsOf(s);
  s.items.forEach((it, i) => { const nr = L.labels(it.sets); it.sets.forEach((t, j) => { const b = $(`[data-s="${i}-${j}"] .sn`); if (!b || b.classList.contains('rec') === c[i][j]) return; b.classList.toggle('rec', c[i][j]); b.innerHTML = c[i][j] ? CUP() : nr[j]; b.setAttribute('aria-label', snName(t, j, c[i][j])); }); });
}
const views = {
  train() {
    const w = S.workouts.map(o => {
      const l = S.sessions.filter(s => s.wid === o.id).sort((a, b) => b.start - a.start)[0];
      return `<section class="card rcard" data-a="start" data-id="${esc(o.id)}"><div class="row top"><h2><button aria-label="${esc(o.name)} starten">${esc(o.name)}</button></h2><button class="icon pen" data-a="editW" data-id="${esc(o.id)}" aria-label="${esc(o.name)} bearbeiten">${ICON(PEN)}</button></div><div class="rinf"><p class="soft">${o.items.length} Übungen · ${l ? 'zuletzt ' + ago(l.start) : 'noch nicht trainiert'}</p>${o.items.length ? `<button class="icon fold" data-a="fold" data-id="${esc(o.id)}" aria-expanded="${unfolded.has(o.id)}" aria-label="Übungen von ${esc(o.name)}">${ICON('<path d="M6 9.5l6 6 6-6"/>')}</button>` : ''}</div>${o.items.length ? `<ul class="soft" ${unfolded.has(o.id) ? '' : 'hidden'}>${o.items.map(i => `<li>${esc(exOf(i).name)}${artTag(exOf(i))}</li>`).join('')}</ul>` : ''}</section>`;
    }).join('');
    const u = drafts.workout();
    return `<h1>Training</h1>
      ${S.active ? runCard() : '<button class="quiet mid hot free" data-a="startFree">Starte leeres Workout</button>'}
      <div class="rout"><h2>Routinen</h2><button class="icon plusr" data-a="newW" aria-label="Neue Routine anlegen">${ICON('<path d="M12 5v14M5 12h14"/>')}</button></div>
      ${u ? `<section class="card"><h2>Nicht gespeichert: ${esc(u.w.name || 'Neue Routine')}</h2><p class="soft">${u.w.items.length} Übungen im Entwurf</p><button class="main wide" data-a="openDraft">Weiter bearbeiten</button><button class="text" data-a="dropDraft">Entwurf verwerfen</button></section>` : ''}
      ${w || '<p class="soft">Noch keine Routinen</p>'}
      ${S.sessions.length ? '<button class="frlink wall" data-a="wos"><b>Vergangene Workouts</b>' + ICON('<path d="M9 6l6 6-6 6"/>') + '</button>' : ''}
      <button class="quiet" data-a="exs">Übungen verwalten</button>
      ${backupDue() ? '<p class="soft">Deine Daten liegen nur auf diesem Gerät. Leg im Profil wieder ein Backup an.</p>' : ''}`;
  },
  workout() {
    const w = V.w;
    return `${headBack(V.isNew ? 'Neue Routine' : 'Routine bearbeiten', 'leaveW')}
      <div class="ttl wnm"><input id="wname" data-f="wname" maxlength="60" autocomplete="off" value="${esc(w.name)}" placeholder="Name, z.B. Oberkörper" aria-label="Name der Routine"></div><div class="rout"><h3>Übungen</h3><button class="icon plusr" data-a="pick" aria-label="Übung hinzufügen">${ICON('<path d="M12 5v14M5 12h14"/>')}</button></div>
      ${w.items.length ? `<section class="bare rows">${w.items.map((i, k) => { const e = exOf(i), n = esc(L.full(e)); return `<div class="swipe" data-k="item" data-both data-id="${k}">${delX(L.full(e))}<div class="skr wir front">${exPic(i.ex)}<div><b>${esc(e.name)}</b><span class="soft">${e.art ? esc(e.art) + '<br>' : ''}${itemText(i)}</span></div><div class="skb">${moveBtns('moveItem', k, n, k, w.items.length)}<button class="icon pen" data-a="editItem" data-k="${k}" aria-label="${n} bearbeiten">${ICON(PEN)}</button></div></div></div>`; }).join('')}</section>` : '<p class="soft">Noch keine Übung ausgewählt.</p>'}
      <button class="quiet mid hot free" data-a="saveW">Routine speichern</button>
      ${V.isNew ? '' : '<button class="quiet mid" data-a="delW">Routine löschen</button>'}`;
  },
  // Eine Übung der Routine: Animation, Ausführung, Sätze, Wiederholungen und Aufwärmsätze
  witem() {
    const k = V.k, i = V.w.items[k]; if (!i) { V = { ...V, view: 'workout' }; return views.workout(); } const e = exOf(i);
    return `<div class="narrow witem"><div class="row top"><h1>${esc(e.name)}</h1>${backBtn('itemBack')}<button class="icon pen lback" data-a="rmItem" data-k="${k}" aria-label="${esc(L.full(e))} entfernen">${ICON('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>
      ${exPic(i.ex)}<div class="sup skp wart">${artPick(i, e)}</div>
      <div class="sup ff skp wfs">${[['sets', 'Sätze', i.sets], ['reps', e.unit === 'Sek.' ? 'Sekunden' : 'Wiederholungen', i.hi]].map(([f, t, v]) => fl(`i${k}${f}`, t, fmt(v), `inputmode="numeric" data-f="plan" data-k="${k}" data-n="${f}"`)).join('')}${warmPick(i, k)}</div>
      <button class="quiet mid hot free" data-a="itemBack">Fertig</button></div>`;
  },
  pick() {
    return `${headBack('Übung auswählen', 'back')}<div class="find flat"><input id="q" type="search" data-f="q" value="${esc(V.q)}" placeholder="Übung suchen, z.B. Bankdrücken" aria-label="Übung suchen" autocomplete="off" enterkeyhint="search"><button class="icon" data-a="findEx" aria-label="Suchen">${ICON('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>')}</button></div>
      <button class="text own" data-a="newEx">Eigene Übung eingeben</button>
      <div id="hits">${hits()}</div>`;
  },
  exercise() {
    const e = V.e;
    return `<div class="row top"><h1>${V.isNewEx ? 'Eigene Übung' : 'Übung ändern'}</h1>${backBtn('back')}${!V.isNewEx && isOwn(e) ? `<button class="icon pen lback" data-a="delEx" aria-label="Übung löschen">${ICON('<path d="M6 6l12 12M18 6L6 18"/>')}</button>` : ''}</div>
      <div class="sup skp ff exf">${fl('ename', 'Name', esc(e.name), 'maxlength="60"')}
      <label>Ausführung<select id="eart"><option value="">Keine Angabe</option>${[...new Set([...L.ARTS, ...(e.art ? [e.art] : [])])].map(a => `<option value="${esc(a)}" ${a === e.art ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></label>
      <label>Bereich<select id="egroup">${L.GROUPS.map(g => `<option value="${g}" ${g === e.group ? 'selected' : ''}>${esc(L.groupName(g))}</option>`).join('')}</select></label>
      <label>Gezählt wird in<select id="eunit" ${trained(e.id) ? 'disabled' : ''}><option value="Wdh." ${e.unit === 'Wdh.' ? 'selected' : ''}>Wiederholungen</option><option value="Sek." ${e.unit === 'Sek.' ? 'selected' : ''}>Sekunden</option></select></label></div>
      <button class="quiet mid hot free" data-a="saveEx">Speichern</button>`;
  },
  // Eigene Übungen: antippen zum Bearbeiten, wischen zum Löschen
  exs() {
    const l = ownEx().sort((a, b) => a.name.localeCompare(b.name, 'de'));
    return `${headBack('Übungen verwalten', 'back')}<div class="rout"><h2>Eigene Übungen</h2><button class="icon plusr" data-a="newEx" aria-label="Neue Übung erstellen">${ICON('<path d="M12 5v14M5 12h14"/>')}</button></div>
      ${l.length ? plainRows(l.map(e => `<div class="swipe" data-k="ex" data-id="${esc(e.id)}">${delX(L.full(e))}<div class="front"><button class="frow" data-a="editEx" data-id="${esc(e.id)}"><span>${esc(e.name)}</span><span class="soft">${e.art ? esc(e.art) + ' · ' : ''}${esc(L.groupName(e.group))}</span></button></div></div>`)) : '<p class="soft">Noch keine eigenen Übungen</p>'}`;
  },
  session() {
    const s = V.past ? S.sessions.find(x => x.id === V.past) : S.active, live = !V.past;
    if (!s) { V = { tab: 'train' }; return views.train(); }
    if (live) curIx(s);
    const cup = live ? cupsOf(s) : [];
    return `${live ? `<div class="wo"><div class="live"><div class="lfig"><div class="soft"><button data-a="dur" aria-label="Dauer ändern">Dauer<b id="lt" role="timer">${runTime(Date.now() - s.start)}</b></button></div><div class="soft">Volumen<b id="lv">${runVol(s)}</b></div><div class="soft">Sätze<b id="ls">${runSets(s)}</b></div></div>${s.items.length ? '<button class="text fin" data-a="finish" aria-label="Training beenden">Beenden</button>' : ''}</div>` : ''}${live ? `<h1 id="sh"${isFree(s) ? ' class="vh"' : ''}>${esc(s.name)}</h1>` : `<div class="row top"><h1 class="ttl"><input id="sname" data-f="sname" maxlength="60" autocomplete="off" aria-label="Name" value="${s.name === FREE ? '' : esc(s.name)}" placeholder="${esc(baseName(s))}"></h1><button class="icon pen lback" data-a="unpast" aria-label="Bearbeitung abbrechen">${ICON('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>${placeBtn(s)}`}${live ? exIcons(s) : ''}
      ${live ? '' : `<div class="sdts"><label class="sdt">Datum<input type="date" id="sdate" data-f="sdate" value="${L.day(s.start)}" max="${L.day()}"></label><label class="sdt">Dauer<button id="sdur" data-a="dur" aria-label="Dauer ${lasted(s)}, ändern">${lasted(s)}</button></label></div>`}
      ${s.items.map((it, i) => {
        if (live && i !== curK) return '';
        const ex = exOf(it), p = L.last(S.sessions.filter(x => x.id !== s.id), it.ex, s.wid, s.start), a = L.advice(it.plan, ex, p), nr = L.labels(it.sets), vor = L.before(it.sets, p?.item), wu = L.warmup(S.sessions.filter(x => x.id !== s.id), { ex: it.ex, warm: it.sets.length }, s.wid); let w = 0; let n = -1;
        return `<section class="exs"><div class="exh"><div><h2>${esc(ex.name)}</h2>${artGroup(ex) ? `<p class="soft grp">${esc(artGroup(ex))}</p>` : ''}</div><button class="exx" data-a="dropEx" data-i="${i}" aria-label="${esc(L.full(ex))} entfernen">${ICON('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>
          <div class="set head"><span class="n">Satz</span><span class="n">Vorherige</span><span class="n">kg</span><span class="n">${ex.unit}</span><span></span></div>
          ${it.sets.map((t, j) => { if (L.plain(t)) n++; return `<div class="swipe" data-k="set" data-id="${i}-${j}">${delX('Satz ' + (j + 1))}<div class="front set ${t.done ? 'done' : ''}" data-s="${i}-${j}"><button class="sn ${t.kind || ''}${cup[i]?.[j] ? ' rec' : ''}" data-a="kind" data-i="${i}" data-j="${j}" aria-label="${snName(t, j, cup[i]?.[j])}">${cup[i]?.[j] ? CUP() : nr[j]}</button><span class="prev">${prevText(vor[j], ex.unit)}</span>
            <input id="w${i}-${j}" inputmode="decimal" data-f="set" data-n="w" data-i="${i}" data-j="${j}" value="${fmt(t.w)}" placeholder="0" aria-label="${esc(L.full(ex))}, Satz ${j + 1}, Gewicht in kg">
            <input id="r${i}-${j}" inputmode="numeric" data-f="set" data-n="r" data-i="${i}" data-j="${j}" value="${fmt(t.r)}" placeholder="${fmt(t.kind === 'warm' && wu[w++]?.r || a.reps[Math.min(Math.max(n, 0), a.reps.length - 1)])}" aria-label="${esc(L.full(ex))}, Satz ${j + 1}, ${ex.unit}">
            <button class="tick" data-a="tick" data-i="${i}" data-j="${j}" aria-pressed="${t.done}" aria-label="Satz ${j + 1} erledigt">✓</button></div></div>`; }).join('')}
          <button class="text adds" data-a="addSet" data-i="${i}">Satz hinzufügen</button></section>`;
      }).join('')}
      ${live ? '<div class="foot"><button class="text" data-a="discard">Training verwerfen</button></div></div>'
      : `<button class="quiet mid hot free" data-a="look" data-id="${esc(s.id)}">Fertig</button><button class="quiet mid" data-a="delS">Training löschen</button>`}`;
  }
};
function hits() {
  const q = V.q.trim().toLowerCase().split(/\s+/), taken = V.from === 'live' ? S.active.items.map(i => i.ex) : V.from === 'more' ? [] : V.w.items.map(i => i.ex);
  const f = allEx().filter(e => !e.gone && !taken.includes(e.id) && (t => q.every(w => t.includes(w)))(`${e.name} ${e.art || ''} ${L.EXOLD[e.id] || ''} ${e.group} ${L.groupName(e.group)}`.toLowerCase()));
  return L.GROUPS.map(g => { const x = f.filter(e => e.group === g); return x.length ? `<h3>${esc(L.groupName(g))}</h3><div class="xrows">${x.map(e => `<button data-a="take" data-id="${esc(e.id)}">${exPic(e.id)}<span>${esc(e.name)}${artTag(e)}</span></button>`).join('')}</div>` : ''; }).join('') || '<p class="soft">Nichts gefunden.</p>';
}
function draw() { const c = $('#chart'); if (c && V.chart) drawFine(c); const k = $('#kch'); if (k) drawKcal(k); }
// Tippen oder Ziehen im Diagramm zeigt den nächstgelegenen Wert.
const peek = e => { if (V.chart) peekFine(e, e.target.closest?.('#chart')); };
document.addEventListener('pointerdown', peek); document.addEventListener('pointermove', peek);
// Skincare lässt sich in den Einstellungen ausblenden; die Einträge bleiben gespeichert.
const showTabs = () => { $('#tabs [data-id=skin]').hidden = !S.skinOn; };
function render(stay) {
  if (!broken && !ready()) V = { tab: 'prof', view: 'setup' };
  $('#tabs').hidden = V.view === 'setup'; showTabs();
  const y = scrollY, x = $('.exos')?.scrollLeft || 0; V.chart = null;
  $('#v').innerHTML = views[V.view || V.tab](); figs();
  document.querySelectorAll('#tabs button').forEach(b => b.dataset.id === V.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  draw(); scrollTo(0, stay ? y : 0); centerEx(x); keep();
}
const ready = () => { const p = S.profile; return !!(p.name && p.bday && p.height && p.sex); };
const go = v => { V = v; render(); };
const newItem = (e, weight = null) => ({ ex: e.id, sets: 3, lo: e.unit === 'Sek.' ? 60 : 8, hi: e.unit === 'Sek.' ? 60 : 8, weight });
// Eine Zahl statt „von bis“: In älteren Routinen gilt die obere, denn ab ihr steigt das Gewicht
function sessionItem(i, wid) {
  i = { ...i, lo: i.hi }; const ex = exOf(i), a = L.advice(i, ex, L.last(S.sessions, i.ex, wid));
  return { ex: i.ex, name: L.full(ex), plan: { sets: i.sets, lo: i.lo, hi: i.hi, weight: i.weight }, sets: [...L.warmup(S.sessions, i, wid).map(q => ({ w: q?.w ?? null, r: null, done: false, kind: 'warm' })), ...Array.from({ length: i.sets }, () => ({ w: a.weight, r: null, done: false }))] };
}
const cur = () => V.past ? S.sessions.find(x => x.id === V.past) : S.active;
function checkW() {
  const w = V.w; w.name = $('#wname').value.trim();
  if (!w.name) return 'Gib der Routine einen Namen.';
  if (!w.items.length) return 'Wähle mindestens eine Übung aus.';
  if ($('#v [aria-invalid=true]')) return 'Bitte prüfe die rot markierten Felder.';
}
async function deliver(data, name, type = 'application/json') {
  const f = new File([data], name, { type });
  if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return true;
}

const dirty = () => JSON.stringify(S.workouts.find(x => x.id === V.w.id) || { id: V.w.id, name: '', items: [] }) !== JSON.stringify(V.w);
function begin(wid, name, items) {
  if (S.active) return; curK = null;
  S.active = { id: uid(), wid, name, start: Date.now(), end: null, place: [[...S.sessions].sort((a, b) => b.start - a.start)[0]?.place].find(o => S.places.includes(o)) || '', items: items.map(i => sessionItem(i, wid)) };
  save(); go({ tab: 'train', view: 'session' }); navigator.storage?.persist?.();
}
const confirmLeave = async () => await ask('Änderungen verwerfen?', 'Deine Änderungen an dieser Routine gehen verloren.', [['ja', 'Verwerfen', 'weg']]) === 'ja' && (drafts.set('workout', null), tidyMade(), true);

const actions = {
  async tab(d) { if (V.view === 'workout' && dirty() && !await confirmLeave()) return; go({ tab: d.id }); },
  async start(d) {
    const w = S.workouts.find(x => x.id === d.id);
    if (S.active) return toast('Beende zuerst das laufende Training.');
    if (!w.items.length) return toast('Diese Routine hat noch keine Übungen.');
    if (await ask(`${w.name} starten?`, '', [['ja', 'Starten', 'weg']]) === 'ja') begin(w.id, w.name, w.items);
  },
  // Leeres Workout: eigene Kennung je Training, damit Gewichte immer vom jüngsten Training der Übung kommen
  startFree: () => begin('frei-' + uid(), FREE, []),
  openDraft() { const u = drafts.workout(); if (u) go({ tab: 'train', view: 'workout', ...u }); },
  async dropDraft() { if (await ask('Entwurf verwerfen?', 'Die nicht gespeicherte Routine wird gelöscht.', [['ja', 'Verwerfen', 'weg']]) !== 'ja') return; drafts.set('workout', null); render(); },
  resume: () => go({ tab: 'train', view: 'session' }),
  // Dauer ändern: Im laufenden Training rückt der Beginn, die Zeit läuft von dort weiter; sonst rückt das Ende
  async dur() {
    const s = cur(), live = !V.past, old = Math.max(0, live ? Math.floor((Date.now() - s.start) / 6e4) : s.end ? Math.round((s.end - s.start) / 6e4) : 0);
    if (await sheet(`<div class="wform frage">${winHead('Dauer')}<div class="ff zwei">${fl('dh', 'Stunden', Math.floor(old / 60), 'inputmode="numeric" maxlength="2" aria-describedby="de"')}${fl('dm', 'Minuten', old % 60, 'inputmode="numeric" maxlength="4" aria-describedby="de"')}</div><p class="err" id="de" role="status"></p>${winSave()}</div>`, () => {
      const [h, m] = ['#dh', '#dm'].map(q => $(q).value.trim() ? num($(q).value) : 0), t = h * 60 + m, bad = !Number.isInteger(h) || !Number.isInteger(m) || t > 1440 || !live && !t;
      if (bad) { $('#de').textContent = t > 1440 ? 'Höchstens 24 Stunden.' : 'Bitte prüfe die Dauer.'; $('#dm').focus(); return false; }
      if (t !== old) { if (live) s.start = Date.now() - t * 6e4; else s.end = s.start + t * 6e4; save(); } return true;
    }) === 'ja') { render(true); $('[data-a=dur]')?.focus({ preventScroll: true }); }
  },
  newW: () => go({ tab: 'train', view: 'workout', isNew: true, w: { id: uid(), name: '', items: [] } }),
  fold(d) {
    const on = !unfolded.delete(d.id), b = [...document.querySelectorAll('[data-a=fold]')].find(x => x.dataset.id === d.id); if (on) unfolded.add(d.id);
    b.setAttribute('aria-expanded', on); b.closest('.rcard').querySelector('ul').hidden = !on;
  },
  editW: d => go({ tab: 'train', view: 'workout', w: structuredClone(S.workouts.find(x => x.id === d.id)) }),
  moveItem(d) { const a = V.w.items, k = +d.id, j = k + +d.n; if (!a[k] || !a[j]) return; [a[k], a[j]] = [a[j], a[k]]; render(true); refocusMove('moveItem', { id: String(j), n: d.n }); },
  editItem: d => go({ ...V, view: 'witem', k: +d.k }),
  itemBack() {
    if ($('#v [aria-invalid=true]')) return toast('Bitte prüfe die rot markierten Felder.');
    go({ ...V, view: 'workout' });
  },
  rmItem(d) {
    const w = V.w, k = +d.k, [it] = w.items.splice(k, 1); V.view === 'witem' ? go({ ...V, view: 'workout' }) : render(true);
    toast(`${L.full(exOf(it))} entfernt`, () => { if (V.w !== w || w.items.includes(it)) return; w.items.splice(k, 0, it); V.view === 'workout' ? render(true) : keep(); });
  },
  pick() { go({ ...V, view: 'pick', from: 'w', q: '' }); },
  pickLive: () => go({ tab: 'train', view: 'pick', from: 'live', q: '' }),
  // Derzeit ohne Knopf in der App: öffnet die Übungsliste zum Ändern von Name und Gewichtsstufe.
  exList: () => go({ tab: 'prof', view: 'pick', from: 'more', q: '' }),
  exs: () => go({ tab: 'train', view: 'exs', from: 'own', q: '' }),
  editEx: d => go({ ...V, view: 'exercise', e: { ...withArt(S.exercises.find(x => x.id === d.id)) }, isNewEx: false }),
  back() { go(V.view === 'exercise' ? { ...V, view: V.from === 'own' ? 'exs' : 'pick' } : V.from === 'own' ? { tab: 'train' } : V.from === 'w' ? { ...V, view: 'workout' } : V.from === 'live' ? { tab: 'train', view: 'session' } : { tab: 'prof' }); },
  take(d) {
    const e = allEx().find(x => x.id === d.id);
    if (V.from === 'more') return go({ ...V, view: 'exercise', e: { ...e }, isNewEx: false });
    if (V.from === 'live') { S.active.items.push(sessionItem(newItem(e), S.active.wid)); curK = S.active.items.length - 1; save(); return go({ tab: 'train', view: 'session' }); }
    else { V.w.items.push(newItem(e)); go({ ...V, view: 'workout' }); }
    scrollTo(0, document.body.scrollHeight);
  },
  // Die Liste filtert schon beim Tippen: Die Lupe schließt die Tastatur oder setzt den Cursor ins leere Feld
  findEx() { V.q.trim() ? $('#q').blur() : $('#q').focus(); },
  newEx: () => go({ ...V, view: 'exercise', isNewEx: true, e: { id: 'eigen-' + uid(), name: V.q.trim().slice(0, 60), group: 'Sonstiges', step: 2.5, unit: 'Wdh.' } }),
  async wipeEx(id) {
    const e = ownEx().find(x => x.id === id); if (!e) return false;
    const drin = o => o?.items.some(i => i.ex === id), r = S.workouts.filter(drin).map(o => `„${o.name}“`), old = S.sessions.some(drin) || drin(S.active), used = old || r.length || drin(drafts.get('workout')?.w);
    const t = [old ? 'Deine bisherigen Trainings bleiben erhalten.' : '', r.length ? `In ${r.join(', ')} bleibt sie, bis du sie dort entfernst.` : ''].filter(Boolean).join(' ') || 'Das lässt sich nicht rückgängig machen.';
    if (await ask(`${L.full(e)} löschen?`, t, [['ja', 'Löschen', 'weg']]) !== 'ja') return false;
    S.exercises = used ? S.exercises.map(x => x.id === id ? { ...x, gone: true } : x) : S.exercises.filter(x => x.id !== id); save(); toast('Übung gelöscht'); return true;
  },
  async delEx() { if (await actions.wipeEx(V.e.id)) go({ ...V, view: V.from === 'own' ? 'exs' : 'pick' }); },
  saveEx() {
    const name = $('#ename').value.trim(), art = $('#eart').value, e = { ...V.e, name, art, group: $('#egroup').value, unit: trained(V.e.id) ? V.e.unit : $('#eunit').value }; // Gewichtsstufe: Vorgabe 2,5 kg, früher eingetragene bleiben
    if (!name) return toast('Gib der Übung einen Namen.');
    if (!art) delete e.art; const same = x => x.name.toLowerCase() === name.toLowerCase(), twin = allEx().filter(x => !x.gone && x.id !== e.id && same(x));
    if (twin.some(x => (x.art || '') === art)) return toast(art ? 'Diese Übung gibt es mit dieser Ausführung schon.' : 'Eine Übung mit diesem Namen gibt es schon.');
    if (twin.length && !art) return toast('Diese Übung gibt es schon. Wähle eine andere Ausführung.');
    // Gleicher Name wie eine gelöschte: Sie kommt mit ihrem Verlauf zurück
    const alt = V.isNewEx && S.exercises.map(withArt).find(x => x.gone && x.unit === e.unit && same(x) && (x.art || '') === art); if (alt) e.id = alt.id;
    S.exercises = [...S.exercises.filter(x => x.id !== e.id), e]; save();
    if (V.isNewEx && !['more', 'own'].includes(V.from)) return actions.take({ id: e.id });
    toast('Übung gespeichert'); go({ ...V, view: V.from === 'own' ? 'exs' : 'pick', q: '' });
  },
  saveW() { const m = checkW(); if (m) return toast(m); const k = S.workouts.findIndex(x => x.id === V.w.id); if (k < 0) S.workouts.push(V.w); else S.workouts[k] = V.w; drafts.set('workout', null); tidyMade(); save(); toast('Routine gespeichert'); go({ tab: 'train' }); },
  async leaveW() { if (dirty() && !await confirmLeave()) return; go({ tab: 'train' }); },
  async delW() { if (await ask('Routine löschen?', 'Deine bisherigen Trainings und der Verlauf bleiben erhalten.', [['ja', 'Routine löschen', 'weg']]) !== 'ja') return; S.workouts = S.workouts.filter(x => x.id !== V.w.id); drafts.set('workout', null); save(); go({ tab: 'train' }); },
  tick(d) {
    const it = cur().items[d.i], t = it.sets[d.j], W = $(`#w${d.i}-${d.j}`), R = $(`#r${d.i}-${d.j}`);
    if (t.done) t.done = false;
    else {
      const w = num(W.value === '' ? '0' : W.value), r = num(R.value || R.placeholder);
      if (w == null || !r || !Number.isInteger(r)) return toast('Bitte prüfe Gewicht und Wiederholungen.');
      Object.assign(t, { w, r, done: true }); W.value = fmt(w); R.value = fmt(r); W.removeAttribute('aria-invalid'); R.removeAttribute('aria-invalid');
    }
    save(); const row = $(`[data-s="${d.i}-${d.j}"]`); row.classList.toggle('done', t.done); row.querySelector('.tick').setAttribute('aria-pressed', t.done); showLive(); showCups(); clearTimeout(jump);
    const s = S.active, i = +d.i; if (V.past || !s) return; showRing(s, i);
    // Übung fertig: Ring schließt sich, dann weiter zur nächsten offenen
    if (t.done && it.sets.every(x => x.done)) jump = setTimeout(() => { if (S.active !== s || V.view !== 'session' || V.past || $('#dlg').open || s.items[i] !== it || curK !== i || !it.sets.every(x => x.done)) return; const k = openIx(s, i); if (k >= 0) { curK = k; render(); } }, 750);
  },
  addSet(d) { const a = cur().items[d.i].sets; a.push({ w: (a.filter(L.plain).pop() || a[a.length - 1])?.w ?? null, r: null, done: false }); save(); render(true); },
  async kind(d) {
    const t = cur().items[d.i].sets[d.j], k = await lowSheet(`<div class="kinds" tabindex="-1" autofocus role="group" aria-label="Art des Satzes">${Object.entries(KIND).map(([v, n]) => `<button value="${v}" aria-pressed="${v === (t.kind || 'norm')}">${v === 'norm' ? '' : `<span class="sn ${v}" aria-hidden="true">${L.labels([{ kind: v }])[0]}</span>`}${n}</button>`).join('')}</div><button class="text" value="weg">Satz löschen</button>`);
    if (!k) return; if (k === 'weg') return actions.dropSet(`${d.i}-${d.j}`);
    if (k === 'norm') delete t.kind; else t.kind = k;
    save(); render(true); $(`[data-s="${d.i}-${d.j}"] .sn`)?.focus({ preventScroll: true });
  },
  toEx(d) { clearTimeout(jump); curK = +d.i; render(true); $(`.exo[data-i="${d.i}"]`)?.focus({ preventScroll: true }); },
  dropEx(d) {
    const i = +d.i, s = cur(), live = s === S.active, it = s?.items[i]; if (!it) return;
    if (!live && s.items.length === 1) return toast('Ein Training braucht mindestens eine Übung.');
    s.items.splice(i, 1); save(); render(true);
    toast(`${L.full(exOf(it))} entfernt`, () => { if ((live ? S.active !== s : !S.sessions.includes(s)) || s.items.includes(it)) return; s.items.splice(i, 0, it); if (live) curK = i; save(); if (V.view === 'session') render(true); });
  },
  // Mit dem letzten Satz verschwindet auch die Übung; „Rückgängig“ holt beides zurück.
  dropSet(id) {
    const [i, j] = id.split('-').map(Number), s = cur(), live = s === S.active, it = s?.items[i], t = it?.sets[j]; if (!t) return;
    if (!live && s.items.length === 1 && it.sets.length === 1) return toast('Ein Training braucht mindestens einen Satz.');
    it.sets.splice(j, 1); const gone = !it.sets.length; if (gone) s.items.splice(i, 1); save(); render(true);
    toast(gone ? `${L.full(exOf(it))} entfernt` : 'Satz gelöscht', () => {
      if (live ? S.active !== s : !S.sessions.includes(s)) return;
      it.sets.splice(j, 0, t); if (!s.items.includes(it)) s.items.splice(i, 0, it); if (live) curK = i; save(); if (V.view === 'session') render(true);
    });
  },
  async finish() {
    const s = S.active, n = s.items.reduce((a, i) => a + L.done(i).length, 0), open = s.items.reduce((a, i) => a + i.sets.length, 0) - n;
    if (!n) return toast('Hake zuerst mindestens einen Satz ab.');
    const end = Date.now(); let name = s.name, edit, out;
    do { // „Orte bearbeiten“ führt danach hierher zurück, der getippte Name bleibt
      edit = false; const o = placeSel(s);
      const offen = sheet(`<div class="wform frage">${winHead('Training speichern')}${open ? `<p>${open} ${open === 1 ? 'Satz ist' : 'Sätze sind'} noch nicht abgehakt und ${open === 1 ? 'wird' : 'werden'} nicht gespeichert.</p>` : ''}<div class="ff tsp">${nameField({ ...s, name }, 'fn')}${o.html}</div>${winSave()}</div>`,
        () => { const v = o.read(); if (v === null) return false; s.name = $('#fn').value.trim() || baseName(s); s.place = v; return true; });
      o.bind(() => { edit = true; name = $('#fn').value.trim() || baseName(s); });
      out = await offen; if (edit) await editPlaces();
    } while (edit);
    if (out !== 'ja') return;
    // Die Routine merkt sich, wie viele Aufwärmsätze zuletzt dabei waren
    const ro = S.workouts.find(w => w.id === s.wid);
    s.items.forEach(i => { const x = ro?.items.find(q => q.ex === i.ex), z = L.warmSets(i).length; if (x && (x.warm ?? 0) !== z) x.warm = z; });
    s.items.forEach(i => { i.sets = L.done(i); }); s.items = s.items.filter(i => i.sets.length); s.end = end; S.sessions.push(s); S.active = null; save(); const z = L.summary(s, null).sets; toast(`Training gespeichert${z ? `: ${z} ${z === 1 ? 'Satz' : 'Sätze'}` : ''}`); go({ tab: 'over', view: 'look', id: s.id });
  },
  async discard() { if (await ask('Training verwerfen?', 'Alle Sätze dieses Trainings werden gelöscht.', [['ja', 'Verwerfen', 'weg']]) !== 'ja') return; S.active = null; save(); go({ tab: V.tab === 'over' ? 'over' : 'train' }); },
  // Änderungen werden sofort gespeichert; „alt“ ist der Stand vor dem Bearbeiten, den das X wiederherstellt
  past: d => go({ tab: 'train', view: 'session', past: d.id, wos: V.wos, alt: JSON.stringify(S.sessions.find(x => x.id === d.id)) }),
  async unpast() {
    const id = V.past, alt = V.alt, k = S.sessions.findIndex(x => x.id === id), neu = k >= 0 && alt && JSON.stringify(S.sessions[k]) !== alt;
    if (neu) {
      if (await ask('Änderungen verwerfen?', 'Das Training bleibt, wie es vor dem Bearbeiten war.', [['ja', 'Verwerfen', 'weg']]) !== 'ja') return;
      S.sessions[k] = JSON.parse(alt); save(); toast('Änderungen verworfen');
    }
    go({ tab: V.wos ? 'train' : 'over', view: 'look', id, wos: V.wos });
  },
  async delS() { if (await ask('Training löschen?', 'Das lässt sich nicht rückgängig machen.', [['ja', 'Training löschen', 'weg']]) !== 'ja') return; S.sessions = S.sessions.filter(x => x.id !== V.past); save(); V.wos ? backTo({ tab: 'train', view: 'wos' }) : go({ tab: 'over' }); },
  async export() { const t = Date.now(); if (await deliver(JSON.stringify({ ...S, backup: t }, null, 1), `Trainings-Backup-${L.day()}.json`)) { S.backup = t; save(); render(true); } },
  raw: () => deliver(localStorage.getItem(KEY) || '', `Trainings-Rohdaten-${L.day()}.json`),
  import() { if (broken) return toast('Sichere zuerst die Rohdatei und beginne dann neu.'); $('#file').value = ''; $('#file').click(); },
  async wipe() { if (await ask('Alle Daten löschen?', 'Routinen, Trainings, Ernährung, Skincare, Körpergewicht und Profil werden von diesem Gerät gelöscht. Ohne Backup sind sie endgültig weg.', [['ja', 'Alles löschen', 'weg']]) !== 'ja') return; if (S.share && !await leave()) return toast('Du bist noch mit Freunden verbunden. Dafür braucht es kurz Internet.'); broken = false; draft = null; drafts.set('workout', null); drafts.set('profil', null); drafts.set('chart', null); S = L.empty(); save(); go({ tab: 'over' }); }
};
async function load(text) {
  let d; try { d = L.clean(JSON.parse(text)); } catch (e) { return toast(e instanceof SyntaxError ? 'Diese Datei kann ich nicht lesen.' : e.message); }
  const has = S.workouts.length || S.sessions.length || S.body.length || S.log.length || S.foods.length || S.skin.length || S.active;
  const how = has ? await ask('Backup importieren', `Die Datei enthält ${d.workouts.length} Routinen, ${d.sessions.length} Trainings, ${d.log.length} Mahlzeiten-Einträge und ${d.body.length} Gewichtseinträge. „Ersetzen“ löscht deinen jetzigen Stand.`, [['merge', 'Zu meinen Daten hinzufügen', 'main'], ['replace', 'Meine Daten ersetzen']]) : 'replace';
  if (!how) return;
  S = how === 'merge' ? L.merge(S, d) : { ...d, profile: d.profile.name ? d.profile : S.profile, share: d.share || S.share }; if (ready()) { draft = null; drafts.set('profil', null); } save(); toast('Backup importiert'); go({ tab: 'over' });
}

document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) actions[b.dataset.a](b.dataset); });
// Gewicht und Wiederholungen: Nach dem Antippen ersetzt die erste Ziffer den alten Wert, auch wenn das Handy die Markierung wieder aufhebt.
// Wer zuerst löscht, bearbeitet den alten Wert.
let fresh = null;
for (const t of ['focusin', 'click']) document.addEventListener(t, e => { if (/^(set|goal)$/.test(e.target.dataset?.f)) { fresh = e.target; fresh.select(); } });
document.addEventListener('focusout', () => { fresh = null; });
document.addEventListener('beforeinput', e => {
  const el = e.target; if (el !== fresh) return; fresh = null;
  if (!e.data || !e.cancelable || e.isComposing) return;
  e.preventDefault(); el.value = e.data; el.setSelectionRange(el.value.length, el.value.length); el.dispatchEvent(new Event('input', { bubbles: true }));
});
document.addEventListener('input', e => {
  const el = e.target, d = el.dataset, bad = b => b ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid');
  setTimeout(keep);
  if (d.f === 'sname') { const s = cur(); s.name = el.value.trim() || baseName(s); save(); }
  if (d.f === 'warm') V.w.items[d.k].warm = +el.value;
  if (d.f === 'wname') V.w.name = el.value;
  if (d.f === 'q') { V.q = el.value; $('#hits').innerHTML = hits(); figs(); }
  if (d.f === 'plan') { const v = num(el.value), ok = Number.isInteger(v) && v > 0 && v <= (d.n === 'sets' ? 20 : 600); bad(!ok); if (ok) Object.assign(V.w.items[d.k], d.n === 'reps' ? { lo: v, hi: v } : { [d.n]: v }); }
  if (d.f === 'set') {
    const sets = cur().items[d.i].sets, t = sets[d.j], v = num(el.value), ok = el.value.trim() === '' ? !t.done : v != null && (d.n === 'w' || (Number.isInteger(v) && v > 0));
    bad(!ok); if (!ok) return;
    const old = t[d.n]; t[d.n] = el.value.trim() === '' ? null : v;
    if (d.n === 'w' && L.plain(t)) sets.forEach((x, j) => { if (j > d.j && L.plain(x) && !x.done && x.w === old) { x.w = t.w; $(`#w${d.i}-${j}`).value = fmt(x.w); } });
    save(); showCups();
  }
});
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.dataset.f === 'iart') setArt(el.value);
  if (el.dataset.f === 'skinon') { S.skinOn = !!el.value; save(); showTabs(); }
  if (el.dataset.f === 'remind') { S.remind = +el.value; save(); }
  if (el.dataset.f === 'sdate' && el.value && el.value <= L.day()) { const s = cur(), diff = noon(el.value) - noon(L.day(s.start)); s.start += diff; if (s.end) s.end += diff; save(); }
  if (el.id === 'file' && el.files[0]) load(await el.files[0].text());
});
