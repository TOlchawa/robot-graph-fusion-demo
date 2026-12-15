import type { DemoSnapshot } from '@/types/demo'

export function RobotTelemetry({ snapshot }: { snapshot: DemoSnapshot }) {
  return (
    <aside className="telemetry" aria-label="Telemetria robotów">
      <div className="telemetry-title">
        <span>Łącza lokalne</span>
        <span className="tiny-status">{snapshot.robotCount} online</span>
      </div>
      {snapshot.robots.map((robot) => (
        <div className="robot-row" key={robot.id}>
          <span className="robot-led" style={{ background: robot.color, boxShadow: `0 0 12px ${robot.color}` }} />
          <div className="robot-main">
            <strong>{robot.name}</strong>
            <span>{robot.status}</span>
          </div>
          <div className="robot-reading">
            <span>{robot.observedCount} węzłów</span>
            <span>{robot.battery.toFixed(0)}% bat.</span>
          </div>
          <div className="battery-track"><i style={{ width: `${robot.battery}%`, background: robot.color }} /></div>
        </div>
      ))}
      <div className="event-log">
        <span className="control-label">Dziennik środowiska</span>
        {snapshot.events.slice(0, 3).map((event, index) => (
          <p key={`${event}-${index}`}>{event}</p>
        ))}
      </div>
    </aside>
  )
}
