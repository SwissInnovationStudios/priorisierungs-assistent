// Gemeinsamer Einstieg der Unterseiten: Sprache bestimmen, Kopf-/Fusszeile übersetzen, Sprachwahl einhängen,
// Regelwerk-Version eintragen. Die Erklärseiten (logic-page.js, models-page.js) importieren dieses Modul zuerst;
// die rechtlichen Seiten (nur Deutsch) binden es direkt ein.
import { initI18n, t } from './i18n.js';
import { RULESET_VERSION } from './engine.js';
import { APP_VERSION } from './version.js';

export const lang = await initI18n();
document.querySelectorAll('[data-ruleset]').forEach(n => { n.textContent = t('ruleset', { app: APP_VERSION, v: RULESET_VERSION }); });
document.querySelectorAll('[data-version]').forEach(n => { n.textContent = t('version', { app: APP_VERSION }); });
