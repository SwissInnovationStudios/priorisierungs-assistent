// Dokumentation der Bewertungslogik für bewertungslogik.html – enthält KEINE Regeln.
// Sprachneutral: Texte sind Schlüssel (docs.* in js/lang/<sprache>.js); reason/gate/key verweisen direkt auf Engine-Schlüssel.
// Jede Zeile hat ein Beispiel (Antworten). test/docs.test.mjs rechnet jedes Beispiel mit der Engine nach:
// Stufe, Begründungstext, Kategorie, Zuschlag, Hinweis und Belastbarkeit müssen exakt stimmen.
// So kann die Erklärung nicht still von der Engine abweichen.

// Ausgangslage, die selbst keine Regel ausser «Auswirkungen minimal» (Trivial) auslöst.
export const NEUTRAL = { production: 'none', scope: 'yes', impact: 'minimal', security: 'none', deadline: 'none', dependency: 'none', value: 'low', effort: 'medium', ready: 'yes', confidence: 'high' };

// Fragen: wann sie erscheinen und worauf sie wirken.
export const questionMeta = {
  production: { when: 'docs.always', affects: ['docs.affects.exitStoerung'], v03: true },
  scope: { when: 'docs.always', affects: ['docs.affects.exitFremd', 'docs.affects.ready', 'docs.affects.po'], v03: true },
  impact: { when: 'docs.always', affects: ['docs.affects.level'] },
  security: { when: 'docs.always', affects: ['docs.affects.level', 'docs.affects.service', 'docs.affects.alerts'] },
  exposure: { when: 'docs.q.exposure.when', affects: ['docs.affects.level', 'docs.affects.service', 'docs.affects.alerts'], v02: true },
  deadline: { when: 'docs.always', affects: ['docs.affects.level', 'docs.affects.service', 'docs.affects.order'] },
  deadlineImpact: { when: 'docs.q.deadlineImpact.when', affects: ['docs.affects.level', 'docs.affects.order'] },
  deadlineWorkaround: { when: 'docs.q.deadlineWorkaround.when', affects: ['docs.affects.level', 'docs.affects.alerts'], v02: true },
  dependency: { when: 'docs.always', affects: ['docs.affects.level', 'docs.affects.order'] },
  value: { when: 'docs.always', affects: ['docs.affects.level', 'docs.affects.service'] },
  effort: { when: 'docs.always', affects: ['docs.affects.order', 'docs.affects.po'] },
  ready: { when: 'docs.always', affects: ['docs.affects.ready'] },
  confidence: { when: 'docs.always', affects: ['docs.affects.confidence'] }
};

// Stufenregeln. reason = Begründungsschlüssel, den die Auswertung zeigt (identisch mit der Engine).
export const levelRules = [
  { level: 4, rule: 'docs.level.1', reason: 'r.imminent', ex: { deadline: 'day', deadlineImpact: 'severe', deadlineWorkaround: 'no' }, v02: true },
  { level: 4, rule: 'docs.level.2', reason: 'r.incidentExposed', ex: { security: 'incident', exposure: 'external' }, v03: true },
  { level: 3, rule: 'docs.level.3', reason: 'r.incident', ex: { security: 'incident', exposure: 'internal' } },
  { level: 3, rule: 'docs.level.4', reason: 'r.urgent', ex: { security: 'urgent' } },
  { level: 3, rule: 'docs.level.5', reason: 'r.confirmedExposed', ex: { security: 'confirmed', exposure: 'external' }, v02: true },
  { level: 3, rule: 'docs.level.6', reason: 'r.deadlineSevereShort', ex: { deadline: 'week', deadlineImpact: 'severe' } },
  { level: 3, rule: 'docs.level.7', reason: 'r.criticalDepConsequential', ex: { dependency: 'critical', impact: 'material' }, v02: true },
  { level: 2, rule: 'docs.level.8', reason: 'r.impact.material', ex: { impact: 'material' } },
  { level: 2, rule: 'docs.level.9', reason: 'r.impact.severe', ex: { impact: 'severe' } },
  { level: 2, rule: 'docs.level.10', reason: 'r.confirmed', ex: { security: 'confirmed', exposure: 'internal' } },
  { level: 2, rule: 'docs.level.11', reason: 'r.relevantExposed', ex: { security: 'relevant', exposure: 'external' }, v02: true },
  { level: 2, rule: 'docs.level.12', reason: 'r.deadlineRelevant', ex: { deadline: 'later', deadlineImpact: 'severe' } },
  { level: 2, rule: 'docs.level.13', reason: 'r.criticalDep', ex: { dependency: 'critical' }, v02: true },
  { level: 2, rule: 'docs.level.14', reason: 'r.dependency', ex: { dependency: 'multiple' } },
  { level: 2, rule: 'docs.level.15', reason: 'r.valueHigh', ex: { value: 'high' } },
  { level: 1, rule: 'docs.level.16', reason: 'r.impact.limited', ex: { impact: 'limited' } },
  { level: 1, rule: 'docs.level.17', reason: 'r.valueMedium', ex: { value: 'medium' } },
  { level: 0, rule: 'docs.level.18', reason: 'r.impact.minimal', ex: {} }
];

// Kategorie: die erste zutreffende gilt. Ausstiege (Störung, nicht zuständig) stehen in exitRules.
export const serviceRules = [
  { service: 'Expedite', rule: 'docs.service.1', ex: { security: 'urgent' }, v03: true },
  { service: 'Fixed Date', rule: 'docs.service.2', ex: { deadline: 'week', deadlineImpact: 'material' }, v02: true },
  { service: 'Intangible', rule: 'docs.service.3', ex: { value: 'long' } },
  { service: 'Standard', rule: 'docs.service.4', ex: { deadline: 'day', deadlineImpact: 'limited' } }
];

// v0.3, Schritt 0: Was nicht ins Board gehört, bekommt keine Jira-Priorität, kein Label und keinen Platz.
export const exitRules = [
  { exit: 'stoerung', service: 'Störung', rule: 'docs.exit.1', ex: { production: 'yes' } },
  { exit: 'fremd', service: 'Nicht zuständig', rule: 'docs.exit.2', ex: { production: 'none', scope: 'no' } }
];

// Zuschläge für die Reihenfolge innerhalb einer Stufe.
export const bonusRules = [
  { key: 'expedite', points: 35, rule: 'docs.bonus.1', ex: { security: 'urgent' } },
  { key: 'deadline', points: 24, rule: 'docs.bonus.2', ex: { deadline: 'day', deadlineImpact: 'material' } },
  { key: 'deadline', points: 16, rule: 'docs.bonus.3', ex: { deadline: 'week', deadlineImpact: 'material' } },
  { key: 'deadline', points: 8, rule: 'docs.bonus.4', ex: { deadline: 'later', deadlineImpact: 'material' } },
  { key: 'dependency', points: 10, rule: 'docs.bonus.5', ex: { dependency: 'critical' } },
  { key: 'dependency', points: 5, rule: 'docs.bonus.6', ex: { dependency: 'multiple' } },
  { key: 'dependency', points: 15, rule: 'docs.bonus.7', ex: { dependency: 'both' } },
  { key: 'effort', points: 1, rule: 'docs.bonus.8', ex: { effort: 'small' } }
];
export const BONUS_MAX = 35 + 24 + 15 + 1;

// Belastbarkeit.
export const confidenceRules = [
  { value: 'low', rule: 'docs.conf.1', ex: { impact: 'unknown' } },
  { value: 'medium', rule: 'docs.conf.2', ex: { effort: 'unknown' } },
  { value: 'high', rule: 'docs.conf.3', ex: {} }
];

// Startklar-Prüfung (Gates).
export const gateRules = [
  { gate: 'gate.scope', rule: 'docs.gate.1', ex: { scope: 'unknown' }, v03: true },
  { gate: 'gate.notReady', rule: 'docs.gate.2', ex: { ready: 'no' } },
  { gate: 'gate.readyOpen', rule: 'docs.gate.3', ex: { ready: 'unknown' } },
  { gate: 'gate.confidence', rule: 'docs.gate.4', ex: { confidence: 'low' } }
];

// Hinweise. prefix = Anfang des Hinweistextes in der Auswertung; live = erscheint schon im Fragenpfad.
export const alertRules = [
  { when: 'docs.alert.1', key: 'alert.stoerung', live: true, ex: { production: 'yes' } },
  { when: 'docs.alert.2', key: 'alert.incident', live: true, ex: { security: 'incident', exposure: 'internal' } },
  { when: 'docs.alert.3', key: 'alert.imminent', live: true, ex: { deadline: 'day', deadlineImpact: 'severe', deadlineWorkaround: 'no' } },
  { when: 'docs.alert.4', key: 'alert.workaroundUnknown', live: false, ex: { deadline: 'day', deadlineImpact: 'severe', deadlineWorkaround: 'unknown' } },
  { when: 'docs.alert.5', key: 'alert.urgent', live: false, ex: { security: 'urgent' } },
  { when: 'docs.alert.6', key: 'alert.confirmedExposed', live: false, ex: { security: 'confirmed', exposure: 'external' } },
  { when: 'docs.alert.7', key: 'alert.unknownState', live: false, ex: { security: 'unknown' } }
];

// PO einbeziehen? (Hybridmodell: Team entscheidet selbst, PO bei Sofort, Fester Termin, Langfristig und grossem Aufwand).
export const poRules = [
  { service: 'Expedite', flag: 'yes', when: 'docs.always', ex: { security: 'urgent' } },
  { service: 'Fixed Date', flag: 'yes', when: 'docs.always', ex: { deadline: 'week', deadlineImpact: 'material' } },
  { service: 'Intangible', flag: 'yes', when: 'docs.po.1', ex: { value: 'long' } },
  { service: 'Standard', flag: 'yes', when: 'docs.po.2', ex: { effort: 'large' } },
  { service: 'Standard', flag: 'clarify', when: 'docs.po.3', ex: { effort: 'unknown' } },
  { service: 'Standard', flag: 'no', when: 'docs.po.4', ex: {} },
  { service: 'Standard', flag: 'yes', when: 'docs.po.5', ex: { scope: 'unknown' } },
  { service: 'Störung', flag: 'no', when: 'docs.po.6', ex: { production: 'yes' } }
];

// Durchgerechnete Beispiele (werden auf der Seite live mit der Engine berechnet).
export const examples = [
  { title: 'docs.ex.1.title', ex: { production: 'yes' }, note: 'docs.ex.1.note' },
  { title: 'docs.ex.2.title', ex: { security: 'urgent', impact: 'material' }, note: 'docs.ex.2.note' },
  { title: 'docs.ex.3.title', ex: { security: 'incident', impact: 'unknown', confidence: 'low' }, note: 'docs.ex.3.note' },
  { title: 'docs.ex.4.title', ex: { impact: 'limited', deadline: 'week', deadlineImpact: 'material', value: 'medium', effort: 'small' }, note: 'docs.ex.4.note' },
  { title: 'docs.ex.5.title', ex: { impact: 'limited', dependency: 'multiple', value: 'high' }, note: 'docs.ex.5.note' },
  { title: 'docs.ex.6.title', ex: { impact: 'limited', deadline: 'day', deadlineImpact: 'limited' }, note: 'docs.ex.6.note' },
  { title: 'docs.ex.7.title', ex: { value: 'long', effort: 'large' }, note: 'docs.ex.7.note' }
];
