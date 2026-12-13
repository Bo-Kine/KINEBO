import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import lijsten from '../../content/lijsten.json'

// Elke regio in lijsten.json heeft een eigen kleur nodig in index.css.
describe('regiokleuren', () => {
  const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')
  it.each(lijsten.regios.map((r) => r.id))('regio "%s" heeft een kleur', (id) => {
    expect(css).toMatch(new RegExp(`\\.regio-${id} \\{ --regio: #[0-9a-f]{6}; --regio-licht: #[0-9a-f]{6}; \\}`))
  })
})
