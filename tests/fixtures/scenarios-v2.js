// De scenario's voor engine v2, als antwoorden voor explain(). Allemaal cadeau.
// Scenario 10 is 2 zonder budget, scenario 11 is 1 zonder budget. Verwachtingen komen van de dirigent.
function a(extra) {
  return Object.assign({ voorWie: 'alle', bekendeGeurIds: [], richting: null, karakter: [], sterkte: null, moment: [], seizoen: [], budgetMax: null, cadeau: true }, extra);
}
var s1 = { voorWie: 'dames', bekendeGeurIds: ['chanel-coco-mademoiselle-edp'], karakter: ['elegant', 'klassiek'], sterkte: 'gemiddeld', moment: ['dagelijks'], budgetMax: 80 };
var s2 = { voorWie: 'heren', bekendeGeurIds: ['dior-sauvage-edt'], karakter: ['sportief', 'stoer', 'modern'], sterkte: 'opvallend', moment: ['dagelijks', 'uitgaan'], budgetMax: 80 };
function zonderBudget(s) { return Object.assign({}, s, { budgetMax: null }); }

module.exports = [
  { id: 1, naam: 'Dames, kent Coco Mademoiselle, elegant en klassiek, tot 80', a: a(s1) },
  { id: 2, naam: 'Heren, kent Sauvage, sportief en stoer, tot 80', a: a(s2) },
  { id: 3, naam: 'Dames, kent La Vie Est Belle, warm en elegant, avond, herfst en winter, tot 150', a: a({ voorWie: 'dames', bekendeGeurIds: ['lancome-la-vie-est-belle'], karakter: ['warm', 'elegant'], sterkte: 'opvallend', moment: ['avond'], seizoen: ['herfst_winter'], budgetMax: 150 }) },
  { id: 4, naam: 'Dames, geen bekende geur, subtiel, kantoor, tot 40', a: a({ voorWie: 'dames', sterkte: 'subtiel', moment: ['kantoor'], budgetMax: 40 }) },
  { id: 5, naam: "Heren, kent Terre d'Hermes, klassiek en verfijnd, tot 150", a: a({ voorWie: 'heren', bekendeGeurIds: ['hermes-terre-dhermes'], karakter: ['klassiek', 'verfijnd'], sterkte: 'gemiddeld', moment: ['dagelijks', 'kantoor'], budgetMax: 150 }) },
  { id: 6, naam: 'Dames, geen bekende geur, speels en fris, lente en zomer, tot 40', a: a({ voorWie: 'dames', karakter: ['speels', 'fris'], sterkte: 'gemiddeld', moment: ['dagelijks'], seizoen: ['lente_zomer'], budgetMax: 40 }) },
  { id: 7, naam: 'Dames, geen bekende geur, alleen sterkte, tot 150', a: a({ voorWie: 'dames', sterkte: 'gemiddeld', budgetMax: 150 }) },
  { id: 8, naam: 'Heren, verder niets, geen budget', a: a({ voorWie: 'heren' }) },
  { id: 9, naam: 'Dames, kent No 5, klassiek en elegant, subtiel, tot 80', a: a({ voorWie: 'dames', bekendeGeurIds: ['chanel-no5-edp'], karakter: ['klassiek', 'elegant', 'verfijnd'], sterkte: 'subtiel', moment: ['dagelijks'], budgetMax: 80 }) },
  { id: 10, naam: 'Als 2, zonder budget', a: a(zonderBudget(s2)) },
  { id: 11, naam: 'Als 1, zonder budget', a: a(zonderBudget(s1)) }
];
