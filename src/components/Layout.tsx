import { useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { inhoud } from '../inhoud'
import { useSchema } from '../schema/SchemaContext'
import { IcoonFiches, IcoonNakijken, IcoonOefeningen, IcoonSchema } from './Iconen'
import { NaarBoven } from './NaarBoven'

/** Aantal items dat de kinesist nog moet nakijken; het tabblad verschijnt alleen dan. */
const teNakijken =
  inhoud.aandoeningen.filter((a) => a.status !== 'goedgekeurd').length +
  inhoud.oefeningen.filter((o) => o.status !== 'goedgekeurd').length +
  inhoud.referenties.filter((r) => !r.geverifieerd).length

/** Opmaak voor het kinesistendeel. De patiëntweergave heeft een eigen, kale opmaak. */
export function Layout() {
  const { items } = useSchema()
  const { pathname } = useLocation()

  // Bij een nieuwe pagina bovenaan beginnen, zoals in een app.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  // De hoogte van de kopbalk doorgeven aan de CSS, zodat balken die eronder
  // blijven plakken (zoals de inhoud van een fiche) er niet onder schuiven.
  const kop = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = kop.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const zet = () => document.documentElement.style.setProperty('--kop-hoogte', `${el.offsetHeight}px`)
    zet()
    const ro = new ResizeObserver(zet)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const teller = items.length > 0 && <span className="teller" aria-label={`${items.length} oefeningen`}>{items.length}</span>
  const links = (
    <>
      <NavLink to="/" end><IcoonFiches /><span>Aandoeningen</span></NavLink>
      <NavLink to="/oefeningen"><IcoonOefeningen /><span>Oefeningen</span></NavLink>
      <NavLink to="/schema"><IcoonSchema /><span>Schema</span>{teller}</NavLink>
      {teNakijken > 0 && <NavLink to="/nakijken"><IcoonNakijken /><span>Nakijken</span></NavLink>}
    </>
  )

  return (
    <>
      <header ref={kop} className="kop geen-print">
        <NavLink to="/" className="merk">KINEBO</NavLink>
        <nav className="nav-boven" aria-label="Hoofdmenu">{links}</nav>
      </header>
      <main className="inhoud">
        <Outlet />
      </main>
      <nav className="nav-onder geen-print" aria-label="Hoofdmenu gsm">{links}</nav>
      <NaarBoven />
    </>
  )
}
