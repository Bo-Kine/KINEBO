/**
 * Valideert alle JSON-inhoud in /content. Stopt met exitcode 1 bij fouten.
 * Gebruik: npm run valideer (draait ook automatisch voor elke build).
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { valideerInhoud } from '../src/inhoud/valideer'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'content')

function leesJson(pad: string): unknown {
  try {
    return JSON.parse(readFileSync(pad, 'utf8'))
  } catch (e) {
    console.error(`✗ ${pad}: geen geldige JSON (${(e as Error).message})`)
    process.exit(1)
  }
}

function leesMap(map: string): Record<string, unknown> {
  const uit: Record<string, unknown> = {}
  for (const f of readdirSync(join(root, map)).filter((f) => f.endsWith('.json'))) {
    uit[f.replace(/\.json$/, '')] = leesJson(join(root, map, f))
  }
  return uit
}

const r = valideerInhoud({
  oefeningen: leesMap('oefeningen'),
  aandoeningen: leesMap('aandoeningen'),
  referenties: leesJson(join(root, 'referenties.json')),
  lijsten: leesJson(join(root, 'lijsten.json')),
})

for (const w of r.waarschuwingen) console.warn(`⚠ ${w}`)
if (r.fouten.length > 0) {
  for (const f of r.fouten) console.error(`✗ ${f}`)
  console.error(`\n${r.fouten.length} fout(en) in de inhoud.`)
  process.exit(1)
}
const i = r.inhoud!
const telStatus = <T extends { status: string }>(xs: T[]) =>
  Object.entries(xs.reduce<Record<string, number>>((m, x) => ((m[x.status] = (m[x.status] ?? 0) + 1), m), {}))
    .map(([s, n]) => `${n} ${s}`)
    .join(', ')
console.log(`✓ Inhoud geldig: ${i.oefeningen.length} oefeningen (${telStatus(i.oefeningen)}), ${i.aandoeningen.length} aandoeningen (${telStatus(i.aandoeningen)}), ${i.referenties.length} referenties (${i.referenties.filter((x) => x.geverifieerd).length} geverifieerd).`)
