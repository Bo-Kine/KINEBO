import QRCode from 'qrcode'
import { useEffect, useState } from 'react'

/** QR-code, lokaal gemaakt (geen externe dienst). */
export function QrCode({ tekst, grootte = 200 }: { tekst: string; grootte?: number }) {
  const [svg, setSvg] = useState('')
  useEffect(() => {
    let actief = true
    QRCode.toString(tekst, { type: 'svg', errorCorrectionLevel: 'M', margin: 1 }).then((s) => actief && setSvg(s))
    return () => {
      actief = false
    }
  }, [tekst])
  return (
    <div
      className="qr"
      role="img"
      aria-label="QR-code met de link naar het oefenschema"
      style={{ width: grootte, height: grootte }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}
