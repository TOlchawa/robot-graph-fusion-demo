import { Pause, Play, RotateCcw } from 'lucide-react'
import type { ControlAction, DemoSnapshot } from '@/types/demo'

type Control = (action: ControlAction, payload?: { robotCount?: number; speed?: number }) => Promise<void>

export function ControlBar({
  snapshot,
  pending,
  onControl,
}: {
  snapshot: DemoSnapshot
  pending: boolean
  onControl: Control
}) {
  return (
    <div className="control-bar">
      <div className="control-group">
        <span className="control-label">Aktywne roboty</span>
        <div className="segmented" aria-label="Liczba robotów">
          {[2, 3, 4].map((count) => (
            <button
              key={count}
              disabled={pending}
              className={snapshot.robotCount === count ? 'active' : ''}
              onClick={() => void onControl('robots', { robotCount: count })}
              aria-pressed={snapshot.robotCount === count}
            >
              {count}
            </button>
          ))}
        </div>
      </div>
      <div className="control-group speed-control">
        <label className="control-label" htmlFor="simulation-speed">Tempo symulacji</label>
        <select
          id="simulation-speed"
          value={snapshot.speed}
          disabled={pending}
          onChange={(event) => void onControl('speed', { speed: Number(event.target.value) })}
        >
          <option value={0.5}>0,5×</option>
          <option value={1}>1×</option>
          <option value={1.5}>1,5×</option>
          <option value={2}>2×</option>
          <option value={2.5}>2,5×</option>
        </select>
      </div>
      <div className="control-group control-actions">
        <button
          className="primary-control"
          disabled={pending}
          onClick={() => void onControl(snapshot.running ? 'pause' : 'resume')}
        >
          {snapshot.running ? <Pause size={15} /> : <Play size={15} />}
          {snapshot.running ? 'Wstrzymaj' : 'Wznów'}
        </button>
        <button
          className="icon-control"
          disabled={pending}
          onClick={() => void onControl('reset', { robotCount: snapshot.robotCount })}
          title="Zresetuj świat i poprzedni plan scalenia"
        >
          <RotateCcw size={15} /> Reset
        </button>
      </div>
    </div>
  )
}
