'use strict';
// Läuft nur lokal, weil die Tests den Speicher der App leeren.
(async () => {
  const out = document.getElementById('out');
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) { out.textContent = 'Tests laufen nur lokal.'; return; }
  const log = []; let fail = 0;
  const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) fail++; log.push(`${ok ? 'ok  ' : 'FEHL'} ${n}${ok ? '' : ` | ist ${JSON.stringify(a)} soll ${JSON.stringify(b)}`}`); };
  try {
    const ex = { step: 2.5, unit: 'Wdh.' }, plan = { sets: 3, lo: 5, hi: 8, weight: 40 };
    const S = (rs, w = 40, wid = 'A', start = 1) => ({ id: 's' + start, wid, name: 'x', start, end: null, items: [{ ex: 'b', name: 'b', plan, sets: rs.map(r => ({ w, r, done: true })) }] });
    const adv = (s, p = plan, wid = 'A') => L.advice(p, ex, L.last(s, 'b', wid));
    is('Komma', L.num('72,5'), 72.5); is('ungültig', [L.num('-5'), L.num('abc'), L.num('')], [null, null, null]);
    is('Epley 40×8', Math.round(L.e1rm(40, 8) * 10) / 10, 50.7); is('Epley 1', L.e1rm(100, 1), 100);
    is('Start', adv([]).weight, 40);
    is('8/8/8 erhöht', [adv([S([8, 8, 8])]).kind, adv([S([8, 8, 8])]).weight, adv([S([8, 8, 8])]).reps], ['up', 42.5, [5, 5, 5]]);
    is('8/8/7 hält', [adv([S([8, 8, 7])]).kind, adv([S([8, 8, 7])]).weight], ['hold', 40]);
    is('nur 2 Sätze hält', adv([S([8, 8])]).kind, 'hold');
    is('neuestes zählt', adv([S([8, 8, 8], 40, 'A', 1), S([5, 5, 5], 42.5, 'A', 2)]).weight, 42.5);
    is('anderes Workout zählt nicht', adv([S([8, 8, 8], 90, 'B')]).weight, 40);
    is('anderes Workout als Ersatz', adv([S([8, 8, 8], 90, 'B')], { ...plan, weight: null }).weight, 90);
    let e = ''; try { L.clean({ app: 'x' }); } catch (x) { e = 'abgelehnt'; } is('fremde Datei', e, 'abgelehnt');
    is('Bibliothek ohne Dubletten', new Set(L.LIB.map(x => x.id)).size, L.LIB.length);

    localStorage.clear();
    const f = document.createElement('iframe'); f.style.cssText = 'width:390px;height:800px'; document.body.append(f);
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const open = () => new Promise(r => { f.onload = r; f.src = '../index.html?' + Math.random(); }).then(async () => { for (let i = 0; i < 80 && !$('#v h1'); i++) await wait(25); });
    const $ = s => f.contentDocument.querySelector(s), text = () => $('#v').textContent;
    const click = async s => { const b = $(s); if (!b) throw new Error('fehlt: ' + s); b.click(); await wait(30); };
    const type = (s, v) => { const i = $(s); i.value = v; i.dispatchEvent(new f.contentWindow.Event('input', { bubbles: true })); };
    const store = () => JSON.parse(localStorage.getItem('trainings-app:v1'));
    await open(); is('Ladebildschirm mit Version', $('#splash #ver').textContent, 'Version ' + (await (await fetch('../sw.js')).text()).match(/trainings-app-([\d.]+)/)[1]); await wait(1800); is('Ladebildschirm verschwindet', !!$('#splash'), false);
    is('fragt zuerst nach dem Profil', [text().includes('Leg dein Profil an'), $('#tabs').hidden], [true, true]);
    await click('[data-a=saveProf]'); is('leeres Profil abgelehnt', [store(), [...f.contentDocument.querySelectorAll('.err')].filter(x => x.textContent).length], [null, 5]);
    type('#dname', '<u>Alex</u>'); type('#dbday', '1990-06-15'); type('#dheight', '190'); await wait(30); await open(); is('Profilentwurf übersteht Neuladen', [$('#dname').value, $('#dheight').value], ['<u>Alex</u>', '190']); type('#dkg', '88,5'); const m = $('input[name=sex][value=m]'); m.checked = true; m.dispatchEvent(new f.contentWindow.Event('input', { bubbles: true })); await click('[data-a=saveProf]');
    is('Profil gespeichert', [store().profile.name, store().profile.bday, store().profile.height, store().profile.sex, store().body[0].kg], ['<u>Alex</u>', '1990-06-15', 190, 'm', 88.5]);
    is('Steckbrief', [$('.id h2').textContent, $('.id').textContent.includes('Aktuelles Gewicht: 88,5 kg'), !!$('.id u'), !!$('.quiet[data-a=editProf]'), $('#tabs').hidden], ['<u>Alex</u>', true, false, true, false]);
    is('Alter', [L.age('1990-06-15', '2026-06-14'), L.age('1990-06-15', '2026-06-15'), L.age('2000-02-29', '2026-02-28')], [35, 36, 25]);
    await click('[data-a=settings]'); await click('[data-a=editProf]'); type('#dheight', '191'); await click('[data-a=settings]'); is('Abbrechen ändert nichts', store().profile.height, 190); await click('[data-a=editProf]'); is('Entwurf verworfen', $('#dheight').value, '190'); type('#dheight', '191,5'); await click('[data-a=saveProf]'); is('Profil geändert', [store().profile.height, store().body.length], [191.5, 1]);
    await click('[data-a=settings]'); await click('[data-a=editProf]'); type('#dname', 'Alex'); const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 800; cv.getContext('2d').fillRect(0, 0, 1200, 800);
    const put = async (blob, name) => { const t = new f.contentWindow.DataTransfer(); t.items.add(new f.contentWindow.File([blob], name, { type: 'image/png' })); $('#pic').files = t.files; $('#pic').dispatchEvent(new f.contentWindow.Event('change', { bubbles: true })); await wait(300); };
    await put(await new Promise(r => cv.toBlob(r)), 'a.png'); is('Bildvorschau, Eingaben bleiben', [!!$('.photo img'), $('#dname').value], [true, 'Alex']);
    await put(new Blob(['kein Bild']), 'b.png'); is('defektes Bild ändert nichts', [!!$('.photo img'), $('#toast').textContent.includes('nicht öffnen')], [true, true]);
    await click('[data-a=saveProf]'); const im = $('.id img'); await wait(50); is('Bild im Steckbrief', [im.naturalWidth, im.naturalHeight, store().profile.photo.length < 1e5], [320, 320, true]);
    is('Bild in der Sicherung', L.clean(store()).profile.photo === store().profile.photo, true); is('fremde Bildadresse abgelehnt', L.clean({ ...store(), profile: { ...store().profile, photo: 'https://example.com/a.png' } }).profile.photo, '');
    is('nur männlich und weiblich', [$('.id').textContent.includes('Männlich · '), /divers/i.test(text())], [true, false]);
    const kg = () => $('.id').textContent.match(/([\d,]+) kg/)[1], add = async (d, v) => { await click('#tabs [data-id=food]'); type('#bd', d); type('#bkg', v); await click('[data-a=addB]'); await click('#tabs [data-id=prof]'); };
    await add(L.shift(L.day(), -3), '95'); is('älterer Eintrag ändert Steckbrief nicht', kg(), '88,5'); await add(L.day(), '87,9'); is('Steckbrief zeigt neues Gewicht sofort', kg(), '87,9');
    is('Leiste', [...f.contentDocument.querySelectorAll('#tabs button')].map(b => b.dataset.id), ['over', 'train', 'food', 'prof']); is('Profil ohne Gewicht und Tagesziele', [!!$('#bkg'), text().includes('Tagesziel')], [false, false]); is('Zähler beginnt bei 0', $('.count b').textContent, '0');
    await click('#tabs [data-id=over]'); await click('[data-a=weigh]'); is('Gewicht über Übersicht', f.contentDocument.activeElement.id, 'bkg');
    await click('#tabs [data-id=prof]'); await click('.id [data-a=weight]'); is('Gewicht im Steckbrief führt zum Verlauf', [f.contentDocument.activeElement.id, $('#weight').getBoundingClientRect().top < 100], ['weight', true]);
    is('Diagramm vor Eingabe', !!($('#chart').compareDocumentPosition($('#bkg')) & 4), true);
    await click('[data-a=aim][data-id=cut]'); await click('[data-a=aim][data-id=bulk]'); is('Ziel ab heute, Umentscheiden ersetzt', store().phases, [{ d: L.day(), aim: 'bulk' }]);
    await click('.quiet[data-a=goals]'); type('#phd', L.shift(L.day(), -3)); $('#pha').value = 'cut'; await click('[data-a=addPh]'); is('frühere Phase', store().phases.map(p => p.aim), ['cut', 'bulk']);
    const two = [{ d: '2026-06-01', aim: 'bulk' }, { d: '2026-10-01', aim: 'cut' }], sp = (d, a, p = two) => L.setPhase(p, d, a).map(x => x.d.slice(5) + x.aim);
    is('Beginn später', sp('2026-11-01', 'cut'), ['06-01bulk', '11-01cut']); is('Beginn früher', sp('2026-09-01', 'cut'), ['06-01bulk', '09-01cut']); is('gleicher Beginn', sp('2026-10-01', 'cut'), ['06-01bulk', '10-01cut']);
    is('Beginn einer früheren Phase später', sp('2026-07-01', 'bulk'), ['07-01bulk', '10-01cut']); is('neue Phase', sp('2026-11-01', 'maintain'), ['06-01bulk', '10-01cut', '11-01maintain']);
    type('#phd', L.shift(L.day(), -2)); $('#pha').value = 'cut'; await click('[data-a=addPh]'); is('Beginn verschoben und gemeldet', [store().phases[0].d, store().phases.length, $('#toast').textContent.includes('beginnt jetzt am')], [L.shift(L.day(), -2), 2, true]);
    type('#phd', L.shift(L.day(), -2)); $('#pha').value = 'cut'; await click('[data-a=addPh]'); is('keine falsche Erfolgsmeldung', $('#toast').textContent.includes('Nichts geändert'), true);
    type('#phd', L.shift(L.day(), -3)); $('#pha').value = 'cut'; await click('[data-a=addPh]'); is('Beginn zurückverschoben', store().phases[0].d, L.shift(L.day(), -3));
    await click('[data-a=toFood]'); is('Diagramm zeigt Phasen', [!!$('#chart .zone.cut'), $('.phases').textContent.includes('Cut'), $('.phases').textContent.includes('Bulk')], [true, true, true]);
    await click('[data-a=range][data-id=w1]'); is('Zeitraum 1 Woche', [$('[data-id=w1]').getAttribute('aria-pressed'), $('#read').textContent], ['true', '−7,1 kg im Zeitraum']);
    $('#chart').dispatchEvent(new f.contentWindow.PointerEvent('pointerdown', { bubbles: true, clientX: 0 })); is('Tippen zeigt Wert', $('#read').textContent.includes('95 kg, Cut'), true);
    await click('[data-a=goals]'); await click(`[data-a=rmPh][data-id="${L.day()}"]`); is('Phase löschen', store().phases.length, 1); await click('[data-a=toFood]'); is('Ziel gilt an folgenden Tagen weiter', $('.aims [aria-pressed=true]').dataset.id, 'cut'); await click('[data-a=range][data-id=max]');
    await click('#tabs [data-id=prof]'); is('Sicherung nicht mehr im Profil', !!$('[data-a=export]'), false); await click('.quiet[data-a=editProf]'); await click('[data-a=toProf]'); is('Abbrechen führt zum Profil', !!$('.id'), true);
    await click('[data-a=settings]'); is('Sicherung in den Einstellungen', [!!$('[data-a=export]'), !!$('[data-a=import]'), $('#store').textContent.length > 0], [true, true, true]); await click('[data-a=editProf]'); await click('[data-a=settings]'); is('Abbrechen führt zu den Einstellungen', !!$('[name=theme]'), true);
    const theme = async v => { await click('#tabs [data-id=prof]'); await click('[data-a=settings]'); const i = $(`input[name=theme][value=${v}]`); i.checked = true; i.dispatchEvent(new f.contentWindow.Event('input', { bubbles: true })); return f.contentWindow.getComputedStyle(f.contentDocument.body).backgroundColor; };
    is('Design voreingestellt automatisch', [localStorage.getItem('trainings-app:v1:design'), f.contentDocument.documentElement.dataset.theme], [null, undefined]); const data0 = JSON.stringify(store());
    is('hell und dunkel', [await theme('light'), await theme('dark')], ['rgb(246, 245, 242)', 'rgb(19, 20, 22)']); await open(); is('Design bleibt nach Neustart', [f.contentDocument.documentElement.dataset.theme, $('meta[name=theme-color]').content, f.contentWindow.getComputedStyle($('#splash') || f.contentDocument.body).backgroundColor], ['dark', '#131416', 'rgb(19, 20, 22)']);
    await theme('auto'); is('zurück auf automatisch', [f.contentDocument.documentElement.dataset.theme, $('meta[name=theme-color]').content, JSON.stringify(store()) === data0], [undefined, '#f6f5f2', true]); await click('#tabs [data-id=food]');
    const ph = [{ d: '2026-01-10', aim: 'cut' }, { d: '2026-03-01', aim: 'bulk' }];
    is('Abschnitte', L.spans(ph, '2026-01-01', '2026-03-31').map(s => [s.aim, s.from, s.end]), [['none', '2026-01-01', '2026-01-10'], ['cut', '2026-01-10', '2026-03-01'], ['bulk', '2026-03-01', '2026-04-01']]);
    is('Zeitraum innerhalb einer Phase', L.spans(ph, '2026-02-01', '2026-02-10').map(s => s.aim), ['cut']);
    is('Tempo je Phase', [L.trend([{ d: '2026-01-10', kg: 90 }, { d: '2026-02-07', kg: 88 }, { d: '2026-03-01', kg: 80 }], L.spans(ph, '2026-01-01', '2026-03-31')[1])], [{ diff: -2, week: -.5 }]);
    is('gleiche Phasen zusammengefasst', L.tidy([{ d: '2026-02-01', aim: 'cut' }, { d: '2026-01-01', aim: 'cut' }]), [{ d: '2026-01-01', aim: 'cut' }]);
    await click(`[data-a=rmB][data-id="${L.shift(L.day(), -3)}"]`);
    const prof = store().profile; await wait(100); localStorage.clear(); await open(); is('zweite Kopie stellt wieder her', [store()?.profile.name, text().includes('Leg dein Profil an')], ['Alex', false]);
    await open(); is('startet mit Übersicht', $('#tabs [aria-current]').textContent.trim(), 'Übersicht');
    await click('[data-a=newW]'); type('#wname', '<b>Ober</b>'); await click('[data-a=pick]'); type('#q', 'bankdr'); await click('[data-a=take][data-id=bankdruecken]');
    await click('[data-a=pick]'); await click('[data-a=take][data-id=latzug]');
    await open(); await click('#tabs [data-id=train]'); is('Entwurf übersteht Neuladen', [store().workouts.length, text().includes('Nicht gespeichert')], [0, true]); await click('[data-a=openDraft]');
    is('Name bleibt', $('#wname').value, '<b>Ober</b>'); type('#i0weight', '40'); await click('[data-a=up][data-k="1"]');
    is('Reihenfolge', $('#v h2').textContent, 'Latzug'); await click('[data-a=down][data-k="0"]');
    type('#i0lo', '9'); await click('[data-a=saveW]'); is('von > bis abgelehnt', store().workouts.length, 0); type('#i0lo', '5'); await click('[data-a=saveW]');
    is('gespeichert', store().workouts[0].items.map(i => [i.ex, i.sets, i.lo, i.hi, i.weight]), [['bankdruecken', 3, 5, 8, 40], ['latzug', 3, 5, 8, null]]);
    is('Entwurf nach Speichern weg', localStorage.getItem('trainings-app:v1:workout'), null);
    is('kein HTML aus Namen', !!$('#v h2 b'), false);
    await click('[data-a=start]'); type('#r0-0', '8'); await click('[data-a=tick][data-i="0"][data-j="0"]');
    await open(); is('nach Neustart läuft es weiter', text().includes('läuft'), true); await click('[data-a=resume]'); is('Satz noch da', $('#r0-0').value, '8');
    for (const j of [1, 2]) { type('#r0-' + j, '8'); await click(`[data-a=tick][data-i="0"][data-j="${j}"]`); }
    await click('[data-a=finish]'); is('fragt nach offenen Sätzen', $('#dlg').open, true); await click('#dlg button[value=ja]'); await wait(50);
    is('Training gespeichert', [store().sessions.length, store().active, store().sessions[0].items.length], [1, null, 1]);
    is('Kurve', !!$('#chart path'), true); is('Bestwert', $('.figs b').textContent, '50,7');
    await click('#tabs [data-id=train]'); await click('[data-a=start]'); is('schlägt 42,5 vor', [$('#w0-0').value, $('.hint.up') !== null], ['42,5', true]);
    type('#w0-0', '41'); is('Gewicht für Folgesätze', $('#w0-2').value, '41'); type('#w0-0', 'x'); is('Fehler markiert', $('#w0-0').getAttribute('aria-invalid'), 'true');
    await click('[data-a=discard]'); await click('#dlg button[value=ja]'); await wait(50); is('verworfen', store().active, null);
    await click('#tabs [data-id=prof]'); is('Zähler zählt nur Abgeschlossenes', [$('.count b').textContent, store().sessions.length], ['1', 1]); await click('#tabs [data-id=food]'); type('#bkg', '90,4'); await click('[data-a=addB]'); is('Körpergewicht', store().body.map(b => b.kg), [90.4]);
    await click('#tabs [data-id=train]'); await click('[data-a=fort]'); await click('[data-a=past]'); type('#r0-0', '7'); is('Vergangenes ändern', store().sessions[0].items[0].sets[0].r, 7);
    const before = JSON.stringify(store()); const c = L.clean(JSON.parse(before)); is('Sicherung vollständig', JSON.stringify(c), before);
    is('Zusammenführen ohne Dubletten', L.merge(c, c).sessions.length, 1);
    await click('#tabs [data-id=prof]'); is('Profil ohne Übungen anpassen', [!!$('[data-a=exList]'), $('.foot p').textContent], [false, 'Version ' + (await (await fetch('../sw.js')).text()).match(/trainings-app-([\d.]+)/)[1]]);
    $('#v').insertAdjacentHTML('beforeend', '<button data-a="exList"></button>'); await click('[data-a=exList]'); await click('[data-a=take][data-id=latzug]'); type('#estep', '5'); await click('[data-a=saveEx]'); is('Stufe ändern', store().exercises.map(x => [x.id, x.step]), [['latzug', 5]]);
    // Ernährung
    const near = (a, b) => Math.abs(a - b) < .06;
    is('Portion', L.portion({ kcal: 200, p: 10, c: 20, f: 5, unit: 'g' }, 150), { kcal: 300, p: 15, c: 30, f: 7.5 }); is('Portion Stück', L.portion({ kcal: 80, p: 7, c: .5, f: 5.5, unit: 'Stück' }, 2).kcal, 160);
    is('Monatswechsel', [L.shift('2026-12-31', 1), L.shift('2027-03-01', -1), L.shift('2026-03-28', 2)], ['2027-01-01', '2027-02-28', '2026-03-30']);
    is('Grundnahrungsmittel plausibel', L.BASE.filter(b => Math.abs(b.p * 4 + b.c * 4 + b.f * 9 - b.kcal) > Math.max(25, b.kcal * .15)).map(b => b.name), []);
    await click('#tabs [data-id=food]'); await click('[data-a=addFood][data-n="0"]'); type('#fq', 'hafer'); await click('[data-a=takeFood]'); type('#amt', '50'); await click('[data-a=saveAmt]');
    is('Essen eingetragen', [store().log[0].name, store().log[0].kcal, store().log[0].meal], ['Haferflocken', 185, 0]);
    await click('[data-a=entry]'); type('#famt', '100'); await click('[data-a=saveFood]'); is('Menge ändern rechnet um', store().log[0].kcal, 370);
    await click('[data-a=addFood][data-n="2"]'); await click('[data-a=newFood]'); type('#fn', '<i>Suppe</i>'); type('#fkcal', '60'); type('#fp', '200'); await click('[data-a=saveFood]'); is('unmögliche Nährwerte abgelehnt', store().foods.length, 0);
    type('#fp', '3'); await click('[data-a=saveFood]'); type('#amt', '300'); await click('[data-a=saveAmt]'); is('eigenes Lebensmittel', [store().foods[0].name, store().log[1].kcal], ['<i>Suppe</i>', 180]); is('kein HTML aus Lebensmittel', !!$('#v i:not([style])'), false);
    await click('[data-a=addFood][data-n="3"]'); await click('[data-a=quick]'); type('#fkcal', '250'); await click('[data-a=saveFood]'); is('Schnelleintrag', store().log[2].name, 'Schnelleintrag');
    localStorage.setItem('trainings-app:v1', JSON.stringify({ ...store(), log: store().log.map(e => ({ ...e, d: L.shift(e.d, -1) })) })); await open(); await click('#tabs [data-id=food]'); await click('[data-a=copy][data-n="0"]'); is('wie am Vortag', store().log.filter(e => e.d === L.day()).map(e => e.name), ['Haferflocken']);
    is('Sicherung mit Ernährung vollständig', JSON.stringify(L.clean(store())), JSON.stringify(store()));
    await open(); await click('#tabs [data-id=food]'); const T0 = L.day(), old = L.shift(T0, -40), ok = async v => { type('#dv', v); await click('#dlg button[value=ja]'); await wait(60); }, ring = () => $('.ring p').textContent, eaten0 = Math.round(L.kcalDay(store(), T0).eaten);
    is('ohne Tagesziel', ring(), eaten0 + 'kcal gegessen');
    await click('[data-a=goals]'); await click('[data-a=setGoal]'); await ok('50'); is('unmögliches Tagesziel abgelehnt', [$('#dlg').open, $('#dve').textContent.length > 0, store().targets.length], [true, true, 0]); await ok('3000'); await click('[data-a=toFood]'); is('Ziel ist kein Link', !!$('.trio [data-a=setGoal]'), false); is('verbleibende kcal', ring(), 3000 - eaten0 + 'kcal übrig');
    await click('[data-a=setBurn]'); await ok('400'); is('verbrannt erhöht den Rest', [ring(), $('.trio').textContent], [3400 - eaten0 + 'kcal übrig', `Ziel3000Gegessen${eaten0}Verbrannt400`]);
    is('Ziel ohne Überschrift, direkt unter dem Datum', [text().includes('Ernährungsziel'), $('.days').nextElementSibling.className], [false, 'aims']);
    await click('[data-a=pickDay]'); await ok(L.shift(T0, 1)); is('Zukunft abgelehnt', $('#dlg').open, true); await ok(old); is('Sprung zu älterem Tag', [$('.dayname').textContent === 'Heute', ring()], [false, '0kcal gegessen']);
    await click('[data-a=goals]'); await click('[data-a=setGoal]'); await ok('2500'); await click('[data-a=toFood]'); is('Ziel ab älterem Tag, späteres bleibt', store().targets.map(x => x.kcal), [2500, 3000]); await click('[data-a=setBurn]'); await click('#dlg button[value=""]'); is('Abbrechen ändert nichts', store().burn.length, 1);
    const pb = JSON.stringify(store().phases), was = store().phases.filter(x => x.d <= old).pop()?.aim; await click('[data-a=aim][data-id=maintain]'); is('Phase ab angezeigtem Tag', store().phases.find(x => x.d === old)?.aim, 'maintain'); await click('[data-a=goals]'); await click(`[data-a=rmPh][data-id="${old}"]`); await click('[data-a=toFood]'); is('Phase wieder entfernt', [JSON.stringify(store().phases) === pb, was], [true, undefined]);
    const gap = () => { const c = $('.kcal').getBoundingClientRect(), k = $('.ring').getBoundingClientRect(); return [Math.round(k.left - c.left) === Math.round(k.top - c.top), $('.trio').getBoundingClientRect().left > k.right]; }; is('Ring links oben mit gleichem Abstand, Werte rechts', gap(), [true, true]);
    is('kein Text unter der Auswahl', $('.aims').nextElementSibling.classList.contains('kcal'), true);
    await click('[data-a=pickDay]'); await ok('2025-12-25'); is('anderes Jahr steht dabei', $('.dayname').textContent.includes('2025'), true);
    await click('[data-a=pickDay]'); await ok(T0); is('zurück zu heute', $('.dayname').textContent, 'Heute');
    // Makros: Summe entspricht immer dem Kalorienziel
    const sum = m => Math.round((4 * m.p + 4 * m.c + 9 * m.f) * 1000) / 1000, neg = m => Math.min(m.p, m.c, m.f) < 0; let odd = 0;
    for (const K of [500, 1999, 2500, 3001, 9000]) for (const kg of [null, 45, 88, 200]) { const st = L.startSplit(K, kg); if (sum(st) !== K || neg(st) || [st.p, st.c, st.f].some(x => x % 1)) odd++; for (const k of ['p', 'c', 'f']) for (const part of [0, .01, .3, .7, 1]) { const g = part * Math.floor(K / (k === 'f' ? 9 : 4)), m = L.setMacro(K, st, k, g); if (Math.abs(sum(m) - K) > .001 || neg(m) || Math.abs(m[k] - g) > 1e-9) odd++; } }
    is('Makros ergeben immer das Kalorienziel', odd, 0);
    await click('[data-a=goals]'); const G = () => ['p', 'c', 'f'].map(k => +$('#m' + k).value), kc = () => ['p', 'c', 'f'].map(k => parseInt($('#i' + k).textContent)).reduce((x, y) => x + y), g0 = G(); is('Verteilung angezeigt', [kc(), g0[0] * 4 + g0[1] * 4 + g0[2] * 9], [3000, 3000]);
    $('#mp').focus(); type('#mp', '2'); type('#mp', '22'); type('#mp', '220'); is('mehr Protein, Kohlenhydrate gleichen aus', [G(), kc()], [[220, g0[1] - (220 - g0[0]), g0[2]], 3000]);
    type('#mp', '900'); is('zu viel Protein abgelehnt', [$('#mp').getAttribute('aria-invalid'), $('#em').textContent.includes('750')], ['true', true]); type('#mp', '220'); $('#mp').blur(); $('#mc').focus(); type('#mc', '300'); $('#mc').blur(); is('Kohlenhydrate geändert, Fett gleicht aus', [G()[0], G()[1], kc()], [220, 300, 3000]);
    const mac = G(); await click('[data-a=setGoal]'); await ok('3400'); is('neues Kalorienziel behält Protein und Fett', [G()[0], G()[2], G()[1], kc()], [220, mac[2], 400, 3400]); await click('[data-a=setGoal]'); await ok('3000');
    await click('[data-a=toFood]'); is('Fortschritt je Makro', [f.contentDocument.querySelectorAll('.prog .track i').length, $('.prog').textContent.includes('von 220 g')], [3, true]);
    const KD = (e, g, b) => { const k = L.kcalDay({ targets: g == null ? [] : [{ d: '2026-01-01', kcal: g }], burn: b ? [{ d: '2026-01-02', kcal: b }] : [], log: [{ d: '2026-01-02', kcal: e, p: 0, c: 0, f: 0 }], body: [], profile: { kcal: 2800 } }, '2026-01-02'); return [k.goal, k.left, k.part]; };
    is('über Ziel, Ziel entfernt, früheres Ziel', [KD(3300, 3000, 0), KD(500, 0, 0), KD(1400, null, 0)], [[3000, -300, 1], [0, null, 0], [2800, 1400, .5]]);
    is('Sicherung mit Tagesbilanz vollständig', JSON.stringify(L.clean(store())), JSON.stringify(store()));
    const v1 = { app: 'trainings-app', v: 1, exercises: [], workouts: [{ id: 'a', name: 'Alt', items: [{ ex: 'latzug', sets: 3, lo: 5, hi: 8, weight: 40 }] }], sessions: [], active: null, body: [{ d: '2026-01-01', kg: 90 }], backup: null };
    localStorage.setItem('trainings-app:v1', JSON.stringify(v1)); await open(); is('alte Daten: Profil wird nachgefragt, Gewicht vorausgefüllt', [text().includes('Leg dein Profil an'), $('#dkg').value], [true, '90']);
    localStorage.setItem('trainings-app:v1', JSON.stringify({ ...v1, profile: prof })); await open(); is('Daten aus Version 1.0.0 lesbar', [text().includes('Alt'), text().includes('90 kg')], [true, true]);
    is('Workout-Reihenfolge', [L.next([{ id: 'a', items: [1] }, { id: 'b', items: [1] }], [{ wid: 'a', start: 1 }]).id, L.next([{ id: 'a', items: [1] }, { id: 'b', items: [1] }], [{ wid: 'b', start: 1 }]).id], ['b', 'a']);
    await click('[data-a=tab][data-id=train]'); await click('[data-a=editW]'); type('#wname', 'Neu'); await click('#tabs [data-id=food]'); is('warnt vor verlorenen Änderungen', $('#dlg').open, true); await click('#dlg button[value=""]');
    // Daten aus allen früheren Versionen: öffnen, speichern, nichts darf fehlen
    const part = (a, b) => b === null || typeof b !== 'object' ? a === b : Array.isArray(b) ? Array.isArray(a) && a.length === b.length && b.every((x, i) => part(a[i], x)) : !!a && Object.keys(b).every(k => part(a[k], b[k]));
    for (const [v, d] of Object.entries(STAENDE)) {
      localStorage.setItem('trainings-app:v1', JSON.stringify(d)); await open();
      if ($('#dname')) { type('#dname', 'Alex'); type('#dbday', '1990-06-15'); type('#dheight', '190'); $('input[value=m]').checked = true; $('input[value=m]').dispatchEvent(new f.contentWindow.Event('input', { bubbles: true })); await click('[data-a=saveProf]'); }
      else { await click('#tabs [data-id=food]'); type('#bkg', '88'); await click('[data-a=addB]'); }
      const { body, profile, ...rest } = d; is(`Daten aus ${v} vollständig`, [part(store(), rest), body.every(b => store().body.some(x => part(x, b))), ['name', 'bday', 'photo', 'height', 'sex', 'act', 'aim', 'kcal', 'p', 'c', 'f'].filter(k => profile?.[k] && k in profile && profile.bday).every(k => store().profile[k] === profile[k])], [true, true, true]);
    }
    localStorage.setItem('trainings-app:v1', '{kaputt'); await open(); await click('[data-a=newW]'); is('defekte Daten bleiben', localStorage.getItem('trainings-app:v1'), '{kaputt');
    const fremd = performance.getEntriesByType('resource').concat(f.contentWindow.performance.getEntriesByType('resource')).filter(r => !r.name.startsWith(location.origin)); is('keine fremden Server', fremd.length, 0);
  } catch (x) { fail++; log.push('ABBRUCH ' + x.stack); }
  out.textContent = log.join('\n') + `\n${fail ? fail + ' FEHLER' : 'ALLE BESTANDEN'} (${log.length})`;
  if (location.search === '?melden') fetch('/ergebnis', { method: 'POST', body: out.textContent });
})();
