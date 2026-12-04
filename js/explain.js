// Darstellungshilfen für die Begründung. Enthält KEINE Bewertungsregeln.
// Die Engine liefert die Begründungen als Schlüssel (absteigend nach Stufe sortiert) und die Zuschläge als Zahlen.
// Hier wird nur zugeordnet, welche Prioritätsstufe ein Begründungsschlüssel auslöst, damit die Oberfläche zeigen kann,
// welches Kriterium die Stufe bestimmt. test/parity.test.mjs prüft, dass jede mögliche Begründung erfasst ist
// und die höchste zugeordnete Stufe immer der Engine-Priorität entspricht.
import { Priority, questions, activeQuestions, evaluate, PO_EFFORT_THRESHOLD_PT } from './engine.js';

export const reasonLevel = {
  'r.incidentExposed': 4, 'r.imminent': 4,
  'r.incident': 3, 'r.urgent': 3, 'r.deadlineSevereShort': 3, 'r.confirmedExposed': 3, 'r.criticalDepConsequential': 3,
  'r.relevantExposed': 2, 'r.criticalDep': 2, 'r.impact.material': 2, 'r.impact.severe': 2, 'r.confirmed': 2,
  'r.deadlineRelevant': 2, 'r.dependency': 2, 'r.valueHigh': 2,
  'r.impact.limited': 1, 'r.valueMedium': 1,
  'r.impact.minimal': 0
};

export const reasonPriority = key => Priority[reasonLevel[key]] ?? null;

// Zuschläge der Vergleichsreihenfolge (Bezeichnungen wie im Hilfetext der Referenz).
// Anzeige: t('bonus.' + key)
export const bonusList = bonuses =>
  Object.entries(bonuses || {}).filter(([, n]) => n > 0).map(([key, n]) => ({ key, label: 'bonus.' + key, points: n }));

// Kategorie (Kanban Class of Service): Die Engine rechnet mit den Original-Schlüsseln (Expedite, Fixed Date,
// Standard, Intangible). Die Anzeigenamen Sofort / Fester Termin / Standard / Langfristig sind in ALLEN Sprachen
// gleich – sie entsprechen den Jira-Labels, nach denen das Team filtert. Nur die Ausstiege («Störung»,
// «Nicht zuständig») werden übersetzt (service.stoerung, service.fremd).
export const serviceLabel = {
  Expedite: 'Sofort',
  'Fixed Date': 'Fester Termin',
  Standard: 'Standard',
  Intangible: 'Langfristig'
};
export const serviceKey = { 'Störung': 'service.stoerung', 'Nicht zuständig': 'service.fremd' };
// Anzeigename; für Ausstiege wird der übergebene Übersetzer verwendet.
export const serviceName = (s, t = k => k) => serviceLabel[s] || (serviceKey[s] ? t(serviceKey[s]) : s);

// Jira-Label je Kategorie (Präfix «kat-»), damit der Wert direkt ins Ticket kann. Ausstiege haben kein Label.
export const serviceJiraLabel = {
  Expedite: 'kat-sofort',
  'Fixed Date': 'kat-fester-termin',
  Standard: 'kat-standard',
  Intangible: 'kat-langfristig'
};

// PO einbeziehen? Abgeleitet aus Kategorie, Zuständigkeit und Aufwand (Workshop-Entscheid, Hybridmodell).
// Reine Anzeige – verändert weder Stufe noch Reihenfolge. Rückgabe: { flag: 'yes' | 'no' | 'clarify', text: <Schlüssel> }.
// Anzeige: t('po.' + flag), t(text, { pt: PO_EFFORT_THRESHOLD_PT }).
export function poInvolvement(service, answers = {}) {
  if (service === 'Störung') return { flag: 'no', text: 'po.stoerung' };
  if (service === 'Nicht zuständig') return { flag: 'no', text: 'po.fremd' };
  if (answers.scope === 'unknown') return { flag: 'yes', text: 'po.scopeUnknown' };
  if (service === 'Expedite') return { flag: 'yes', text: 'po.expedite' };
  if (service === 'Fixed Date') return { flag: 'yes', text: 'po.fixedDate' };
  if (service === 'Intangible') return { flag: 'yes', text: 'po.intangible' };
  if (answers.effort === 'large') return { flag: 'yes', text: 'po.effortLarge' };
  if (answers.effort === 'unknown') return { flag: 'clarify', text: 'po.effortUnknown' };
  return { flag: 'no', text: 'po.standard' };
}

// Kurzbeschreibung der Kategorie – reine Erläuterung.
// Anzeige: t(serviceInfo[service])
export const serviceInfo = {
  Expedite: 'serviceInfo.expedite',
  'Fixed Date': 'serviceInfo.fixedDate',
  Intangible: 'serviceInfo.intangible',
  Standard: 'serviceInfo.standard'
};

// «Was müsste anders sein, damit die Stufe steigt?» – reine Was-wäre-wenn-Rechnung mit der Engine, keine eigenen Regeln.
// Probiert jede andere Antwort einer bereits beantworteten Frage aus. Öffnet die Änderung neue Folgefragen
// (z. B. Frist → Fristfolgen), werden auch deren Antworten durchprobiert. Ergebnis: bis zu `max` Varianten,
// die mindestens die nächsthöhere Stufe erreichen – zuerst einzelne Änderungen, dann Kombinationen.
const levelOf = r => r.priority === null ? -1 : Priority.indexOf(r.priority);
const skip = new Set(['effort', 'ready', 'confidence']);          // wirken nie auf die Stufe
// Faktenfragen zuletzt: «Wäre es ein Vorfall …» ist eine Feststellung, kein Hebel.
const rank = { impact: 0, deadline: 1, deadlineImpact: 1, deadlineWorkaround: 2, dependency: 3, value: 4, exposure: 6, security: 7 };
// v0.3: Störung und Zuständigkeit sind Ausstiege, kein Hebel.
const skipRaise = new Set(['production', 'scope']);

function completions(a, depth = 0) {
  const next = activeQuestions(a).find(q => !(q.id in a));
  if (!next) return [{ a, added: [] }];
  if (depth > 2) return [];
  const out = [];
  for (const [v] of next.options) {
    if (v === 'unknown') continue;
    for (const c of completions({ ...a, [next.id]: v }, depth + 1)) out.push({ a: c.a, added: [[next.id, v], ...c.added] });
  }
  return out;
}

export function raiseHints(answers, max = 3) {
  const now = evaluate(answers);
  if (now.exit) return { target: null, hints: [] };
  const current = levelOf(now);
  const target = current + 1;
  if (target > 4) return { target: null, hints: [] };
  const found = [];
  for (const q of activeQuestions(answers)) {
    if (skip.has(q.id) || skipRaise.has(q.id)) continue;
    for (const [v] of q.options) {
      if (v === 'unknown' || v === answers[q.id]) continue;
      // Antwort ändern, nicht mehr gültige Folgefragen verwerfen, neue Folgefragen durchprobieren.
      const base = { ...answers, [q.id]: v };
      const path = activeQuestions(base).map(x => x.id);
      for (const k of Object.keys(base)) if (!path.includes(k)) delete base[k];
      // Folgefragen, die durch die Änderung neu erscheinen, neu beantworten.
      const qi = path.indexOf(q.id);
      for (const k of path.slice(qi + 1)) if (questions.find(x => x.id === k).when && !(k in answers)) delete base[k];
      for (const c of completions(base)) {
        const r = evaluate(c.a);
        if (!r.exit && levelOf(r) >= target) found.push({ changes: [[q.id, v], ...c.added], level: levelOf(r) });
      }
    }
  }
  const fact = h => (h.changes[0][0] === 'security' ? 1 : 0);
  // label/value sind Schlüssel (label.<id>, q.<id>.<wert>) – die Oberfläche übersetzt.
  const label = id => 'label.' + id;
  const option = (id, v) => (questions.find(q => q.id === id)?.options.find(o => o[0] === v) || [])[1] || v;
  const seen = new Set();
  const hints = found
    .sort((x, y) => fact(x) - fact(y) || x.changes.length - y.changes.length || (x.level - target) - (y.level - target)
      || (rank[x.changes[0][0]] ?? 9) - (rank[y.changes[0][0]] ?? 9))
    .filter(h => { const k = h.changes[0][0]; if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, max)
    .map(h => ({ level: Priority[h.level], changes: h.changes.map(([id, v]) => ({ id, label: label(id), value: option(id, v) })) }));
  return { target: Priority[target], hints };
}
