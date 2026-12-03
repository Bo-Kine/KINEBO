import { NavLink, Outlet } from 'react-router'
import { useSchema } from '../schema/SchemaContext'

/** Opmaak voor het kinesistendeel. De patiëntweergave heeft een eigen, kale opmaak. */
export function Layout() {
  const { items } = useSchema()
  return (
    <>
      <header className="kop geen-print">
        <NavLink to="/" className="merk">KINEBO</NavLink>
        <nav>
          <NavLink to="/" end>Aandoeningen</NavLink>
          <NavLink to="/oefeningen">Oefeningen</NavLink>
          <NavLink to="/schema">
            Schema{items.length > 0 && <span className="teller" aria-label={`${items.length} oefeningen`}>{items.length}</span>}
          </NavLink>
          <NavLink to="/nakijken">Nakijken</NavLink>
        </nav>
      </header>
      <main className="inhoud">
        <Outlet />
      </main>
    </>
  )
}
