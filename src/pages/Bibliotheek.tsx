import { useSearchParams } from 'react-router'
import { StatusLabel } from '../components/Labels'
import { OefeningDetails } from '../components/OefeningDetails'
import { alleFasen, fasenVanOefening, inhoud, normaliseer } from '../inhoud'
import { useSchema } from '../schema/SchemaContext'

const GEEN = '__geen__'

export function Bibliotheek() {
  const [params, setParams] = useSearchParams()
  const schema = useSchema()
  const fase = params.get('fase') ?? ''
  const doel = params.get('doel') ?? ''
  const materiaal = params.get('materiaal') ?? ''
  const zoek = params.get('zoek') ?? ''
  const open = params.get('open') ?? ''

  const zet = (sleutel: string, waarde: string) => {
    const p = new URLSearchParams(params)
    if (waarde) p.set(sleutel, waarde)
    else p.delete(sleutel)
    p.delete('open')
    setParams(p, { replace: true })
  }

  const q = normaliseer(zoek.trim())
  const lijst = inhoud.oefeningen.filter(
    (o) =>
      (!fase || fasenVanOefening(o.id).some((f) => f.sleutel === fase)) &&
      (!doel || o.doel.includes(doel)) &&
      (!materiaal || (materiaal === GEEN ? o.materiaal.length === 0 : o.materiaal.includes(materiaal))) &&
      (!q || normaliseer(o.naam).includes(q)),
  )
  const aandoeningen = inhoud.aandoeningen

  return (
    <>
      <h1>Oefenbibliotheek</h1>
      <div className="filters">
        <label>
          Zoek
          <input type="search" value={zoek} onChange={(e) => zet('zoek', e.target.value)} placeholder="Naam…" />
        </label>
        <label>
          Fase
          <select value={fase} onChange={(e) => zet('fase', e.target.value)}>
            <option value="">Alle fasen</option>
            {aandoeningen.map((a) => (
              <optgroup key={a.id} label={a.naam}>
                {alleFasen.filter((f) => f.aandoening.id === a.id).map((f) => (
                  <option key={f.sleutel} value={f.sleutel}>{f.fase.naam}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label>
          Doel
          <select value={doel} onChange={(e) => zet('doel', e.target.value)}>
            <option value="">Alle doelen</option>
            {inhoud.lijsten.doelen.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <label>
          Materiaal
          <select value={materiaal} onChange={(e) => zet('materiaal', e.target.value)}>
            <option value="">Alle materiaal</option>
            <option value={GEEN}>Zonder materiaal</option>
            {inhoud.lijsten.materiaal.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
      </div>
      <p className="meta" role="status">{lijst.length} van {inhoud.oefeningen.length} oefeningen</p>
      <ul className="kaarten">
        {lijst.map((o) => (
          <li key={o.id} className="kaart">
            <details open={open === o.id}>
              <summary>
                <span className="kaart-titel">{o.naam}</span> <StatusLabel status={o.status} />
                <span className="meta"> · {o.doel.join(', ')}</span>
              </summary>
              <OefeningDetails o={o} />
            </details>
            <button className="klein" disabled={schema.bevat(o.id)} onClick={() => schema.voegToe([o.id])}>
              {schema.bevat(o.id) ? 'in schema' : '+ schema'}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
