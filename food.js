'use strict';
// Lebensmittel suchen, Barcode scannen, Favoriten und Rezepte. Die Produktdaten liegen als Dateien im Ordner db und kommen von der Seite der App selbst.
const FOOD = (() => {
  const plain = s => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); let names = null;
  const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r; };
  const food = (code, [name, brand, kcal, p, c, f, sat = null, fib = null, sug = null, ml = 0, portion = 0]) => ({ id: 'p-' + code, name, kcal, p, c, f, sat, fib, sug, unit: ml ? 'ml' : 'g', portion: portion || 100, brand, code, src: 'off' });
  // Produkt zu einer Nummer oder null, wenn es nicht verzeichnet ist; ohne Verbindung ein Fehler
  const product = async code => { const x = (await (await get(`db/p/${code.slice(-3)}.json`)).json())[code]; return x ? food(code, x) : null; };
  const load = () => names ||= get('db/namen.txt').then(r => r.text()).then(t => t.split('\n').map(z => { const [code, name, brand, kcal, p, ml] = z.split('\t'); return { code, name, brand, kcal: +kcal, p: +p, unit: ml === '1' ? 'ml' : 'g', s: ' ' + plain(name + ' ' + brand) }; })).catch(e => { names = null; throw e; });
  // Alle Wörter müssen vorkommen. Treffer am Wortanfang zuerst, sonst nach Verbreitung (Reihenfolge der Datei).
  const search = async q => { const w = plain(q).split(/\s+/).filter(Boolean), hit = (await load()).filter(x => w.every(t => x.s.includes(t))), top = x => w.every(t => x.s.includes(' ' + t)); return [...hit.filter(top), ...hit.filter(x => !top(x))].slice(0, 30); };
  // Grundnahrungsmittel und Gerichte aus dem Bundeslebensmittelschlüssel, Werte je 100 g; einmal geladen auch ohne Internet da
  let basics = null, wait = null;
  const base = () => wait ||= get('db/bls.txt').then(r => r.text()).then(t => { basics = t.trim().split('\n').map(z => { const [c, name, ...v] = z.split('\t'), [kcal, p, k, f, sat, fib, sug] = v.map(x => x === '' ? null : +x); return { id: 'bls-' + c, name, kcal, p, c: k, f, sat: sat ?? null, fib: fib ?? null, sug: sug ?? null, unit: 'g', portion: 100, brand: '', code: '', src: 'bls', l: parts(name), dish: /^[XY]/.test(c) }; }); }).catch(e => { wait = null; throw e; });
  // Alltagswörter, die dort anders heißen
  const ALIAS = { ei: 'huhnerei', eier: 'huhnerei', eiweiss: 'eiklar', brokkoli: 'broccoli', huttenkase: 'korniger frischkase', haferflocken: 'hafer flocken', hahnchenbrust: 'hahnchen brust', putenbrust: 'pute brust', rinderhack: 'rind hackfleisch', rinderhackfleisch: 'rind hackfleisch', schweinehack: 'schwein hackfleisch', hack: 'hackfleisch', quark: 'speisequark', paprika: 'gemusepaprika', zwiebel: 'speisezwiebel', zwiebeln: 'speisezwiebel', toast: 'toastbrot', sahne: 'schlagsahne', nudeln: 'teigwaren', spaghetti: 'teigwaren', pasta: 'teigwaren' };
  const ENDS = ['n', 'en', 'e', 's', 'er', 'r'], parts = s => plain(s).replace(/-(?=[a-z])/g, '').split(/[^a-z0-9]+/).filter(Boolean);
  const ask = q => { const w = parts(q); return w.some(x => Object.hasOwn(ALIAS, x)) ? [w, w.flatMap(x => Object.hasOwn(ALIAS, x) ? ALIAS[x].split(' ') : x)] : [w]; };
  // Wie gut die Wörter eines Namens zur Suche passen: 0 ist am besten, null kein Treffer. Ganze Wörter (auch Mehrzahl) vor Wortanfang vor Wortteil, vorn im Namen vor hinten
  const fit = (qs, l) => qs.reduce((best, q) => {
    let sum = 0;
    for (const w of q) {
      let b = 9; l.forEach((t, i) => { const at = Math.min(i, 3) * .5; if (t === w || t.length > 1 && w.startsWith(t) && ENDS.includes(w.slice(t.length))) b = Math.min(b, at); else if (t.startsWith(w)) b = Math.min(b, 3 + at); else if (w.length > 2 && t.includes(w)) b = Math.min(b, 6); });
      if (b === 9) return best; sum += b;
    }
    return best == null ? sum : Math.min(best, sum);
  }, null);
  const matches = q => { const qs = ask(q); return s => fit(qs, parts(s)) != null; };
  const basic = q => { const qs = ask(q); return (basics || []).map(f => [fit(qs, f.l), f]).filter(x => x[0] != null).map(([r, f]) => [r + (f.dish ? 2 : 0) - (f.l.includes('roh') || f.l.includes('gekocht') ? .3 : 0), f]).sort((a, b) => a[0] - b[0] || a[1].name.length - b[1].name.length).map(x => x[1]); };
  return { plain, product, search, base, basic, matches, ready: () => !!basics, byId: id => basics?.find(f => f.id === id) };
})();

const ICON = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const foodById = id => allFood().find(f => f.id === id) || S.recipes.filter(r => r.id === id).map(L.recipeFood)[0] || FOOD.byId(id);
const each = u => u === 'Stück' || u === 'Portion', isRec = f => S.recipes.some(r => r.id === f.id);
const per = f => each(f.unit) ? f.unit : '100 ' + f.unit;
const foodRow = (f, a = 'takeFood', id = f.id) => `<button class="frow" data-a="${a}" data-id="${esc(id)}"><span>${esc(f.name)}</span><span class="soft">${[esc(f.brand || ''), `${int(f.kcal)} kcal je ${per(f)}`].filter(Boolean).join(' · ')}</span></button>`;
const plainRows = (l, more = '') => `<div class="bare rows${more}">${l.join('')}</div>`;
const recRow = f => `<div class="swipe" data-k="rec" data-id="${esc(f.id)}">${delX(f.name)}<div class="front">${foodRow(f)}</div></div>`;
// Zutaten eines Rezepts, nur zum Ansehen; Mengen wie im Rezept, also für alle Portionen
const ingList = id => { const r = S.recipes.find(x => x.id === id); return `<section class="ings"><h2>Zutaten für ${fmt(r.portions)} ${r.portions === 1 ? 'Portion' : 'Portionen'}</h2>${plainRows(r.items.map(i => `<div class="frow"><span>${esc(i.name)}</span><span class="soft">${amountText(i)} · ${int(i.kcal)} kcal</span></div>`))}</section>`; };
let pickTab = 'last', rec = null; // gewählte Schnellauswahl; Rezept in Bearbeitung

const favList = () => S.favs.map(foodById).filter(f => f && !(V.rec && isRec(f))); // zuletzt vorgemerkte zuerst
// Ohne Suchwort die Schnellauswahl, sonst Treffer aus eigenen Daten und aus der Produktdatenbank
function foodHits() {
  const q = FOOD.plain(V.q.trim()), recent = [...new Set([...S.log].reverse().map(e => e.food))].map(foodById).filter(f => f && !(V.rec && isRec(f)));
  const quick = V.rec ? '' : '<button class="quiet mid hot" data-a="quick">Nur Nährwerte eintragen</button>';
  if (!q) {
    const short = (l, row = f => foodRow(f)) => plainRows(l.slice(0, 25).map(row), ' last'), all = (k, t) => `<button class="quiet mid hot" data-a="listAll" data-id="${k}">Alle ${t} anzeigen</button>`;
    const tabs = [['last', 'Zuletzt'], ['fav', 'Favoriten'], ...(V.rec ? [] : [['rez', 'Rezepte']])], on = tabs.some(t => t[0] === pickTab) ? pickTab : 'last'; let body;
    if (on === 'last') {
      const g = V.rec || dayLog(V.d).some(e => e.meal === V.meal) ? [] : dayLog(L.shift(V.d, -1)).filter(e => e.meal === V.meal);
      const day = g.length ? plainRows([`<button class="frow" data-a="copy" data-n="${V.meal}"><span>Wie am Vortag</span><span class="soft">${g.length} Lebensmittel · ${int(L.total(g).kcal)} kcal</span></button>`]) : '';
      body = day + (recent.length ? short(recent) : day ? '' : '<p class="soft">Noch nichts eingetragen</p>') + quick;
    } else if (on === 'fav') { const l = favList(); body = l.length ? short(l) + all('fav', 'Favoriten') : '<p class="soft">Noch keine Favoriten. Der Stern bei einem Lebensmittel merkt es hier vor.</p>'; }
    else body = (S.recipes.length ? short(S.recipes.map(L.recipeFood).reverse(), recRow) : '') + `<div class="pair"><button data-a="newRecipe">${ICON('<path d="M12 5v14M5 12h14"/>')}Neues Rezept anlegen</button></div>` + (S.recipes.length ? all('rez', 'Rezepte') : '');
    return `<div class="aims sw" role="group" aria-label="Schnellauswahl">${tabs.map(([k, t]) => `<button data-a="pickTab" data-id="${k}" aria-pressed="${k === on}">${t}</button>`).join('')}</div>${body}`;
  }
  const m = FOOD.matches(q), hit = f => m(f.name + ' ' + (f.brand || '')), all = [...recent, ...(V.rec ? [] : S.recipes.map(L.recipeFood)), ...S.foods, ...allFood()];
  const mine = [...new Map(all.filter(hit).map(f => [f.id, f])).values()].slice(0, 12), seen = new Set(mine.flatMap(f => [f.id, f.name])), own = [...mine, ...FOOD.basic(q).filter(f => !seen.has(f.id) && !seen.has(f.name)).slice(0, 15)], db = V.db, known = new Set(S.foods.map(f => f.code).filter(Boolean)), list = (db?.list || []).filter(x => !known.has(x.code));
  return (own.length ? `<h3>Eigene und Grundnahrungsmittel</h3>${plainRows(own.map(f => foodRow(f)))}` : '')
    + (!db ? (own.length ? '' : '<p class="soft">Nichts gefunden</p>') : `<h3>Produkte</h3>${db.wait ? '<p class="soft">Suche läuft …</p>' : db.err ? '<p class="soft">Die Produktsuche braucht eine Internetverbindung.</p>' : list.length ? plainRows(list.map(x => foodRow(x, 'takeCode', x.code))) : '<p class="soft">Kein Produkt gefunden</p>'}`) + quick;
}
// Lange Listen: genau fünf Einträge sichtbar, der Rest durch Wischen in der Liste
function fitLast() { document.querySelectorAll('.last,.many').forEach(l => { const b = l.children, n = +l.dataset.n || 5; if (b.length > n) l.style.maxHeight = b[n].offsetTop + l.offsetHeight - l.clientHeight + 'px'; }); }
// Lädt die Grundnahrungsmittel beim ersten Öffnen der Suche nach
const loadBasics = () => { if (!FOOD.ready()) FOOD.base().then(() => { if (V.view === 'foodPick' && V.q.trim()) showHits(); }).catch(() => {}); };
const showHits = () => { const h = $('#fhits'); if (h) h.innerHTML = foodHits(); };
let findT = 0, findN = 0;
function findFood(ms) {
  clearTimeout(findT); const q = V.q.trim(), n = ++findN; V.db = FOOD.plain(q).length < 3 ? null : V.db?.q === q && V.db.list ? V.db : { q, wait: true }; showHits(); if (!V.db?.wait) return;
  findT = setTimeout(async () => { let r; try { r = { q, list: await FOOD.search(q) }; } catch { r = { q, err: true }; } if (n === findN && V.view === 'foodPick') { V.db = r; showHits(); } }, ms);
}
// Lebensmittel in der Form, in der es gespeichert wird
const toStore = f => ({ id: f.id, name: f.name, ...Object.fromEntries([...L.MACROS, ...L.EXTRA].map(k => [k, f[k] ?? null])), unit: f.unit, portion: f.portion, ...(f.pu ? { pu: f.pu } : {}), brand: f.brand || '', code: f.code || '', src: f.src || '' });
const keepFood = f => { if (f.src && !S.foods.some(x => x.id === f.id)) S.foods.push(toStore(f)); };
const openFood = f => { const l = [...S.log].reverse().find(e => e.food === f.id && e.unit === f.unit && e.amount); go({ ...V, view: 'amount', miss: null, f, amount: l ? cntOf(l) : f.portion, u: l ? viaOf(l) : f.pu || f.unit }); };
async function openCode(code) {
  const own = S.foods.find(f => f.code === code); if (own) return openFood(own);
  const at = V; let p; try { p = await FOOD.product(code); } catch { if (V === at) { toast('Produkte lassen sich nur mit Internetverbindung laden.'); if (V.view === 'scan') startCam(); } return; }
  if (V !== at) return; p ? openFood(p) : go({ ...V, view: 'scan', miss: code });
}
async function startCam() {
  const v = $('#cam'), m = $('#camMsg'); if (!v) return;
  try { const c = await SCAN.camera(v); if (c && v.isConnected) { m.textContent = 'Nummer erkannt: ' + c; await openCode(c); } }
  catch (e) { if (v.isConnected) { v.parentElement.hidden = true; m.textContent = e.name === 'NotAllowedError' ? 'Die Kamera ist nicht freigegeben. Erlaube sie in den Einstellungen deines Handys oder tippe die Nummer ein.' : 'Die Kamera lässt sich nicht öffnen. Tippe die Nummer ein.'; } }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && $('#cam') && !$('#cam').srcObject) startCam(); });

Object.assign(views, {
  foodPick() {
    loadBasics();
    return `${headBack(V.rec ? 'Zutat wählen' : MEALS[V.meal], V.rec ? 'toRecipe' : 'toFood')}<div class="find flat"><input id="fq" type="search" data-f="fq" value="${esc(V.q)}" placeholder="Lebensmittel suchen, z.B. Magerquark" aria-label="Lebensmittel suchen" autocomplete="off" enterkeyhint="search"><button class="icon" data-a="find" aria-label="Suchen">${ICON('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>')}</button></div>
      <div class="pair"><button data-a="scan">${ICON('<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M13.5 9v6M16 9v6"/>')}Barcode scannen</button><button data-a="newFood">${ICON('<path d="M12 5v14M5 12h14"/>')}Selbst hinzufügen</button></div>
      <div id="fhits">${foodHits()}</div>`;
  },
  // Alle Favoriten oder Rezepte, alphabetisch
  foodAll() {
    const fav = V.kind === 'fav', l = (fav ? favList() : S.recipes.map(L.recipeFood)).sort((a, b) => a.name.localeCompare(b.name, 'de'));
    return `${headBack(`Alle ${fav ? 'Favoriten' : 'Rezepte'}`, 'toPick')}${l.length ? plainRows(l.map(fav ? f => foodRow(f) : recRow)) : `<p class="soft">Noch keine ${fav ? 'Favoriten' : 'Rezepte'}</p>`}`;
  },
  scan() {
    return `<div class="narrow">${headBack('Barcode scannen', 'toPick')}${V.miss ? `<section class="card"><h2>Produkt nicht gefunden</h2><p class="soft">Nummer ${esc(V.miss)}</p><button class="wide main" data-a="newFood">Selbst hinzufügen</button><button class="wide" data-a="scan">Noch einmal scannen</button></section>`
      : `<div class="cam"><video id="cam" playsinline muted autoplay aria-label="Kamerabild"></video><span aria-hidden="true"></span></div><p class="soft" id="camMsg" role="status">Halte den Barcode in den Rahmen.</p>
      <div class="find flat"><input id="ean" placeholder="EAN eingeben" aria-label="EAN eingeben" inputmode="numeric" maxlength="18" autocomplete="off"><button class="icon" data-a="typeCode" aria-label="Nummer suchen">${ICON('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>')}</button></div>`}</div>`;
  },
  amount() {
    const f = V.f, r = isRec(f), fav = S.favs.includes(f.id), us = L.unitsOf(f);
    return `<div class="row top"><h1>${esc(f.name)}</h1>${V.rec ? '' : `<button class="icon star" data-a="fav" aria-pressed="${fav}" aria-label="Favorit">${ICON('<path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/>')}</button>`}${backBtn('toPick')}</div>
      ${f.brand ? `<p class="soft">${esc(f.brand)}</p>` : ''}
      <div class="qty skp"><label>Menge<input id="amt" data-f="amt" inputmode="decimal" autocomplete="off" value="${fmt3(V.amount)}"></label><label>Einheit<select id="amu">${us.map(u => `<option value="${u}" ${u === V.u ? 'selected' : ''}>${u !== 'Portion' ? u : f.unit === u ? 'Portionen' : `Portionen (${fmt(f.portion)} ${f.pu || f.unit})`}</option>`).join('')}</select></label></div><p class="soft" id="amNote" role="status">${mlNote()}</p>
      ${r ? ingList(f.id) : ''}<section class="card" id="calc"><div class="cedit"><h2>Nährwerte je ${per(f)}</h2><button class="icon pen" data-a="${r ? 'editRecipe' : 'editFood'}" aria-label="${r ? 'Rezept bearbeiten' : 'Nährwerte anpassen'}">${ICON(PEN)}</button></div>${calc()}</section>
      <button class="quiet mid hot free" data-a="saveAmt">${saveText()}</button>`;
  },
  recipe() {
    const t = rec.items.length ? L.recipeFood({ ...rec, portions: rec.portions || 1 }) : null;
    return `${headBack(rec.neu ? 'Rezept anlegen' : 'Rezept bearbeiten', 'leaveRecipe')}<div class="sup skp ff"><label class="fl"><span>Rezeptname</span><input id="rn" data-f="recName" maxlength="80" autocomplete="off" placeholder="Rezeptname" value="${esc(rec.name)}"></label><label class="fl"><span>Portionsanzahl</span><input id="rp" data-f="recPort" inputmode="decimal" autocomplete="off" placeholder="Portionsanzahl" value="${rec.portions ? fmt(rec.portions) : ''}"></label></div>
      <div class="rout"><h3>Zutaten</h3><button class="icon plusr" data-a="addIng" aria-label="Zutat hinzufügen">${ICON('<path d="M12 5v14M5 12h14"/>')}</button></div>${rec.items.length ? `<div class="bare rows">${rec.items.map((i, k) => `<div class="swipe" data-k="ing" data-id="${k}">${delX(i.name)}<div class="front"><button class="frow" data-a="ing" data-id="${k}"><span>${esc(i.name)}</span><span class="soft">${amountText(i)} · ${int(i.kcal)} kcal</span></button></div></div>`).join('')}</div>` : ''}
      ${t ? `<h3 id="recH">${rec.portions ? 'Je Portion' : 'Gesamt'}</h3><section class="card" id="recSum">${bars(t, ORDER.filter(k => t[k] != null))}</section>` : ''}<button class="quiet mid hot free" data-a="saveRecipe">Speichern</button>${rec.neu ? '' : '<button class="quiet mid" data-a="delRecipe">Rezept löschen</button>'}`;
  }
});

Object.assign(actions, {
  pickTab(d) { pickTab = d.id; showHits(); $(`[data-a=pickTab][data-id=${d.id}]`).focus({ preventScroll: true }); },
  listAll: d => go({ ...V, view: 'foodAll', kind: d.id }),
  find() { $('#fq').blur(); findFood(0); },
  toPick() { go({ tab: 'food', d: V.d, view: 'foodPick', meal: V.meal, q: V.q || '', rec: V.rec, db: V.db }); if (V.q) findFood(0); },
  takeFood: d => openFood(foodById(d.id)),
  takeCode: d => openCode(d.id),
  scan() { go({ ...V, view: 'scan', miss: null }); startCam(); },
  typeCode() { const t = $('#ean').value.replace(/\D/g, ''), c = SCAN.norm(t); if (t.length < 8 || !SCAN.valid(c)) return toast('Bitte prüfe die Nummer.'); openCode(c); },
  fav() { const id = V.f.id, on = S.favs.includes(id); if (!on) keepFood(V.f); S.favs = on ? S.favs.filter(x => x !== id) : [id, ...S.favs]; save(); render(true); toast(on ? 'Aus den Favoriten entfernt' : 'Zu den Favoriten hinzugefügt'); $('.star').focus({ preventScroll: true }); },
  newFood: () => go({ ...V, view: 'foodForm', mode: 'food', fu: null, f: { id: V.miss ? 'p-' + V.miss : 'f-' + uid(), name: V.view === 'foodPick' ? V.q.trim() : '', kcal: null, p: null, c: null, f: null, unit: 'g', portion: 100, brand: '', code: V.miss || '' } }),
  saveAmt() {
    const f = V.f, b = baseAmt(); if (!b || b > 10000) return toast('Bitte prüfe die Menge.'); const x = { food: f.id, name: f.name, amount: b, unit: f.unit, ...(V.u === f.unit ? {} : { via: V.u, cnt: V.amount }), ...L.portion(f, b) };
    if (V.rec) { rec.items.push(x); return actions.toRecipe(); }
    keepFood(f); S.log.push({ id: uid(), d: V.d, meal: V.meal, ...x }); save(); toast(`${f.name} eingetragen`); actions.addFood({ n: V.meal }); // zurück zur Suche, bereit für das nächste Lebensmittel
  },
  // Ein angefangenes neues Rezept bleibt erhalten, solange die App offen ist
  newRecipe() { if (!(rec?.neu && rec.items.length)) rec = { id: 'r-' + uid(), name: '', portions: null, items: [], neu: true }; actions.toRecipe(); },
  editRecipe() { const r = S.recipes.find(x => x.id === V.f.id); rec = { ...structuredClone(r) }; actions.toRecipe(); },
  toRecipe: () => go({ tab: 'food', d: V.d, meal: V.meal, view: 'recipe' }),
  addIng: () => go({ tab: 'food', d: V.d, meal: V.meal, view: 'foodPick', q: '', rec: true }),
  async ing(d) {
    const i = rec.items[d.id], out = await sheet(`<div class="wform frage">${winHead(esc(i.name))}<div class="ff">${fl('ia', cntLabel(i), fmt3(cntOf(i)))}</div><p class="err" id="ie" role="status"></p>${winSave()}</div>`, () => {
      const a = num($('#ia').value); if (!a) { $('#ie').textContent = 'Bitte prüfe die Menge.'; return false; }
      const f = foodById(i.food), k = a / cntOf(i), nu = recount(i, a); Object.assign(i, f && f.unit === i.unit ? L.portion(f, nu.amount) : Object.fromEntries([...L.MACROS, ...L.EXTRA].map(q => [q, i[q] == null ? null : Math.round(i[q] * k * 10) / 10])), nu); return true;
    });
    if (out) render(true);
  },
  dropIng(k) { const [i] = rec.items.splice(k, 1), r = rec; render(true); toast(`${i.name} gelöscht`, () => { r.items.splice(k, 0, i); if (V.view === 'recipe' && rec === r) render(true); }); },
  saveRecipe() {
    const name = rec.name.trim(); if (!name) { $('#rn').focus(); return toast('Gib dem Rezept einen Namen.'); } if (!rec.portions || rec.portions > 100) { $('#rp').focus(); return toast('Bitte prüfe die Zahl der Portionen.'); } if (!rec.items.length) return toast('Füge mindestens eine Zutat hinzu.');
    const r = { id: rec.id, name, portions: rec.portions, items: rec.items }, i = S.recipes.findIndex(x => x.id === r.id); i < 0 ? S.recipes.push(r) : S.recipes.splice(i, 1, r); rec = null; save(); toast('Rezept gespeichert'); pickTab = 'rez'; go({ tab: 'food', d: V.d, view: 'foodPick', meal: V.meal, q: '' });
  },
  async leaveRecipe() {
    const old = S.recipes.find(x => x.id === rec.id), same = rec.neu ? !rec.items.length && !rec.name.trim() : JSON.stringify(old) === JSON.stringify(rec);
    if (!same && await ask('Änderungen verwerfen?', 'Das Rezept ist noch nicht gespeichert.', [['ja', 'Verwerfen', 'weg']]) !== 'ja') return;
    rec = null; pickTab = 'rez'; go({ tab: 'food', d: V.d, view: 'foodPick', meal: V.meal, q: '' });
  },
  async dropRecipe(id) {
    const r = S.recipes.find(x => x.id === id); if (!r || await ask(`${r.name} löschen?`, 'Bisherige Einträge im Tagebuch bleiben erhalten.', [['ja', 'Löschen', 'weg']]) !== 'ja') return false;
    S.recipes = S.recipes.filter(x => x.id !== id); S.favs = S.favs.filter(x => x !== id); if (rec?.id === id) rec = null; save(); return true;
  },
  async delRecipe() { if (await actions.dropRecipe(rec.id)) go({ tab: 'food', d: V.d, view: 'foodPick', meal: V.meal, q: '' }); }
});
// Einheit wechseln: die Menge bleibt gleich, bei Portionen beginnt es mit einer
document.addEventListener('change', e => { if (e.target.id !== 'amu') return; const u = e.target.value, b = baseAmt(); V.amount = u === 'Portion' || !b ? 1 : Math.max(.001, Math.round(b / L.sizeOf(V.f, u) * 1000) / 1000); V.u = u; $('#amt').value = fmt3(V.amount); $('#amNote').textContent = mlNote(); $('[data-a=saveAmt]').textContent = saveText(); });
document.addEventListener('input', e => { const f = e.target.dataset.f; if (f === 'fq') { V.q = e.target.value; findFood(350); } if (f === 'recName') rec.name = e.target.value; if (f === 'recPort') { rec.portions = num(e.target.value) || 0; const s = $('#recSum'); if (s) { const t = L.recipeFood({ ...rec, portions: rec.portions || 1 }); $('#recH').textContent = rec.portions ? 'Je Portion' : 'Gesamt'; s.innerHTML = bars(t, ORDER.filter(k => t[k] != null)); } } });
document.addEventListener('keydown', e => { if (e.key !== 'Enter') return; if (e.target.id === 'fq') actions.find(); if (e.target.id === 'q') actions.findEx(); if (e.target.id === 'ean') actions.typeCode(); });
// Selbst hinzufügen: Bezug der Nährwerte und Einheit der Portion passen immer zusammen, denn eine Portion ohne Gewicht lässt sich nicht aus 100 g berechnen
document.addEventListener('change', e => {
  const k = e.target.id; if (k !== 'fu' && k !== 'fpu') return;
  const a = $('#fu'), b = $('#fpu'), p = $('#fport'), from = V.fu ?? V.f.unit;
  if (k === 'fu') b.value = a.value;
  else if (a.value !== b.value && (each(a.value) || each(b.value))) { a.value = b.value; toast(`Die Nährwerte gelten jetzt je ${per({ unit: a.value })}.`); }
  if (each(from) !== each(a.value)) p.value = each(a.value) ? '1' : '100';
  V.fu = a.value;
});
