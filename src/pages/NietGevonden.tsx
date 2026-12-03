import { Link } from 'react-router'

export function NietGevonden() {
  return (
    <>
      <h1>Niet gevonden</h1>
      <p>Deze pagina bestaat niet. <Link to="/">Naar het overzicht</Link></p>
    </>
  )
}
