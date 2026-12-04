// Erklärseite «Modelle»: die Zuordnungstabellen kommen aus js/docs.js (gegen die Engine getestet).
import { serviceInfo, serviceName } from './explain.js';
import { el } from './ui.js';
import { t } from './i18n.js';
import './page.js';   // Sprache, Kopf-/Fusszeile, Sprachwahl
import { serviceRules, bonusRules, BONUS_MAX } from './docs.js';

const put = (name, node) => document.querySelectorAll(`[data-render="${name}"]`).forEach(s => s.replaceChildren(node.cloneNode(true)));
function table(caption, head, rows) {
  return el('div', { class: 'app-table-wrap', tabindex: '0', role: 'region', 'aria-label': caption }, [
    el('table', { class: 'app-table app-table--compact' }, [
      el('caption', { class: 'app-visually-hidden' }, caption),
      el('thead', {}, [el('tr', {}, head.map(h => el('th', { scope: 'col' }, h)))]),
      el('tbody', {}, rows)
    ])
  ]);
}
const pts = (key, filter = () => true) => bonusRules.filter(r => r.key === key && filter(r)).map(r => '+' + r.points).join(' / ');

put('cos-table', table(t('pg.cosTable'), [t('pg.cosClass'), t('pg.cosWhen')], serviceRules.map(r => el('tr', {}, [
  el('td', {}, [el('strong', {}, serviceName(r.service)), el('span', { class: 'app-table__sub' }, r.service + ' · ' + t(serviceInfo[r.service]))]),
  el('td', {}, t(r.rule))
]))));

put('cod-table', table(t('pg.wsjfTable'), [t('pg.wsjfPart'), t('pg.wsjfIn')], [
  [t('pg.wsjf.value'), t('pg.wsjf.valueText')],
  [t('pg.wsjf.time'), t('pg.wsjf.timeText', { d: pts('deadline'), e: pts('expedite') })],
  [t('pg.wsjf.risk'), t('pg.wsjf.riskText', { a: pts('dependency', r => r.points === 10), b: pts('dependency', r => r.points === 5), c: pts('dependency', r => r.points === 15) })],
  [t('pg.wsjf.size'), t('pg.wsjf.sizeText', { e: pts('effort') })]
].map(([k, v]) => el('tr', {}, [el('td', {}, [el('strong', {}, k)]), el('td', {}, v)]))));

put('bonus-max', document.createTextNode(String(BONUS_MAX)));
