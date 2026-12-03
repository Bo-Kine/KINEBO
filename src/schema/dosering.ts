import type { Dosering, Oefening } from '../model/schema'
import type { SchemaItem } from './model'

/** De dosering die de patiënt ziet: aangepast waar de kinesist iets invulde, anders standaard. */
export function doseringVan(item: SchemaItem, o: Oefening): Dosering {
  return {
    sets: item.sets ?? o.dosering.sets,
    herhalingen: item.herhalingen ?? o.dosering.herhalingen,
    frequentie: item.frequentie ?? o.dosering.frequentie,
  }
}

export function doseringTekst(d: Dosering): string {
  return `${d.sets} × ${d.herhalingen}, ${d.frequentie}`
}
