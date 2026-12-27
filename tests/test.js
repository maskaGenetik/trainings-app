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
    const open = () => new Promise(r => { f.onload = r; f.src = '../index.html?' + Math.random(); });
    const $ = s => f.contentDocument.querySelector(s), text = () => $('#v').textContent;
    const click = async s => { const b = $(s); if (!b) throw new Error('fehlt: ' + s); b.click(); await wait(30); };
    const type = (s, v) => { const i = $(s); i.value = v; i.dispatchEvent(new f.contentWindow.Event('input', { bubbles: true })); };
    const store = () => JSON.parse(localStorage.getItem('trainings-app:v1'));
    await open();
    await click('[data-a=newW]'); type('#wname', '<b>Ober</b>'); await click('[data-a=pick]'); type('#q', 'bankdr'); await click('[data-a=take][data-id=bankdruecken]');
    await click('[data-a=pick]'); await click('[data-a=take][data-id=latzug]');
    is('Name bleibt', $('#wname').value, '<b>Ober</b>'); type('#i0weight', '40'); await click('[data-a=up][data-k="1"]');
    is('Reihenfolge', $('#v h2').textContent, 'Latzug'); await click('[data-a=down][data-k="0"]');
    type('#i0lo', '9'); await click('[data-a=saveW]'); is('von > bis abgelehnt', store(), null); type('#i0lo', '5'); await click('[data-a=saveW]');
    is('gespeichert', store().workouts[0].items.map(i => [i.ex, i.sets, i.lo, i.hi, i.weight]), [['bankdruecken', 3, 5, 8, 40], ['latzug', 3, 5, 8, null]]);
    is('kein HTML aus Namen', !!$('#v h2 b'), false);
    await click('[data-a=start]'); type('#r0-0', '8'); await click('[data-a=tick][data-i="0"][data-j="0"]');
    await open(); is('nach Neustart läuft es weiter', text().includes('läuft'), true); await click('[data-a=resume]'); is('Satz noch da', $('#r0-0').value, '8');
    for (const j of [1, 2]) { type('#r0-' + j, '8'); await click(`[data-a=tick][data-i="0"][data-j="${j}"]`); }
    await click('[data-a=finish]'); is('fragt nach offenen Sätzen', $('#dlg').open, true); await click('#dlg button[value=ja]'); await wait(50);
    is('Training gespeichert', [store().sessions.length, store().active, store().sessions[0].items.length], [1, null, 1]);
    is('Kurve', !!$('#chart path'), true); is('Bestwert', $('.figs b').textContent, '50,7');
    await click('[data-a=tab][data-id=train]'); await click('[data-a=start]'); is('schlägt 42,5 vor', [$('#w0-0').value, $('.hint.up') !== null], ['42,5', true]);
    type('#w0-0', '41'); is('Gewicht für Folgesätze', $('#w0-2').value, '41'); type('#w0-0', 'x'); is('Fehler markiert', $('#w0-0').getAttribute('aria-invalid'), 'true');
    await click('[data-a=discard]'); await click('#dlg button[value=ja]'); await wait(50); is('verworfen', store().active, null);
    await click('[data-a=tab][data-id=body]'); type('#bkg', '90,4'); await click('[data-a=addB]'); is('Körpergewicht', store().body.map(b => b.kg), [90.4]);
    await click('[data-a=tab][data-id=fort]'); await click('[data-a=past]'); type('#r0-0', '7'); is('Vergangenes ändern', store().sessions[0].items[0].sets[0].r, 7);
    const before = JSON.stringify(store()); const c = L.clean(JSON.parse(before)); is('Sicherung vollständig', JSON.stringify(c), before);
    is('Zusammenführen ohne Dubletten', L.merge(c, c).sessions.length, 1);
    await click('[data-a=tab][data-id=more]'); await click('[data-a=exList]'); await click('[data-a=take][data-id=latzug]'); type('#estep', '5'); await click('[data-a=saveEx]'); is('Stufe ändern', store().exercises.map(x => [x.id, x.step]), [['latzug', 5]]);
    localStorage.setItem('trainings-app:v1', '{kaputt'); await open(); await click('[data-a=newW]'); is('defekte Daten bleiben', localStorage.getItem('trainings-app:v1'), '{kaputt');
    const fremd = performance.getEntriesByType('resource').concat(f.contentWindow.performance.getEntriesByType('resource')).filter(r => !r.name.startsWith(location.origin)); is('keine fremden Server', fremd.length, 0);
  } catch (x) { fail++; log.push('ABBRUCH ' + x.stack); }
  out.textContent = log.join('\n') + `\n${fail ? fail + ' FEHLER' : 'ALLE BESTANDEN'} (${log.length})`;
  if (location.search === '?melden') fetch('/ergebnis', { method: 'POST', body: out.textContent });
})();
