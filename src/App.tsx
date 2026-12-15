import { Activity, ArrowDown, GitBranch, Radio, X } from 'lucide-react'
import './App.css'
import { BrandMark } from '@/components/BrandMark'
import { ControlBar } from '@/components/ControlBar'
import { GraphPanel } from '@/components/GraphPanel'
import { Legend } from '@/components/Legend'
import { RobotTelemetry } from '@/components/RobotTelemetry'
import { WorldScene } from '@/components/WorldScene'
import { useDemoState } from '@/hooks/useDemoState'

export default function App() {
  const { snapshot, connection, pending, error, control, setError } = useDemoState()

  if (!snapshot) {
    return (
      <main className="loading-screen">
        <BrandMark />
        <span className="eyebrow">CENTRALA / INICJALIZACJA</span>
        <h1>Łączę lokalne mapy robotów.</h1>
        <div className="loading-line"><i /></div>
        <p>{connection === 'offline' ? 'Backend nie odpowiada — ponawiam połączenie.' : 'Uruchamianie symulacji i pierwszy cykl ewolucji…'}</p>
      </main>
    )
  }

  const { metrics } = snapshot
  const time = new Date(snapshot.timestamp).toLocaleTimeString('pl-PL')

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href={import.meta.env.BASE_URL} aria-label="Robot Graph Fusion — strona główna">
          <BrandMark />
          <span><strong>ROBOT GRAPH FUSION</strong><small>ewolucyjna mapa wspólna</small></span>
        </a>
        <div className="topbar-right">
          <a href="https://github.com/TOlchawa/evolutionary-graph-merge" target="_blank" rel="noreferrer" className="library-link">
            <GitBranch size={14} /> evolutionary-graph-merge
          </a>
          <span className={`connection connection-${connection}`}>
            <i />{connection === 'live' ? 'NA ŻYWO' : connection === 'connecting' ? 'ŁĄCZENIE' : 'PONAWIANIE'}
          </span>
        </div>
      </header>

      <main>
        <section className="mission-section" aria-labelledby="world-title">
          <div className="section-heading world-heading">
            <div>
              <span className="eyebrow">00 / ŚRODOWISKO DYNAMICZNE</span>
              <h1 id="world-title">Wiele robotów. Jedna mapa.</h1>
              <p>Każdy robot widzi tylko fragment świata. Centrala dopasowuje obserwacje bez dostępu do globalnych identyfikatorów.</p>
            </div>
            <div className="cycle-stamp">
              <span>CYKL</span>
              <strong>{String(snapshot.cycle).padStart(5, '0')}</strong>
              <small>{time}</small>
            </div>
          </div>

          <ControlBar snapshot={snapshot} pending={pending} onControl={control} />

          <div className="world-stage">
            <WorldScene snapshot={snapshot} />
            <div className="scene-label"><Radio size={14} /> ŚWIAT SYMULOWANY / 18 × 14 m</div>
            <RobotTelemetry snapshot={snapshot} />
            <Legend />
          </div>

          <div className="metric-strip">
            <div><span>Fitness planu</span><strong>{metrics.fitness.toFixed(3)}</strong><small>{metrics.improved ? '↑ wynik zaakceptowany' : '= zachowano poprzedni'}</small></div>
            <div><span>Redukcja węzłów</span><strong>{metrics.inputVertices} <b>→</b> {metrics.mergedVertices}</strong><small>obserwacje → klasy równoważności</small></div>
            <div><span>Relacje</span><strong>{metrics.inputEdges} <b>→</b> {metrics.mergedEdges}</strong><small>spójne z klasami końców</small></div>
            <div><span>Ostatnia ewolucja</span><strong>{metrics.durationMs} ms</strong><small>{metrics.generations} pokoleń · {metrics.evaluations} ocen</small></div>
          </div>
        </section>

        <section className="graphs-section" aria-labelledby="local-title">
          <div className="section-heading split-heading">
            <div>
              <span className="eyebrow">01 / OBSERWACJE WEJŚCIOWE</span>
              <h2 id="local-title">Lokalne grafy robotów</h2>
            </div>
            <p>Kolory wskazują typ obiektu. Kliknięcie węzła odsłania etykietę sektora i sygnaturę sąsiedztwa użytą jako dowód.</p>
          </div>
          <div className={`local-graph-grid local-graph-grid-${snapshot.localGraphs.length}`}>
            {snapshot.localGraphs.map((graph) => <GraphPanel graph={graph} key={graph.id} />)}
          </div>
        </section>

        <section className="fusion-section" aria-labelledby="fusion-title">
          <div className="fusion-flow" aria-label="Przebieg jednego cyklu">
            <span>poprzedni plan</span><i>+</i><span>aktualne grafy</span><i>→</i><span>mutacje i krzyżowanie</span><i>→</i><span>tylko lepszy fitness</span>
          </div>
          <div className="section-heading split-heading fusion-heading">
            <div>
              <span className="eyebrow">02 / WYNIK CENTRALI</span>
              <h2 id="fusion-title">Scalony graf wynikowy</h2>
            </div>
            <div className={`acceptance ${metrics.improved ? 'accepted' : ''}`}>
              <Activity size={16} />
              <span>{metrics.improved ? 'NOWY NAJLEPSZY PLAN' : 'POPRZEDNI PLAN JEST NADAL NAJLEPSZY'}</span>
            </div>
          </div>
          <GraphPanel graph={snapshot.mergedGraph} large />
          <div className="fusion-note">
            <ArrowDown size={16} />
            <p>Wspólny węzeł może łączyć obserwacje wielu robotów. Grubość relacji pokazuje liczbę niezależnych obserwacji; podwójny pierścień węzła oznacza dopasowanie z więcej niż jednego grafu.</p>
          </div>
        </section>
      </main>

      <footer className="footer">
        <span>JAVA 21 / SPRING BOOT / THREE.JS</span>
        <p>Demonstrator użycia biblioteki ewolucyjnego scalania grafów. Symulacja jest celowo uproszczona; podobieństwo nie korzysta z identyfikatorów obiektów świata.</p>
        <span>MEMORITTA / LAB</span>
      </footer>

      {error && (
        <div className="error-toast" role="alert">
          <span>{error}</span>
          <button onClick={() => setError(null)} aria-label="Zamknij komunikat"><X size={16} /></button>
        </div>
      )}
    </div>
  )
}
