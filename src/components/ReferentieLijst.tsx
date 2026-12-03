import { referentie } from '../inhoud'
import { ReferentieLabel } from './Labels'

export function ReferentieTekst({ id }: { id: string }) {
  const r = referentie(id)
  if (!r) return <span className="fout">Onbekende referentie {id}</span>
  const auteurs = r.auteurs.length > 3 ? `${r.auteurs.slice(0, 3).join(', ')} et al.` : r.auteurs.join(', ')
  return (
    <>
      {auteurs} ({r.jaar}). {r.titel}. <i>{r.tijdschrift}</i>.{' '}
      {r.doi && (
        <a href={`https://doi.org/${r.doi}`} target="_blank" rel="noreferrer">
          doi:{r.doi}
        </a>
      )}{' '}
      {r.pmid && (
        <a href={`https://pubmed.ncbi.nlm.nih.gov/${r.pmid}/`} target="_blank" rel="noreferrer">
          PMID {r.pmid}
        </a>
      )}{' '}
      <ReferentieLabel r={r} />
      {r.toelichting && <span className="meta"> ({r.toelichting})</span>}
    </>
  )
}

export function ReferentieLijst({ ids }: { ids: string[] }) {
  if (ids.length === 0) return <p className="stil">Geen referenties.</p>
  return (
    <ol className="referenties">
      {ids.map((id) => (
        <li key={id}>
          <ReferentieTekst id={id} />
        </li>
      ))}
    </ol>
  )
}
