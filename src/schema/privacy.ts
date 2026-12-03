/**
 * Zoekt in vrije tekst naar dingen die op patiëntgegevens lijken.
 * Dit is een vangnet, geen garantie: de kinesist blijft verantwoordelijk.
 * Bij een treffer kan het schema niet gedeeld worden tot de tekst is aangepast.
 */
const MAANDEN =
  'jan(uari)?|feb(ruari)?|maart|mrt|apr(il)?|mei|jun(i)?|jul(i)?|aug(ustus)?|sep(t(ember)?)?|okt(ober)?|oct|nov(ember)?|dec(ember)?'

const REGELS: { patroon: RegExp; reden: string }[] = [
  { patroon: /\b\d{1,2}\s*[/.-]\s*\d{1,2}\s*[/.-]\s*\d{2,4}\b/, reden: 'een datum' },
  { patroon: new RegExp(`\\b\\d{1,2}\\s+(${MAANDEN})\\b`, 'i'), reden: 'een datum' },
  { patroon: /\b(19|20)\d{2}\b/, reden: 'een jaartal' },
  { patroon: /\b\d{1,2}\s*\/\s*10\b/, reden: 'een pijnscore' },
  { patroon: /\b(vas|nprs|nrs|pijnscore|pijn\s*score)\b/i, reden: 'een pijnscore' },
  { patroon: /\b\d{2,3}\s*(jaar|jr|j)\b|\b(geboren|geb\.|geboortedatum|leeftijd)\b/i, reden: 'een leeftijd of geboortedatum' },
  { patroon: /\b(dhr|mevr|mr|mw|meneer|mevrouw|patiënt|patient)\b\.?/i, reden: 'een aanspreking of naam' },
  { patroon: /\b(diagnose|gediagnosticeerd|status na|s\/p)\b/i, reden: 'een diagnose' },
  { patroon: /\d[\d\s.-]{6,}\d/, reden: 'een lang nummer (telefoon, rijksregister)' },
  { patroon: /[^\s@]+@[^\s@]+\.[^\s@]+/, reden: 'een e-mailadres' },
]

/** Geeft de redenen terug waarom de tekst verdacht is (leeg = in orde). */
export function controleerVrijeTekst(tekst: string): string[] {
  const redenen = new Set<string>()
  for (const r of REGELS) if (r.patroon.test(tekst)) redenen.add(r.reden)
  return [...redenen]
}
