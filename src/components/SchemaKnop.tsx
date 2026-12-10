import { MAX_OEFENINGEN } from '../schema/model'
import { useSchema } from '../schema/SchemaContext'
import { useMelding } from './Melding'

/** Eén oefening aan het schema toevoegen of er weer uit halen, met melding. */
export function SchemaKnop({ id, naam }: { id: string; naam: string }) {
  const schema = useSchema()
  const melding = useMelding()
  const erin = schema.bevat(id)

  const klik = () => {
    if (erin) {
      const vorige = schema.items
      schema.verwijder(id)
      melding({ tekst: `“${naam}” uit het schema gehaald.`, actie: { label: 'Ongedaan maken', doe: () => schema.vervang(vorige) } })
      return
    }
    if (schema.voegToe([id]) === 0) {
      melding({ tekst: `Het schema is vol (maximaal ${MAX_OEFENINGEN} oefeningen).`, link: { label: 'Bekijk schema', naar: '/schema' } })
      return
    }
    melding({ tekst: `“${naam}” toegevoegd aan het schema.`, link: { label: 'Bekijk schema', naar: '/schema' } })
  }

  return (
    <button
      type="button"
      className={`klein geen-print schema-knop${erin ? ' erin' : ''}`}
      aria-pressed={erin}
      title={erin ? 'Klik om uit het schema te halen' : 'Toevoegen aan het schema'}
      onClick={klik}
    >
      {erin ? '✓ in schema' : '+ schema'}
    </button>
  )
}
