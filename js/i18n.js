// Mehrsprachigkeit. Deutsch ist die Referenz (massgebende Fassung); EN/FR/IT sind Übersetzungen.
// Reihenfolge der Spracherkennung: ?lang=… in der Adresse → gespeicherte Wahl → Browsersprache → Deutsch.
// Nicht übersetzt werden: Prioritätsstufen (Blocker … Trivial), Kategorienamen (Sofort, Fester Termin, Standard,
// Langfristig – sie entsprechen den Jira-Labels). Der Name des Tools wird übersetzt (chrome.name).
import de from './lang/de.js';

export const LANGS = ['de', 'en', 'fr', 'it'];
export const LANG_NAMES = { de: 'Deutsch', en: 'English', fr: 'Français', it: 'Italiano' };
const STORAGE_KEY = 'priorisierungs-assistent-lang';

export let lang = 'de';
let dict = de;

function fromBrowser() {
  for (const l of navigator.languages || [navigator.language || '']) {
    const short = l.slice(0, 2).toLowerCase();
    if (LANGS.includes(short)) return short;
  }
  return null;
}

export function detectLang() {
  const fixed = document.body?.dataset.lang;             // übersetzte Unterseite: Sprache steht fest
  if (LANGS.includes(fixed)) return fixed;
  const url = new URLSearchParams(location.search).get('lang');
  if (LANGS.includes(url)) return url;
  try { const saved = localStorage.getItem(STORAGE_KEY); if (LANGS.includes(saved)) return saved; } catch { /* ohne Speicher */ }
  return fromBrowser() || 'de';
}

// Text zu einem Schlüssel; {platzhalter} werden ersetzt. Fehlt eine Übersetzung, gilt Deutsch; fehlt auch die, der Schlüssel.
export function t(key, vars) {
  let s = dict[key] ?? de[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}
export const has = key => key in dict || key in de;

// Pfad zu einer Unterseite in der aktuellen Sprache: bewertungslogik.html (de) bzw. bewertungslogik.en.html.
// Rechtliche Seiten gibt es nur auf Deutsch.
const GERMAN_ONLY = new Set(['impressum', 'datenschutz', 'lizenzen', 'aenderungen']);
export const pageHref = (page, l = lang) => (l === 'de' || GERMAN_ONLY.has(page) ? `${page}.html` : `${page}.${l}.html`);

// Statische Texte im HTML: data-i18n="schlüssel" (Textinhalt), data-i18n-attr="attribut:schlüssel[,attribut:schlüssel]",
// data-page="name" (href in der aktuellen Sprache).
export function applyStatic(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
  root.querySelectorAll('[data-i18n-attr]').forEach(n => {
    for (const pair of n.dataset.i18nAttr.split(',')) { const [attr, key] = pair.split(':'); n.setAttribute(attr.trim(), t(key.trim())); }
  });
  root.querySelectorAll('[data-page]').forEach(n => { n.setAttribute('href', pageHref(n.dataset.page) + (n.dataset.hash || '')); });
  root.querySelectorAll('[data-lang-only]').forEach(n => { n.hidden = !n.dataset.langOnly.split(' ').includes(lang === 'de' ? 'de' : 'other'); });
}

export async function initI18n() {
  lang = detectLang();
  if (lang !== 'de') {
    try { dict = (await import(`./lang/${lang}.js`)).default; }
    catch { lang = 'de'; dict = de; }
  }
  document.documentElement.lang = lang === 'de' ? 'de-CH' : lang;
  applyStatic();
  mountSelector();
  return lang;
}

// Sprachwahl im Kopf: <select data-lang-select>. Wechsel speichert die Wahl und lädt die Seite in der neuen Sprache
// (Unterseiten wechseln auf ihre Sprachvariante; der laufende Entwurf des Assistenten bleibt erhalten).
function mountSelector() {
  // Auf schmalen Bildschirmen nur das Kürzel (DE/EN/…), damit der Kopf nicht umbricht.
  const narrow = matchMedia('(max-width: 36rem)').matches;
  document.querySelectorAll('select[data-lang-select]').forEach(sel => {
    sel.replaceChildren(...LANGS.map(l => Object.assign(document.createElement('option'), { value: l, textContent: narrow ? l.toUpperCase() : LANG_NAMES[l], selected: l === lang })));
    sel.setAttribute('aria-label', t('ui.language'));
    sel.addEventListener('change', () => switchLang(sel.value));
  });
}

export function switchLang(l) {
  if (!LANGS.includes(l) || l === lang) return;
  try { localStorage.setItem(STORAGE_KEY, l); } catch { /* ohne Speicher */ }
  // Nur Seiten mit fester Sprache (body data-lang, z. B. bewertungslogik.en.html) haben je Sprache eine eigene Datei.
  // Startseite und Rechtliches sind eine Datei für alle Sprachen: dort reicht ?lang=.
  const { page, lang: fixed } = document.body.dataset;
  const url = new URL(location.href);
  if (page && fixed && !GERMAN_ONLY.has(page)) { url.pathname = url.pathname.replace(/[^/]*$/, pageHref(page, l)); url.searchParams.delete('lang'); }
  else url.searchParams.set('lang', l);
  location.assign(url.toString());
}
