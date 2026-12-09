import type { Referentie, Status } from '../model/schema'
import { regioNaam } from '../inhoud'

/** Zichtbaar label voor alles wat nog niet goedgekeurd is. */
export function StatusLabel({ status }: { status: Status }) {
  if (status === 'goedgekeurd') return null
  if (status === 'voorbeeld')
    return <span className="label label-voorbeeld" title="Testdata: niet gebruiken voor patiënten">VOORBEELD</span>
  return <span className="label label-controleren" title="Nog niet goedgekeurd door de kinesist">te controleren</span>
}

export function ReferentieLabel({ r }: { r: Referentie }) {
  if (r.voorbeeld) return <span className="label label-voorbeeld">VOORBEELD: geen echte bron</span>
  if (!r.geverifieerd) return <span className="label label-controleren">te controleren</span>
  return <span className="label label-ok">geverifieerd {r.geverifieerdOp}</span>
}

/** Regio als gekleurd label, bv. "Knie" of "Elleboog". */
export function RegioLabel({ id }: { id: string }) {
  return <span className={`label label-regio regio-${id}`}>{regioNaam(id)}</span>
}
