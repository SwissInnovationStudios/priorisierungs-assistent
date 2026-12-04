// Entscheidungslogik, Regelwerk v0.3. Sprachneutral: Alle Texte sind Schlüssel in js/lang/<sprache>.js (t()).
// v0.1: Inline-Prototyp «Priorisierungs-Assistent.html». v0.2: fünf Lücken aus dem Workshop (markiert «v0.2»).
// v0.3: Schritt 0 «Gehört der Vorgang ins Board?» (Störung → Störungsprozess, Zuständigkeit), Sofort ohne
// Dienstausfall, Blocker = «muss heute begonnen werden» (markiert «v0.3»). Beschrieben in docs/REGELWERK.md;
// test/parity.test.mjs prüft v0.3 gegen die eingefrorene v0.2 (test/reference/engine-v02.js) plus genau diese Änderungen.
//
// Priorität und Vergleichsreihenfolge werden bewusst getrennt berechnet.

// Aufwandsschwelle in Personentagen: darüber ist der PO einzubeziehen (Workshop-Entscheid). Steuert nur die
// Beschriftung der Aufwandsfrage und den Hinweis «PO einbeziehen» – nicht die Stufe.
export const PO_EFFORT_THRESHOLD_PT = 3;

export const RULESET_VERSION = 'v0.3';   // Anzeige: t('ruleset', {v}) → «Regelwerk v0.3 · Workshop-Entwurf»

export const Priority = ['Trivial','Minor','Major','Critical','Blocker'];
const unknown = ['unknown','q.unknown'];

export const questions = [
  // v0.3 (Schritt 0a): Störungen gehören nicht ins Board. «Ja» beendet die Bewertung mit dem Ergebnis «Störung».
  {id:'production',title:'q.production.title',hint:'q.production.hint',options:[
    ['none','q.production.none'],['yes','q.production.yes'],unknown]},
  // v0.3 (Schritt 0b): Zuständigkeit. «Nein» beendet die Bewertung mit «Nicht im Board – zurückgeben».
  {id:'scope',title:'q.scope.title',hint:'q.scope.hint',when:a=>a.production!=='yes',options:[
    ['yes','q.scope.yes'],['no','q.scope.no'],unknown]},
  {id:'impact',title:'q.impact.title',hint:'q.impact.hint',options:[
    ['minimal','q.impact.minimal'],['limited','q.impact.limited'],['material','q.impact.material'],['severe','q.impact.severe'],unknown]},
  {id:'security',title:'q.security.title',hint:'q.security.hint',options:[
    ['none','q.security.none'],['relevant','q.security.relevant'],['confirmed','q.security.confirmed'],['urgent','q.security.urgent'],['incident','q.security.incident'],unknown]},
  // v0.2 (Lücke 4): Exposition – nur gefragt, wo sie die Einstufung verändern kann. v0.3: auch bei akutem Vorfall (Blocker-Prüfung).
  {id:'exposure',title:'q.exposure.title',hint:'q.exposure.hint',when:a=>['relevant','confirmed','incident'].includes(a.security),options:[
    ['external','q.exposure.external'],['internal','q.exposure.internal'],unknown]},
  {id:'deadline',title:'q.deadline.title',hint:'q.deadline.hint',options:[
    ['none','q.deadline.none'],['day','q.deadline.day'],['week','q.deadline.week'],['later','q.deadline.later'],unknown]},
  {id:'deadlineImpact',title:'q.deadlineImpact.title',when:a=>['day','week','later'].includes(a.deadline),options:[
    ['limited','q.deadlineImpact.limited'],['material','q.deadlineImpact.material'],['severe','q.deadlineImpact.severe'],unknown]},
  // v0.2 (Lücke 1): «unmittelbar drohend» – nur gefragt, wenn der schwerwiegende Schaden innerhalb von 24 Stunden droht.
  {id:'deadlineWorkaround',title:'q.deadlineWorkaround.title',hint:'q.deadlineWorkaround.hint',when:a=>a.deadline==='day' && a.deadlineImpact==='severe',options:[
    ['yes','q.deadlineWorkaround.yes'],['no','q.deadlineWorkaround.no'],unknown]},
  {id:'dependency',title:'q.dependency.title',options:[
    ['none','q.dependency.none'],['material','q.dependency.material'],['multiple','q.dependency.multiple'],['critical','q.dependency.critical'],['both','q.dependency.both'],unknown]},
  {id:'value',title:'q.value.title',options:[
    ['low','q.value.low'],['medium','q.value.medium'],['high','q.value.high'],['long','q.value.long'],unknown]},
  {id:'effort',title:'q.effort.title',hint:'q.effort.hint',options:[
    ['small','q.effort.small'],['medium','q.effort.medium'],['large','q.effort.large'],unknown]},
  {id:'ready',title:'q.ready.title',hint:'q.ready.hint',options:[
    ['yes','q.ready.yes'],['no','q.ready.no'],unknown]},
  {id:'confidence',title:'q.confidence.title',options:[
    ['high','q.confidence.high'],['medium','q.confidence.medium'],['low','q.confidence.low']]}
];

// v0.3: Nach einem Ausstieg (Störung, nicht zuständig) folgen keine weiteren Fragen.
export const exitOf = a => a.production==='yes' ? 'stoerung' : a.scope==='no' ? 'fremd' : null;
const EXIT_QUESTIONS = ['production','scope'];
export const activeQuestions = a => {
  const exit = exitOf(a);
  return questions.filter(q=>(!q.when || q.when(a)) && (!exit || EXIT_QUESTIONS.includes(q.id)));
};

// Fragen, deren «Unklar» als offene Angabe gezählt wird (Anzeige: label.<id>).
export const openKeys = ['production','scope','impact','security','exposure','deadline','deadlineImpact','deadlineWorkaround','dependency','value','effort','ready'];

// Kernfragen: «Unklar» macht die Einstufung vorläufig.
const coreKeys = ['production','impact','security','exposure','deadline','deadlineImpact','deadlineWorkaround','dependency','value'];

// v0.3: Ergebnis für Fälle, die nicht ins Board gehören. Keine Jira-Priorität, kein Label, kein Platz in der Reihenfolge.
const exitResult = exit => ({
  exit, priority:null, confidence:null,
  service: exit==='stoerung' ? 'Störung' : 'Nicht zuständig',   // interne Schlüssel; Anzeige über serviceName()
  alerts: exit==='stoerung' ? ['alert.stoerung'] : [], notes:[],
  gates:[], score:null, bonuses:{expedite:0,deadline:0,dependency:0,effort:0},
  treatment: exit==='stoerung' ? 'treat.stoerung'
    : 'treat.fremd',
  open:[], reasons: exit==='stoerung' ? ['r.exitStoerung']
    : ['r.exitFremd']
});

export const evaluate = a => {
  const exit = exitOf(a);
  if(exit) return exitResult(exit);
  const active = new Set(activeQuestions(a).map(q=>q.id));
  const rules = [];
  const add = (level,reason) => rules.push({level,reason});
  const impact = {minimal:0,limited:1,material:2,severe:2}[a.impact];
  if(impact !== undefined) add(impact,'r.impact.'+a.impact);
  const incident = a.security==='incident';
  const short = ['day','week'].includes(a.deadline);
  const hasDate = active.has('deadlineImpact');
  const deadlineSevere = hasDate && a.deadlineImpact==='severe';
  const deadlineRelevant = hasDate && ['material','severe'].includes(a.deadlineImpact);
  const criticalDep = ['critical','both'].includes(a.dependency);
  const multiDep = ['multiple','both'].includes(a.dependency);
  // v0.2 (Lücke 1): Blocker bei unmittelbar drohendem Schaden. v0.3: Blocker = «muss heute begonnen werden, sonst messbarer Schaden» –
  // nur über imminent oder einen akuten Vorfall auf exponiertem System. Ein Dienstausfall ist eine Störung (Schritt 0), kein Blocker-Grund.
  const imminent = a.deadline==='day' && a.deadlineImpact==='severe' && a.deadlineWorkaround==='no';
  const exposed = a.exposure==='external';
  // v0.2 (Lücke 3): Eine Blockade hebt nur dann auf Critical, wenn die Folgen erheblich sind.
  const consequential = ['material','severe'].includes(a.impact) || (short && deadlineRelevant);

  if(imminent) add(4,'r.imminent');
  // v0.3: akuter Vorfall auf exponiertem System muss heute begonnen werden.
  if(incident && exposed) add(4,'r.incidentExposed');
  else if(incident) add(3,'r.incident');
  else if(a.security==='urgent') add(3,'r.urgent');
  // v0.2 (Lücke 4): Exposition hebt bestätigte bzw. relevante Sicherheitsthemen an.
  else if(a.security==='confirmed' && exposed) add(3,'r.confirmedExposed');
  else if(a.security==='confirmed') add(2,'r.confirmed');
  else if(a.security==='relevant' && exposed) add(2,'r.relevantExposed');
  if(deadlineRelevant) add(deadlineSevere && short ? 3 : 2,deadlineSevere && short
    ? 'r.deadlineSevereShort'
    : 'r.deadlineRelevant');
  if(criticalDep && consequential) add(3,'r.criticalDepConsequential');
  else if(criticalDep) add(2,'r.criticalDep');
  else if(multiDep || a.dependency==='material') add(2,'r.dependency');
  if(['high','long'].includes(a.value)) add(2,'r.valueHigh');
  if(a.value==='medium') add(1,'r.valueMedium');

  const level = rules.length ? Math.max(...rules.map(r=>r.level)) : null;
  const open = openKeys.filter(key=>active.has(key) && a[key]==='unknown');
  const coreUnknown = coreKeys.some(key=>active.has(key) && a[key]==='unknown');
  const confidence = a.confidence==='low' || coreUnknown || level===null ? 'low' :
    (a.confidence==='medium' || open.length ? 'medium' : 'high');
  const alerts = [];
  if(incident) alerts.push('alert.incident');
  if(imminent) alerts.push('alert.imminent');
  if(active.has('deadlineWorkaround') && a.deadlineWorkaround==='unknown') alerts.push('alert.workaroundUnknown');
  if(a.security==='urgent') alerts.push('alert.urgent');
  if(a.security==='confirmed' && exposed) alerts.push('alert.confirmedExposed');
  if(a.security==='unknown' || a.production==='unknown') alerts.push('alert.unknownState');
  // v0.3: Sofort (Expedite) = akuter Handlungsbedarf ohne Dienstausfall: Vorfall, zeitkritisches Risiko, bestätigtes Risiko auf exponiertem System.
  const expedite = incident || a.security==='urgent' || (a.security==='confirmed' && exposed);
  // v0.2 (Lücke 7): Fester Termin nur bei einer wirksamen Frist (erhebliche oder schwerwiegende Folgen).
  // Sind die Fristfolgen unklar, bleibt Fester Termin – im Zweifel die Frist ernst nehmen. Eine Frist ohne erhebliche
  // Folgen ist ein Zieldatum: Kategorie Standard, mit Hinweis (notes).
  const service = expedite ? 'Expedite' : deadlineRelevant || (hasDate && a.deadlineImpact==='unknown') ? 'Fixed Date' :
    a.value==='long' && a.production==='none' && ['none','relevant'].includes(a.security)
      && a.dependency==='none' && a.deadline==='none' ? 'Intangible' : 'Standard';
  // Hinweise ohne Eskalationscharakter (v0.3).
  const notes = [];
  if(hasDate && a.deadlineImpact==='limited') notes.push('note.deadlineLimited');
  const gates = [];
  if(a.scope==='unknown') gates.push('gate.scope');   // v0.3
  if(a.ready!=='yes') gates.push(a.ready==='no' ? 'gate.notReady' : 'gate.readyOpen');
  if(confidence==='low') gates.push('gate.confidence');

  const bonuses = {
    expedite:expedite ? 35 : 0,
    deadline:deadlineRelevant ? ({day:24,week:16,later:8}[a.deadline] || 0) : 0,
    dependency:(criticalDep ? 10 : 0)+(multiDep ? 5 : 0),
    effort:a.effort==='small' ? 1 : 0
  };
  const score = gates.length || level===null ? null : 100*level + Object.values(bonuses).reduce((s,n)=>s+n,0);
  const treatment = incident ? 'treat.incident' :
    expedite ? 'treat.expedite' :
    imminent ? 'treat.imminent' :
    gates.length ? 'treat.gates' :
    service==='Fixed Date' ? 'treat.fixedDate' :
    criticalDep ? 'treat.criticalDep' :
    service==='Intangible' ? 'treat.intangible' :
    'treat.standard';
  return {exit:null,priority:level===null ? null : Priority[level],confidence,service,alerts,notes,gates,score,bonuses,treatment,
    open,reasons:rules.sort((x,y)=>y.level-x.level).map(x=>x.reason)};
};

// Hinweise, die bereits im Fragenpfad erscheinen.
export const liveAlerts = a => {
  const notes=[];
  // v0.3: Störung → Störungsprozess, keine weiteren Fragen.
  if(a.production==='yes') notes.push('live.stoerung');
  if(a.security==='incident') notes.push('live.incident');
  // v0.2 (Lücke 1)
  if(a.deadline==='day' && a.deadlineImpact==='severe' && a.deadlineWorkaround==='no') notes.push('live.imminent');
  return notes;
};

// Reihenfolge der Vergleichsliste: Score absteigend, bei Gleichstand Speicherreihenfolge.
// Fälle ohne Score (Gates) werden getrennt als «Noch zu klären» geführt; v0.3: Ausstiege als «Nicht im Board».
export const orderCases = cases => {
  const all = cases.map((c,i)=>({...c,i}));
  const ordered = all.filter(c=>c.result.score!==null).sort((x,y)=>y.result.score-x.result.score || x.i-y.i);
  const pending = all.filter(c=>c.result.score===null && !c.result.exit);
  const excluded = all.filter(c=>!!c.result.exit);
  return {ordered,pending,excluded};
};
