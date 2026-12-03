import type { Oefening } from '../model/schema'
import { fasenVanOefening } from '../inhoud'
import { doseringTekst } from '../schema/dosering'
import { ReferentieLijst } from './ReferentieLijst'

/** Volledige inhoud van een oefening, voor de kinesist. */
export function OefeningDetails({ o }: { o: Oefening }) {
  const fasen = fasenVanOefening(o.id)
  return (
    <div className="oefening-details">
      {o.media.length === 0 ? (
        <div className="media-plaatshouder">Nog geen eigen foto of video</div>
      ) : (
        o.media.map((m) =>
          m.type === 'foto' ? (
            <img key={m.bestand} src={`${import.meta.env.BASE_URL}media/${m.bestand}`} alt={m.alt} />
          ) : (
            <video key={m.bestand} src={`${import.meta.env.BASE_URL}media/${m.bestand}`} controls aria-label={m.alt} />
          ),
        )
      )}
      <p><strong>Standaarddosering:</strong> {doseringTekst(o.dosering)}</p>
      <p><strong>Doel:</strong> {o.doel.join(', ')} · <strong>Materiaal:</strong> {o.materiaal.join(', ') || 'geen'}</p>
      <ol>{o.stappen.map((s) => <li key={s}>{s}</li>)}</ol>
      <p><strong>Makkelijker:</strong> {o.regressie}</p>
      <p><strong>Moeilijker:</strong> {o.progressie}</p>
      {fasen.length > 0 && (
        <p className="meta">Gebruikt in: {fasen.map((f) => `${f.aandoening.naam}, ${f.fase.naam}`).join(' · ')}</p>
      )}
      <ReferentieLijst ids={o.referentieIds} />
    </div>
  )
}
