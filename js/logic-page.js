// Erklärseite «Bewertungslogik»: Tabellen und Beispiele werden mit der Engine selbst berechnet.
// Enthält keine Regeln – die Texte kommen aus js/docs.js (von test/docs.test.mjs gegen die Engine geprüft).
import { questions, evaluate, liveAlerts, orderCases, Priority, RULESET_VERSION, PO_EFFORT_THRESHOLD_PT } from './engine.js';
import { serviceInfo, serviceName, serviceJiraLabel } from './explain.js';
import { el, chip } from './ui.js';
import { t } from './i18n.js';
import './page.js';   // Sprache, Kopf-/Fusszeile, Sprachwahl
import { NEUTRAL, questionMeta, levelRules, serviceRules, exitRules, bonusRules, BONUS_MAX, confidenceRules, gateRules, alertRules, examples, poRules } from './docs.js';

const run = ex => evaluate({ ...NEUTRAL, ...ex });
const slot = name => document.querySelector(`[data-render="${name}"]`);
const put = (name, node) => { const s = slot(name); if (s) s.replaceChildren(node); };
const badge = (text, cls = '') => el('span', { class: 'app-badge' + (cls ? ' ' + cls : '') }, text);
const v02 = r => (r.v03 ? badge('v0.3') : r.v02 ? badge('v0.2') : null);
const tq = key => t(key, { pt: PO_EFFORT_THRESHOLD_PT });
const bonusLabel = key => t('bonus.' + key);

function table(caption, head, rows, cls = '') {
  return el('div', { class: 'app-table-wrap', tabindex: '0', role: 'region', 'aria-label': caption }, [
    el('table', { class: 'app-table' + (cls ? ' ' + cls : '') }, [
      el('caption', { class: 'app-visually-hidden' }, caption),
      el('thead', {}, [el('tr', {}, head.map(h => el('th', { scope: 'col' }, h)))]),
      el('tbody', {}, rows)
    ])
  ]);
}
const td = (content, extra = {}) => el('td', extra, typeof content === 'string' ? content : [content].flat());

document.querySelectorAll('[data-chip]').forEach(n => n.replaceChildren(chip(n.dataset.chip)));

// ---- Fragen ----
put('questions', table(t('pg.questions'), [t('pg.question'), t('pg.answers'), t('pg.affects')], questions.map(q => {
  const m = questionMeta[q.id];
  const follow = m.when !== 'docs.always';
  return el('tr', {}, [
    td([el('strong', {}, t(q.title)), follow ? el('span', { class: 'app-table__sub' }, [badge(t('pg.followUp')), ' ' + t('pg.if') + ' ' + t(m.when)]) : null, m.v02 ? v02(m) : null]),
    td(el('ul', { class: 'app-table__options' }, q.options.filter(o => o[0] !== 'unknown').map(o => el('li', {}, tq(o[1]))))),
    td(el('span', { class: 'app-tags' }, m.affects.map(k => badge(t(k), 'app-badge--muted'))))
  ]);
})));

// ---- Stufenregeln (gruppiert, höchste Stufe zuerst) ----
const levelRows = [];
for (let lv = 4; lv >= 0; lv--) {
  const group = levelRules.filter(r => r.level === lv);
  group.forEach((r, i) => levelRows.push(el('tr', { class: i === 0 ? 'app-table__group' : '' }, [
    i === 0 ? td(chip(Priority[lv]), { rowspan: String(group.length), class: 'app-table__level' }) : null,
    td([t(r.rule), ' ', v02(r)]),
    td(el('span', { class: 'app-table__quote' }, t(r.reason)))
  ].filter(Boolean))));
}
put('level-rules', table(t('pg.levelRules'), [t('pg.level'), t('pg.rule'), t('pg.reasonShown')], levelRows, 'app-table--levels'));

// ---- Belastbarkeit ----
const statusCls = { high: 'success', medium: 'warning', low: 'error' };
put('confidence', table(t('ui.r.confidence'), [t('ui.r.confidence'), t('pg.when')], confidenceRules.map(r => el('tr', {}, [
  td(el('span', { class: 'sbb-status sbb-status--' + statusCls[r.value] }, t('confidence.' + r.value))), td(t(r.rule))
]))));

// ---- Schritt 0: Ausstiege ----
put('exit-rules', table(t('ui.notInBoard'), [t('pg.result'), t('pg.when'), t('pg.whatHappens')], exitRules.map(r => el('tr', {}, [
  td(el('strong', {}, serviceName(r.service, t))), td(t(r.rule)), td(t(run(r.ex).treatment))
]))));

// ---- Kategorie ----
put('service-rules', table(t('ui.category'), [t('pg.nr'), t('ui.category'), t('pg.when'), t('pg.meaning')], serviceRules.map((r, i) => el('tr', {}, [
  td(el('span', { class: 'app-table__rank' }, String(i + 1))), td([el('strong', {}, serviceName(r.service)), el('span', { class: 'app-table__sub' }, r.service), ' ', v02(r)]), td(t(r.rule)), td(t(serviceInfo[r.service]))
]))));

// ---- PO einbeziehen + Jira-Label ----
const flagCls = { yes: 'success', clarify: 'warning', no: 'error' };
put('po-rules', table(t('ui.po.title'), [t('ui.category'), t('ui.po.title'), t('pg.when'), t('ui.po.jiraLabel')], poRules.map(r => el('tr', {}, [
  td(el('strong', {}, serviceName(r.service, t))), td(el('span', { class: 'sbb-status sbb-status--' + flagCls[r.flag] }, t('po.' + r.flag))), td(t(r.when)), td(serviceJiraLabel[r.service] ? el('code', { class: 'app-jira-label__code' }, serviceJiraLabel[r.service]) : '–')
]))));
document.querySelectorAll('[data-render="po-threshold"]').forEach(n => { n.textContent = String(PO_EFFORT_THRESHOLD_PT); });

// ---- Startklar ----
put('gates', table(t('pg.gates'), [t('pg.gateReason'), t('pg.condition')], gateRules.map(r => el('tr', {}, [td(el('strong', {}, t(r.gate))), td(t(r.rule))]))));

// ---- Zuschläge ----
put('bonus-rules', table(t('pg.bonuses'), [t('pg.bonus'), t('pg.points')], bonusRules.map(r => el('tr', {}, [
  td([t(r.rule), el('span', { class: 'app-table__sub' }, t('pg.shownAs', { label: bonusLabel(r.key) }))]), td(el('strong', { class: 'app-table__num' }, '+' + r.points))
])), 'app-table--compact'));
put('bonus-max', document.createTextNode(String(BONUS_MAX)));

// Vergleichswert als Rechnung, z. B. «200 + 16 Frist + 1 Aufwand = 217».
function formula(res) {
  if (res.score === null) return null;
  const level = Priority.indexOf(res.priority);
  const parts = [String(100 * level)];
  for (const [k, n] of Object.entries(res.bonuses)) if (n > 0) parts.push(`${n} ${bonusLabel(k)}`);
  return parts.join(' + ') + ' = ' + res.score;
}

// ---- Reihenfolge an drei Fällen ----
const demo = [
  { name: t(examples[3].title), ex: examples[3].ex },
  { name: t(examples[4].title), ex: examples[4].ex },
  { name: t('pg.demoVuln'), ex: { security: 'urgent', impact: 'limited' } }
].map(c => ({ ...c, result: run(c.ex) }));
const { ordered } = orderCases(demo);
put('ordering-example', el('figure', { class: 'app-order-demo' }, [
  el('figcaption', { class: 'app-order-demo__cap' }, t('pg.demoCaption')),
  el('ol', { class: 'app-order-demo__list' }, ordered.map((c, i) => el('li', { class: 'app-order-demo__row' }, [
    el('span', { class: 'app-row__pos', 'aria-hidden': 'true' }, String(i + 1)),
    el('span', { class: 'app-order-demo__name' }, c.name),
    chip(c.result.priority),
    el('span', { class: 'app-order-demo__calc' }, formula(c.result))
  ]))),
  el('p', { class: 'sbb-text-xs app-muted app-mb-0' }, t('pg.demoNote'))
]));

// ---- Hinweise ----
put('alerts', table(t('pg.alerts'), [t('pg.situation'), t('ui.r.note'), t('pg.appears')], alertRules.map(r => {
  const answers = { ...NEUTRAL, ...r.ex };
  const key = evaluate(answers).alerts.find(k => k === r.key);
  const live = liveAlerts(answers).length > 0;
  return el('tr', {}, [td(el('strong', {}, t(r.when))), td(key ? t(key) : '–'), td(live ? badge(t('pg.inPath'), 'app-badge--alert') : badge(t('pg.inResult'), 'app-badge--muted'))]);
})));

// ---- Beispiele ----
const shortLabel = id => (id === 'confidence' ? t('ui.r.confidence') : t('label.' + id));
const answerLabel = (id, v) => { const k = (questions.find(q => q.id === id)?.options.find(o => o[0] === v) || [])[1]; return k ? tq(k) : v; };
put('examples', el('div', { class: 'app-examples' }, examples.map(e => {
  const res = run(e.ex);
  const provisional = res.confidence === 'low';
  if (res.exit) return el('article', { class: 'app-example app-example--exit' }, [
    el('h3', { class: 'app-example__title' }, t(e.title)),
    el('ul', { class: 'app-example__answers' }, Object.entries(e.ex).map(([k, v]) => el('li', {}, [el('span', {}, shortLabel(k) + ': '), answerLabel(k, v)]))),
    el('dl', { class: 'app-example__result' }, [
      el('div', {}, [el('dt', {}, t('pg.result')), el('dd', {}, t('ui.notInBoard') + ' – ' + serviceName(res.service, t))]),
      el('div', {}, [el('dt', {}, t('ui.r.jiraPrio')), el('dd', {}, t('pg.none'))]),
      el('div', {}, [el('dt', {}, t('pg.treatment')), el('dd', {}, t(res.treatment))])
    ]),
    el('p', { class: 'app-example__note' }, t(e.note))
  ]);
  return el('article', { class: 'app-example' }, [
    el('h3', { class: 'app-example__title' }, t(e.title)),
    el('ul', { class: 'app-example__answers' }, Object.entries(e.ex).map(([k, v]) => el('li', {}, [el('span', {}, shortLabel(k) + ': '), answerLabel(k, v)]))),
    el('dl', { class: 'app-example__result' }, [
      el('div', {}, [el('dt', {}, t('ui.r.jiraPrio')), el('dd', {}, [chip(res.priority), provisional ? ' ' + t('pg.provisional') : ''])]),
      el('div', {}, [el('dt', {}, t('ui.r.confidence')), el('dd', {}, t('confidence.' + res.confidence))]),
      el('div', {}, [el('dt', {}, t('ui.category')), el('dd', {}, serviceName(res.service))]),
      el('div', {}, [el('dt', {}, t('pg.score')), el('dd', {}, formula(res) || t('ui.pending') + ': ' + res.gates.map(k => t(k)).join(', '))]),
      el('div', {}, [el('dt', {}, t('pg.decisive')), el('dd', {}, res.reasons[0] ? t(res.reasons[0]) : '–')])
    ]),
    res.alerts.length ? el('p', { class: 'app-example__alert' }, t(res.alerts[0])) : null,
    el('p', { class: 'app-example__note' }, t(e.note))
  ]);
})));
