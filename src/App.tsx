import { HashRouter, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { MeldingProvider } from './components/Melding'
import { SchemaProvider } from './schema/SchemaContext'
import { Bibliotheek } from './pages/Bibliotheek'
import { Fiche } from './pages/Fiche'
import { Nakijken } from './pages/Nakijken'
import { NietGevonden } from './pages/NietGevonden'
import { Overzicht } from './pages/Overzicht'
import { Patient } from './pages/Patient'
import { PrintOnderbouwing, PrintPatient } from './pages/Print'
import { Schemabouwer } from './pages/Schemabouwer'
import { Start } from './pages/Start'

export default function App() {
  return (
    <HashRouter>
      <SchemaProvider>
        <MeldingProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Overzicht />} />
            <Route path="aandoening/:id" element={<Fiche />} />
            <Route path="oefeningen" element={<Bibliotheek />} />
            <Route path="schema" element={<Schemabouwer />} />
            <Route path="nakijken" element={<Nakijken />} />
            <Route path="*" element={<NietGevonden />} />
          </Route>
          <Route path="start" element={<Start />} />
          <Route path="s/:code" element={<Patient />} />
          <Route path="print/patient/:code" element={<PrintPatient />} />
          <Route path="print/onderbouwing/:code" element={<PrintOnderbouwing />} />
        </Routes>
        </MeldingProvider>
      </SchemaProvider>
    </HashRouter>
  )
}
