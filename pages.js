'use strict';
// Übersicht, Ernährung und Profil. Baut auf app.js auf und startet am Ende die App.
const MEALS = ['Frühstück', 'Mittagessen', 'Abendessen', 'Snacks'];
const NAMES = { kcal: 'Kalorien', p: 'Eiweiß', c: 'Kohlenhydrate', f: 'Fett' };
const int = n => fmt(Math.round(n));
const longDay = d => d === L.day() ? 'Heute' : d === L.shift(L.day(), -1) ? 'Gestern' : new Date(noon(d)).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
const dayLog = d => S.log.filter(x => x.d === d);
const allFood = () => [...S.foods, ...L.BASE.filter(b => !S.foods.some(f => f.id === b.id))];
const amountText = x => x.amount == null ? '' : `${fmt(x.amount)} ${x.unit}`;
// Breite in CSSOM setzen, weil die Sicherheitsregel der Seite style-Attribute sperrt.
const bar = (k, v, goal, unit) => `<div class="bar ${k}"><div class="row top"><span>${NAMES[k] || esc(k)}</span><span><b>${int(v)}</b>${goal ? ` von ${int(goal)}` : ''} ${unit}</span></div>${goal ? `<div class="track"><i data-w="${Math.min(100, v / goal * 100)}"></i></div>` : ''}</div>`;
const bars = (t, g, keys = L.MACROS) => keys.map(k => bar(k, t[k], g[k], k === 'kcal' ? 'kcal' : 'g')).join('');

const SEX = { m: 'Männlich', w: 'Weiblich', d: 'Divers oder keine Angabe' };
const lastKg = () => [...S.body].sort((a, b) => b.d.localeCompare(a.d))[0];
const face = p => `<span class="face">${p.photo ? `<img src="${esc(p.photo)}" alt="Profilbild">` : `<span aria-hidden="true">${esc([...(p.name || '').trim()][0]?.toUpperCase() || '?')}</span>`}</span>`;
function profileForm(first) {
  const p = S.profile, old = first && !draft && drafts.get('profil');
  if (old && typeof old === 'object') draft = Object.fromEntries(['name', 'photo', 'bday', 'height', 'sex', 'kg'].map(k => [k, k === 'photo' && !L.isPhoto(old[k]) ? '' : String(old[k] ?? '')]));
  draft ||= { name: p.name, photo: p.photo, bday: p.bday || '', height: fmt(p.height), sex: p.sex, ...(first ? { kg: fmt(lastKg()?.kg) } : {}) };
  const f = (n, label, attr) => `<label for="d${n}">${label}</label><input id="d${n}" data-f="draft" data-n="${n}" value="${esc(draft[n])}" aria-describedby="e${n}" ${attr}><p class="err" id="e${n}"></p>`;
  return `<div class="photo">${face(draft)}<div><button data-a="pickPic">${draft.photo ? 'Anderes Bild wählen' : 'Profilbild wählen'}</button>${draft.photo ? '<button class="text" data-a="rmPic">Entfernen</button>' : ''}</div></div>`
    + f('name', 'Nutzername', 'maxlength="40" autocomplete="off"') + f('bday', 'Geburtstag', `type="date" min="1900-01-01" max="${L.day()}"`)
    + `<fieldset><legend>Geschlecht</legend><div class="pick">${Object.entries(SEX).map(([v, t]) => `<label><input type="radio" name="sex" data-f="draft" data-n="sex" value="${v}" ${draft.sex === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div><p class="err" id="esex"></p></fieldset>`
    + `<div class="grid two tops"><div>${f('height', 'Körpergröße in cm', 'inputmode="decimal" autocomplete="off"')}</div>${first ? `<div>${f('kg', 'Aktuelles Gewicht in kg', 'inputmode="decimal" autocomplete="off"')}</div>` : ''}</div>`;
}

Object.assign(views, {
  setup() {
    return `<div class="narrow"><h1>Leg dein Profil an</h1><p>Damit rechnet die App dein Alter und deine Tagesziele aus. Alles bleibt auf diesem Gerät.</p>${installHint()}
      <section class="card">${profileForm(true)}<button class="main wide" data-a="saveProf">Profil anlegen</button></section>
      <p class="soft">Du hast schon eine Sicherung? Dann lade sie, statt alles neu einzugeben.</p><button class="wide" data-a="import">Sicherung laden</button></div>`;
  },
  profEdit() {
    return `<div class="narrow"><h1>Profil bearbeiten</h1><section class="card">${profileForm(false)}<button class="main wide" data-a="saveProf">Speichern</button><button class="wide" data-a="toProf">Abbrechen</button></section></div>`;
  },
  over() {
    const p = S.profile, n = L.next(S.workouts, S.sessions), t = L.total(dayLog(L.day())), since = noon(L.shift(L.day(), -6)) - 432e5;
    const week = S.sessions.filter(s => s.start >= since), sets = {};
    week.forEach(s => s.items.forEach(i => { const g = exOf(i).group; sets[g] = (sets[g] || 0) + L.done(i).length; }));
    const max = Math.max(1, ...Object.values(sets)), b = [...S.body].sort((x, y) => x.d.localeCompare(y.d)), l = b[b.length - 1], old = l && b.find(x => x.d >= L.shift(l.d, -30));
    return `<h1>${p.name ? 'Hallo ' + esc(p.name) : 'Übersicht'}</h1><p class="soft">${new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</p>${installHint()}<div class="cols">
      <section class="card lead">${S.active ? `<h2>${esc(S.active.name)} läuft</h2><p>Begonnen ${ago(S.active.start)}. Deine Sätze sind gespeichert.</p><button class="main wide" data-a="resume">Weiter trainieren</button>`
        : n ? `<h2>Als Nächstes: ${esc(n.name)}</h2><p>${n.items.length} Übungen, los geht es mit ${esc(exOf(n.items[0]).name)}</p><button class="main wide" data-a="start" data-id="${esc(n.id)}">Training starten</button><button class="wide" data-a="tab" data-id="train">Anderes Workout wählen</button>`
        : '<h2>Leg dein erstes Workout an</h2><p>Stell dir Übungen zusammen oder lade unter „Profil“ eine Datei.</p><button class="main wide" data-a="newW">Workout erstellen</button>'}</section>
      <section class="card"><h2>Ernährung heute</h2>${bars(t, p, ['kcal', 'p'])}<button class="wide" data-a="tab" data-id="food">Essen eintragen</button></section>
      <section class="card"><h2>Letzte 7 Tage</h2><p class="soft">${week.length} ${week.length === 1 ? 'Training' : 'Trainings'}${week.length ? ', Sätze pro Bereich' : ''}</p>${Object.entries(sets).sort((x, y) => y[1] - x[1]).map(([g, v]) => `<div class="line"><span>${esc(g)}</span><div class="track"><i data-w="${v / max * 100}"></i></div><b>${v}</b></div>`).join('')}</section>
      <section class="card"><h2>Körpergewicht</h2>${l ? `<p class="big">${fmt(l.kg)} kg</p><p class="soft">${dstr(noon(l.d))}${old !== l ? `, ${l.kg >= old.kg ? '+' : '−'}${fmt(Math.abs(l.kg - old.kg))} kg seit ${dstr(noon(old.d))}` : ''}</p>` : '<p class="soft">Noch kein Eintrag</p>'}<button class="wide" data-a="tab" data-id="prof">Gewicht eintragen</button></section>
      </div>${backupDue() ? '<p class="soft">Deine Daten liegen nur auf diesem Gerät. Leg unter „Profil“ wieder eine Sicherung an.</p>' : ''}`;
  },
  food() {
    const d = V.d ||= L.day(), log = dayLog(d), p = S.profile, y = dayLog(L.shift(d, -1));
    return `<h1>Ernährung</h1><div class="row top days"><button class="icon" data-a="day" data-n="-1" aria-label="Vorheriger Tag">‹</button><h2>${longDay(d)}</h2><button class="icon" data-a="day" data-n="1" aria-label="Nächster Tag" ${d >= L.day() ? 'disabled' : ''}>›</button></div>
      <section class="card">${bars(L.total(log), p)}${p.kcal ? '' : '<p class="soft">Noch kein Tagesziel. Du legst es unter „Profil“ fest.</p>'}</section>
      <div class="cols">${MEALS.map((m, k) => { const x = log.filter(e => e.meal === k), g = y.filter(e => e.meal === k); return `<section class="card"><div class="row top"><h2>${m}</h2><span class="soft">${int(L.total(x).kcal)} kcal</span></div>
        <div class="list">${x.map(e => `<button data-a="entry" data-id="${esc(e.id)}">${esc(e.name)}<br><span class="soft">${[amountText(e), int(e.kcal) + ' kcal', int(e.p) + ' g Eiweiß'].filter(Boolean).join(' · ')}</span></button>`).join('')}</div>
        <button class="wide" data-a="addFood" data-n="${k}">Hinzufügen</button>${!x.length && g.length ? `<button class="text" data-a="copy" data-n="${k}">Wie am Vortag (${int(L.total(g).kcal)} kcal)</button>` : ''}</section>`; }).join('')}</div>`;
  },
  foodPick() {
    return `<h1>${MEALS[V.meal]}</h1><label>Lebensmittel suchen<input id="fq" data-f="fq" value="${esc(V.q)}" autocomplete="off"></label><div id="fhits">${foodHits()}</div>
      <h3>Nicht dabei?</h3><button class="wide" data-a="newFood">Eigenes Lebensmittel anlegen</button><button class="wide" data-a="quick">Nur Nährwerte eintragen</button><button class="wide" data-a="toFood">Zurück</button>`;
  },
  amount() {
    const f = V.f;
    return `<h1>${esc(f.name)}</h1><p class="soft">${f.unit === 'Stück' ? 'Je Stück' : 'Je 100 ' + f.unit}: ${int(f.kcal)} kcal, ${fmt(f.p)} g Eiweiß, ${fmt(f.c)} g Kohlenhydrate, ${fmt(f.f)} g Fett${f.id.startsWith('b-') ? '. Gerundete Richtwerte, genauer ist die Packung.' : ''}</p>
      <label>Menge in ${f.unit}<input id="amt" data-f="amt" inputmode="decimal" value="${fmt(V.amount)}"></label><section class="card" id="calc">${calc()}</section>
      <button class="wide main" data-a="saveAmt">Eintragen</button><button class="wide" data-a="editFood">Nährwerte anpassen</button><button class="wide" data-a="toPick">Zurück</button>`;
  },
  foodForm() {
    const f = V.f, q = V.mode === 'quick', e = V.mode === 'entry', num_ = (id, t, v) => `<label>${t}<input id="${id}" inputmode="decimal" value="${fmt(v)}"></label>`;
    return `<h1>${q ? 'Nährwerte eintragen' : e ? 'Eintrag ändern' : 'Lebensmittel'}</h1><label>Name<input id="fn" maxlength="80" value="${esc(f.name)}"></label>
      ${q || e ? '' : `<label>Nährwerte gelten je<select id="fu"><option value="g" ${f.unit === 'g' ? 'selected' : ''}>100 g</option><option value="ml" ${f.unit === 'ml' ? 'selected' : ''}>100 ml</option><option value="Stück" ${f.unit === 'Stück' ? 'selected' : ''}>Stück</option></select></label>`}
      <div class="grid two">${e && f.amount != null ? num_('famt', 'Menge in ' + f.unit, f.amount) : ''}${num_('fkcal', 'Kalorien (kcal)', f.kcal)}${num_('fp', 'Eiweiß (g)', f.p)}${num_('fc', 'Kohlenhydrate (g)', f.c)}${num_('ff', 'Fett (g)', f.f)}${q || e ? '' : num_('fport', 'Übliche Portion', f.portion)}</div>
      ${e && f.amount != null ? '<p class="soft">Änderst du die Menge, rechnet die App die Nährwerte passend um.</p>' : ''}
      ${e ? `<label>Mahlzeit<select id="fmeal">${MEALS.map((m, k) => `<option value="${k}" ${k === f.meal ? 'selected' : ''}>${m}</option>`).join('')}</select></label>` : ''}
      <button class="wide main" data-a="saveFood">Speichern</button><button class="wide" data-a="${e ? 'toFood' : 'toPick'}">Zurück</button>
      ${e ? '<button class="text" data-a="delEntry">Eintrag löschen</button>' : S.foods.some(x => x.id === f.id) ? '<button class="text" data-a="delFood">Lebensmittel löschen</button>' : ''}`;
  },
  prof() {
    const p = S.profile, b = [...S.body].sort((x, y) => x.d.localeCompare(y.d)), opt = (v, t, c) => `<option value="${v}" ${v === c ? 'selected' : ''}>${t}</option>`;
    V.chart = b.length ? { pts: b.map(x => ({ t: noon(x.d), v: x.kg })), unit: 'kg', label: 'Körpergewicht' } : null;
    const list = b.reverse(), few = V.allB ? list : list.slice(0, 5);
    return `<h1>Profil</h1>${broken ? '<section class="card"><h2>Speicher nicht lesbar</h2><p>Die gespeicherten Daten sind beschädigt. Sichere sie zuerst als Rohdatei, bevor du neu beginnst.</p><button class="wide" data-a="raw">Rohdatei sichern</button><button class="wide" data-a="wipe">Neu beginnen</button></section>' : ''}
      ${ready() ? `<section class="card id">${face(p)}<div><h2>${esc(p.name)}</h2><p>${L.age(p.bday)} Jahre · ${p.sex === 'd' ? 'Divers / k. A.' : SEX[p.sex]}</p><p>${fmt(p.height)} cm${lastKg() ? ` · ${fmt(lastKg().kg)} kg` : ''}</p></div></section><button class="quiet" data-a="editProf">Profil bearbeiten</button>` : ''}<div class="cols">
      <section class="card"><h2>Körpergewicht</h2><div class="grid two"><label>Gewicht in kg<input id="bkg" inputmode="decimal" autocomplete="off"></label><label>Datum<input id="bd" type="date" value="${L.day()}" max="${L.day()}"></label></div><button class="main wide" data-a="addB">Eintragen</button>
        ${b.length ? `<svg class="chart" id="chart" role="img"></svg>${few.map(x => `<div class="row top mid"><span>${dstr(noon(x.d))}: <b>${fmt(x.kg)} kg</b></span><button class="text" data-a="rmB" data-id="${x.d}" aria-label="Eintrag vom ${dstr(noon(x.d))} löschen">Löschen</button></div>`).join('')}${list.length > few.length ? '<button class="wide" data-a="allB">Alle Einträge anzeigen</button>' : ''}` : ''}</section>
      <section class="card"><h2>Tagesziele</h2>
        <label>Alltag und Training<select id="pact" data-f="prof" data-n="act">${opt(1.4, 'Überwiegend sitzend', p.act)}${opt(1.6, 'Teils auf den Beinen, regelmäßig Sport', p.act)}${opt(1.8, 'Viel auf den Beinen, viel Sport', p.act)}</select></label>
        <label>Ziel<select id="paim" data-f="prof" data-n="aim">${p.aim ? '' : opt('', 'Bitte wählen', '')}${opt('hold', 'Gewicht halten', p.aim)}${opt('gain', 'Langsam aufbauen', p.aim)}${opt('lose', 'Langsam abnehmen', p.aim)}</select></label><div class="grid two">${L.MACROS.map(k => `<label>${NAMES[k]} (${k === 'kcal' ? 'kcal' : 'g'})<input id="g${k}" data-f="prof" data-n="${k}" inputmode="numeric" value="${fmt(p[k])}"></label>`).join('')}</div>
        <button class="wide" data-a="suggest">Vorschlag berechnen</button><p class="soft">Der Vorschlag nutzt die Mifflin-St-Jeor-Formel und ist nur ein Startwert. Wie sich dein Gewicht über zwei bis drei Wochen entwickelt, zählt mehr.</p></section>
      <section class="card"><h2>Sicherung</h2><p class="soft">Deine Daten liegen nur auf diesem Gerät. Löschst du die App oder die Website-Daten, sind sie ohne Sicherung weg.</p><p>${S.backup ? 'Letzte Sicherung ' + ago(S.backup) : 'Noch keine Sicherung angelegt'}</p><p class="soft" id="store"></p><button class="wide main" data-a="export">Sicherung speichern</button><button class="wide" data-a="import">Datei laden</button><p class="soft">Die Datei ist nicht verschlüsselt. Leg sie nur dort ab, wo du diese Daten aufbewahren möchtest.</p></section>
      <section class="card"><h2>Übungen anpassen</h2><p class="soft">Name und kleinste Gewichtsstufe ändern, danach richtet sich der Steigerungshinweis.</p><button class="wide" data-a="exList">Übungen öffnen</button><h3>So wird gesteigert</h3><p class="soft">Schaffst du in allen Sätzen das obere Ende deines Bereichs, schlägt die App beim nächsten Mal die nächste Gewichtsstufe vor. Müdigkeit oder Schmerzen kennt sie nicht. Entscheide selbst.</p></section></div>
      <button class="text" data-a="wipe">Alle Daten löschen</button><p class="soft">Version ${VERSION}. Die App sendet deine Einträge nirgendwohin.</p>`;
  }
});

function foodHits() {
  const q = V.q.trim().toLowerCase(), all = allFood(), hit = f => f.name.toLowerCase().includes(q);
  const recent = [...new Set([...S.log].reverse().map(e => e.food))].map(id => all.find(f => f.id === id)).filter(f => f && hit(f)).slice(0, 8), rest = all.filter(f => hit(f) && !recent.includes(f)).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const own = rest.filter(f => S.foods.includes(f)), base = rest.filter(f => !S.foods.includes(f));
  return [['Zuletzt verwendet', recent], ['Eigene', own], ['Grundnahrungsmittel', base]].map(([t, x]) => x.length ? `<h3>${t}</h3><div class="list">${x.map(f => `<button data-a="takeFood" data-id="${esc(f.id)}">${esc(f.name)}<br><span class="soft">${int(f.kcal)} kcal und ${fmt(f.p)} g Eiweiß je ${f.unit === 'Stück' ? 'Stück' : '100 ' + f.unit}</span></button>`).join('')}</div>` : '').join('') || '<p class="soft">Nichts gefunden.</p>';
}
const calc = () => { const a = V.amount; return a ? bars(L.portion(V.f, a), {}) : '<p class="soft">Gib eine Menge ein.</p>'; };
const field = id => num($('#' + id).value.trim() || '0');

Object.assign(actions, {
  day(d) { const n = L.shift(V.d, +d.n); if (n <= L.day()) { V.d = n; render(); } },
  toFood: () => go({ tab: 'food', d: V.d }),
  toPick: () => go({ tab: 'food', d: V.d, view: 'foodPick', meal: V.meal, q: V.q || '' }),
  addFood: d => go({ tab: 'food', d: V.d, view: 'foodPick', meal: +d.n, q: '' }),
  takeFood(d) { const f = allFood().find(x => x.id === d.id), l = [...S.log].reverse().find(e => e.food === f.id && e.unit === f.unit); go({ ...V, view: 'amount', f, amount: l?.amount ?? f.portion }); },
  newFood: () => go({ ...V, view: 'foodForm', mode: 'food', f: { id: 'f-' + uid(), name: V.q.trim(), kcal: null, p: null, c: null, f: null, unit: 'g', portion: 100 } }),
  editFood: () => go({ ...V, view: 'foodForm', mode: 'food', f: { ...V.f } }),
  quick: () => go({ ...V, view: 'foodForm', mode: 'quick', f: { name: V.q.trim(), kcal: null, p: null, c: null, f: null } }),
  entry(d) { const e = S.log.find(x => x.id === d.id); go({ tab: 'food', d: V.d, view: 'foodForm', mode: 'entry', f: { ...e } }); },
  saveAmt() { if (!V.amount) return toast('Bitte prüfe die Menge.'); S.log.push({ id: uid(), d: V.d, meal: V.meal, food: V.f.id, name: V.f.name, amount: V.amount, unit: V.f.unit, ...L.portion(V.f, V.amount) }); save(); toast(`${V.f.name} eingetragen`); actions.toFood(); },
  saveFood() {
    const name = $('#fn').value.trim(), m = { kcal: field('fkcal'), p: field('fp'), c: field('fc'), f: field('ff') }, f = V.f;
    if (!name) { if (V.mode !== 'quick') return toast('Gib einen Namen ein.'); }
    if (Object.values(m).some(v => v == null)) return toast('Bitte prüfe die Nährwerte.');
    if (!m.kcal && !m.p && !m.c && !m.f) return toast('Trage mindestens einen Nährwert ein.');
    if (V.mode === 'food') {
      const portion = field('fport'), unit = $('#fu').value; if (!portion) return toast('Bitte prüfe die Portion.');
      if (unit !== 'Stück' && m.p + m.c + m.f > 105) return toast('Eiweiß, Kohlenhydrate und Fett ergeben zusammen mehr als 100. Bitte prüfe die Werte.');
      const food = { id: f.id, name, ...m, unit, portion }; S.foods = [...S.foods.filter(x => x.id !== f.id), food]; save();
      return go({ ...V, view: 'amount', f: food, amount: unit === f.unit && V.amount ? V.amount : portion });
    }
    if (V.mode === 'quick') S.log.push({ id: uid(), d: V.d, meal: V.meal, food: null, name: name || 'Schnelleintrag', amount: null, unit: 'g', ...m });
    else {
      const amount = f.amount == null ? null : field('famt'); if (amount === 0 || (amount == null && f.amount != null)) return toast('Bitte prüfe die Menge.');
      const same = L.MACROS.every(k => m[k] === f[k]), k = same && amount && amount !== f.amount ? amount / f.amount : 1;
      Object.assign(S.log.find(x => x.id === f.id), { name, amount, meal: +$('#fmeal').value, ...Object.fromEntries(L.MACROS.map(x => [x, Math.round(m[x] * k * 10) / 10])) });
    }
    save(); toast('Gespeichert'); actions.toFood();
  },
  delEntry() { S.log = S.log.filter(x => x.id !== V.f.id); save(); toast('Eintrag gelöscht'); actions.toFood(); },
  async delFood() { if (await ask('Lebensmittel löschen?', 'Bisherige Einträge im Tagebuch bleiben erhalten.', [['ja', 'Löschen', 'main']]) !== 'ja') return; S.foods = S.foods.filter(x => x.id !== V.f.id); save(); actions.toPick(); },
  copy(d) { S.log.push(...dayLog(L.shift(V.d, -1)).filter(e => e.meal === +d.n).map(e => ({ ...e, id: uid(), d: V.d }))); save(); render(true); },
  editProf() { draft = null; go({ tab: 'prof', view: 'profEdit' }); },
  pickPic() { $('#pic').value = ''; $('#pic').click(); },
  rmPic() { draft.photo = ''; render(true); },
  toProf() { draft = null; go({ tab: 'prof' }); },
  saveProf() {
    const e = L.check(draft), first = 'kg' in draft;
    ['name', 'bday', 'sex', 'height', 'kg'].forEach(n => { const m = $('#e' + n), i = $('#d' + n); if (m) m.textContent = e[n] || ''; if (i) e[n] ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'); });
    const bad = ['name', 'bday', 'sex', 'height', 'kg'].find(n => e[n]);
    if (bad) return (bad === 'sex' ? $('input[name=sex]') : $('#d' + bad)).focus();
    Object.assign(S.profile, { name: draft.name.trim(), photo: draft.photo, bday: draft.bday, height: num(draft.height), sex: draft.sex });
    if (first) S.body = [...S.body.filter(x => x.d !== L.day()), { d: L.day(), kg: num(draft.kg) }];
    draft = null; drafts.set('profil', null); save(); navigator.storage?.persist?.().then(showStore, () => {}); toast(first ? 'Profil angelegt' : 'Profil gespeichert'); go({ tab: 'prof' });
  },
  allB() { V.allB = true; render(true); },
  suggest() {
    const p = S.profile, l = lastKg();
    if (!l) return toast('Trag zuerst dein Körpergewicht ein.');
    if (!p.aim) return toast('Wähle zuerst dein Ziel aus.');
    Object.assign(p, L.goals({ ...p, kg: l.kg })); save(); render(true); toast('Vorschlag eingetragen. Du kannst ihn anpassen.');
  }
});

// Schneidet die Bildmitte quadratisch zu und verkleinert sie. Das neue Bild enthält keine Zusatzdaten wie den Aufnahmeort.
async function shrink(file) {
  const url = URL.createObjectURL(file), img = new Image();
  try {
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
    const n = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas'); c.width = c.height = 320;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 320, 320);
    x.drawImage(img, (img.naturalWidth - n) / 2, (img.naturalHeight - n) / 2, n, n, 0, 0, 320, 320);
    return c.toDataURL('image/jpeg', .85);
  } finally { URL.revokeObjectURL(url); }
}
document.addEventListener('change', async e => {
  if (e.target.id !== 'pic' || !e.target.files[0]) return;
  try { const photo = await shrink(e.target.files[0]); if (draft) { draft.photo = photo; render(true); } }
  catch (x) { toast('Dieses Bild kann ich nicht öffnen. Versuch es mit einem JPG oder PNG.'); }
});

// Sagt ehrlich, ob der Browser die Daten dauerhaft aufbewahrt.
async function showStore() {
  if (!$('#store')) return;
  let ok = false; try { ok = await navigator.storage.persisted(); } catch (e) { /* unbekannt gilt als nein */ }
  if ($('#store')) $('#store').textContent = ok ? 'Speicher: Der Browser hat zugesagt, deine Daten nicht von selbst zu löschen.' : 'Speicher: Der Browser gibt keine Zusage, deine Daten dauerhaft zu behalten. Leg deshalb regelmäßig eine Sicherung an.';
}
const LIMITS = { kcal: [500, 9000], p: [1, 900], c: [0, 1500], f: [1, 600] };
document.addEventListener('input', e => {
  const el = e.target, d = el.dataset;
  if (d.f === 'fq') { V.q = el.value; $('#fhits').innerHTML = foodHits(); }
  if (d.f === 'amt') { V.amount = num(el.value) || 0; $('#calc').innerHTML = calc(); }
  if (d.f === 'draft') { draft[d.n] = el.value; el.removeAttribute('aria-invalid'); $('#e' + d.n).textContent = ''; }
  if (d.f === 'prof') {
    let v = el.value; const lim = LIMITS[d.n];
    if (d.n === 'act') v = Number(v);
    if (lim) { v = v.trim() ? num(v) : null; const ok = v == null ? !el.value.trim() : v >= lim[0] && v <= lim[1]; ok ? el.removeAttribute('aria-invalid') : el.setAttribute('aria-invalid', 'true'); if (!ok) return; }
    S.profile[d.n] = v; save();
  }
});
new MutationObserver(() => document.querySelectorAll('i[data-w]').forEach(i => { i.style.width = i.dataset.w + '%'; i.removeAttribute('data-w'); })).observe($('#v'), { childList: true, subtree: true });
new MutationObserver(showStore).observe($('#v'), { childList: true });
addEventListener('pagehide', keep);
document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
new ResizeObserver(draw).observe($('#v'));
(async () => {
  let raw = 1; try { raw = localStorage.getItem(KEY); } catch (e) { /* schon als broken erkannt */ }
  if (raw === null) {
    const old = await Promise.race([copy.read(), new Promise(r => setTimeout(r, 1500))]);
    if (old) try { S = L.clean(JSON.parse(old)); save(); toast('Daten aus der zweiten Kopie wiederhergestellt'); } catch (e) { /* Kopie unbrauchbar */ }
  } else if (!broken && raw !== 1) copy.write(raw);
  render();
})();
if (broken) toast('Die gespeicherten Daten sind nicht lesbar. Siehe „Profil“.');
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
