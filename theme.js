'use strict';
// Design: wird vor dem ersten Bild geladen, damit die App nicht kurz in der falschen Farbe aufblitzt.
const THEME = {
  key: 'trainings-app:v1:design',
  get() { try { const v = localStorage.getItem(THEME.key); return v === 'light' || v === 'dark' ? v : 'auto'; } catch (e) { return 'auto'; } },
  set(v) { try { v === 'auto' ? localStorage.removeItem(THEME.key) : localStorage.setItem(THEME.key, v); } catch (e) { /* gilt dann nur bis zum Schließen */ } THEME.show(v); },
  show(v) {
    v === 'auto' ? document.documentElement.removeAttribute('data-theme') : document.documentElement.setAttribute('data-theme', v);
    const bg = { light: '#f6f5f2', dark: '#131416' };
    document.querySelectorAll('meta[name=theme-color]').forEach(m => { m.content = bg[v === 'auto' ? (m.media.includes('dark') ? 'dark' : 'light') : v]; });
  }
};
THEME.show(THEME.get());
