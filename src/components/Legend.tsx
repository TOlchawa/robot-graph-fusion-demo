import type { EntityKind } from '@/types/demo'

const entries: Array<[EntityKind, string, string]> = [
  ['RESOURCE', 'Zasób', '#EFEDBD'],
  ['OBSTACLE', 'Przeszkoda', '#8a8178'],
  ['BEACON', 'Sygnalizator', '#C6A1CE'],
  ['CHARGER', 'Ładowarka', '#AAF7B3'],
]

export function Legend() {
  return (
    <div className="legend" aria-label="Legenda obiektów">
      {entries.map(([kind, label, color]) => (
        <span key={kind}><i style={{ background: color }} />{label}</span>
      ))}
    </div>
  )
}
