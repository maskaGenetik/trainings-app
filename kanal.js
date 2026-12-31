'use strict';
// Verschlüsselung für Freunde, ohne Zugriff auf Seite oder Speicher. Der persönliche Code ist ein Fingerabdruck des öffentlichen Schlüssels:
// Ein ausgetauschter Schlüssel passt nicht zum Code und fällt auf. Je Freundespaar gibt es einen eigenen Schlüssel (ECDH P-256, HKDF, AES-GCM).
const KANAL = (() => {
  const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', C = crypto.subtle, EC = { name: 'ECDH', namedCurve: 'P-256' }, T = new TextEncoder();
  const b64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const isId = x => typeof x === 'string' && /^[0-9A-HJKMNP-TV-Z]{12}$/.test(x), isPub = x => typeof x === 'string' && /^[\w-]{87}$/.test(x);
  const codeOf = async pub => [...new Uint8Array(await C.digest('SHA-256', raw(pub))).slice(0, 12)].map(x => ABC[x & 31]).join('');
  // Eingetippter Code oder eingefügter Link; leicht Verwechselbares wird angeglichen
  const read = t => { const m = /#f=([\w-]+)/.exec(t), c = (m ? m[1] : t).toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); return isId(c) ? c : null; };
  const show = id => id.match(/.{4}/g).join('-');
  async function create() {
    const k = await C.generateKey(EC, true, ['deriveBits']), pub = b64(await C.exportKey('raw', k.publicKey)), { d, x, y } = await C.exportKey('jwk', k.privateKey);
    return { id: await codeOf(pub), pub, key: { d, x, y }, tok: b64(crypto.getRandomValues(new Uint8Array(32))) };
  }
  const memo = new Map();
  const pair = (me, pub) => { const k = me.id + pub; if (!memo.has(k)) memo.set(k, derive(me, pub).catch(e => { memo.delete(k); throw e; })); return memo.get(k); };
  async function derive(me, pub) {
    const priv = await C.importKey('jwk', { kty: 'EC', crv: 'P-256', ...me.key }, EC, false, ['deriveBits']), other = await C.importKey('raw', raw(pub), EC, false, []);
    const h = await C.importKey('raw', await C.deriveBits({ name: 'ECDH', public: other }, priv, 256), 'HKDF', false, ['deriveKey']);
    return C.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: T.encode('trainings-app freunde 1') }, h, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  // Absender, Empfänger und Art sind mitgesichert, damit ein Paket nicht umgeleitet oder vertauscht werden kann
  async function seal(me, to, pub, o, art = '') { const iv = crypto.getRandomValues(new Uint8Array(12)), c = await C.encrypt({ name: 'AES-GCM', iv, additionalData: T.encode(`${me.id}>${to}${art}`) }, await pair(me, pub), T.encode(JSON.stringify(o))); return b64(iv) + '.' + b64(c); }
  async function unseal(me, from, pub, data, art = '') { const [iv, c] = data.split('.'); return JSON.parse(new TextDecoder().decode(await C.decrypt({ name: 'AES-GCM', iv: raw(iv), additionalData: T.encode(`${from}>${me.id}${art}`) }, await pair(me, pub), raw(c)))); }
  return { create, codeOf, read, show, seal, unseal, isId, isPub };
})();
