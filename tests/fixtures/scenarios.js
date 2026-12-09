// De negen cadeau-scenario's uit docs/scenarios.md, als antwoorden voor de engine.
// Veldnamen zijn die van de wizard-state. Gedeeld door tests en tools.
var SCENARIOS = [
  { id: 1, naam: 'Zoon -> moeder 60, draagt Coco Mademoiselle, budget ~50', a: { geslacht: 'dames', bekendeGeur: 'Coco Mademoiselle Eau de Parfum', persoonlijkheid: ['elegant', 'klassiek'], sillage: 'gemiddeld', budget: '€€', moment: ['dagelijks'], seizoen: [] } },
  { id: 2, naam: 'Vriendin -> vriend 25, sportief, draagt Sauvage, budget 80', a: { geslacht: 'heren', bekendeGeur: 'Sauvage', persoonlijkheid: ['sportief', 'stoer', 'modern'], sillage: 'opvallend', budget: '€€', moment: ['dagelijks', 'uitgaan'], seizoen: [] } },
  { id: 3, naam: 'Man -> vrouw, Valentijn, draagt La Vie Est Belle, tot 150', a: { geslacht: 'dames', bekendeGeur: 'La Vie Est Belle', persoonlijkheid: ['warm', 'elegant'], sillage: 'opvallend', budget: '€€€', moment: ['avond'], seizoen: ['herfst_winter'] } },
  { id: 4, naam: 'Collega afscheid, ken haar amper, tot 40, veilig', a: { geslacht: 'dames', bekendeGeur: '', persoonlijkheid: [], sillage: 'subtiel', budget: '€', moment: ['kantoor'], seizoen: [] } },
  { id: 5, naam: "Vaderdag, vader 55, klassiek, draagt Terre d'Hermes, 80-150", a: { geslacht: 'heren', bekendeGeur: "Terre d'Herm", persoonlijkheid: ['klassiek', 'verfijnd'], sillage: 'gemiddeld', budget: '€€€', moment: ['dagelijks', 'kantoor'], seizoen: [] } },
  { id: 6, naam: 'Nichtje 16, speels, geen bekende geur, tot 40', a: { geslacht: 'dames', bekendeGeur: '', persoonlijkheid: ['speels', 'fris'], sillage: 'gemiddeld', budget: '€', moment: ['dagelijks'], seizoen: ['lente_zomer'] } },
  { id: 7, naam: 'Alleen merk getypt: "Chanel" (vrouw, 80-150)', a: { geslacht: 'dames', bekendeGeur: 'Chanel', persoonlijkheid: [], sillage: 'gemiddeld', budget: '€€€', moment: [], seizoen: [] } },
  { id: 8, naam: 'Alles overgeslagen: man, geen limiet', a: { geslacht: 'heren', bekendeGeur: '', persoonlijkheid: [], sillage: 'geen_voorkeur', budget: '€€€€', moment: [], seizoen: [] } },
  { id: 9, naam: 'Oma 78, draagt Chanel No 5, tot 80', a: { geslacht: 'dames', bekendeGeur: 'N°5', persoonlijkheid: ['klassiek', 'elegant', 'verfijnd'], sillage: 'subtiel', budget: '€€', moment: ['dagelijks'], seizoen: [] } }
];
if (typeof module !== 'undefined' && module.exports) module.exports = SCENARIOS;
