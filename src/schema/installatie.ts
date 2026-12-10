/**
 * Android/Chrome stuurt een "beforeinstallprompt" zodra de app installeerbaar is.
 * We bewaren dat event, zodat de patiëntweergave een knop "Installeren" kan tonen.
 */
interface InstallEvent extends Event {
  prompt: () => Promise<void>
}

let bewaard: InstallEvent | null = null
const luisteraars = new Set<() => void>()

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    bewaard = e as InstallEvent
    luisteraars.forEach((f) => f())
  })
  window.addEventListener('appinstalled', () => {
    bewaard = null
    luisteraars.forEach((f) => f())
  })
}

export const kanInstalleren = () => bewaard !== null
export function opInstalleerbaar(f: () => void): () => void {
  luisteraars.add(f)
  return () => luisteraars.delete(f)
}
export async function installeer(): Promise<void> {
  const e = bewaard
  bewaard = null
  luisteraars.forEach((f) => f())
  await e?.prompt()
}
