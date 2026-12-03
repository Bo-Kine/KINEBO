/**
 * Het schema dat de kinesist aan het samenstellen is. Bewaard in
 * sessionStorage (alleen dit tabblad, weg bij sluiten), nooit op een server.
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { MAX_OEFENINGEN, Schema, type SchemaItem } from './model'

const SLEUTEL = 'kinebo-schema-concept'

interface SchemaApi {
  items: SchemaItem[]
  bevat: (id: string) => boolean
  voegToe: (ids: string[]) => number
  verwijder: (id: string) => void
  wijzig: (id: string, wijziging: Partial<SchemaItem>) => void
  verplaats: (van: number, naar: number) => void
  leegmaken: () => void
  vervang: (items: SchemaItem[]) => void
}

const Ctx = createContext<SchemaApi | null>(null)

function lees(): SchemaItem[] {
  try {
    const r = Schema.safeParse(JSON.parse(sessionStorage.getItem(SLEUTEL) ?? 'null'))
    return r.success ? r.data.items : []
  } catch {
    return []
  }
}

export function SchemaProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<SchemaItem[]>(lees)

  useEffect(() => {
    sessionStorage.setItem(SLEUTEL, JSON.stringify({ items }))
  }, [items])

  const api: SchemaApi = {
    items,
    bevat: (id) => items.some((i) => i.id === id),
    voegToe: (ids) => {
      const nieuw = ids.filter((id) => !items.some((i) => i.id === id)).slice(0, MAX_OEFENINGEN - items.length)
      setItems((huidig) => [...huidig, ...nieuw.map((id) => ({ id, toonRegressie: false, toonProgressie: false }))])
      return nieuw.length
    },
    verwijder: (id) => setItems((h) => h.filter((i) => i.id !== id)),
    wijzig: (id, w) => setItems((h) => h.map((i) => (i.id === id ? { ...i, ...w } : i))),
    verplaats: (van, naar) =>
      setItems((h) => {
        if (naar < 0 || naar >= h.length) return h
        const kopie = [...h]
        const [x] = kopie.splice(van, 1)
        kopie.splice(naar, 0, x)
        return kopie
      }),
    leegmaken: () => setItems([]),
    vervang: (nieuw) => setItems(nieuw),
  }

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

// oxlint-disable-next-line react/only-export-components -- hook hoort bij de provider
export function useSchema(): SchemaApi {
  const c = useContext(Ctx)
  if (!c) throw new Error('useSchema buiten SchemaProvider')
  return c
}
