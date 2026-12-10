import { useEffect, useRef, useState } from 'react'
import { alsKlok } from '../schema/tijd'

type Stand = 'klaar-om-te-starten' | 'loopt' | 'pauze' | 'klaar'

/** Aftelklok voor oefeningen met een duur, bv. "30 seconden vasthouden". */
export function Timer({ seconden }: { seconden: number }) {
  const [stand, setStand] = useState<Stand>('klaar-om-te-starten')
  const [over, setOver] = useState(seconden)
  const eindtijd = useRef(0)

  useEffect(() => {
    if (stand !== 'loopt') return
    const id = window.setInterval(() => {
      const rest = (eindtijd.current - Date.now()) / 1000
      if (rest <= 0) {
        setOver(0)
        setStand('klaar')
        signaal()
      } else {
        setOver(rest)
      }
    }, 200)
    return () => window.clearInterval(id)
  }, [stand])

  const start = (vanaf: number) => {
    eindtijd.current = Date.now() + vanaf * 1000
    setOver(vanaf)
    setStand('loopt')
  }

  if (stand === 'klaar-om-te-starten') {
    return (
      <button type="button" className="timer-knop" onClick={() => start(seconden)}>
        ▶ Start de timer ({alsKlok(seconden)})
      </button>
    )
  }

  return (
    <div className={`timer timer-${stand}`} role="timer" aria-live={stand === 'klaar' ? 'assertive' : 'off'}>
      <span className="timer-tijd">{stand === 'klaar' ? 'Klaar!' : alsKlok(over)}</span>
      <span className="timer-knoppen">
        {stand === 'loopt' && <button type="button" onClick={() => setStand('pauze')}>Pauze</button>}
        {stand === 'pauze' && <button type="button" onClick={() => start(over)}>Verder</button>}
        {stand === 'klaar' && <button type="button" onClick={() => start(seconden)}>Opnieuw</button>}
        <button type="button" className="knop-licht" onClick={() => { setStand('klaar-om-te-starten'); setOver(seconden) }}>
          Stop
        </button>
      </span>
    </div>
  )
}

/** Korte trilling en toon. Stil als het toestel dat niet ondersteunt. */
function signaal() {
  try {
    navigator.vibrate?.([200, 100, 200])
  } catch {
    // niet ondersteund
  }
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.2, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.6)
    osc.onended = () => void ctx.close()
  } catch {
    // geen geluid mogelijk
  }
}
