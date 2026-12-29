'use strict';
// Skincare: Tagesansicht mit Morgen- und Abendroutine, Wochenüberblick und Verwaltung der Schritte.
const SLOTS = { am: ['Morgens', '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>'], pm: ['Abends', '<path d="M19 14.6A7.6 7.6 0 0 1 9.4 5a7.6 7.6 0 1 0 9.6 9.6z"/>'] };
const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const PEN = '<path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19z"/><path d="M14.5 6l3.5 3.5"/>';
const dayNav = d => `<div class="row top days"><button class="icon" data-a="day" data-n="-1" aria-label="Vorheriger Tag">‹</button><button class="dayname" data-a="pickDay" aria-label="${longDay(d)}, anderen Tag wählen">${longDay(d)}</button><button class="icon" data-a="day" data-n="1" aria-label="Nächster Tag" ${d >= L.day() ? 'disabled' : ''}>›</button></div>`;
const skinName = x => x.name || x.step;
const skinWhen = x => [x.am && x.pm ? 'Morgens und abends' : x.am ? 'Morgens' : 'Abends', x.days.length === 7 ? 'täglich' : x.days.map(i => WD[i]).join(', ')].join(' · ');
const slotIcon = (t, k) => `<span class="mv ${k}" aria-hidden="true">${k === 'none' ? '' : ICON(SLOTS[t][1])}</span>`;

function skinWeek(d) {
  const today = L.day(), mo = L.monday(d), l = Array.from({ length: 7 }, (_, i) => { const x = L.shift(mo, i); return { x, ...L.skinDay(S, x) }; });
  const kind = (t, o, x) => !o.n ? 'none' : x > today ? 'empty' : o.done === o.n ? t : o.done ? t + ' part' : x === today ? 'open' : 'empty';
  const say = (t, o) => o.n ? `${SLOTS[t][0]} ${o.done} von ${o.n}` : '';
  return `<section class="bare"><h2 class="kw">${mo === L.monday(today) ? 'Diese Woche – ' : ''}KW ${L.isoWeek(mo)}</h2>
      <ol class="wk skw">${l.map((o, i) => `<li${o.x === d ? ' class="now"' : ''} aria-label="${new Date(noon(o.x)).toLocaleDateString('de-DE', { weekday: 'long' })}: ${[say('am', o.am), say('pm', o.pm)].filter(Boolean).join(', ') || 'nichts geplant'}"><span aria-hidden="true">${WD[i]}</span>${['am', 'pm'].map(t => slotIcon(t, kind(t, o[t], o.x))).join('')}</li>`).join('')}</ol></section>`;
}
function skinCard(d, t) {
  const l = L.skinDue(S, d, t); if (!l.length) return '';
  const on = x => L.skinHas(S, d, x.id, t), off = x => L.skinPaused(S, d, x.id, t), n = l.filter(on).length, z = l.filter(off).length;
  return `<section class="card sks"><div class="skh">${slotIcon(t, 'plain')}<h2>${SLOTS[t][0]}</h2><span class="soft">${n - z} von ${l.length}${z ? ` · ${z} ${z === 1 ? 'Pause' : 'Pausen'}` : ''}</span></div>
      ${l.map(x => `<button class="supp" role="checkbox" aria-checked="${off(x) ? 'mixed' : on(x)}" data-a="skinTick" data-id="${esc(x.id)}" data-t="${t}">${off(x) ? '<span class="sdot" aria-hidden="true">P</span>' : TICK}<span>${esc(skinName(x))}${off(x) ? '<span class="vh">, Pause</span>' : ''}${x.name ? `<span class="soft sinfo">${x.step}</span>` : ''}</span></button>`).join('')}
      ${n < l.length ? `<button class="quiet mid hot" data-a="skinAll" data-t="${t}">Alle abhaken</button>` : ''}</section>`;
}
views.skin = () => {
  const d = V.d ||= L.day(), cards = skinCard(d, 'am') + skinCard(d, 'pm');
  if (!S.skin.length) return `<h1>Skincare</h1><section class="card"><h2>Deine Routine</h2><p class="soft">Reinigung, Feuchtigkeitspflege und morgens Sonnenschutz, danach frei anpassbar</p><button class="wide main" data-a="skinBase">Mit Grundroutine starten</button><button class="wide" data-a="skinNew">Selbst zusammenstellen</button></section>`;
  return `<h1>Skincare</h1>${dayNav(d)}${skinWeek(d)}${cards || '<p class="soft">An diesem Tag ist nichts geplant</p>'}<button class="quiet" data-a="skinEdit">Routine bearbeiten</button>`;
};
views.skinEdit = () => {
  const l = S.skin.filter(x => !x.to);
  return `<div class="narrow"><div class="row top mid"><h1>Routine bearbeiten</h1><button class="plusr" data-a="skinNew" aria-label="Schritt hinzufügen">${ICON('<path d="M12 5v14M5 12h14"/>')}</button></div>${l.length ? `<section class="bare rows">${l.map((x, k) => { const n = esc(skinName(x)); return `<div class="skr"><div><b>${n}</b><span class="soft">${x.name ? x.step + '<br>' : ''}${skinWhen(x)}</span></div><div class="skb"><button class="icon" data-a="skinMove" data-id="${esc(x.id)}" data-n="-1" ${k ? '' : 'disabled'} aria-label="${n} nach oben">↑</button><button class="icon" data-a="skinMove" data-id="${esc(x.id)}" data-n="1" ${k < l.length - 1 ? '' : 'disabled'} aria-label="${n} nach unten">↓</button><button class="icon pen" data-a="skinForm" data-id="${esc(x.id)}" aria-label="${n} bearbeiten">${ICON(PEN)}</button></div></div>`; }).join('')}</section>` : '<p class="soft">Noch keine Schritte</p>'}
      <button class="wide" data-a="toSkin">Zurück</button></div>`;
};
views.skinForm = () => {
  const f = V.f, box = (type, name, v, t, on) => `<label><input type="${type}" name="${name}" value="${v}" ${on ? 'checked' : ''}><span>${t}</span></label>`;
  return `<div class="narrow skf"><h1>${f.id ? 'Schritt bearbeiten' : 'Neuer Schritt'}</h1>
      <fieldset><legend>Art</legend><div class="pick">${L.SKIN.map(s => box('radio', 'sstep', s, s, s === f.step)).join('')}</div></fieldset>
      <label>Produkt (optional)<input id="sn" maxlength="60" autocomplete="off" value="${esc(f.name)}"></label>
      <fieldset><legend>Wann</legend><div class="pick bar">${Object.entries(SLOTS).map(([t, [n]]) => box('checkbox', 'sslot', t, n, f[t])).join('')}</div></fieldset>
      <fieldset><legend>Tage</legend><div class="pick bar wd">${WD.map((n, i) => box('checkbox', 'sday', i, n, f.days.includes(i))).join('')}</div></fieldset>
      <label>Gilt ab<input id="sf" type="date" value="${f.from}" min="${L.skinMin(S, f)}" max="${L.day()}"></label>
      <button class="wide main" data-a="skinSave">Speichern</button><button class="wide" data-a="${f.id || S.skin.length ? 'skinEdit' : 'toSkin'}">Abbrechen</button>${f.id ? '<button class="text" data-a="skinDrop">Schritt entfernen</button>' : ''}</div>`;
};
Object.assign(actions, {
  toSkin: () => go({ tab: 'skin', d: V.d }),
  skinEdit: () => go({ tab: 'skin', d: V.d, view: 'skinEdit' }),
  skinNew: () => go({ tab: 'skin', d: V.d, view: 'skinForm', f: { id: null, step: L.SKIN[0], name: '', am: true, pm: true, days: [0, 1, 2, 3, 4, 5, 6], from: V.d || L.day() } }),
  skinForm(d) { const x = S.skin.find(o => o.id === d.id); if (x) go({ tab: 'skin', d: V.d, view: 'skinForm', f: structuredClone(x) }); },
  skinBase() { S.skin = [['Reinigung', true, true], ['Feuchtigkeitspflege', true, true], ['Sonnenschutz', true, false]].map(([step, am, pm]) => ({ id: 'h-' + uid(), step, name: '', am, pm, days: [0, 1, 2, 3, 4, 5, 6], from: V.d || L.day(), to: null })); save(); actions.toSkin(); },
  skinTick(d) {
    S.skinDone = L.skinToggle(S, V.d, d.id, d.t); save(); render(true);
    [...document.querySelectorAll('[data-a=skinTick]')].find(b => b.dataset.id === d.id && b.dataset.t === d.t)?.focus({ preventScroll: true });
  },
  skinAll(d) { L.skinDue(S, V.d, d.t).forEach(x => { if (!L.skinHas(S, V.d, x.id, d.t)) S.skinDone = L.skinToggle(S, V.d, x.id, d.t); }); save(); render(true); },
  skinMove(d) {
    const l = S.skin.filter(x => !x.to), k = l.findIndex(x => x.id === d.id), o = l[k + +d.n]; if (!o) return;
    const i = S.skin.indexOf(l[k]), j = S.skin.indexOf(o); [S.skin[i], S.skin[j]] = [S.skin[j], S.skin[i]]; save(); render(true);
    const b = [...document.querySelectorAll('[data-a=skinMove]')].filter(q => q.dataset.id === d.id); (b.find(q => q.dataset.n === d.n && !q.disabled) || b.find(q => !q.disabled))?.focus({ preventScroll: true });
  },
  skinSave() {
    const on = n => [...document.querySelectorAll(`[name=${n}]:checked`)].map(x => x.value), slot = on('sslot'), days = on('sday').map(Number);
    if (!slot.length) return toast('Wähle morgens, abends oder beides.');
    if (!days.length) return toast('Wähle mindestens einen Tag.');
    const from = $('#sf').value; if (!from || from > L.day() || from < L.skinMin(S, V.f)) return toast('Bitte prüfe das Datum unter „Gilt ab“.');
    const x = { id: V.f.id, step: on('sstep')[0], name: $('#sn').value.trim(), am: slot.includes('am'), pm: slot.includes('pm'), days, from };
    Object.assign(S, L.skinSave(S, x, 'h-' + uid(), L.day(), from)); save(); toast('Gespeichert'); actions.skinEdit();
  },
  async skinDrop() {
    if (await ask('Schritt entfernen?', 'Der Schritt entfällt ab heute. Frühere Tage bleiben unverändert.', [['ja', 'Entfernen', 'main']]) !== 'ja') return;
    Object.assign(S, L.skinDrop(S, V.f.id, L.day())); save(); actions[S.skin.some(x => !x.to) ? 'skinEdit' : 'toSkin']();
  }
});
