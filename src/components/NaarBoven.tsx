import { useEffect, useState } from 'react'
import { IcoonOmhoog } from './Iconen'

/** Ronde knop rechtsonder die verschijnt zodra je ver naar beneden gescrold bent. */
export function NaarBoven() {
  const [zichtbaar, setZichtbaar] = useState(false)
  useEffect(() => {
    const kijk = () => setZichtbaar(window.scrollY > window.innerHeight * 1.5)
    window.addEventListener('scroll', kijk, { passive: true })
    return () => window.removeEventListener('scroll', kijk)
  }, [])
  if (!zichtbaar) return null
  return (
    <button type="button" className="naar-boven geen-print" aria-label="Naar boven" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
      <IcoonOmhoog />
    </button>
  )
}
