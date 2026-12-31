'use strict';
// Freunde: Abgleich, Ansichten und Likes. Alles ruht, bis die Person die Funktion einschaltet.
// S.share: eigene Schlüssel, Freunde und noch nicht gesendete Nachrichten. Empfangenes liegt getrennt in FKEY und kommt nicht ins Backup.
const FKEY = 'trainings-app:freunde', LINK = 'https://maskagenetik.github.io/trainings-app/';
// Adresse der Vermittlung; lokal nur in Tests
const server = () => window.testServer ?? (location.hostname.endsWith('.github.io') ? $('meta[name=vermittlung]')?.content || '' : '');
const canShare = () => !!(server() && crypto?.subtle && !broken);
let FC = { box: {}, sent: {} }; try { const o = JSON.parse(localStorage.getItem(FKEY)); if (o?.box && o?.sent) FC = o; } catch (e) { /* wird neu geladen */ }
const keepFC = () => { try { localStorage.setItem(FKEY, JSON.stringify(FC)); } catch (e) { /* wird beim nächsten Mal neu geladen */ } };
const friendOf = id => S.share?.friends.find(f => f.id === id), payOf = id => FC.box[id]?.p, nameOf = f => payOf(f.id)?.name || f.name || KANAL.show(f.id);

// Empfangenes ist fremd: nur bekannte Felder, Zahlen und kurze Texte übernehmen
function tidyPay(o) {
  const s = (v, n = 60) => typeof v === 'string' ? v.trim().slice(0, n) : '', z = v => typeof v === 'number' && Number.isFinite(v) ? Math.max(-1e6, Math.min(1e6, v)) : 0, zn = v => v == null ? null : z(v), t = v => typeof v === 'number' && v > 0 && v < 4e12 ? v : 0, l = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
  const w = o.w && typeof o.w === 'object' && s(o.w.id) && t(o.w.start) ? { id: s(o.w.id), name: s(o.w.name) || 'Training', start: t(o.w.start), end: t(o.w.end), place: s(o.w.place), num: Math.max(1, Math.round(z(o.w.num))), vals: l(o.w.vals, 4).filter(Array.isArray).map(v => [s(v[0], 12), s(String(v[1]), 14)]),
    items: l(o.w.items, 40).filter(i => i && typeof i === 'object').map(i => ({ ex: s(i.ex), name: s(i.name) || 'Übung', group: L.GROUPS.includes(i.group) ? i.group : 'Sonstiges', unit: i.unit === 'Sek.' ? 'Sek.' : 'Wdh.', sets: l(i.sets, 40).filter(q => q && typeof q === 'object').map(q => ({ w: Math.max(0, z(q.w)), r: Math.max(0, z(q.r)), done: true, ...(['warm', 'fail', 'drop'].includes(q.kind) ? { kind: q.kind } : {}) })) })) } : null;
  const k = o.day?.k, day = k && typeof k === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(o.day.d) ? { d: o.day.d, k: { goal: z(k.goal), burned: z(k.burned), eaten: z(k.eaten), left: zn(k.left), part: Math.max(0, Math.min(1, z(k.part))), fiber: z(k.fiber), ate: { p: z(k.ate?.p), c: z(k.ate?.c), f: z(k.ate?.f) }, macros: k.macros ? { p: z(k.macros.p), c: z(k.macros.c), f: z(k.macros.f) } : null, more: { uns: z(k.more?.uns), sat: z(k.more?.sat), rest: z(k.more?.rest), fib: z(k.more?.fib) } } } : null;
  return { t: ['ask', 'ok', 'bye'].includes(o.t) ? o.t : '', n: t(o.n), name: s(o.name), photo: L.isPhoto(o.photo) && o.photo.length < 6e4 ? o.photo : '', w, day, like: s(o.like) };
}

let thumb = { src: '', out: '' };
async function smallPhoto() {
  const src = S.profile.photo; if (thumb.src === src) return thumb.out; let out = '';
  if (src) try { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 160; c.getContext('2d').drawImage(i, 0, 0, 160, 160); out = c.toDataURL('image/jpeg', .8); } catch (e) { /* ohne Bild */ }
  thumb = { src, out }; return out;
}
// Genau das, was Freunde sehen: Name, Bild, letztes Training, Kalorienübersicht von heute
async function myPay() {
  const x = [...S.sessions].sort((a, b) => a.start - b.start).pop(), d = L.day(), k = L.kcalDay(S, d), who = { name: S.profile.name, photo: await smallPhoto() };
  return { who, all: { ...who, w: x ? { id: x.id, name: x.name, start: x.start, end: x.end, place: x.place, num: S.sessions.length, vals: trainVals(x, true).map(([a, b]) => [a, String(b)]), items: x.items.map(i => { const e = exOf(i); return { ex: i.ex, name: e.name, group: e.group, unit: e.unit, sets: L.done(i).map(({ w, r, kind }) => ({ w, r, ...(kind ? { kind } : {}) })) }; }) } : null,
    day: { d, k: { goal: k.goal, burned: k.burned, eaten: k.eaten, left: k.left, part: k.part, fiber: k.fiber, macros: k.macros, ate: { p: k.ate.p, c: k.ate.c, f: k.ate.f }, more: { uns: k.more.uns, sat: k.more.sat, rest: k.more.rest, fib: k.more.fib } } } } };
}

async function call(o) {
  const me = S.share, r = await fetch(server(), { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ id: me.id, tok: me.tok, ...o }) }), a = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error('Vermittlung'), { code: a.e || 'server' }); return a;
}
// Anmelden geht nur mit dem Code von jemandem, der schon dabei ist
const register = () => call({ op: 'reg', pub: S.share.pub, by: [S.share.by, ...S.share.friends.map(f => f.id)] });
let running = null, again = false, lastSync = 0, soon;
// Nach dem Speichern kurz warten, damit nicht jeder Tastendruck gesendet wird
function shareSoon() { if (!S.share || !canShare()) return; clearTimeout(soon); soon = setTimeout(sync, 2500); }
function sync() {
  if (!S.share || !canShare()) return Promise.resolve(false);
  if (running) { again = true; return running; }
  running = (async () => { try { for (let i = 0; i < 4; i++) { again = false; if (!await round() && !again) break; } lastSync = Date.now(); return true; } catch (e) { return false; } finally { running = null; } })();
  return running;
}
// Ein Abgleich; true, wenn danach noch etwas zu senden ist
async function round() {
  const me = S.share, pay = await myPay(), put = [], sent = {}, out = me.out.slice(), n = Math.max(Date.now(), (me.n || 0) + 1); me.n = n;
  for (const m of out) put.push({ to: m.id, data: await KANAL.seal(me, m.id, m.pub, m.t === 'bye' ? { t: 'bye', n } : { t: 'ask', n, ...pay.who }) });
  for (const f of me.friends) if (f.st === 'ok' && !out.some(m => m.id === f.id)) {
    const body = { ...pay.all, like: f.like || '' }, h = JSON.stringify(body); if (FC.sent[f.id] === h) continue;
    put.push({ to: f.id, data: await KANAL.seal(me, f.id, f.pub, { t: 'ok', n, ...body }) }); sent[f.id] = h;
  }
  const o = { op: 'sync', put, del: me.del, have: Object.fromEntries(Object.entries(FC.box).map(([k, v]) => [k, v.at])) }, del = me.del.slice();
  let a, neu = false; try { a = await call(o); } catch (e) { if (e.code !== 'auth') throw e; await register(); FC.sent = {}; neu = true; a = await call(o); } // Dienst kennt uns nicht mehr: anmelden und alles neu senden
  if (S.share !== me) return false;
  me.out = me.out.filter(m => !out.includes(m)); me.del = me.del.filter(d => !del.includes(d)); Object.assign(FC.sent, sent);
  let more = neu; for (const r of Array.isArray(a.box) ? a.box : []) more = await take(me, r) || more;
  if (S.share !== me) return false;
  keepFC(); save(true); if (['friends', 'friend', 'flook'].includes(V.view) || (V.tab === 'over' && !V.view) || (V.tab === 'prof' && !V.view)) { if (!$('#dlg').open && !$('#fc')?.value && !/^(INPUT|SELECT)$/.test(document.activeElement?.tagName)) render(true); }
  return more || me.del.length > 0;
}
async function take(me, r) {
  if (!KANAL.isId(r?.src) || !KANAL.isPub(r.pub) || typeof r.data !== 'string') return false;
  const f = me.friends.find(x => x.id === r.src), drop = () => { if (!me.del.includes(r.src)) me.del.push(r.src); return true; }; let p;
  try { if (await KANAL.codeOf(r.pub) !== r.src || (f && f.pub !== r.pub)) return drop(); p = tidyPay(await KANAL.unseal(me, r.src, r.pub, r.data)); } catch (e) { return drop(); }
  if (f?.seen >= p.n) return false; // schon bekannt oder älter
  if (p.t === 'bye' || !p.t) { if (f) { me.friends = me.friends.filter(x => x !== f); forget(f.id); } me.asks = me.asks.filter(x => x.id !== r.src); return drop(); }
  if (p.t === 'ask') {
    if (f) { f.name = p.name; f.seen = p.n; const neu = f.st !== 'ok'; f.st = 'ok'; me.out = me.out.filter(m => m.id !== f.id); delete FC.sent[f.id]; FC.box[f.id] = { at: r.at, p: { ...payOf(f.id), ...p, w: payOf(f.id)?.w || null, day: payOf(f.id)?.day || null } }; if (neu) toast(`Du bist jetzt mit ${nameOf(f)} verbunden`); return true; }
    if (!me.asks.some(x => x.id === r.src) && me.asks.length >= 30) return drop();
    me.asks = [...me.asks.filter(x => x.id !== r.src), { id: r.src, pub: r.pub, name: p.name, n: p.n }]; FC.box[r.src] = { at: r.at, p }; return false;
  }
  if (!f) return drop();
  const neu = f.st !== 'ok'; f.st = 'ok'; f.name = p.name; f.seen = p.n; FC.box[f.id] = { at: r.at, p }; if (neu) toast(`${nameOf(f)} hat deine Anfrage angenommen`); return neu;
}
const forget = id => { delete FC.box[id]; delete FC.sent[id]; };
const bye = f => { const me = S.share; me.out = [...me.out.filter(m => m.id !== f.id), { id: f.id, pub: f.pub, t: 'bye' }]; me.del.push(f.id); me.friends = me.friends.filter(x => x.id !== f.id); me.asks = me.asks.filter(x => x.id !== f.id); forget(f.id); };
const failText = e => e.code === 'code' ? 'Diesen Code gibt es nicht. Bitte prüfe ihn.' : e.code === 'einladung' ? 'Diesen Code gibt es nicht. Bitte prüfe ihn.' : e.code === 'voll' ? 'Gerade sind keine weiteren Anmeldungen möglich.' : 'Keine Verbindung. Bitte versuche es später noch einmal.';

const CROSS = '<path d="M6 6l12 12M18 6L6 18"/>', HEART = '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 7.500 2.600C19.500 15.400 12 20 12 20z"/>'.replace(/(\.\d)00/g, '$1');
const likers = x => (S.share?.friends || []).filter(f => f.st === 'ok' && payOf(f.id)?.like === x.id).map(nameOf);
// Unter dem eigenen Workout: wem es gefällt
const likeRow = x => { const l = likers(x); return l.length ? `<p class="soft lks">${ICON(HEART)}<span>${esc(l.length > 2 ? `${l[0]} und ${l.length - 1} weiteren` : l.join(' und '))} gefällt das</span></p>` : ''; };
const friendRow = () => { if (!canShare() || !ready()) return ''; const n = S.share?.asks.length || 0; return `<button class="frow" data-a="friends"><b>Freunde</b><span class="soft">${n ? `<span class="hot2">${n} ${n === 1 ? 'Anfrage' : 'Anfragen'}</span>` : S.share?.friends.filter(f => f.st === 'ok').length || ''}</span>${ICON('<path d="M9 6l6 6-6 6"/>')}</button>`; };

// Karte mit dem letzten Workout eines Freundes, auf seiner Seite und auf der Übersicht
function friendCard(f) {
  const p = payOf(f.id), w = p.w, on = f.like === w.id;
  return `<section class="card ffeed" data-a="flook" data-id="${f.id}"><div class="fdh">${face({ name: nameOf(f), photo: p.photo })}<div><h2>${esc(nameOf(f))}</h2><p class="soft">${int(w.num)}. Workout · ${since(w.end || w.start)}</p>${w.place ? `<p class="soft">${esc(w.place)}</p>` : ''}</div><button class="icon pen shr lk${on ? ' on' : ''}" data-a="like" data-id="${f.id}" aria-pressed="${on}" aria-label="Gefällt mir">${ICON(HEART)}</button></div>
      <h3><button>${esc(w.name)}</button></h3>${figRow(w.vals.filter(v => v[0] !== 'Sätze'))}<ul class="fx${w.items.length > 3 ? ' many" data-n="3" tabindex="0" role="region" aria-label="Übungen' : ''}">${w.items.map(i => `<li>${exPic(i.ex)}<span>${esc(setsOf(i))}</span></li>`).join('')}</ul></section>`;
}
const friendFeed = () => !S.share || !canShare() ? '' : S.share.friends.filter(f => f.st === 'ok' && payOf(f.id)?.w).sort((a, b) => payOf(b.id).w.start - payOf(a.id).w.start).map(friendCard).join('');
Object.assign(views, {
  friends() {
    const me = S.share, head = headBack('Freunde', 'toProf');
    if (!me) return `<div class="narrow">${head}<p>Freunde sehen von dir:</p><ul class="fsee"><li>Name und Profilbild</li><li>dein letztes Training mit Ort</li><li>Kalorien und Makros von heute</li></ul><p class="soft">Nur wen du bestätigst. Die Daten werden verschlüsselt über einen Server von Cloudflare übertragen.</p><div class="find flat">${codeField()}</div><p class="err" id="fce" role="status"></p><button class="quiet mid hot free" data-a="shareOn">Einschalten</button></div>`;
    const one = (f, sub, end) => `<div class="fr">${face({ name: nameOf(f), photo: payOf(f.id)?.photo })}<div><b>${esc(nameOf(f))}</b>${sub ? `<span class="soft">${sub}</span>` : ''}</div>${end}</div>`, x = (a, f, t) => `<button class="icon pen" data-a="${a}" data-id="${f.id}" aria-label="${esc(nameOf(f))}: ${t}">${ICON(CROSS)}</button>`;
    const ok = me.friends.filter(f => f.st === 'ok'), wait = me.friends.filter(f => f.st !== 'ok');
    return `<div class="narrow">${head}<section class="bare fcode"><p class="soft">Dein Code</p><p class="big">${KANAL.show(me.id)}</p><div class="wka"><button class="quiet hot" data-a="shareLink">Link teilen</button><button class="quiet hot" data-a="copyCode">Code kopieren</button></div></section>
      <div class="find flat">${codeField()}<button class="icon" data-a="addFriend" aria-label="Freund hinzufügen">${ICON('<path d="M12 5v14M5 12h14"/>')}</button></div><p class="err" id="fce" role="status"></p>
      ${me.asks.length ? `<section class="bare"><h2>Anfragen</h2>${me.asks.map(f => one(f, '', `<button class="icon pen yes" data-a="acceptFriend" data-id="${f.id}" aria-label="${esc(nameOf(f))} annehmen">${ICON('<path d="M5 12.5l4.500 4.500L19 7.500"/>'.replace(/(\.\d)00/g, '$1'))}</button>${x('denyFriend', f, 'ablehnen')}`)).join('')}</section>` : ''}
      ${ok.map(f => { const w = payOf(f.id)?.w; return `<button class="fr" data-a="friend" data-id="${f.id}">${face({ name: nameOf(f), photo: payOf(f.id)?.photo })}<div><b>${esc(nameOf(f))}</b><span class="soft">${w ? `${esc(w.name)} · ${since(w.end || w.start)}` : 'Noch kein Training'}</span></div>${ICON('<path d="M9 6l6 6-6 6"/>')}</button>`; }).join('')}${wait.map(f => one(f, 'Angefragt', x('denyFriend', f, 'Anfrage zurückziehen'))).join('')}
      <button class="quiet mid foff" data-a="shareOff">Freunde-Funktion ausschalten</button></div>`;
  },
  friend() {
    const f = friendOf(V.id), p = f && payOf(f.id); if (!f) { V = { tab: 'prof', view: 'friends' }; return views.friends(); }
    // Steckbrief, Kalorien und Makros, zuletzt das Workout
    return `${headBack('Profil', 'friends')}<section class="card id fid">${face({ name: nameOf(f), photo: p?.photo })}<div><h2>${esc(nameOf(f))}</h2></div>${p?.w ? `<p class="count"><span>Abgeschlossene Workouts</span><b>${int(p.w.num)}</b></p>` : ''}</section>
      ${p?.day ? `<h2 class="fday">${longDay(p.day.d)}</h2>${kcalBox(p.day.k)}` : ''}
      ${p?.w ? `<h2 class="fday">Letztes Workout</h2>${friendCard(f)}` : '<p class="soft">Noch kein Training</p>'}<button class="quiet mid foff" data-a="dropFriend" data-id="${f.id}">Freund entfernen</button>`;
  },
  flook() { const w = payOf(V.id)?.w; if (!w) { V = { tab: 'prof', view: 'friends' }; return views.friends(); } return `${headBack(esc(w.name), 'toFriend')}${lookBody(w, w.vals)}`; }
});

const codeField = () => `<input id="fc" maxlength="120" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(V.code ? KANAL.show(V.code) : '')}" placeholder="Code eines Freundes" aria-label="Code eines Freundes" aria-describedby="fce" enterkeyhint="send">`;
const copyText = async (t, ok) => { try { await navigator.clipboard.writeText(t); toast(ok); } catch (e) { toast('Kopieren hat nicht geklappt.'); } };
// Freundschaft anfragen; liefert einen Fehlertext, wenn der Schlüssel nicht zum Code passt
async function connect(id) {
  const me = S.share, holen = async () => (await call({ op: 'key', of: id })).pub; let pub;
  try { pub = await holen(); } catch (e) { if (e.code !== 'auth') throw e; await register(); pub = await holen(); }
  if (!KANAL.isPub(pub) || await KANAL.codeOf(pub) !== id) return 'Der Schlüssel passt nicht zum Code. Bitte nicht verbinden.';
  me.friends.push({ id, pub, name: '', st: 'asked', like: '', seen: 0 }); me.out = [...me.out.filter(m => m.id !== id), { id, pub, t: 'ask' }]; me.del = me.del.filter(x => x !== id); save(); sync();
}
Object.assign(actions, {
  friends: () => { go({ tab: 'prof', view: 'friends' }); sync(); },
  friend: d => go({ tab: 'prof', view: 'friend', id: d.id }),
  toFriend: () => go(V.tab === 'over' ? { tab: 'over' } : { tab: 'prof', view: 'friend', id: V.id }),
  flook: d => go({ tab: V.tab === 'over' ? 'over' : 'prof', view: 'flook', id: d.id }),
  async shareOn() {
    const b = $('[data-a=shareOn]'), i = $('#fc'), id = KANAL.read(i.value), bad = t => { $('#fce').textContent = t; i.setAttribute('aria-invalid', 'true'); b.disabled = false; };
    $('#fce').textContent = ''; if (!id) return bad(i.value.trim() ? 'Der Code hat zwölf Zeichen.' : 'Gib den Code eines Freundes ein.');
    b.disabled = true;
    try { S.share = { ...await KANAL.create(), by: id, friends: [], asks: [], out: [], del: [] }; await register(); } catch (e) { S.share = null; return bad(failText(e)); }
    FC = { box: {}, sent: {} }; keepFC(); save(); const e = await connect(id).catch(x => x.code === 'code' ? '' : failText(x)); go({ tab: 'prof', view: 'friends' }); // Der Startcode gehört zu niemandem
    if (e) toast(e); else if (S.share.friends.length) toast('Anfrage gesendet');
  },
  async shareOff() {
    if (await ask('Freunde ausschalten?', 'Alle Verbindungen werden getrennt und deine Daten vom Server gelöscht.', [['ja', 'Ausschalten', 'weg']]) !== 'ja') return;
    if (await leave()) { save(); go({ tab: 'prof' }); toast('Freunde ausgeschaltet'); } else toast('Keine Verbindung. Bitte versuche es später noch einmal.');
  },
  copyCode: () => copyText(KANAL.show(S.share.id), 'Code kopiert'),
  async shareLink() {
    const url = `${LINK}#f=${S.share.id}`, text = 'Verbinde dich mit mir in der Trainings-App';
    if (navigator.share && matchMedia('(pointer: coarse)').matches) try { return await navigator.share({ text, url }); } catch (e) { if (e.name === 'AbortError') return; }
    return copyText(url, 'Link kopiert');
  },
  async addFriend() {
    const i = $('#fc'), me = S.share, bad = t => { $('#fce').textContent = t; i.setAttribute('aria-invalid', 'true'); }, id = KANAL.read(i.value); $('#fce').textContent = '';
    if (!id) return bad('Der Code hat zwölf Zeichen.'); if (id === me.id) return bad('Das ist dein eigener Code.'); if (friendOf(id)) return bad(friendOf(id).st === 'ok' ? 'Ihr seid schon verbunden.' : 'Schon angefragt.');
    if (me.asks.some(a => a.id === id)) return actions.acceptFriend({ id }); if (me.friends.length >= 50) return bad('Mehr als 50 Freunde gehen nicht.');
    try { const e = await connect(id); if (e) return bad(e); V.code = ''; i.blur(); render(true); toast('Anfrage gesendet'); } catch (e) { bad(failText(e)); }
  },
  acceptFriend(d) { const me = S.share, a = me.asks.find(x => x.id === d.id); if (!a) return; me.asks = me.asks.filter(x => x !== a); me.friends.push({ id: a.id, pub: a.pub, name: a.name, st: 'ok', like: '', seen: a.n }); me.out = me.out.filter(m => m.id !== a.id); me.del = me.del.filter(x => x !== a.id); delete FC.sent[a.id]; V.code = ''; save(); render(true); sync(); },
  denyFriend(d) { const f = friendOf(d.id) || S.share.asks.find(x => x.id === d.id); if (!f) return; bye(f); keepFC(); save(); render(true); sync(); },
  async dropFriend(d) { const f = friendOf(d.id); if (!f || await ask(`${nameOf(f)} entfernen?`, 'Ihr seht dann nichts mehr voneinander.', [['ja', 'Entfernen', 'weg']]) !== 'ja') return; bye(f); keepFC(); save(); go({ tab: 'prof', view: 'friends' }); sync(); },
  like(d) { const f = friendOf(d.id), w = payOf(d.id)?.w; if (!w) return; f.like = f.like === w.id ? '' : w.id; save(); render(true); refocus('like', d.id); }
});
// Abmelden: allen Bescheid geben, dann das Konto beim Dienst löschen
async function leave() {
  const me = S.share; if (!me) return true; clearTimeout(soon); await running;
  try {
    const n = Math.max(Date.now(), (me.n || 0) + 1), put = []; for (const f of [...me.friends, ...me.asks]) put.push({ to: f.id, data: await KANAL.seal(me, f.id, f.pub, { t: 'bye', n }) });
    try { for (let i = 0; i < put.length; i += 60) await call({ op: 'sync', put: put.slice(i, i + 60), del: [], have: {} }); await call({ op: 'bye' }); } catch (e) { if (e.code !== 'auth') throw e; }
    S.share = null; FC = { box: {}, sent: {} }; localStorage.removeItem(FKEY); return true;
  } catch (e) { return false; }
}
// Einladungslink. Auf dem iPhone öffnet er Safari, die installierte App hat aber einen eigenen Speicher: Dort hilft nur der Code.
let invited = null;
function readInvite() { if (!location.hash.startsWith('#f=')) return; invited = KANAL.read(location.hash); history.replaceState(null, '', location.pathname + location.search); }
async function showInvite() {
  const c = invited; invited = null; if (!c || !canShare()) return;
  if (ready() && (installed() || !matchMedia('(pointer: coarse)').matches)) return go({ tab: 'prof', view: 'friends', code: c });
  if (await sheet(`<div class="wform frage">${winHead('Einladung')}<p>Öffne die Trainings-App vom Home-Bildschirm und gib diesen Code unter Profil bei „Freunde“ ein.</p><p class="big fc2">${KANAL.show(c)}</p>${winSave('Code kopieren')}</div>`, () => true) === 'ja') copyText(KANAL.show(c), 'Code kopiert');
}
readInvite(); addEventListener('hashchange', () => { readInvite(); showInvite(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastSync > 3e4) sync(); });
addEventListener('online', () => sync());
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'fc') { e.preventDefault(); S.share ? actions.addFriend() : actions.shareOn(); } });
