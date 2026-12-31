// Vermittlung für die Freunde-Funktion (Cloudflare Worker mit D1-Datenbank, Bindung DB).
// Speichert nur verschlüsselte Pakete: je Absender und Empfänger genau eines (slots) und dazu eines mit allen Workouts (hist). Inhalte kann der Dienst nicht lesen.
const ORIGIN = 'https://maskagenetik.github.io', MAX = { body: 4e6, data: 2e5, hist: 9e5, users: 500, slots: 60, put: 60 }, DAY = 864e5;
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const sha = async b => new Uint8Array(await crypto.subtle.digest('SHA-256', b));
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
const raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const codeOf = async pub => [...(await sha(raw(pub))).slice(0, 12)].map(x => ABC[x & 31]).join('');
const isId = x => typeof x === 'string' && /^[0-9A-HJKMNP-TV-Z]{12}$/.test(x);
const INIT = ['CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, pub TEXT NOT NULL, tok TEXT NOT NULL, seen INTEGER NOT NULL)', 'CREATE TABLE IF NOT EXISTS slots (dst TEXT NOT NULL, src TEXT NOT NULL, pub TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (dst, src))', 'CREATE INDEX IF NOT EXISTS slots_src ON slots (src)', 'CREATE TABLE IF NOT EXISTS hist (dst TEXT NOT NULL, src TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (dst, src))', 'CREATE INDEX IF NOT EXISTS hist_src ON hist (src)'];

async function handle(o, db) {
  if (typeof o?.tok !== 'string' || !/^[\w-]{43}$/.test(o.tok)) return [400, { e: 'form' }];
  const tok = hex(await sha(new TextEncoder().encode(o.tok))), now = Date.now(), q = (s, ...a) => db.prepare(s).bind(...a);
  if (o.op === 'reg') {
    if (typeof o.pub !== 'string' || !/^[\w-]{87}$/.test(o.pub)) return [400, { e: 'form' }];
    const id = await codeOf(o.pub); await db.batch(INIT.map(s => db.prepare(s)));
    const u = await q('SELECT tok FROM users WHERE id = ?', id).first(); if (u) return u.tok === tok ? [200, { id }] : [403, { e: 'auth' }];
    // Neu nur mit dem Code von jemandem, der schon dabei ist. Der Startcode ist eine von Hand angelegte Zeile ohne gültigen Schlüssel
    const by = Array.isArray(o.by) ? [...new Set(o.by.filter(isId))].slice(0, 60) : [];
    if (!by.length || !await q(`SELECT 1 AS da FROM users WHERE id IN (${by.map(() => '?').join()}) LIMIT 1`, ...by).first()) return [403, { e: 'einladung' }];
    // Wer ein Jahr lang nicht da war, wird samt Paketen gelöscht
    await db.batch([q('DELETE FROM slots WHERE at < ? AND src NOT IN (SELECT id FROM users WHERE seen >= ?)', now - 365 * DAY, now - 365 * DAY), q('DELETE FROM slots WHERE dst IN (SELECT id FROM users WHERE seen < ?)', now - 365 * DAY), q('DELETE FROM users WHERE seen < ?', now - 365 * DAY), q('DELETE FROM hist WHERE dst NOT IN (SELECT id FROM users) OR src NOT IN (SELECT id FROM users)')]);
    if ((await q('SELECT COUNT(*) AS n FROM users').first()).n >= MAX.users) return [503, { e: 'voll' }];
    await q('INSERT INTO users (id, pub, tok, seen) VALUES (?, ?, ?, ?)', id, o.pub, tok, now).run(); return [200, { id }];
  }
  if (!isId(o.id)) return [400, { e: 'form' }];
  let me = null; try { me = await q('SELECT pub, tok, seen FROM users WHERE id = ?', o.id).first(); } catch (e) { /* noch keine Tabellen */ }
  if (!me || me.tok !== tok) return [403, { e: 'auth' }];
  if (o.op === 'key') { const u = isId(o.of) && await q('SELECT pub FROM users WHERE id = ?', o.of).first(); return u && u.pub.length === 87 ? [200, { pub: u.pub }] : [404, { e: 'code' }]; }
  if (o.op === 'bye') { await db.batch([q('DELETE FROM slots WHERE dst = ?', o.id), q('DELETE FROM hist WHERE dst = ?1 OR src = ?1', o.id), q('DELETE FROM users WHERE id = ?', o.id)]); return [200, {}]; }
  // Alle Workouts: nur an Empfänger, bei denen schon ein Paket von uns liegt; geholt wird erst beim Ansehen
  if (o.op === 'hput') {
    if (!isId(o.to) || typeof o.data !== 'string' || o.data.length > MAX.hist) return [400, { e: 'form' }];
    if (!await q('SELECT 1 AS da FROM slots WHERE dst = ? AND src = ?', o.to, o.id).first()) return [404, { e: 'code' }];
    await q('INSERT INTO hist (dst, src, data, at) VALUES (?, ?, ?, ?) ON CONFLICT (dst, src) DO UPDATE SET data = excluded.data, at = excluded.at', o.to, o.id, o.data, now).run(); return [200, {}];
  }
  if (o.op === 'hget') {
    const h = isId(o.of) && await q('SELECT at FROM hist WHERE dst = ? AND src = ?', o.id, o.of).first(); if (!h) return [404, { e: 'leer' }];
    return [200, h.at === o.have ? { at: h.at } : await q('SELECT at, data FROM hist WHERE dst = ? AND src = ?', o.id, o.of).first() || {}];
  }
  if (o.op !== 'sync') return [400, { e: 'form' }];
  const put = Array.isArray(o.put) ? o.put : [], del = Array.isArray(o.del) ? o.del.filter(isId) : [], have = o.have && typeof o.have === 'object' ? o.have : {};
  if (put.length > MAX.put || del.length > 200 || put.some(p => !isId(p?.to) || p.to === o.id || typeof p.data !== 'string' || p.data.length > MAX.data)) return [400, { e: 'form' }];
  const l = del.flatMap(d => [q('DELETE FROM slots WHERE dst = ? AND src = ?', o.id, d), q('DELETE FROM hist WHERE dst = ? AND src = ?', o.id, d)]);
  for (const p of put) if (p.end) l.push(q('DELETE FROM hist WHERE dst = ? AND src = ?', p.to, o.id)); // Freundschaft beendet
  // Neue Pakete nur an vorhandene Empfänger und nur, solange beide Seiten nicht überfüllt sind; Vorhandenes wird ersetzt
  for (const p of put) l.push(q('INSERT INTO slots (dst, src, pub, data, at) SELECT ?1, ?2, ?3, ?4, ?5 WHERE EXISTS (SELECT 1 FROM users WHERE id = ?1) AND (EXISTS (SELECT 1 FROM slots WHERE dst = ?1 AND src = ?2) OR ((SELECT COUNT(*) FROM slots WHERE dst = ?1) < ?6 AND (SELECT COUNT(*) FROM slots WHERE src = ?2) < ?6)) ON CONFLICT (dst, src) DO UPDATE SET data = excluded.data, at = excluded.at', p.to, o.id, me.pub, p.data, now, MAX.slots));
  if (now - me.seen > DAY) l.push(q('UPDATE users SET seen = ? WHERE id = ?', now, o.id));
  if (l.length) await db.batch(l);
  const heads = (await q('SELECT src, at FROM slots WHERE dst = ?', o.id).all()).results.filter(r => have[r.src] !== r.at), box = [];
  for (const h of heads) { const r = await q('SELECT src, pub, data, at FROM slots WHERE dst = ? AND src = ?', o.id, h.src).first(); if (r) box.push(r); }
  return [200, { box }];
}

export default {
  async fetch(req, env) {
    const head = { 'Access-Control-Allow-Origin': ORIGIN, 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
    if (req.headers.get('Origin') !== ORIGIN || req.method !== 'POST') return new Response('{}', { status: 404, headers: head });
    try {
      const t = await req.text(); if (t.length > MAX.body) return new Response('{"e":"form"}', { status: 413, headers: head });
      let o; try { o = JSON.parse(t); } catch (e) { return new Response('{"e":"form"}', { status: 400, headers: head }); }
      const [status, body] = await handle(o, env.DB); return new Response(JSON.stringify(body), { status, headers: head });
    } catch (e) { return new Response('{"e":"server"}', { status: 500, headers: head }); }
  }
};
