'use strict';
// Übersicht, Ernährung und Profil. Baut auf app.js auf und startet am Ende die App.
const MEALS = ['Frühstück', 'Mittagessen', 'Abendessen', 'Snacks'];
const NAMES = { kcal: 'Kalorien', p: 'Protein', c: 'Kohlenhydrate', f: 'Fett', sat: 'davon gesättigt', fib: 'Ballaststoffe', sug: 'davon Zucker' };
const ORDER = ['kcal', 'p', 'c', 'sug', 'f', 'sat', 'fib'];
const int = n => fmt(Math.round(n));
// Ernährung lässt sich ein Jahr im Voraus planen, Skincare nur bis heute
const lastDay = () => V.tab === 'food' ? L.shift(L.day(), 365) : L.day();
const longDay = d => d === L.day() ? 'Heute' : d === L.shift(L.day(), 1) ? 'Morgen' : d === L.shift(L.day(), -1) ? 'Gestern' : new Date(noon(d)).toLocaleDateString('de-DE', d.slice(0, 4) === L.day().slice(0, 4) ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const dayLog = d => S.log.filter(x => x.d === d);
const allFood = () => [...S.foods, ...L.BASE.filter(b => !S.foods.some(f => f.id === b.id))];
// Menge so, wie sie eingetippt wurde; bei kg und L zählt die dritte Stelle
const cntOf = x => x.cnt ?? x.amount, viaOf = x => x.via || x.unit, fmt3 = n => String(Math.round(n * 1000) / 1000).replace('.', ',');
const amountText = x => x.amount == null ? '' : `${fmt3(cntOf(x))} ${viaOf(x) === 'Portion' && cntOf(x) !== 1 ? 'Portionen' : viaOf(x)}`;
const cntLabel = x => viaOf(x) === 'Portion' ? 'Portionen' : 'Menge in ' + viaOf(x);
// Neue Menge für einen Eintrag in der bisherigen Einheit
const recount = (x, c) => ({ amount: Math.round(x.amount * c / cntOf(x) * 1000) / 1000, ...(x.via ? { cnt: c } : {}) });
const sub = k => k === 'sug' || k === 'sat' ? ' sub' : ''; // Unterpunkt, eingerückt
const bars = (t, keys = L.MACROS) => keys.map(k => `<div class="row top sum${sub(k)}"><span>${NAMES[k]}</span><span><b>${int(t[k])}</b> ${k === 'kcal' ? 'kcal' : 'g'}</span></div>`).join('');

let openMeal = null; // aufgeklappte Mahlzeit
const SEX = { m: 'Männlich', w: 'Weiblich' };
const lastKg = () => [...S.body].sort((a, b) => b.d.localeCompare(a.d))[0];
const face = p => `<span class="face">${p.photo ? `<img src="${esc(p.photo)}" alt="Profilbild">` : `<span aria-hidden="true">${esc([...(p.name || '').trim()][0]?.toUpperCase() || '?')}</span>`}</span>`;
function profileForm(first) {
  const p = S.profile, old = first && !draft && drafts.get('profil');
  if (old && typeof old === 'object') draft = Object.fromEntries(['name', 'photo', 'bday', 'height', 'sex', 'kg'].map(k => [k, k === 'photo' && !L.isPhoto(old[k]) ? '' : String(old[k] ?? '')]));
  draft ||= { name: p.name, photo: p.photo, bday: p.bday || '', height: fmt(p.height), sex: p.sex, ...(first ? { kg: fmt(lastKg()?.kg) } : {}) };
  const f = (n, label, attr) => `<label for="d${n}">${label}</label><input id="d${n}" data-f="draft" data-n="${n}" value="${esc(draft[n])}" aria-describedby="e${n}" ${attr}><p class="err" id="e${n}"></p>`;
  return `<div class="photo"><button class="pfp" data-a="pickPic" aria-label="${draft.photo ? 'Anderes Bild wählen' : 'Profilbild wählen'}">${face(draft)}<span class="pfe" aria-hidden="true">${ICON(PEN)}</span></button>${draft.photo ? '<button class="quiet mid" data-a="rmPic">Bild entfernen</button>' : ''}</div>`
    + (a => first ? a.join('') : `<div class="grid two tops">${a.map(x => `<div>${x}</div>`).join('')}</div>`)([f('name', 'Nutzername', 'maxlength="40" autocomplete="off"'), f('bday', 'Geburtstag', `type="date" min="1900-01-01" max="${L.day()}"`)])
    + `<fieldset><legend>Geschlecht</legend><div class="pick bar sw">${Object.entries(SEX).map(([v, t]) => `<label><input type="radio" name="sex" data-f="draft" data-n="sex" value="${v}" ${draft.sex === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div><p class="err" id="esex"></p></fieldset>`
    + `<div class="grid two tops"><div>${f('height', 'Körpergröße in cm', 'inputmode="decimal" autocomplete="off"')}</div>${first ? `<div>${f('kg', 'Aktuelles Gewicht in kg', 'inputmode="decimal" autocomplete="off"')}</div>` : ''}</div>`;
}

Object.assign(views, {
  setup() {
    return `<div class="narrow"><h1>Leg dein Profil an</h1><p>Daraus entsteht dein Steckbrief. Alles bleibt auf diesem Gerät.</p>${installHint()}
      <section class="card">${profileForm(true)}<button class="main wide" data-a="saveProf">Profil anlegen</button></section>
      <p class="soft">Du hast schon ein Backup? Dann importiere es, statt alles neu einzugeben.</p><button class="wide" data-a="import">Backup importieren</button></div>`;
  },
  settings() {
    const now = THEME.get();
    return `<div class="narrow">${headBack('Einstellungen', 'toProf')}
      <section class="bare es"><h2 id="dh">Design</h2><div class="pick bar sw" role="radiogroup" aria-labelledby="dh">${[['light', 'Hell'], ['dark', 'Dunkel'], ['auto', 'System']].map(([v, t]) => `<label><input type="radio" name="theme" data-f="theme" value="${v}" ${now === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></section>
      <section class="bare es"><h2 id="skh">Skincare tracken</h2><div class="pick bar sw" role="radiogroup" aria-labelledby="skh">${[['1', 'Ja', S.skinOn], ['', 'Nein', !S.skinOn]].map(([v, t, on]) => `<label><input type="radio" name="skinon" data-f="skinon" value="${v}" ${on ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></section>
      <section class="bare bk"><h2>Backup</h2><p class="soft">Deine Daten liegen nur auf diesem Gerät. Löschst du die App oder die Website-Daten, sind sie ohne Backup weg.</p><p class="bkt">${S.backup ? 'Letztes Backup ' + ago(S.backup) : 'Noch kein Backup'}</p><fieldset class="remind"><legend>Erinnerung nach Tagen</legend><div class="pick bar sw">${L.REMIND.map(n => `<label><input type="radio" name="remind" data-f="remind" value="${n}" aria-label="${n} Tage" ${n === S.remind ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset><div class="wka bkl"><button class="quiet hot" data-a="export">Backup erstellen</button><button class="quiet hot" data-a="import">Backup importieren</button></div></section>
      <button class="quiet mid" data-a="sources">Quellen</button></div>`;
  },
  profEdit() {
    return `<div class="narrow">${headBack('Profil bearbeiten', 'toProf')}<section class="bare pf">${profileForm(false)}<button class="quiet mid hot free" data-a="saveProf">Speichern</button></section></div>`;
  },
  over() {
    const p = S.profile;
    return `<div class="row top hey"><div><h1>${p.name ? 'Hallo ' + esc(p.name) : 'Übersicht'}</h1><p class="soft">${new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></div>${flame()}</div>${installHint()}<div class="cols">
      ${todayCard()}
      ${S.active ? runCard() : ''}
      ${feed()}${friendFeed()}
      </div>${backupDue() ? '<p class="soft">Deine Daten liegen nur auf diesem Gerät. Leg im Profil wieder ein Backup an.</p>' : ''}`;
  },
  food() {
    const d = V.d ||= L.day(), log = dayLog(d);
    return `<h1>Ernährung</h1>${dayNav(d)}
      ${aimPick(d)}
      ${kcalCard(d)}
      <section class="card meals" aria-label="Mahlzeiten">${MEALS.map((m, k) => { const x = log.filter(e => e.meal === k), t = L.total(x), on = openMeal === k && x.length;
        const head = `<b>${m}</b><span class="soft">${int(t.kcal)} kcal</span>`;
        return `<div class="meal"><div class="mrow">${x.length ? `<button class="mhead" data-a="meal" data-n="${k}" aria-expanded="${!!on}">${head}</button>` : `<div class="mhead">${head}</div>`}<button class="icon plus" data-a="addFood" data-n="${k}" aria-label="Zu ${m} hinzufügen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div>
        ${on ? `<div class="list">${x.map(e => `<div class="swipe" data-k="entry" data-id="${esc(e.id)}">${delX(e.name)}<div class="front"><button data-a="entry" data-id="${esc(e.id)}"><span>${esc(e.name)}</span><span class="soft">${[amountText(e), int(e.kcal) + ' kcal', int(e.p) + ' g Protein', int(e.c) + ' g KH', int(e.f) + ' g Fett'].filter(Boolean).map(x => x.replace(/ /g, '\u00a0')).join(' · ')}</span></button></div></div>`).join('')}</div>` : ''}</div>`; }).join('')}${waterRow(d)}</section>${suppCard(d)}${weightCard()}`;
  },
  // Durchschnitt der gegessenen Kalorien, ohne den heutigen Tag
  eaten() {
    const wk = avgTab === 'week', { list, n, avg } = L.eatenAvg(S, L.day(), wk);
    return `<div class="narrow">${headBack('Gegessene Kalorien', 'toFood')}<div class="aims sw" role="group" aria-label="Zeitraum">${[['last', 'Letzte 7 Tage'], ['week', 'Aktuelle Woche']].map(([k, t]) => `<button data-a="avgTab" data-id="${k}" aria-pressed="${k === avgTab}">${t}</button>`).join('')}</div>
      ${avg == null ? `<p class="soft avg">${list.length ? 'Keine Einträge in diesem Zeitraum' : 'Diese Woche ist noch kein Tag abgeschlossen'}</p>` : `<div class="avg"><p class="big">${int(avg)} kcal</p><p class="soft">Durchschnitt aus ${n === list.length ? n : `${n} von ${list.length}`} ${list.length === 1 ? 'Tag' : 'Tagen'}</p></div>`}
      ${list.length ? `<div class="bare rows">${list.map(x => `<div class="avr"><span>${new Date(noon(x.d)).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</span><b>${x.kcal == null ? '–' : int(x.kcal)}</b></div>`).join('')}</div>` : ''}${avg == null ? '' : `<div class="kct"><div class="aims sw" role="group" aria-label="Diagramm">${[['bar', 'Balken', '<path d="M5 20v-8M12 20V4M19 20v-11"/>'], ['line', 'Linie', '<path d="M3 16l6-7 5 5 7-9"/>']].map(([k, t, p]) => `<button data-a="kcalChart" data-id="${k}" aria-label="${t}" aria-pressed="${k === chartKind()}">${ICON(p)}</button>`).join('')}</div><span class="soft"><svg class="dash" viewBox="0 0 23 2" aria-hidden="true"><path d="M0 1h23"/></svg>Durchschnitt</span></div><svg id="kch" class="kch" role="img" aria-label="Gegessene Kalorien je Tag, Durchschnitt ${int(avg)} kcal"></svg>`}</div>`;
  },
  goals() {
    const today = L.day(), k = L.kcalDay(S, V.d), now = S.phases[S.phases.length - 1];
    return `<div class="narrow">${headBack('Ziele bearbeiten', 'toFood')}<section class="bare ziel"><div class="zkopf"><div><h2><label for="goal">Tägliches Kalorienziel</label></h2><p class="big"><input id="goal" data-f="goal" inputmode="numeric" autocomplete="off" enterkeyhint="done" maxlength="7" placeholder="Ziel" aria-describedby="ge"><span>kcal</span></p></div>
      <div id="torte" aria-hidden="true"><svg viewBox="0 0 48 48">${['p', 'c', 'f'].map(m => `<circle class="m${m}" id="w${m}" cx="24" cy="24" r="20.5" pathLength="100" transform="rotate(-90 24 24)"/>`).join('')}</svg></div></div><p class="err" id="ge" role="status"></p>
      <div id="teile">${['p', 'c', 'f'].map(m => `<div class="macro"><label for="m${m}"><span class="key m${m}"></span>${NAMES[m]}</label><span class="soft" id="i${m}"></span><span class="gram"><input id="m${m}" data-f="macro" data-n="${m}" inputmode="numeric" autocomplete="off" aria-describedby="i${m} em">g</span></div>`).join('')}<p class="err" id="em" role="status"></p></div>
      <div class="macro"><label for="fib"><span class="key mb"></span>Ballaststoffe</label><span class="gram"><input id="fib" data-f="fiber" inputmode="numeric" autocomplete="off" value="${int(k.fiber)}" aria-describedby="fe">g</span></div><p class="err" id="fe" role="status"></p></section>
      <section class="bare zph"><h2>Ernährungsziel</h2><div class="grid two sup mitte"><label>Ziel<select id="pha">${Object.entries(AIM).map(([v, t]) => `<option value="${v}" ${v === (now?.aim || 'cut') ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label>Beginn<input id="phd" type="date" value="${today}" max="${today}"></label></div><div class="zpl"><button class="quiet mid hot free" data-a="addPh">Phase eintragen</button></div>
      ${[...S.phases].reverse().map(x => `<div class="row top mid phz"><span>Ab ${dstr(noon(x.d))}: <b>${AIM[x.aim]}</b></span><button class="icon pen" data-a="rmPh" data-id="${x.d}" aria-label="${AIM[x.aim]} ab ${dstr(noon(x.d))} löschen">${ICON('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>`).join('')}</section></div>`;
  },
  weights() {
    const b = [...S.body].sort((x, y) => x.d.localeCompare(y.d)), mons = [...new Set(b.map(x => x.d.slice(0, 7)))].reverse(), r1 = v => (Math.round(v * 10) / 10).toLocaleString('de-DE');
    return `<div class="narrow">${headBack('Gewichtseinträge', 'toWeight')}${mons.map((m, i) => { const l = b.filter(x => x.d.startsWith(m)), vor = b[b.indexOf(l[0]) - 1] || (l.length > 1 ? l[0] : null); // Bilanz: letzter Wert des Monats gegen den letzten davor
      return `<details class="bare mon" ${m === (V.mon || mons[0]) || !i ? 'open' : ''}><summary><b>${new Date(noon(m + '-01')).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}${ICON('<path d="M6 9l6 6 6-6"/>')}</b><span class="soft mbil">${[vor && `${signed(l[l.length - 1].kg - vor.kg)} kg`, `Ø ${r1(l.reduce((a, x) => a + x.kg, 0) / l.length)} kg`, `${l.length} ${l.length === 1 ? 'Eintrag' : 'Einträge'}`].filter(Boolean).join(' · ')}</span></summary>
        ${[...l].reverse().map(x => `<div class="swipe" data-k="body" data-id="${x.d}">${delX('Gewicht vom ' + dstr(noon(x.d)))}<div class="front"><button class="went" data-a="weigh" data-id="${x.d}"><span>${new Date(noon(x.d)).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long' })}</span><b>${fmt(x.kg)} kg</b></button></div></div>`).join('')}</details>`; }).join('') || '<p class="soft">Noch keine Einträge</p>'}</div>`;
  },
  supps() {
    const l = L.suppList(S);
    return `<div class="narrow">${headBack('Supplements', 'toFood')}${l.length ? `<section class="bare rows supps">${l.map((x, k) => { const n = esc(x.name); return `<div class="swipe" data-k="supp" data-id="${esc(x.id)}">${delX(x.name)}<div class="skr front"><div><b>${n}</b><span class="soft">${[doseText(x), !x.on ? 'pausiert' : x.week ? 'einmal pro Woche' : 'täglich'].filter(Boolean).join(' · ')}</span></div><div class="skb">${moveBtns('suppMove', x.id, n, k, l.length)}<button class="icon pen" data-a="suppEdit" data-id="${esc(x.id)}" aria-label="${n} bearbeiten">${ICON(PEN)}</button></div></div></div>`; }).join('')}</section>` : '<p class="soft">Noch keine Supplements</p>'}
      <button class="quiet mid hot" data-a="suppEdit">Eigenes Supplement hinzufügen</button></div>`;
  },
  foodForm() {
    const f = V.f, q = V.mode === 'quick', e = V.mode === 'entry', free = q || e, amt = e && f.amount != null, own = S.foods.some(x => x.id === f.id), pu = f.pu || f.unit;
    // Der Hinweistext steht im leeren Feld; ist es ausgefüllt, erscheint er klein darüber
    const nu = (id, t, k) => fl(id, t, fmt(f[k])), opt = (l, on) => l.map(([v, t]) => `<option value="${v}" ${v === on ? 'selected' : ''}>${t}</option>`).join('');
    return `${headBack(q ? 'Nährwerte eintragen' : e ? 'Eintrag ändern' : own || f.src || f.id.startsWith('b-') ? 'Nährwerte anpassen' : 'Selbst hinzufügen', e ? 'toFood' : 'toPick')}<div class="sup skp ff">
      ${fl('fn', q ? 'Name (optional)' : 'Name', esc(f.name), 'maxlength="80"')}
      ${free ? '' : `${fl('fb', 'Marke (optional)', esc(f.brand || ''), 'maxlength="60"')}${f.code ? `<p class="soft">Barcode ${esc(f.code)}</p>` : ''}
      <div class="grid two"><label class="fl"><span>Nährwerte gelten je</span><select id="fu">${opt([['g', '100 g'], ['ml', '100 ml'], ['Stück', 'Stück'], ['Portion', 'Portion']], f.unit)}</select></label>
      <div class="fpo"><label for="fport">Übliche Portion</label><input id="fport" inputmode="decimal" autocomplete="off" placeholder="Menge" value="${fmt(f.portion)}"><select id="fpu" aria-label="Einheit der üblichen Portion">${opt(['g', 'ml', 'Stück', 'Portion'].map(u => [u, u]), pu)}</select></div></div>`}
      ${amt ? fl('famt', cntLabel(f), fmt3(cntOf(f))) : ''}
      ${nu('fkcal', 'Kalorien (kcal)', 'kcal')}${nu('fp', 'Protein (g)', 'p')}
      <div class="grid two">${nu('fc', 'Kohlenhydrate (g)', 'c')}${nu('fsug', 'davon Zucker (g)', 'sug')}</div>
      <div class="grid two">${nu('ff', 'Fett (g)', 'f')}${nu('fsat', 'davon gesättigt (g)', 'sat')}</div>
      ${nu('ffib', 'Ballaststoffe (g)', 'fib')}
      ${e ? `<label class="fl"><span>Mahlzeit</span><select id="fmeal">${opt(MEALS.map((m, k) => [k, m]), f.meal)}</select></label>` : ''}</div>
      ${amt ? '<p class="soft">Änderst du die Menge, rechnet die App die Nährwerte passend um.</p>' : ''}
      <button class="quiet mid hot free" data-a="saveFood">Speichern</button>
      ${e ? '<button class="quiet mid" data-a="delEntry">Eintrag löschen</button>' : own ? '<button class="quiet mid" data-a="delFood">Lebensmittel löschen</button>' : ''}`;
  },
  prof() {
    const p = S.profile;
    return `<div class="row top"><h1>Profil</h1><button class="icon gear" data-a="settings" aria-label="Einstellungen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.1 4.9L10.3 2.1L13.7 2.1L13.9 4.9L15.7 5.7L17.8 3.9L20.1 6.2L18.3 8.4L19.1 10.1L21.9 10.3L21.9 13.7L19.1 13.9L18.3 15.6L20.1 17.8L17.8 20.1L15.7 18.3L13.9 19.1L13.7 21.9L10.3 21.9L10.1 19.1L8.4 18.3L6.2 20.1L3.9 17.8L5.7 15.6L4.9 13.9L2.1 13.7L2.1 10.3L4.9 10.1L5.7 8.3L3.9 6.2L6.2 3.9L8.3 5.7z"/><circle cx="12" cy="12" r="3"/></svg></button></div>${broken ? '<section class="card"><h2>Speicher nicht lesbar</h2><p>Die gespeicherten Daten sind beschädigt. Sichere sie zuerst als Rohdatei, bevor du neu beginnst.</p><button class="wide" data-a="raw">Rohdatei sichern</button><button class="wide" data-a="wipe">Neu beginnen</button></section>' : ''}
      ${ready() ? `<section class="card id">${face(p)}<div><h2>${esc(p.name)}</h2><p>${SEX[p.sex] ? SEX[p.sex] + ' · ' : ''}${L.age(p.bday)} Jahre · ${fmt(p.height)}&nbsp;cm</p>${lastKg() ? `<p>Aktuelles Gewicht: <button class="link" data-a="weight" aria-label="${fmt(lastKg().kg)} kg, zum Gewichtsverlauf">${fmt(lastKg().kg)} kg</button></p>` : ''}</div><p class="count"><span>Abgeschlossene Workouts</span><b>${S.sessions.length}</b></p></section><button class="quiet" data-a="editProf">Profil bearbeiten</button>${friendRow()}` : ''}
      ${!broken && backupDue() ? `<section class="card" id="due"><h2>Backup fällig</h2><p class="soft">${S.backup ? 'Letztes Backup ' + ago(S.backup) : 'Noch kein Backup'}</p><button class="quiet mid hot free" data-a="export">Jetzt sichern</button></section>` : ''}
      <div class="foot"><button class="text" data-a="wipe">Alle Daten löschen</button><p class="soft">Version ${VERSION}</p></div>`;
  }
});

const AIM = { cut: 'Cut', maintain: 'Maintain', bulk: 'Bulk', none: 'Ohne Ziel' };
const RANGES = { w1: ['1 Woche', 7], m1: ['1 Monat', 30], m3: ['3 Monate', 91], m6: ['6 Monate', 182], y1: ['1 Jahr', 365], max: ['Gesamt', 0] };
const SHORT = { day: '2-digit', month: '2-digit', year: '2-digit' };
let range = 'max';
const signed = v => { const r = Math.round(v * 10) / 10; return (r > 0 ? '+' : r < 0 ? '−' : '±') + fmt(Math.abs(r)); };

// Ring: Anteil des Tagesbudgets (Ziel plus verbrannt), der schon gegessen ist.
// Balken für einen Nährstoff. parts teilt den Balken auf: [[Klasse, Name, Gramm]]
function prog(m, name, ate, goal, parts) {
  const w = g => goal > 0 ? g / Math.max(goal, ate) * 100 : g ? 100 : 0;
  return `<div class="prog"><div class="row top"><span>${name}${goal > 0 ? ` <span class="pct">${Math.round(ate / goal * 100)} %</span>` : ''}</span><span><b>${int(ate)}</b>${goal == null ? '' : ` von ${int(goal)}`} g</span></div>${goal == null ? '' : `<div class="track">${(parts?.length ? parts : [['m' + m, '', ate]]).map(p => `<i class="${p[0]}" data-w="${w(p[2])}"></i>`).join('')}</div>`}${parts?.length ? `<p class="soft split">${parts.map(p => `<span><span class="key ${p[0]}"></span>${int(p[2])} g ${p[1]}</span>`).join('')}</p>` : ''}</div>`;
}
// Fett aufgeteilt; Einträge ohne Angabe zählen als unbekannt statt als ungesättigt
const fatParts = k => k.ate.f > 0 ? [['mf', 'ungesättigt', k.more.uns], ['ms', 'gesättigt', k.more.sat], ['mu', 'unbekannt', k.more.rest]].filter(p => p[0] !== 'mu' || Math.round(p[2]) > 0) : null;
const delX = name => `<button class="del" data-a="swDel" aria-label="${esc(name)} löschen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
const TICK = '<span class="sdot" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg></span>';
const doseText = x => x.dose ? `${x.dose.toLocaleString('de-DE')} ${x.unit}` : '';
// Pfeile zum Verschieben in einer Liste; nach dem Verschieben bleibt der Fokus am selben Eintrag
const moveBtns = (a, id, n, k, len) => `<button class="icon" data-a="${a}" data-id="${esc(id)}" data-n="-1" ${k ? '' : 'disabled'} aria-label="${n} nach oben">↑</button><button class="icon" data-a="${a}" data-id="${esc(id)}" data-n="1" ${k < len - 1 ? '' : 'disabled'} aria-label="${n} nach unten">↓</button>`;
const refocusMove = (a, d) => { const b = [...document.querySelectorAll(`[data-a=${a}]`)].filter(q => q.dataset.id === d.id); (b.find(q => q.dataset.n === d.n && !q.disabled) || b.find(q => !q.disabled))?.focus({ preventScroll: true }); };
const suppRow = (a, x, on, info) => `<button class="supp" role="checkbox" aria-checked="${on}" data-a="${a}" data-id="${esc(x.id)}">${TICK}<span>${esc(x.name)}${info ? `<span class="soft sinfo">${info}</span>` : ''}</span></button>`;
// Wasser als fünfte Zeile der Mahlzeiten: + trägt 250 ml ein, Antippen klappt Korrektur, 500 ml und Ziel auf
const liter = ml => (Math.round(ml / 10) / 100).toLocaleString('de-DE');
function waterRow(d) {
  const w = L.waterDay(S, d), on = openMeal === 4;
  return `<div class="meal water"><div class="mrow"><button class="mhead" data-a="meal" data-n="4" aria-expanded="${on}"><b>Wasser</b><span class="soft">${liter(w.ml)} von ${liter(w.goal)} L</span></button><button class="icon plus" data-a="drink" data-id="250" aria-label="250 ml Wasser hinzufügen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div>
      <div class="track"><i class="mw" data-w="${Math.min(100, w.ml / w.goal * 100)}"></i></div>${on ? `<div class="wbtn"><button data-a="drink" data-id="-250" ${w.ml ? '' : 'disabled'}>− 250 ml</button><button data-a="drink" data-id="500">+ 500 ml</button><button data-a="water">Ziel ändern</button></div>` : ''}</div>`;
}
function suppCard(d) {
  const l = L.suppList(S).filter(x => x.on);
  return `${l.length ? `<section class="stiles" aria-label="Supplements">${l.map(x => suppRow('takeSupp', x, L.isTaken(S, x, d), [doseText(x), x.week ? 'wöchentlich' : ''].filter(Boolean).join('<br>'))).join('')}</section>` : ''}<button class="quiet" data-a="supps">Supplements anpassen</button>`;
}
const kcalCard = d => `${kcalBox(L.kcalDay(S, d), true)}<button class="quiet" data-a="goals">Ziele bearbeiten</button>`;
// Kalorien und Makros eines Tages; own: eigener Tag, „Gegessen“ und „Verbrannt“ lassen sich antippen
function kcalBox(k, own) {
  const over = k.left != null && Math.round(k.left) < 0, U = 2 * Math.PI * 52;
  return `<section class="card kcal ${over ? 'over' : ''}"><div class="balance"><div class="ring"><svg viewBox="2.5 2.5 115 115" aria-hidden="true"><circle class="bg" cx="60" cy="60" r="52"/>${k.part > 0 ? `<circle class="fg" cx="60" cy="60" r="52" transform="rotate(-90 60 60)" stroke-dasharray="${(U * k.part).toFixed(1)} ${U.toFixed(1)}"/>` : ''}</svg>
      <p><b>${int(Math.abs(k.left ?? k.eaten))}</b><span>${k.left == null ? 'kcal gegessen' : over ? 'kcal über Ziel' : 'kcal übrig'}</span></p></div>
    <div class="trio"><div><span>Ziel</span><b>${k.goal ? int(k.goal) : '–'}</b></div>${own ? `<button data-a="eaten" aria-label="Gegessen ${int(k.eaten)} kcal, Durchschnitt ansehen"><span>Gegessen</span><b>${int(k.eaten)}</b></button>` : `<div><span>Gegessen</span><b>${int(k.eaten)}</b></div>`}${own ? `<button data-a="setBurn" aria-label="Verbrannt ${int(k.burned)} kcal, ändern"><span>Verbrannt</span><b>${int(k.burned)}</b></button>` : `<div><span>Verbrannt</span><b>${int(k.burned)}</b></div>`}</div></div>
    ${['p', 'c', 'f'].map(m => prog(m, NAMES[m], k.ate[m], k.macros?.[m], m === 'f' ? fatParts(k) : null)).join('')}${prog('b', NAMES.fib, k.more.fib, k.fiber)}</section>`;
}

// Ringstück von Anteil a bis b, beginnend oben. Die runden Enden ragen je 1,95 % über den Strich hinaus, dazwischen bleibt eine kleine Lücke.
const arc = (el, a, b) => { const w = b - a, voll = w > .9995, pad = voll ? 0 : Math.min(2.6, w * 50 - .005); el.style.display = w < .0005 ? 'none' : ''; el.setAttribute('stroke-dasharray', voll ? 'none' : `${(w * 100 - 2 * pad).toFixed(2)} 200`); el.setAttribute('stroke-dashoffset', (-(a * 100 + pad)).toFixed(2)); };
function showSplit(m, K, skip) {
  const kc = { p: Math.round(m.p * 4), f: Math.round(m.f * 9) }, pc = { p: Math.round(kc.p / K * 100), f: Math.round(kc.f / K * 100) }; kc.c = K - kc.p - kc.f; pc.c = 100 - pc.p - pc.f;
  let at = 0; for (const k of ['p', 'c', 'f']) { arc($('#w' + k), at, at += kc[k] / K); $('#i' + k).textContent = `${int(kc[k])} kcal · ${pc[k]} %`; if (k !== skip) { $('#m' + k).value = int(m[k]); $('#m' + k).removeAttribute('aria-invalid'); } }
}
// Ausgangswerte beim Antippen eines Feldes, damit Zwischenstände beim Tippen nichts verfälschen.
let macroBase = null;
// Kalorienziel direkt im Feld ändern. Gültige Werte gelten sofort, immer gerechnet vom Stand beim Antippen; leer heißt kein Ziel, aber erst beim Verlassen des Feldes.
let goalBase = null;
const goalNow = () => goalBase ||= { targets: S.targets, k: L.kcalDay(S, V.d) };
const goalK = v => { const n = num(v.replace(/[.\s]/g, '')); return n >= 500 && n <= 9000 ? Math.round(n) : null; };
function setGoal(K) {
  const { targets, k } = goalNow(), m = k.macros || (K ? L.startSplit(K, lastKg()?.kg) : null), n = K ? L.split(K, m.p, m.f) : { p: null, f: null };
  S.targets = K === (k.goal || 0) ? targets : L.setDay(targets, V.d, { kcal: K, p: n.p, f: n.f }); save();
}
function showGoal(typing) {
  const k = L.kcalDay(S, V.d), el = $('#goal'); $('#teile').hidden = $('#torte').hidden = !k.goal; if (k.goal) showSplit(k.macros, k.goal);
  if (!typing) el.value = k.goal ? int(k.goal) : ''; const t = el.value || 'Ziel'; el.style.width = Math.max(2, t.replace(/\./g, '').length + (t.includes('.') ? .5 : 0)) + .3 + 'ch';
}
// Eigener Kalender: ein Fenster, ein Tipp auf den Tag genügt. Punkte zeigen Tage mit Essenseinträgen.
function askDay(cur) {
  return new Promise(res => {
    const d = $('#dlg'), today = L.day(), end = lastDay(), has = new Set((V.tab === 'skin' ? S.skinDone : S.log).map(e => e.d)); let m = cur.slice(0, 7), out = null;
    const show = () => {
      const first = m + '-01', name = new Date(noon(first)).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }), gap = (new Date(noon(first)).getDay() + 6) % 7, days = [];
      for (let x = first; x.slice(0, 7) === m; x = L.shift(x, 1)) days.push(x);
      d.innerHTML = `<div class="row top mid"><button class="icon" data-m="-1" aria-label="Vorheriger Monat" ${m <= '2000-01' ? 'disabled' : ''}>‹</button><h2 aria-live="polite">${name}</h2><button class="icon" data-m="1" aria-label="Nächster Monat" ${m >= end.slice(0, 7) ? 'disabled' : ''}>›</button></div>
        <div class="days7">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(t => `<span aria-hidden="true">${t}</span>`).join('')}${'<span></span>'.repeat(gap)}${days.map(x => `<button value="${x}" class="${has.has(x) ? 'has' : ''}" ${x > end ? 'disabled' : ''} ${x === today ? 'aria-current="date"' : ''} aria-pressed="${x === cur}" aria-label="${new Date(noon(x)).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${has.has(x) ? ', mit Einträgen' : ''}">${+x.slice(8)}</button>`).join('')}</div>
        <div class="row"><button class="quiet hot grow" value="${today}">Heute</button><button class="quiet grow" value="">Abbrechen</button></div>`;
    };
    d.onclick = e => {
      const b = e.target.closest('button'); if (!b) { if (e.target === d) d.close(); return; }
      if (b.dataset.m) { const n = b.dataset.m; m = (n > 0 ? L.shift(m + '-28', 7) : L.shift(m + '-01', -1)).slice(0, 7); show(); const k = d.querySelector(`[data-m="${n}"]`); (k.disabled ? d.querySelector(`[data-m="${-n}"]`) : k).focus(); return; }
      out = b.value || null; d.close();
    };
    d.oncancel = null; d.onclose = () => { d.classList.remove('cal'); res(out); };
    d.classList.add('cal'); show(); d.showModal(); d.querySelector('[aria-pressed=true]').focus();
  });
}
// Die Auswahl gilt ab dem angezeigten Tag und bleibt an allen folgenden Tagen bestehen, bis sie geändert wird.
function aimPick(d) {
  const cur = S.phases.filter(x => x.d <= d).pop();
  return `<div class="aims sw" role="group" aria-label="Ernährungsziel">${['cut', 'maintain', 'bulk'].map(k => `<button data-a="aim" data-id="${k}" aria-pressed="${cur?.aim === k}">${AIM[k]}</button>`).join('')}</div>`;
}

// Gegessene Kalorien je Tag als Balken oder Linie, gestrichelt der Durchschnitt
function drawKcal(c) {
  const { list, avg } = L.eatenAvg(S, L.day(), avgTab === 'week'), line = chartKind() === 'line', p = [...list].reverse(), vs = p.filter(x => x.kcal != null).map(x => x.kcal), mn = line ? Math.min(...vs) : 0, mx = Math.max(...vs, 100);
  // Balken beginnen immer bei 0, die Linie zeigt den Ausschnitt rund um die Werte
  const st = [50, 100, 200, 500, 1000, 2000, 5000, 10000].find(q => Math.ceil(mx / q) - Math.floor(mn / q) <= 4) || 50000; let lo = Math.floor(mn / st) * st, hi = Math.ceil(mx / st) * st;
  if (lo === hi) { lo = Math.max(0, lo - st); hi += st; } // alle Werte gleich: Achse braucht trotzdem eine Spanne
  const W = c.clientWidth || 351, H = 230, l = 44, T = 10, B = H - 42, sw = (W - l) / p.length, X = i => l + sw * (i + .5), Y = v => B - (v - lo) / (hi - lo) * (B - T), f1 = v => v.toFixed(1), bw = Math.min(26, sw * .56);
  let g = ''; for (let v = lo; v <= hi; v += st) g += `<path class="kg" d="M${l} ${f1(Y(v))}H${W}"/><text class="kv" x="${l - 8}" y="${f1(Y(v) + 4)}">${v}</text>`;
  p.forEach((x, i) => { const q = new Date(noon(x.d)); g += `<text class="kd" x="${f1(X(i))}" y="${B + 18}">${q.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '')}</text><text class="kt" x="${f1(X(i))}" y="${B + 34}" font-size="${f1(Math.min(11.5, sw * .28))}">${q.getDate()}.${q.getMonth() + 1}.</text>`; });
  if (line) {
    const all = [[]]; p.forEach((x, i) => x.kcal == null ? all.push([]) : all[all.length - 1].push([f1(X(i)), f1(Y(x.kcal))])); const on = all.filter(s => s.length);
    on.forEach((s, i) => { const d = 'M' + s.map(a => a.join(' ')).join('L'), e = s[s.length - 1], n = on[i + 1]?.[0]; if (s.length > 1) g += `<path class="ka" d="${d}L${e[0]} ${B}L${s[0][0]} ${B}Z"/><path class="kl" d="${d}"/>`; if (n) g += `<path class="kgap" d="M${e.join(' ')}L${n.join(' ')}"/>`; });
    g += `<path class="km" d="M${l} ${f1(Y(avg))}H${W}"/>` + on.flat().map(a => `<circle cx="${a[0]}" cy="${a[1]}" r="5"/>`).join('');
  } else {
    p.forEach((x, i) => { const h = x.kcal == null ? 0 : B - Y(x.kcal), r = Math.min(4, h); if (h > 0) g += `<path class="kb" d="M${f1(X(i) - bw / 2)} ${B}v${f1(r - h)}q0 ${f1(-r)} 4 ${f1(-r)}h${f1(bw - 8)}q4 0 4 ${f1(r)}v${f1(h - r)}Z"/>`; });
    g += `<path class="km" d="M${l} ${f1(Y(avg))}H${W}"/>`;
  }
  c.setAttribute('viewBox', `0 0 ${W} ${H}`); c.innerHTML = g;
}
// Gewichtsverlauf: weiche Linie mit Farbverlauf, Farbe je Ernährungsphase, schmales Phasenband über der Zeitachse
function drawFine(c) {
  const { pts, from, to, spans } = V.chart, W = c.clientWidth, H = 230, l = 6, r = 38, t = 14, b = 38, e = pts[pts.length - 1], vs = pts.map(p => p.v), mn = Math.min(...vs), mx = Math.max(...vs);
  const st = [.5, 1, 2, 5, 10, 20, 50, 100].find(q => Math.ceil((mx + q * .15) / q) - Math.floor((mn - q * .15) / q) <= 4) || 200, lo = Math.floor((mn - st * .15) / st) * st, hi = Math.ceil((mx + st * .15) / st) * st;
  const R = W - r, X = q => to === from ? (l + R) / 2 : l + (q - from) / (to - from) * (R - l), Y = v => H - b - (v - lo) / (hi - lo) * (H - t - b), P = pts.map(p => [X(p.t), Y(p.v)]), f1 = v => v.toFixed(1);
  // Monotone Kurve: verläuft weich, schießt aber nie über die Messwerte hinaus
  const s = P.slice(1).map((p, i) => (p[1] - P[i][1]) / (p[0] - P[i][0])), m = P.map((p, i) => !s.length ? 0 : i === 0 ? s[0] : i === P.length - 1 ? s[i - 1] : s[i - 1] * s[i] <= 0 ? 0 : 2 * s[i - 1] * s[i] / (s[i - 1] + s[i]));
  const line = `M${f1(P[0][0])} ${f1(P[0][1])}` + P.slice(1).map((p, i) => { const q = P[i], h = (p[0] - q[0]) / 3; return `C${f1(q[0] + h)} ${f1(q[1] + m[i] * h)} ${f1(p[0] - h)} ${f1(p[1] - m[i + 1] * h)} ${f1(p[0])} ${f1(p[1])}`; }).join('');
  const area = P.length > 1 ? `${line}L${f1(P[P.length - 1][0])} ${H - b}L${f1(P[0][0])} ${H - b}Z` : '', zone = spans ? spans.map((z, i, a) => ({ aim: z.aim, x0: i ? Math.max(l, X(z.t0)) : l, x1: i < a.length - 1 ? X(z.t1) : R })) : [{ aim: '', x0: l, x1: R }];
  const long = to - from > 300 * 864e5, lab = q => new Date(q).toLocaleDateString('de-DE', long ? { month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' }), last = zone[zone.length - 1].aim, n = Math.round((hi - lo) / st);
  c.setAttribute('viewBox', `0 0 ${W} ${H}`); c.setAttribute('aria-label', `Körpergewicht: von ${fmt(pts[0].v)} auf ${fmt(e.v)} kg, ${pts.length} ${pts.length === 1 ? 'Eintrag' : 'Einträge'}`);
  c.innerHTML = Array.from({ length: n + 1 }, (_, i) => lo + i * st).map(v => `<line class="g" x1="${l}" x2="${R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${W}" y="${Y(v) + 4}" text-anchor="end">${fmt(v)}</text>`).join('')
    + zone.map((z, i) => { const w = Math.max(0, z.x1 - z.x0), x0 = i ? z.x0 : 0, x1 = i < zone.length - 1 ? z.x1 : W; return `<clipPath id="z${i}"><rect x="${x0}" y="0" width="${Math.max(0, x1 - x0)}" height="${H}"/></clipPath><linearGradient id="a${i}" x1="0" y1="${t}" x2="0" y2="${H - b}" gradientUnits="userSpaceOnUse"><stop class="${z.aim}" offset="0" stop-opacity=".38"/><stop class="${z.aim}" offset="1" stop-opacity="0"/></linearGradient><g class="${z.aim}" clip-path="url(#z${i})"><path class="area" fill="url(#a${i})" d="${area}"/><path class="l" d="${line}"/>${P.length <= 12 ? P.slice(0, -1).map(p => `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="3"/>`).join('') : ''}</g>${spans ? `<rect class="band ${z.aim}" x="${z.x0}" y="${H - b + 7}" width="${Math.max(0, w - (i < zone.length - 1 ? 2 : 0))}" height="5" rx="2.5"/>` : ''}`; }).join('')
    + `<line class="cross" id="cross" y1="${t}" y2="${H - b}" visibility="hidden"/><g id="spot" class="${last}"><circle class="halo" r="10"/><circle class="dot" r="5"/></g>`
    + (to !== from ? [[from, l, 'start'], ...(W > 300 ? [[(from + to) / 2, (l + R) / 2, 'middle']] : []), [to, R, 'end']] : [[to, (l + R) / 2, 'middle']]).map(([q, x, a]) => `<text x="${x}" y="${H - 6}" text-anchor="${a}">${lab(q)}</text>`).join('');
  V.chart.spot = p => { const g = $('#spot'), z = spans?.find(q => p.t >= q.t0 && p.t < q.t1); g.setAttribute('transform', `translate(${f1(X(p.t))} ${f1(Y(p.v))})`); g.setAttribute('class', z ? z.aim : ''); return z; };
  V.chart.at = px => pts.reduce((a, p) => Math.abs(X(p.t) - px) < Math.abs(X(a.t) - px) ? p : a); V.chart.x = p => X(p.t); V.chart.spot(e);
}
// Tippen oder Ziehen zeigt den Wert oben an, ein Tipp daneben wieder den aktuellen Stand.
function peekFine(e, c) {
  const out = $('#read'), h = V.chart, k = $('#cross'); if (!out || !h.at) return; h.rest ??= out.innerHTML;
  if (!c) { if (e.type === 'pointerdown' && out.innerHTML !== h.rest) { out.innerHTML = h.rest; k.setAttribute('visibility', 'hidden'); h.spot(h.pts[h.pts.length - 1]); } return; }
  const p = h.at(e.clientX - c.getBoundingClientRect().left), z = h.spot(p); k.setAttribute('x1', h.x(p)); k.setAttribute('x2', h.x(p)); k.setAttribute('visibility', 'visible');
  out.innerHTML = `<b>${fmt(p.v)} kg</b><span class="soft">${dstr(p.t)}${z && z.aim !== 'none' ? ' · ' + z.name : ''}</span>`;
}
// Übersicht: die Woche von Montag bis Sonntag, darunter was heute geschafft ist
const MOVES = { train: ['Training', '<path d="M4.5 9v6M8 6.5v11M16 6.5v11M19.5 9v6M8 12h8"/>'], rest: ['Ruhetag', '<path d="M19 14.6A7.6 7.6 0 0 1 9.4 5a7.6 7.6 0 1 0 9.6 9.6z"/>'] };
const moveIcon = k => `<span class="mv ${k}" aria-hidden="true">${MOVES[k] ? ICON(MOVES[k][1]) : ''}</span>`;
const GOALS = { drop: '<path d="M12 3c3.6 4.2 6 7.4 6 11a6 6 0 0 1-12 0c0-3.6 2.4-6.8 6-11zM9.3 14.3a2.8 2.8 0 0 0 2.4 2.7"/>', food: '<path d="M12 10V6.8M9.9 13.7l-2.8 1.8M14.1 13.7l2.8 1.8"/><circle cx="12" cy="12.5" r="2.5"/><circle cx="12" cy="4.6" r="2.2"/><circle cx="5.2" cy="16.7" r="2.2"/><circle cx="18.8" cy="16.7" r="2.2"/>', pill: '<rect x="3" y="8" width="18" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="M9.2 9.2l5.6 5.6"/>' };
// Kreis: part von 0 bis 1; ganz geschlossen nur, wenn das Ziel erreicht ist (runde Enden brauchen etwas Abstand)
function pie(a, name, icon, part, note) {
  const ok = part >= 1, w = ok ? 100 : Math.min(92, Math.round(part * 100));
  return `<button class="pie ${a}${ok ? ' ok' : ''}" data-a="${a}" aria-label="${name}: ${ok ? 'erreicht' : note || (w ? 'teilweise erreicht' : 'offen')}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle class="bg" cx="24" cy="24" r="20.5"/>${w ? `<circle class="fg" cx="24" cy="24" r="20.5" pathLength="100" stroke-dasharray="${w} 100" transform="rotate(-90 24 24)"/>` : ''}<g class="ic" transform="translate(12 12)">${icon}</g></svg><b>${name}</b>${note ? `<span class="soft">${note}</span>` : ''}</button>`;
}
// Bewegte Figur je Übung aus figur.js; eigene Übungen zeigen ein Hantelsymbol. figs() füllt die Kacheln nach jedem Zeichnen
const exPic = id => FIGUR.hat(id) ? `<span class="expic" data-fig="${id}" aria-hidden="true"></span>` : `<span class="expic none" aria-hidden="true">${ICON(MOVES.train[1])}</span>`;
const figs = () => document.querySelectorAll('#v [data-fig]').forEach((e, nr) => FIGUR.beleben(e, e.dataset.fig, { klein: true, nr }));
const since = t => { const m = Math.max(0, Math.floor((Date.now() - t) / 6e4)), h = Math.floor(m / 60), d = Math.floor(h / 24); return m < 1 ? 'gerade eben' : h < 1 ? `vor ${m} ${m === 1 ? 'Minute' : 'Minuten'}` : d < 1 ? `vor ${h} ${h === 1 ? 'Stunde' : 'Stunden'}` : `vor ${d} ${d === 1 ? 'Tag' : 'Tagen'}`; };
const PIN = () => ICON('<path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'); // Ortssymbol, auch bei Freunden
const placeBtn = x => `<button class="quiet place${x.place ? '' : ' hot'}" data-a="place" data-id="${esc(x.id)}"${x.place ? ` aria-label="Ort: ${esc(x.place)}, ändern"` : ''}>${PIN()}${x.place ? esc(x.place) : 'Ort eintragen'}</button>`;
// Zeit, Volumen und Rekorde eines Trainings
const lasted = x => { const min = x.end ? Math.max(1, Math.round((x.end - x.start) / 6e4)) : 0; return !min ? '–' : min < 60 ? min + ' min' : `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')} h`; };
function trainVals(x, full, all = S.sessions) {
  const timed = i => (i.unit || exOf(i).unit) === 'Sek.', rec = L.records(all, x, timed);
  return [['Zeit', lasted(x)], ['Volumen', L.summary(x, null, timed).volume.toLocaleString('de-DE') + ' kg'], ...(full ? [['Sätze', L.summary(x, null, timed).sets]] : []), [rec === 1 ? 'Rekord' : 'Rekorde', rec]];
}
const figRow = (l, full) => `<div class="figs tf${full ? ' f4' : ''}">${l.map(([t, v]) => `<div class="soft">${esc(t)}<b>${esc(v)}</b></div>`).join('')}</div>`, trainFigs = (x, full) => figRow(trainVals(x, full), full);
// Unter dem Übungsnamen im Feed: Ausführung und Sätze ohne Aufwärmsätze
const setsOf = i => { const n = L.work(i).length; return [exOf(i).art, n ? `${n} ${n === 1 ? 'Satz' : 'Sätze'}` : 'nur Aufwärmen'].filter(Boolean).join(' · '); }, feedRow = i => `<li>${exPic(i.ex)}<span>${esc(exOf(i).name)}<small class="art">${esc(setsOf(i))}</small></span></li>`;
// Workout als Bild im Story-Format (1080 × 1920), immer dunkel, mit Profilbild, Name und Ort. Oben und unten bleibt Platz für die Bedienung von Instagram.
async function storyPic(x) {
  const p = S.profile; let pic = null; if (p.photo) try { pic = new Image(); pic.src = p.photo; await pic.decode(); } catch (e) { pic = null; }
  const c = document.createElement('canvas'), k = c.getContext('2d'), W = 1080, M = 90, TOP = 270, END = 1580, INK = '#f2f1ee', SOFT = '#a8abb0'; c.width = W; c.height = 1920;
  const font = (px, w = 400) => { k.font = `${w} ${px}px system-ui, -apple-system, sans-serif`; };
  const cut = (t, w) => { if (k.measureText(t).width <= w) return t; while (t && k.measureText(t + '…').width > w) t = t.slice(0, -1); return t.trimEnd() + '…'; };
  const text = (t, X, y, color) => { k.fillStyle = color; k.fillText(t, X, y); };
  const wrap = (t, w) => { const l = ['']; for (const q of t.split(/\s+/)) { const n = l.at(-1) ? l.at(-1) + ' ' + q : q; if (k.measureText(n).width <= w || !l.at(-1)) l[l.length - 1] = n; else l.push(q); } return l; };
  k.fillStyle = '#131416'; k.fillRect(0, 0, W, 1920); k.textBaseline = 'alphabetic';
  let px = 96, title; do { font(px, 750); title = wrap(x.name, W - 2 * M); } while ((title.length > 2 || title.some(t => k.measureText(t).width > W - 2 * M)) && (px -= 6) > 54);
  title = title.length > 2 ? [title[0], title.slice(1).join(' ')] : title;
  const many = x.items.length > 7, list = many ? x.items.slice(0, 6) : x.items, rows = list.length + many, head = 188 + title.length * px * 1.12 + 226, rh = Math.min(168, (END - TOP - head) / Math.max(1, rows)), tile = rh - 24;
  let y = TOP + Math.max(0, (END - TOP - head - rows * rh) / 2);
  // Kopf wie im Feed: Profilbild oder Anfangsbuchstabe, daneben Name, Datum und Ort
  const R = 74, hx = M + 2 * R + 34, hw = W - M - hx, l3 = x.place ? 0 : 24;
  k.save(); k.beginPath(); k.arc(M + R, y + R, R, 0, 7); k.fillStyle = '#ff9147'; k.fill(); k.clip();
  if (pic) { const q = Math.min(pic.naturalWidth, pic.naturalHeight); k.drawImage(pic, (pic.naturalWidth - q) / 2, (pic.naturalHeight - q) / 2, q, q, M, y, 2 * R, 2 * R); }
  else { font(66, 700); k.textAlign = 'center'; text([...(p.name || '').trim()][0]?.toUpperCase() || '?', M + R, y + R + 23, '#1c0c02'); }
  k.restore(); font(50, 700); text(cut(p.name || 'Du', hw), hx, y + 40 + l3, INK);
  font(36); text(cut(new Date(x.start).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), hw), hx, y + 91 + l3, SOFT);
  if (x.place) {
    k.save(); k.translate(hx - 6, y + 108); k.scale(1.6, 1.6); k.strokeStyle = SOFT; k.lineWidth = 2; k.lineJoin = 'round'; k.stroke(new Path2D('M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11zM14.3 10a2.3 2.3 0 1 1-4.6 0a2.3 2.3 0 1 1 4.6 0')); k.restore();
    text(cut(x.place, hw - 40), hx + 38, y + 139, SOFT);
  }
  y += 2 * R + 30;
  font(px, 750); for (const t of title) { y += px * 1.12; text(cut(t, W - 2 * M), M, y - px * .16, INK); }
  y += 62; const vals = trainVals(x).filter(([, v]) => v !== '0 kg' && v !== '–'), col = (W - 2 * M) / Math.max(1, vals.length);
  vals.forEach(([t, v], i) => { font(34); text(t, M + i * col, y, SOFT); font(56, 700); text(String(v), M + i * col, y + 64, t.startsWith('Rekord') ? '#ff9147' : INK); });
  y += 112; k.fillStyle = '#34373c'; k.fillRect(M, y, W - 2 * M, 2); y += 22;
  const host = document.createElement('div'); host.className = 'shf'; document.body.append(host);
  for (const i of list) {
    const ty = y + (rh - tile) / 2; k.save(); k.beginPath(); k.moveTo(M + 22, ty); k.arcTo(M + tile, ty, M + tile, ty + tile, 22); k.arcTo(M + tile, ty + tile, M, ty + tile, 22); k.arcTo(M, ty + tile, M, ty, 22); k.arcTo(M, ty, M + tile, ty, 22); k.closePath(); k.fillStyle = '#26282c'; k.fill(); k.clip();
    host.innerHTML = FIGUR.hat(i.ex) ? FIGUR.svg(i.ex, { klein: true }) : ICON(MOVES.train[1]);
    const svg = host.firstElementChild, [vx, vy, vw] = FIGUR.hat(i.ex) ? svg.getAttribute('viewBox').split(' ').map(Number) : [-4, -4, 32], z = tile / vw; k.translate(M, ty); k.scale(z, z); k.translate(-vx, -vy); k.lineJoin = k.lineCap = 'round';
    for (const p of svg.querySelectorAll('path')) {
      const d = new Path2D(p.getAttribute('d')); if (!FIGUR.hat(i.ex)) { k.strokeStyle = SOFT; k.lineWidth = 1.8; k.stroke(d); continue; }
      const g = getComputedStyle(p); if (g.fill !== 'none') { k.globalAlpha = g.opacity * g.fillOpacity; k.fillStyle = g.fill; k.fill(d); } if (g.stroke !== 'none') { k.globalAlpha = +g.opacity; k.strokeStyle = g.stroke; k.lineWidth = parseFloat(g.strokeWidth); k.stroke(d); }
    }
    k.restore(); font(46, 500); text(cut(exOf(i).name, W - 2 * M - tile - 34), M + tile + 34, y + rh / 2 - 4, INK); font(34); text(cut(setsOf(i), W - 2 * M - tile - 34), M + tile + 34, y + rh / 2 + 42, SOFT); y += rh;
  }
  host.remove(); if (many) { font(38); text(`+ ${x.items.length - 6} weitere Übungen`, M, y + rh / 2 + 14, SOFT); }
  return new Promise(r => c.toBlob(r, 'image/png'));
}
// Feed: das letzte abgeschlossene Workout; Antippen zeigt alle Sätze
function feed() {
  const x = [...S.sessions].sort((a, b) => a.start - b.start).pop(); if (!x) return '';
  return `<section class="card" id="feed" data-a="look" data-id="${esc(x.id)}"><div class="fdh">${face(S.profile)}<div><h2>${esc(S.profile.name || 'Du')}</h2><p class="soft">${int(S.sessions.length)}. Workout · ${since(x.end || x.start)}</p>${placeBtn(x)}</div><button class="icon pen shr" data-a="shareW" data-id="${esc(x.id)}" aria-label="Workout teilen">${ICON('<path d="M12 15V3.5M7.8 7.5L12 3.3l4.2 4.2M8 10.5H5.5v10h13v-10H16"/>')}</button></div>
      <h3><button>${esc(x.name)}</button></h3>${trainFigs(x)}
      <ul class="fx${x.items.length > 3 ? ' many" data-n="3" tabindex="0" role="region" aria-label="Übungen' : ''}">${x.items.map(feedRow).join('')}</ul>${likeRow(x)}</section>`;
}
// Pfeil zurück oben rechts neben der Überschrift
const backBtn = a => `<button class="icon pen lback" data-a="${a}" aria-label="Zurück">${ICON('<path d="M19.5 12h-15M11 5.5L4.5 12l6.5 6.5"/>')}</button>`, headBack = (t, a) => `<div class="row top"><h1>${t}</h1>${backBtn(a)}</div>`;
// Datum, Werte und alle Sätze eines Workouts, auch für das eines Freundes
const lookBody = (x, vals) => `<p class="soft lkd">${new Date(x.start).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${x.place ? `<span>${esc(x.place)}</span>` : ''}</p><section class="bare">${figRow(vals, true)}</section>
      ${x.items.map(i => { const e = i.unit ? i : exOf(i), nr = L.labels(L.done(i)); return `<section class="lex"><div class="lookh"><h2>${esc(e.name)}</h2>${artGroup(e) ? `<p class="soft">${esc(artGroup(e))}</p>` : ''}${exPic(i.ex)}</div><table class="wsets"><thead><tr><th scope="col">Satz</th><th scope="col">kg</th><th scope="col">${e.unit}</th></tr></thead><tbody>${L.done(i).map((q, n) => `<tr><td${q.kind ? ` class="${q.kind}" aria-label="${KIND[q.kind]}"` : ''}>${nr[n]}</td><td>${q.w ? fmt(q.w) : '–'}</td><td>${fmt(q.r)}</td></tr>`).join('')}</tbody></table></section>`; }).join('')}`;
// Alle Workouts nach Monaten, neueste zuerst; end liefert, was rechts in der Zeile steht. Der Platz in der Liste bleibt beim Zurückgehen erhalten
let listY = 0; const backTo = v => { go(v); scrollTo(0, listY); };
function workList(l, open, end) {
  let m = ''; return [...l].sort((a, b) => b.start - a.start).map(x => {
    const d = new Date(x.start), k = d.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }), h = k === m ? '' : `<h2 class="wmon">${k}</h2>`; m = k;
    return `${h}<div class="wrow"><button ${open(x)}><b>${esc(x.name)}</b><span class="soft">${d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })} · ${lasted(x)}</span></button>${end(x)}</div>`;
  }).join('');
}
views.wos = () => `${headBack('Vergangene Workouts', 'unwos')}${workList(S.sessions, x => `data-a="look" data-id="${esc(x.id)}"`, x => { const l = likers(x); return l.length ? `<span class="wlk" role="img" aria-label="${esc(l.join(', '))} gefällt das">${ICON(HEART)}<b>${l.length}</b></span>` : ''; }) || '<p class="soft">Noch keine Workouts</p>'}`;
// Ein abgeschlossenes Workout ansehen: jede Übung mit Gewicht und Wiederholungen je Satz
views.look = () => {
  const x = S.sessions.find(s => s.id === V.id); if (!x) { V = { tab: 'over' }; return views.over(); }
  return `<div class="row top"><h1>${esc(x.name)}</h1>${backBtn('unlook')}<button class="icon pen lpen" data-a="past" data-id="${esc(x.id)}" aria-label="Workout bearbeiten">${ICON(PEN)}</button></div>${lookBody(x, trainVals(x, true))}
      ${isFree(x) ? `<button class="quiet mid hot free" data-a="asRoutine" data-id="${esc(x.id)}">Als Routine speichern</button>` : ''}`;
};
// Streak oben rechts: Zahl der Tage in Folge mit vollen Kreisen; die Flamme brennt, sobald die Kreise heute voll sind
const settleDays = () => { const f = L.settle(S, L.day()); if (f !== S.full) { S.full = f; save(); } };
// Neuer Tag, während die App offen oder im Hintergrund war: Vortag werten und die Übersicht neu zeichnen
let shownDay = L.day();
const newDay = () => { if (document.hidden || shownDay === L.day()) return; if (V.tab === 'over' && !V.view && ready()) { if (!$('#dlg').open) render(true); } else { shownDay = L.day(); settleDays(); } };
document.addEventListener('visibilitychange', newDay); setInterval(newDay, 2e4);
function flame() {
  settleDays(); const d = shownDay = L.day(), n = L.streak(S, d), lit = L.allFull(S, d);
  return `<div class="flame${lit ? ' lit' : n ? ' on' : ''}" role="img" aria-label="Streak: ${n} ${n === 1 ? 'Tag' : 'Tage'}, heute ${lit ? 'alle Kreise voll' : 'noch offen'}"><svg viewBox="0 0 24 24"><path class="f1" d="M12.6 2.2c.5 3.2 5.9 6 5.9 11.6a6.5 6.5 0 0 1-13 0c0-2.6 1.3-4.5 2.6-5.9.2 1.5.9 2.5 1.9 2.9-.3-3.4.4-6.5 2.6-8.6z"/><path class="f2" d="M12.2 11.6c.3 1.6 2.8 2.5 2.8 4.9a3 3 0 0 1-6 0c0-1.2.6-2.1 1.2-2.7.2.6.5 1 .9 1.1-.1-1.2.3-2.4 1.1-3.3z"/></svg><b>${n}</b></div>`;
}
function todayCard() {
  const d = L.day(), g = L.rings(S, d), m = L.moved(S, d), at = V.wk || d, now = L.monday(at) === L.monday(d), w = L.week(S, d, at);
  return `<section class="bare" id="today"><div class="row top mid kwn"><button class="icon" data-a="week" data-id="-1" aria-label="Vorherige Woche">‹</button><h2 class="kw" aria-live="polite">${now ? 'Diese Woche – ' : ''}KW ${L.isoWeek(at)}</h2><button class="icon" data-a="week" data-id="1" aria-label="Nächste Woche" ${now ? 'disabled' : ''}>›</button></div>
      <ol class="wk">${w.map(x => { const ks = [x.trained && 'train', x.rest && 'rest'].filter(Boolean), dt = new Date(noon(x.d)); return `<li${x.d === d ? ' class="now"' : ''} aria-label="${dt.toLocaleDateString('de-DE', { weekday: 'long' })}: ${ks.map(q => MOVES[q][0]).join(' und ') || (x.d > d ? 'kommt noch' : 'kein Eintrag')}"><span aria-hidden="true">${dt.toLocaleDateString('de-DE', { weekday: 'short' }).slice(0, 2)}</span>${(ks.length ? ks : [x.d === d ? 'open' : 'empty']).map(moveIcon).join('')}</li>`; }).join('')}</ol>
      <p class="soft split wkl" aria-hidden="true">${Object.keys(MOVES).map(q => `<span>${moveIcon(q)}${MOVES[q][0]}</span>`).join('')}</p>
      ${m.trained || !now ? '' : `<div class="wka"><button class="quiet hot" data-a="restDay">${m.rest ? 'Ruhetag entfernen' : 'Ruhetag eintragen'}</button></div>`}
      <div class="tdh"><div class="pies">${pie('toTrain', 'Bewegung', MOVES.train[1], g.move)}${pie('toEat', 'Protein', GOALS.food, g.food, g.goal ? '' : 'Kein Ziel')}${'pill' in g ? pie('toSupps', 'Supplements', GOALS.pill, g.pill) : ''}${'drop' in g ? pie('toSkin', 'Skincare', GOALS.drop, g.drop) : ''}</div></div></section>`;
}
function weightCard() {
  const today = L.day(), b = [...S.body].sort((x, y) => x.d.localeCompare(y.d)), from = range === 'max' ? b[0]?.d : L.shift(today, -RANGES[range][1]), inR = b.filter(x => x.d >= from);
  const spans = inR.length ? L.spans(S.phases, from, today) : [], all = inR.length > 1 ? inR[inR.length - 1].kg - inR[0].kg : null;
  V.chart = inR.length ? { fine: true, pts: inR.map(x => ({ t: noon(x.d), v: x.kg })), unit: 'kg', label: 'Körpergewicht', from: noon(from), to: noon(today), spans: spans.some(s => s.aim !== 'none') ? spans.map(s => ({ aim: s.aim, name: AIM[s.aim], t0: noon(s.from), t1: noon(s.end) })) : null } : null;
  return `<section class="bare" id="weight" tabindex="-1"><div class="rout"><h2>Körpergewicht</h2><button class="icon plusr" data-a="weigh" aria-label="Neues Gewicht eintragen">${ICON('<path d="M12 5v14M5 12h14"/>')}</button></div>
        ${b.length ? `${inR.length ? `<p class="wnow" id="read"><b>${fmt(inR[inR.length - 1].kg)} kg</b><span class="soft">${all == null ? 'Ein Eintrag' : `${signed(all)} kg`} · ${RANGES[range][0]}</span></p><svg class="chart fine" id="chart" role="img"></svg>` : `<p>Kein Eintrag im Zeitraum „${RANGES[range][0]}“. Wähle einen längeren.</p>`}<button class="quiet mid" data-a="range">Zeitraum ändern</button>
        ${V.chart?.spans ? `<div class="phases${spans.length > 5 ? ' many" tabindex="0" role="region" aria-label="Abschnitte der Ernährungsziele' : ''}">${[...spans].reverse().map(s => { const t = L.trend(inR, s), last = L.shift(s.end, -1); return `<div class="phase"><span class="key ${s.aim}"></span><span><b>${AIM[s.aim]}</b><br><span class="soft">${dstr(noon(s.from), SHORT)} bis ${last === today ? 'heute' : dstr(noon(last), SHORT)}</span></span><span>${t ? `<b>${signed(t.diff)} kg</b>${t.week == null ? '' : `<br><span class="soft">${signed(t.week)} kg pro Woche</span>`}` : '<span class="soft">Noch zu wenig Einträge</span>'}</span></div>`; }).join('')}</div>` : ''}` : '<p class="soft">Nach deinem ersten Eintrag erscheint hier der Verlauf.</p>'}
        ${b.length ? '<button class="quiet mid" data-a="weights">Einträge ansehen und bearbeiten</button>' : ''}</section>`;
}

// Nährwerte je 100 g, 100 ml, Stück oder Portion
const calc = () => ORDER.filter(k => V.f[k] != null).map(k => `<div class="row top sum${sub(k)}"><span>${NAMES[k]}</span><span><b>${k === 'kcal' ? int(V.f[k]) : fmt(V.f[k])}</b> ${k === 'kcal' ? 'kcal' : 'g'}</span></div>`).join('');
const baseAmt = () => V.amount ? L.inBase(V.f, V.amount, V.u) : 0;
const saveText = () => { const b = baseAmt(); return (V.rec ? 'Zum Rezept hinzufügen' : 'Eintragen') + (b ? ` (${int(L.portion(V.f, b).kcal)} kcal)` : ''); };
const mlNote = () => V.f.dens || !L.unitsOf(V.f).includes('ml') || V.u === 'Portion' || ['ml', 'L'].includes(V.u) === (V.f.unit === 'ml') ? '' : '1 ml wird als 1 g gerechnet';
const setFiber = g => [...S.fiber.filter(x => x.d !== V.d), { d: V.d, g }].sort((x, y) => x.d.localeCompare(y.d));
// Fenster mit Eingabefeldern: check speichert und liefert true, wenn alles stimmt. Ergebnis: 'ja', Wert eines anderen Knopfs oder null
// Kopf eines Fensters: Titel und X; Speichern als Link; Feld mit Hinweistext, der ausgefüllt klein darüber steht
const winHead = t => `<div class="whead"><h2>${t}</h2><button class="icon pen" value="" aria-label="Schließen">${ICON('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>`, winSave = (t = 'Speichern') => `<button class="quiet mid hot free" value="ja">${t}</button>`;
const fl = (id, t, v, o = 'inputmode="decimal"') => `<label class="fl"><span>${t}</span><input id="${id}" ${o} autocomplete="off" placeholder="${t}" value="${v}"></label>`;
// Fenster öffnen, ohne dass ein Feld aktiv wird: Bildschirmtastatur und Auswahlmenü kommen erst beim Antippen
function showWin(d) {
  if (!d.querySelector('[autofocus]')) { const h = d.querySelector('h2') || d.querySelector('button'); if (h) { h.tabIndex = h.tagName === 'BUTTON' ? 0 : -1; h.setAttribute('autofocus', ''); } }
  d.showModal(); if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) document.activeElement.blur();
}
function sheet(html, check) {
  return new Promise(res => {
    const d = $('#dlg'); let out = null; const done = () => { if (check()) { out = 'ja'; d.close(); } };
    d.innerHTML = html;
    d.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.value === 'ja') done(); else { out = b.value || null; d.close(); } };
    d.onkeydown = e => { if (e.key === 'Enter' && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); done(); } };
    d.oncancel = null; d.onclose = () => { d.onkeydown = null; res(out); };
    showWin(d);
  });
}
// Fenster, das von unten hochkommt; schließen durch Wegwischen nach unten, Tipp auf den Griff oder daneben
function lowSheet(html) {
  return new Promise(res => {
    const d = $('#dlg'); let out = null, g = null, zu = false;
    const shut = v => { if (zu) return; zu = true; out = v || null; d.classList.add('zu'); d.style.transform = 'translateY(100%)'; setTimeout(() => d.close(), 180); };
    d.innerHTML = `<button class="grab" value="" aria-label="Schließen"><i></i></button>${html}`; d.classList.add('low');
    d.onclick = e => { const b = e.target.closest('button'); if (b) shut(b.value); else if (e.target === d && e.clientY < d.getBoundingClientRect().top) shut(); };
    d.oncancel = e => { e.preventDefault(); shut(); };
    d.onpointerdown = e => { g = e.isPrimary !== false && (d.classList.contains('fits') || e.target.closest('.grab')) ? { y: e.clientY, t: Date.now(), dy: 0, on: false } : null; };
    d.onpointermove = e => { if (!g || zu) return; g.dy = Math.max(0, e.clientY - g.y); if (!g.on) { if (g.dy < 8) return; g.on = true; d.classList.add('zieh'); try { d.setPointerCapture(e.pointerId); } catch {} } d.style.transform = `translateY(${g.dy}px)`; };
    d.onpointerup = d.onpointercancel = e => { const q = g; g = null; if (!q?.on) return; d.classList.remove('zieh'); swMute(); if (e.type === 'pointerup' && (q.dy > 90 || (q.dy > 25 && q.dy / (Date.now() - q.t + 1) > .5))) shut(); else d.style.transform = ''; };
    d.onclose = () => { d.classList.remove('low', 'zu', 'zieh', 'fits'); d.style.transform = ''; d.onpointerdown = d.onpointermove = d.onpointerup = d.onpointercancel = d.oncancel = null; res(out); };
    d.showModal(); d.classList.toggle('fits', d.scrollHeight <= d.clientHeight + 1);
  });
}
// Alle selbst eingetragenen Orte, zuletzt benutzte zuerst
// Zuletzt genutzte Orte zuerst, danach die übrigen gemerkten
const places = () => [...new Set([...[S.active, ...[...S.sessions].sort((a, b) => b.start - a.start)].map(s => s?.place).filter(o => S.places.includes(o)), ...S.places])];
const keepPlace = o => { if (o && !S.places.includes(o)) S.places.push(o); };
// Orte aus der Auswahl nehmen; Trainings behalten ihren Ort. Bis zum Schließen lässt sich jeder Schritt zurücknehmen
function editPlaces() {
  const l = places(), rows = () => l.map((o, i) => { const da = S.places.includes(o); return `<div class="ortr${da ? '' : ' weg'}"><span>${esc(o)}</span>${da ? `<button class="icon pen" data-i="${i}" aria-label="${esc(o)} entfernen">${ICON('<path d="M6 6l12 12M18 6L6 18"/>')}</button>` : `<button class="quiet hot" data-i="${i}" aria-label="${esc(o)} wieder aufnehmen">Rückgängig</button>`}</div>`; }).join('');
  const p = sheet(`<div class="wform frage"><div class="whead"><h2>Orte bearbeiten</h2><button class="icon pen" value="" aria-label="Zurück">${ICON('<path d="M19.5 12h-15M11 5.5L4.5 12l6.5 6.5"/>')}</button></div><div id="ol">${rows()}</div></div>`, () => true);
  $('#ol').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const i = b.dataset.i, o = l[i];
    S.places = S.places.includes(o) ? S.places.filter(q => q !== o) : [...S.places, o]; save(); $('#ol').innerHTML = rows(); $(`#ol [data-i="${i}"]`).focus();
  };
  return p;
}
// Ort wählen: bisherige Orte im Auswahlfeld, das Textfeld erscheint nur für einen neuen Ort. read() liefert den Ort oder null, wenn etwas fehlt
function placeSel(x, must) {
  const known = [...new Set([...places(), x.place].filter(Boolean))];
  return {
    html: `<label><span${must ? ' class="vh"' : ''}>Ort</span><select id="os">${x.place ? '' : '<option value="" disabled selected hidden>Ort auswählen</option>'}${known.map((n, i) => `<option value="o${i}" ${n === x.place ? 'selected' : ''}>${esc(n)}</option>`).join('')}<option value="neu">Neuer Ort</option>${x.place ? '<option value="weg">Kein Ort</option>' : ''}${S.places.length ? '<option value="edit">Orte bearbeiten</option>' : ''}</select></label><div id="on" hidden>${fl('op', 'Name des Ortes', '', 'maxlength="60"')}</div>`,
    read() {
      const v = $('#os').value, t = $('#op').value.trim(), q = v === 'neu' ? '#op' : '#os';
      if ((must && !v) || (v === 'neu' && !t)) { $(q).setAttribute('aria-invalid', 'true'); $(q).focus(); return null; }
      if (v === 'neu') keepPlace(t); return v === 'neu' ? t : !v || v === 'weg' ? '' : known[+v.slice(1)];
    },
    bind(onEdit) { $('#os').onchange = e => { if (e.target.value === 'edit') { onEdit(); $('#dlg').close(); return; } e.target.removeAttribute('aria-invalid'); $('#on').hidden = e.target.value !== 'neu'; }; },
  };
}
const refocus = (a, id) => [...document.querySelectorAll(`[data-a=${a}]`)].find(b => b.dataset.id === id)?.focus({ preventScroll: true });
const field = id => num($('#' + id).value.trim() || '0');

let avgTab = 'last'; // gewählter Zeitraum beim Durchschnitt
const chartKind = () => drafts.get('chart') === 'line' ? 'line' : 'bar'; // Balken oder Linie, bleibt auf dem Gerät gemerkt
Object.assign(actions, {
  eaten: () => go({ tab: 'food', view: 'eaten', d: V.d }),
  kcalChart(d) { drafts.set('chart', d.id === 'line' ? 'line' : null); render(true); refocus('kcalChart', d.id); },
  avgTab(d) { avgTab = d.id; render(true); refocus('avgTab', d.id); },
  day(d) { const n = L.shift(V.d, +d.n); if (n <= lastDay()) { V.d = n; render(); } },
  toFood: () => go({ tab: 'food', d: V.d }),

  meal(d) { openMeal = openMeal === +d.n ? null : +d.n; render(true); },
  addFood: d => go({ tab: 'food', d: V.d, view: 'foodPick', meal: +d.n, q: '' }),
  editFood: () => go({ ...V, view: 'foodForm', mode: 'food', fu: null, f: { ...V.f } }),
  quick: () => go({ ...V, view: 'foodForm', mode: 'quick', f: { name: V.q.trim(), kcal: null, p: null, c: null, f: null } }),
  entry(d) { const e = S.log.find(x => x.id === d.id); go({ tab: 'food', d: V.d, view: 'foodForm', mode: 'entry', f: { ...e, ...L.fill(e) } }); },
  saveFood() {
    const name = $('#fn').value.trim(), m = { kcal: field('fkcal'), p: field('fp'), c: field('fc'), f: field('ff') }, f = V.f, x = Object.fromEntries([['sat', 'fsat'], ['fib', 'ffib'], ['sug', 'fsug']].map(([k, id]) => [k, $('#' + id).value.trim() ? num($('#' + id).value) ?? NaN : null]));
    if (!name) { if (V.mode !== 'quick') return toast('Gib einen Namen ein.'); }
    if (Object.values(m).some(v => v == null)) return toast('Bitte prüfe die Nährwerte.');
    if (Object.values(x).some(Number.isNaN)) return toast('Bitte prüfe Zucker, gesättigte Fettsäuren und Ballaststoffe.');
    if (x.sug > m.c) return toast('Der Zucker kann nicht mehr sein als alle Kohlenhydrate.');
    if (x.sat > m.f) return toast('Das gesättigte Fett kann nicht mehr sein als das gesamte Fett.');
    Object.assign(m, x);
    if (!m.kcal && !m.p && !m.c && !m.f && !m.fib) return toast('Trage mindestens einen Nährwert ein.');
    if (V.mode === 'food') {
      const portion = field('fport'), unit = $('#fu').value, u = $('#fpu').value, pu = u === unit ? '' : u; if (!portion) return toast('Bitte prüfe die Portion.');
      if (!each(unit) && m.p + m.c + m.f + m.fib > 105) return toast('Protein, Kohlenhydrate, Fett und Ballaststoffe ergeben zusammen mehr als 100. Bitte prüfe die Werte.');
      const food = toStore({ ...f, name, ...m, unit, portion, pu, brand: $('#fb').value.trim(), src: '' }); S.foods = [...S.foods.filter(x => x.id !== f.id), food]; save();
      return go({ ...V, view: 'amount', f: food, ...(unit === f.unit && V.amount ? {} : { amount: portion, u }) });
    }
    if (V.mode === 'quick') S.log.push({ id: uid(), d: V.d, meal: V.meal, food: null, name: name || 'Schnelleintrag', amount: null, unit: 'g', ...m });
    else {
      const amount = f.amount == null ? null : field('famt'); if (amount === 0 || (amount == null && f.amount != null)) return toast('Bitte prüfe die Menge.');
      const all = [...L.MACROS, ...L.EXTRA], same = all.every(k => m[k] === f[k]), k = same && amount && amount !== cntOf(f) ? amount / cntOf(f) : 1;
      Object.assign(S.log.find(x => x.id === f.id), { name, ...(amount == null ? {} : recount(f, amount)), meal: +$('#fmeal').value, ...Object.fromEntries(all.map(x => [x, m[x] == null ? null : Math.round(m[x] * k * 10) / 10])) });
    }
    save(); toast('Gespeichert'); actions.toFood();
  },
  delEntry() { const id = V.f.id; actions.toFood(); actions.dropEntry(id); },
  dropBody(d) {
    const x = S.body.find(b => b.d === d); if (!x) return;
    S.body = S.body.filter(b => b !== x); V.mon = d.slice(0, 7); save(); render(true);
    toast('Eintrag gelöscht', () => { if (!S.body.some(b => b.d === d)) S.body.push(x); if (V.view === 'weights') V.mon = d.slice(0, 7); save(); if (V.view === 'weights' || !V.view) render(true); });
  },
  dropEntry(id) {
    const i = S.log.findIndex(x => x.id === id), e = S.log[i]; if (!e) return; S.log = S.log.filter(x => x.id !== id); save(); render(true);
    toast(`${e.name} gelöscht`, () => { if (S.log.some(x => x.id === id)) return; S.log.splice(Math.min(i, S.log.length), 0, e); save(); if (V.tab === 'food' && !V.view) render(true); });
  },
  swDel: () => swOpen && swDrop(swOpen),
  async delFood() { if (await ask('Lebensmittel löschen?', 'Bisherige Einträge im Tagebuch bleiben erhalten.', [['ja', 'Löschen', 'weg']]) !== 'ja') return; S.foods = S.foods.filter(x => x.id !== V.f.id); if (!foodById(V.f.id)) S.favs = S.favs.filter(x => x !== V.f.id); save(); actions.toPick(); },
  copy(d) { S.log.push(...dayLog(L.shift(V.d, -1)).filter(e => e.meal === +d.n).map(e => ({ ...e, id: uid(), d: V.d }))); save(); toast('Vom Vortag übernommen'); actions.toFood(); },
  editProf() { draft = null; go({ tab: 'prof', view: 'profEdit' }); },
  pickPic() { $('#pic').value = ''; $('#pic').click(); },
  rmPic() { draft.photo = ''; render(true); },
  settings() { draft = null; go({ tab: 'prof', view: 'settings' }); },
  toProf() { draft = null; go({ tab: 'prof' }); },
  saveProf() {
    const e = L.check(draft), first = 'kg' in draft;
    ['name', 'bday', 'sex', 'height', 'kg'].forEach(n => { const m = $('#e' + n), i = $('#d' + n); if (m) m.textContent = e[n] || ''; if (i) e[n] ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'); });
    const bad = ['name', 'bday', 'sex', 'height', 'kg'].find(n => e[n]);
    if (bad) return (bad === 'sex' ? $('input[name=sex]') : $('#d' + bad)).focus();
    Object.assign(S.profile, { name: draft.name.trim(), photo: draft.photo, bday: draft.bday, height: num(draft.height), sex: draft.sex });
    if (first) S.body = [...S.body.filter(x => x.d !== L.day()), { d: L.day(), kg: num(draft.kg) }];
    draft = null; drafts.set('profil', null); save(); navigator.storage?.persist?.(); toast(first ? 'Profil angelegt' : 'Profil gespeichert'); go({ tab: 'prof' });
  },
  weights: () => go({ tab: 'food', view: 'weights', d: V.d }),
  toWeight() { go({ tab: 'food', d: V.d }); $('#weight').scrollIntoView(); $('#weight').focus({ preventScroll: true }); },
  range() {
    const d = $('#dlg'); let out = null;
    d.innerHTML = `<div class="wform" role="group" aria-label="Zeitraum ändern"><div class="whead"><label for="zr">Zeitraum</label><button class="icon pen" value="" aria-label="Schließen">${ICON('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div><select id="zr">${Object.entries(RANGES).map(([k, r]) => `<option value="${k}" ${range === k ? 'selected' : ''}>${r[0]}</option>`).join('')}</select></div>`;
    $('#zr').onchange = e => { out = e.target.value; d.close(); };
    d.onclick = e => { const b = e.target.closest('button'); if (b) { out = b.value; d.close(); } else if (e.target === d) d.close(); };
    d.oncancel = null; d.onclose = () => { if (out) { range = out; render(true); } $('[data-a=range]')?.focus({ preventScroll: true }); };
    showWin(d);
  },
  weight() { go({ tab: 'food' }); $('#weight').scrollIntoView(); $('#weight').focus({ preventScroll: true }); },
  setAim(d, aim) { S.phases = L.setPhase(S.phases, d, aim); save(); render(true); },
  aim(d) { if (S.phases.filter(x => x.d <= V.d).pop()?.aim === d.id) return; actions.setAim(V.d, d.id); toast(`${AIM[d.id]} ab ${V.d === L.day() ? 'heute' : dstr(noon(V.d))}`); },
  async pickDay() {
    const v = await askDay(V.d);
    if (v) { V.d = v; render(); }
  },
  async setBurn() {
    const k = L.kcalDay(S, V.d);
    const v = await askValue({ title: 'Verbrannte Kalorien', text: 'Summe für diesen Tag, zum Beispiel vom Training. Sie erhöht, was du noch essen kannst.', label: 'Verbrannte kcal', attr: `inputmode="numeric" autocomplete="off" value="${k.burned || ''}"`, ok: 'Speichern', check: x => !x || (num(x) != null && num(x) <= 9000) ? '' : 'Bitte gib einen Wert zwischen 0 und 9000 kcal ein.' });
    if (v != null) { const n = Math.round(num(v) || 0); S.burn = n ? L.setDay(S.burn, V.d, { kcal: n }) : S.burn.filter(x => x.d !== V.d); save(); render(true); toast('Gespeichert'); }
  },
  supps: () => go({ tab: 'food', view: 'supps', d: V.d }),
  takeSupp(d) { S.taken = L.toggle(S, L.suppList(S).find(x => x.id === d.id), V.d); save(); render(true); refocus('takeSupp', d.id); },
  suppMove(d) { const l = L.suppList(S).map(x => ({ ...x })), k = l.findIndex(x => x.id === d.id), j = k + +d.n; if (k < 0 || !l[j]) return; [l[k], l[j]] = [l[j], l[k]]; S.supps = l; save(); render(true); refocusMove('suppMove', d); },
  async suppEdit(d) {
    const l = L.suppList(S), x = l.find(q => q.id === d.id) || { id: 's-' + uid(), name: '', on: true, own: true, dose: null, unit: 'mg', week: false }, neu = !d.id;
    const offen = sheet(`<div class="row shead" tabindex="-1" autofocus><div class="ttl"><textarea id="sn" rows="1" maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="Name" aria-label="Name">${esc(x.name)}</textarea></div><div class="sbtn"><button class="icon pen" value="" aria-label="Zurück">${ICON('<path d="M19.5 12h-15M11 5.5L4.5 12l6.5 6.5"/>')}</button>${neu ? '' : `<button class="icon pen" value="weg" aria-label="Löschen">${ICON('<path d="M6 6l12 12M18 6L6 18"/>')}</button>`}</div></div>
      <div class="grid two sup skp"><label>Dosierung<input id="sd" inputmode="decimal" autocomplete="off" value="${x.dose ? x.dose.toLocaleString('de-DE') : ''}"></label><label>Einheit<select id="su">${L.DOSES.map(u => `<option ${u === x.unit ? 'selected' : ''}>${u}</option>`).join('')}</select></label></div>
      <label class="sup skp">Einnahme<select id="sw"><option value="">Täglich</option><option value="w" ${x.on && x.week ? 'selected' : ''}>Einmal pro Woche</option>${neu ? '' : `<option value="aus" ${x.on ? '' : 'selected'}>Pausiert</option>`}</select></label><p class="err" id="se" role="status"></p>
      <button class="text" value="ja">${neu ? 'Hinzufügen' : 'Speichern'}</button>`, () => {
      const name = $('#sn').value.replace(/\s+/g, ' ').trim(), t = $('#sd').value.trim(), dose = t ? L.dose(t, $('#su').value) : null, twin = l.some(q => q.id !== x.id && q.name.toLowerCase() === name.toLowerCase());
      const e = !name ? 'Gib einen Namen ein.' : twin ? 'Dieses Supplement gibt es schon.' : t && !dose ? 'Bitte prüfe die Dosierung.' : '';
      if (e) { $('#se').textContent = e; $(!name || twin ? '#sn' : '#sd').focus(); return false; }
      const n = { ...x, name, dose, unit: $('#su').value, ...($('#sw').value === 'aus' ? { on: false } : { on: true, week: $('#sw').value === 'w' }) }; S.supps = neu ? [...l.map(q => ({ ...q })), n] : l.map(q => q.id === x.id ? n : { ...q }); return true;
    });
    // Lange Namen umbrechen: das Feld wächst mit
    const sn = $('#sn'), fit = () => { sn.style.height = 'auto'; sn.style.height = sn.scrollHeight + 1 + 'px'; }; sn.oninput = fit; fit(); addEventListener('resize', fit);
    const out = await offen; removeEventListener('resize', fit);
    if (out === 'weg') return actions.rmSupp({ id: x.id });
    if (out) { save(); render(true); toast('Gespeichert'); } refocus('suppEdit', x.id);
  },
  async rmSupp(d) {
    const x = L.suppList(S).find(q => q.id === d.id); if (await ask(`${x.name} löschen?`, 'Auch die Häkchen früherer Tage werden gelöscht. Möchtest du es nur ausblenden, stelle die Einnahme auf „Pausiert“.', [['ja', 'Löschen', 'weg']]) !== 'ja') return;
    S.supps = L.suppList(S).filter(q => q.id !== d.id); S.taken = S.taken.filter(t => t.id !== d.id); save(); render(true);
  },
  goals: () => go({ tab: 'food', view: 'goals', d: V.d }),
  addPh() { const d = $('#phd').value, aim = $('#pha').value; if (!d || d > L.day()) return toast('Bitte prüfe das Datum.'); const old = JSON.stringify(S.phases), n = S.phases.length; actions.setAim(d, aim); toast(old === JSON.stringify(S.phases) ? 'Nichts geändert, das gilt bereits' : S.phases.length > n ? 'Phase eingetragen' : `${AIM[aim]} beginnt jetzt am ${dstr(noon(d))}`); },
  // Liegt die Phase zwischen zwei gleichen Zielen, fasst tidy diese zusammen; die Rückfrage nennt den Eintrag, der mit verschwindet
  async rmPh(d) {
    const x = S.phases.find(q => q.d === d.id); if (!x) return; const n = q => `${AIM[q.aim]} ab ${dstr(noon(q.d))}`, rest = S.phases.filter(q => q !== x), weg = rest.filter(q => !L.tidy(rest).includes(q));
    if (await ask(`${n(x)} löschen?`, weg.length ? `Der Eintrag „${weg.map(n).join('“, „')}“ verschwindet mit, weil davor dann schon dasselbe Ziel gilt.` : 'Das lässt sich nicht rückgängig machen.', [['ja', 'Löschen', 'weg']]) !== 'ja') return;
    S.phases = L.tidy(S.phases.filter(q => q.d !== d.id)); save(); render(true);
  },
  toEat: () => go({ tab: 'food' }),
  drink(d) { S.water = L.setDay(S.water, V.d, { ml: Math.min(15000, Math.max(0, L.waterDay(S, V.d).ml + +d.id)) }).filter(x => x.ml); save(); render(true); refocus('drink', d.id); },
  async water() {
    const w = L.waterDay(S, V.d), day = V.d;
    if (await sheet(`<div class="wform frage">${winHead('Wasser')}<div class="ff zwei">${fl('wa', 'Getrunken (L)', w.ml ? liter(w.ml) : '', 'inputmode="decimal" aria-describedby="we"')}${fl('wg', 'Tagesziel (L)', liter(w.goal), 'inputmode="decimal" aria-describedby="we"')}</div><p class="err" id="we" role="status"></p>${winSave()}</div>`, () => {
      const a = $('#wa').value.trim() ? num($('#wa').value) : 0, g = num($('#wg').value), badA = a == null || a > 15, badG = g == null || g < .5 || g > 10;
      [['#wa', badA], ['#wg', badG]].forEach(([q, bad]) => bad ? $(q).setAttribute('aria-invalid', 'true') : $(q).removeAttribute('aria-invalid'));
      if (badA || badG) { $('#we').textContent = badA ? 'Bitte gib 0 bis 15 Liter ein.' : 'Bitte gib ein Ziel von 0,5 bis 10 Litern ein.'; $(badA ? '#wa' : '#wg').focus(); return false; }
      const ml = Math.round(a * 1000), goal = Math.round(g * 1000);
      S.water = L.setDay(S.water, day, { ml }).filter(x => x.ml); if (goal !== w.goal) S.waterGoals = L.setDay(S.waterGoals, day, { ml: goal }); save(); return true;
    }) === 'ja') { render(true); toast('Gespeichert'); $('[data-a=water]')?.focus({ preventScroll: true }); }
  },
  toSupps() { go({ tab: 'food' }); $('.stiles')?.scrollIntoView({ block: 'center' }); $('.stiles button')?.focus({ preventScroll: true }); },
  week(d) { const t = L.day(), at = L.shift(V.wk || t, 7 * d.id); V.wk = at >= t ? null : at; render(true); refocus('week', V.wk || d.id < 0 ? d.id : '-1'); },
  restDay() { const d = L.day(), on = S.rest.some(x => x.d === d); S.rest = on ? S.rest.filter(x => x.d !== d) : L.setDay(S.rest, d, {}); save(); render(true); toast(on ? 'Ruhetag entfernt' : 'Ruhetag eingetragen'); $('[data-a=restDay]')?.focus({ preventScroll: true }); },
  // Ein Eintrag je Tag: Ein anderes Datum zeigt, was dort schon steht
  // Die Lizenzen der Daten und Bilder verlangen, dass Quelle und Lizenz in der App auffindbar bleiben.
  sources: () => sheet(`<div class="wform frage">${winHead('Quellen')}<p class="soft src">Produktdaten: <a href="https://de.openfoodfacts.org" target="_blank" rel="noopener noreferrer">Open Food Facts</a>, Lizenz <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">ODbL</a>, ausgewählt und gerundet. Grundnahrungsmittel und Gerichte: Max Rubner-Institut (2025), Bundeslebensmittelschlüssel 4.0, <a href="https://blsdb.de" target="_blank" rel="noopener noreferrer">blsdb.de</a>, Lizenz <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>, gerundet und angepasst. Muskeln je Übung: <a href="https://exrx.net" target="_blank" rel="noopener noreferrer">ExRx.net</a> und <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener noreferrer">free-exercise-db</a>, teils eigene Einordnung.</p></div>`, () => true),
  look(d) { const wos = V.view === 'wos' || V.wos; if (V.view === 'wos') listY = scrollY; go({ tab: wos ? 'train' : 'over', view: 'look', id: d.id, wos }); },
  wos: () => go({ tab: 'train', view: 'wos' }),
  unwos: () => go({ tab: 'train' }),
  // Freies Workout als Routine: Sätze wie trainiert, Startgewicht ist das schwerste; das Training zählt danach zur neuen Routine
  // Erst das Bild zeigen, dann teilen: So sieht man, was nach außen geht, und das Teilen-Menü öffnet direkt beim Antippen
  async shareW(d) {
    const x = S.sessions.find(s => s.id === d.id), b = x && await storyPic(x); if (!b) return toast('Das Bild konnte nicht erstellt werden.');
    const u = URL.createObjectURL(b);
    await sheet(`<div class="wform frage">${winHead('Workout teilen')}<img class="story" src="${u}" width="1080" height="1920" alt="Bild des Workouts ${esc(x.name)}">${winSave('Teilen')}</div>`, () => { deliver(b, `Workout-${L.day(x.start)}.png`, 'image/png'); return true; });
    URL.revokeObjectURL(u);
  },
  async asRoutine(d) {
    const x = S.sessions.find(s => s.id === d.id); if (!x) return;
    const p = await sheet(`<div class="wform frage">${winHead('Als Routine speichern')}<div class="ff">${fl('rn', 'Name', x.name === FREE ? '' : esc(x.name), 'maxlength="60"')}</div>${winSave()}</div>`, () => {
      const name = $('#rn').value.trim(); if (!name) { $('#rn').setAttribute('aria-invalid', 'true'); $('#rn').focus(); return false; }
      const w = { id: uid(), name, items: x.items.map(i => { const q = L.main(i); return { ex: i.ex, sets: Math.min(20, q.length) || i.plan.sets, lo: i.plan.lo, hi: i.plan.hi, weight: Math.max(0, ...q.map(t => t.w)) || null, warm: L.warmSets(i).length }; }) };
      S.workouts.push(w); x.wid = w.id; x.name = name; save(); return true;
    });
    if (p === 'ja') { toast('Routine gespeichert'); render(true); }
  },
  unlook: () => V.wos ? backTo({ tab: 'train', view: 'wos' }) : go({ tab: 'over' }),
  async place(d) {
    const x = [S.active, ...S.sessions].find(s => s?.id === d.id); if (!x) return;
    const o = placeSel(x, true); let edit = false;
    const offen = sheet(`<div class="wform frage">${winHead('Ort')}<div class="ff">${o.html}</div>${winSave()}</div>`, () => { const v = o.read(); if (v === null) return false; x.place = v; return true; });
    o.bind(() => { edit = true; });
    const out = await offen; if (edit) { await editPlaces(); return actions.place(d); }
    if (out !== 'ja') return;
    save(); render(true); refocus('place', x.id);
  },
  toTrain: () => go({ tab: 'train' }),
  async weigh(d) {
    const today = L.day(), old = d?.id ? S.body.find(x => x.d === d.id) : null, p = sheet(`<div class="wform" role="group" aria-label="${old ? 'Gewicht ändern' : 'Neues Gewicht'}"><div class="whead"><label for="bkg">Gewicht in kg</label><button class="icon pen" value="" aria-label="Schließen">${ICON('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div><input id="bkg" inputmode="decimal" autocomplete="off" placeholder="Neues Körpergewicht" value="${old ? fmt(old.kg) : ''}" aria-describedby="be"><label for="bd">Datum</label><input id="bd" type="date" value="${old ? old.d : today}" max="${today}"><p class="err" id="be" role="status"></p><button class="quiet mid hot free" value="ja">${old ? 'Speichern' : 'Hinzufügen'}</button>${old ? '<button class="quiet mid" value="weg">Löschen</button>' : ''}</div>`, () => {
      const kg = num($('#bkg').value), day = $('#bd').value, noKg = !kg || kg < 20 || kg > 400, twin = old && day !== old.d && S.body.some(x => x.d === day), noDay = !day || day > today || twin;
      $('#bkg').setAttribute('aria-invalid', noKg); $('#bd').setAttribute('aria-invalid', !noKg && noDay);
      if (noKg || noDay) { $('#be').textContent = noKg ? 'Bitte gib ein Gewicht zwischen 20 und 400 kg ein.' : twin ? 'Für diesen Tag gibt es schon einen Eintrag.' : 'Bitte prüfe das Datum.'; $(noKg ? '#bkg' : '#bd').focus(); return false; }
      S.body = [...S.body.filter(x => x.d !== day && x.d !== old?.d), { d: day, kg }]; if (V.view === 'weights') V.mon = day.slice(0, 7); return true;
    });
    const out = await p;
    if (out === 'weg') { S.body = S.body.filter(x => x.d !== old.d); V.mon = old.d.slice(0, 7); }
    if (out) { save(); render(true); toast(out === 'weg' ? 'Eintrag gelöscht' : old ? 'Gespeichert' : 'Gewicht eingetragen'); }
    old ? refocus('weigh', old.d) : $('[data-a=weigh]')?.focus({ preventScroll: true });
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
document.addEventListener('input', e => {
  const el = e.target, d = el.dataset;
  if (d.f === 'amt') { V.amount = num(el.value) || 0; $('[data-a=saveAmt]').textContent = saveText(); }
  if (d.f === 'goal') { setGoal(goalK(el.value) ?? (goalNow().k.goal || 0)); $('#ge').textContent = ''; showGoal(true); }
  if (d.f === 'macro') {
    const k = L.kcalDay(S, V.d), K = k.goal, g = num(el.value), max = Math.floor(K / (d.n === 'f' ? 9 : 4)), bad = g == null || g > max;
    macroBase ||= k.macros; $('#em').textContent = bad ? `Bitte gib 0 bis ${max} g ein.` : ''; bad ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid');
    const m = bad ? macroBase : L.setMacro(K, macroBase, d.n, g); S.targets = L.setDay(S.targets, V.d, { kcal: K, p: m.p, f: m.f }); save(); showSplit(m, K, d.n);
  }
  if (d.f === 'fiber') {
    const g = num(el.value), bad = g == null || g < 1 || g > 150; $('#fe').textContent = bad ? 'Bitte gib 1 bis 150 g ein.' : '';
    bad ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid'); if (!bad) { S.fiber = setFiber(Math.round(g)); save(); }
  }
  if (d.f === 'theme') THEME.set(el.value);
  if (d.f === 'draft') { draft[d.n] = el.value; el.removeAttribute('aria-invalid'); $('#e' + d.n).textContent = ''; }
});
// Breite in CSSOM setzen, weil die Sicherheitsregel der Seite style-Attribute sperrt.
new MutationObserver(() => document.querySelectorAll('i[data-w]').forEach(i => { i.style.width = i.dataset.w + '%'; i.removeAttribute('data-w'); })).observe($('#v'), { childList: true, subtree: true });
// Wischen nach links (bei data-both in beide Richtungen): leicht zeigt ein Kreuz zum Löschen, weit löscht sofort. Supplements mit Rückfrage, Lebensmittel, Sätze und Gewichte mit „Rückgängig“.
const SW = 60; let sw = null, swOpen = null, swiped = false;
const swSet = (el, x) => { el.querySelector('.front').style.transform = x ? `translateX(${x}px)` : ''; el.classList.toggle('on', !!x); el.classList.toggle('re', x > 0); el._x = x; };
const swShut = () => { if (swOpen) swSet(swOpen, 0); swOpen = null; };
const swDrop = async el => { const id = el.dataset.id; if (el.dataset.k === 'entry') actions.dropEntry(id); else if (el.dataset.k === 'set') actions.dropSet(id); else if (el.dataset.k === 'ing') actions.dropIng(+id); else if (el.dataset.k === 'body') actions.dropBody(id); else if (el.dataset.k === 'item') actions.rmItem({ k: id }); else if (el.dataset.k === 'skin') await actions.dropSkin(id); else if (el.dataset.k === 'ex') { if (await actions.wipeEx(id)) render(true); } else if (el.dataset.k === 'rec') { if (await actions.dropRecipe(id)) render(true); } else await actions.rmSupp({ id }); swShut(); swSet(el, 0); };
const swMute = () => { swiped = true; setTimeout(() => { swiped = false; }, 50); };
document.addEventListener('pointerdown', e => {
  const el = e.target.closest?.('.swipe'), was = swOpen; swiped = false; sw = null; if (e.isPrimary === false || e.target.closest?.('.del')) return;
  if (was && was !== el) swShut();
  if (el) sw = { el, x: e.clientX, y: e.clientY, from: was === el ? el._x : 0, both: 'both' in el.dataset, dx: 0, on: false, was: was === el };
});
document.addEventListener('pointermove', e => {
  if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
  if (!sw.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; } if (sw.was || sw.both ? Math.abs(dx) < 10 : dx > -10) return; sw.on = true; sw.el.classList.add('drag'); try { sw.el.querySelector('.front').setPointerCapture(e.pointerId); } catch {} }
  sw.dx = sw.both ? sw.from + dx : Math.min(0, sw.from + dx); swSet(sw.el, sw.dx || -.1);
});
const swipeEnd = e => {
  const s = sw; sw = null; if (!s) return; s.el.classList.remove('drag');
  if (!s.on) { if (s.was && e.type === 'pointerup') { swShut(); swMute(); } return; }
  swMute(); if (e.type === 'pointerup' && Math.abs(s.dx) > Math.max(140, s.el.clientWidth * .5)) return swDrop(s.el);
  if (e.type === 'pointerup' && Math.abs(s.dx) > SW / 2) { swOpen = s.el; swSet(s.el, Math.sign(s.dx) * SW); } else { if (swOpen === s.el) swOpen = null; swSet(s.el, 0); }
};
document.addEventListener('pointerup', swipeEnd); document.addEventListener('pointercancel', swipeEnd);
document.addEventListener('click', e => { if (swiped) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('change', e => {
  const el = e.target; if (el.dataset.f !== 'goal') return; const old = goalNow().k.goal || 0, K = el.value.trim() ? goalK(el.value) : 0;
  setGoal(K ?? old); goalBase = null; showGoal(); $('#ge').textContent = K == null ? 'Bitte gib ein Ziel zwischen 500 und 9000 kcal ein.' : '';
  if (K != null && K !== old) toast(K ? `Kalorienziel gilt ab ${V.d === L.day() ? 'heute' : dstr(noon(V.d))}` : 'Kalorienziel entfernt');
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset?.f === 'goal') e.target.blur(); });
document.addEventListener('focusin', e => { if (e.target.dataset.f === 'goal') { goalBase = null; goalNow(); } if (e.target.dataset.f === 'macro') { macroBase = L.kcalDay(S, V.d).macros; e.target.select(); } });
document.addEventListener('focusout', e => { if (e.target.dataset.f === 'goal') { goalBase = null; if (e.target.isConnected) showGoal(); } if (e.target.dataset.f === 'fiber' && e.target.isConnected) { e.target.value = int(L.kcalDay(S, V.d).fiber); e.target.removeAttribute('aria-invalid'); $('#fe').textContent = ''; } if (e.target.dataset.f === 'macro' && e.target.isConnected) { const k = L.kcalDay(S, V.d); macroBase = null; $('#em').textContent = ''; showSplit(k.macros, k.goal); } });
new MutationObserver(() => { if ($('#goal')) { macroBase = goalBase = null; showGoal(); } }).observe($('#v'), { childList: true });
addEventListener('pagehide', keep);
document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
new ResizeObserver(draw).observe($('#v'));
new ResizeObserver(fitLast).observe($('#v'));
new MutationObserver(fitLast).observe($('#v'), { childList: true, subtree: true });
// Ladebildschirm: bleibt, bis Daten und Ansicht bereit sind, mindestens aber 2 Sekunden ab dem ersten Bild.
async function endSplash() {
  const t0 = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? performance.now();
  await new Promise(r => setTimeout(r, Math.max(0, t0 + 2000 - performance.now())));
  $('#splash').classList.add('off'); await new Promise(r => setTimeout(r, 250)); $('#splash').remove();
}
(async () => {
  let raw = 1, note = broken ? 'Die gespeicherten Daten sind nicht lesbar. Siehe „Profil“.' : ''; try { raw = localStorage.getItem(KEY); } catch (e) { /* schon als broken erkannt */ }
  if (raw === null) {
    const old = await Promise.race([copy.read(), new Promise(r => setTimeout(r, 1500))]);
    if (old) try { S = L.clean(JSON.parse(old)); save(); note = 'Daten aus der zweiten Kopie wiederhergestellt'; } catch (e) { /* Kopie unbrauchbar */ }
  } else if (!broken && raw !== 1) copy.write(raw);
  render(); loadBasics(); sync(); await endSplash(); // Grundnahrungsmittel schon laden, darauf aber nicht warten
  if (note) toast(note);
  showInvite();
})();
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
