import { useEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import type { EntityKind, GraphView } from '@/types/demo'

const NODE_COLORS: Record<EntityKind, string> = {
  ROBOT: '#8AB2D1',
  RESOURCE: '#EFEDBD',
  OBSTACLE: '#8a8178',
  BEACON: '#C6A1CE',
  CHARGER: '#AAF7B3',
}

type Point = { x: number; y: number }

function layoutGraph(graph: GraphView, width: number, height: number, large: boolean, revision: number) {
  const spacious = width > 600
  const padding = large ? spacious ? 72 : 44 : 38
  const points = new Map<string, Point>()
  const finiteNodes = graph.nodes.filter((node) => Number.isFinite(node.x) && Number.isFinite(node.y))
  const minWorldX = Math.min(...finiteNodes.map((node) => node.x), 0)
  const maxWorldX = Math.max(...finiteNodes.map((node) => node.x), 1)
  const minWorldY = Math.min(...finiteNodes.map((node) => node.y), 0)
  const maxWorldY = Math.max(...finiteNodes.map((node) => node.y), 1)
  const layoutPhase = revision * 2.399963
  const layoutNudge = revision === 0 ? 0 : Math.min(18, Math.min(width, height) * 0.035)
  graph.nodes.forEach((node, index) => {
    const angle = index * 2.399963
    const x = padding + ((node.x - minWorldX) / Math.max(1, maxWorldX - minWorldX)) * (width - padding * 2)
    const y = padding + ((node.y - minWorldY) / Math.max(1, maxWorldY - minWorldY)) * (height - padding * 2)
    points.set(node.id, {
      x: Number.isFinite(node.x) ? x + (index % 2) * 0.1 + Math.cos(angle + layoutPhase) * layoutNudge : width / 2 + Math.cos(angle + layoutPhase) * 50,
      y: Number.isFinite(node.y) ? y + Math.sin(angle + layoutPhase) * layoutNudge : height / 2 + Math.sin(angle + layoutPhase) * 50,
    })
  })

  const links = graph.edges
    .map((edge) => ({ a: points.get(edge.source), b: points.get(edge.target) }))
    .filter((link): link is { a: Point; b: Point } => Boolean(link.a && link.b))
  const desiredDistance = large ? spacious ? 86 : 78 : graph.nodes.length > 16 ? 52 : 64

  for (let iteration = 0; iteration < 100; iteration++) {
    const forces = new Map<string, Point>()
    graph.nodes.forEach((node) => forces.set(node.id, { x: 0, y: 0 }))
    for (let a = 0; a < graph.nodes.length; a++) {
      for (let b = a + 1; b < graph.nodes.length; b++) {
        const first = points.get(graph.nodes[a].id)!
        const second = points.get(graph.nodes[b].id)!
        let dx = first.x - second.x
        let dy = first.y - second.y
        let distance = Math.hypot(dx, dy)
        if (distance < 0.1) {
          dx = (a % 3) - 1 + 0.2
          dy = (b % 3) - 1 + 0.2
          distance = Math.hypot(dx, dy)
        }
        const strength = Math.max(0, 38 - distance) * 0.045 + 16 / (distance * distance)
        const fx = (dx / distance) * strength
        const fy = (dy / distance) * strength
        const firstForce = forces.get(graph.nodes[a].id)!
        const secondForce = forces.get(graph.nodes[b].id)!
        firstForce.x += fx
        firstForce.y += fy
        secondForce.x -= fx
        secondForce.y -= fy
      }
    }
    links.forEach(({ a, b }) => {
      const dx = b.x - a.x
      const dy = b.y - a.y
      const distance = Math.max(1, Math.hypot(dx, dy))
      const strength = (distance - desiredDistance) * 0.0025
      const source = graph.nodes.find((node) => points.get(node.id) === a)!
      const target = graph.nodes.find((node) => points.get(node.id) === b)!
      const forceA = forces.get(source.id)!
      const forceB = forces.get(target.id)!
      forceA.x += dx / distance * strength
      forceA.y += dy / distance * strength
      forceB.x -= dx / distance * strength
      forceB.y -= dy / distance * strength
    })
    graph.nodes.forEach((node) => {
      const point = points.get(node.id)!
      const force = forces.get(node.id)!
      point.x = Math.max(padding, Math.min(width - padding, point.x + force.x + (width / 2 - point.x) * 0.0008))
      point.y = Math.max(padding, Math.min(height - padding, point.y + force.y + (height / 2 - point.y) * 0.0008))
    })
  }

  // Keep every node visually distinct, including coincident world observations.
  // This pass is deterministic so live updates do not introduce random jitter.
  const minimumSeparation = large ? spacious ? 62 : 58 : 42
  for (let iteration = 0; iteration < 60; iteration++) {
    for (let a = 0; a < graph.nodes.length; a++) {
      for (let b = a + 1; b < graph.nodes.length; b++) {
        const first = points.get(graph.nodes[a].id)!
        const second = points.get(graph.nodes[b].id)!
        let dx = second.x - first.x
        let dy = second.y - first.y
        let distance = Math.hypot(dx, dy)
        if (distance < 0.01) {
          const angle = (a * 31 + b * 17 + 1) * 2.399963
          dx = Math.cos(angle)
          dy = Math.sin(angle)
          distance = 1
        }
        if (distance < minimumSeparation) {
          const shift = (minimumSeparation - distance) / distance * 0.52
          const shiftX = dx * shift
          const shiftY = dy * shift
          first.x -= shiftX
          first.y -= shiftY
          second.x += shiftX
          second.y += shiftY
        }
      }
    }
  }

  // Recenter the relaxed layout as a whole so long inter-cluster edges cannot
  // pin individual nodes to an edge or push their labels outside the panel.
  const relaxed = [...points.values()]
  if (relaxed.length > 0) {
    const minX = Math.min(...relaxed.map((point) => point.x))
    const maxX = Math.max(...relaxed.map((point) => point.x))
    const minY = Math.min(...relaxed.map((point) => point.y))
    const maxY = Math.max(...relaxed.map((point) => point.y))
    const scale = Math.min(
      1.8,
      (width - padding * 2) / Math.max(1, maxX - minX),
      (height - padding * 2) / Math.max(1, maxY - minY),
    )
    const centerX = (minX + maxX) / 2
    const centerY = (minY + maxY) / 2
    points.forEach((point) => {
      point.x = width / 2 + (point.x - centerX) * scale
      point.y = height / 2 + (point.y - centerY) * scale
    })
  }
  return points
}

export function GraphPanel({ graph, large = false }: { graph: GraphView; large?: boolean }) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [availableWidth, setAvailableWidth] = useState(0)
  const [layoutRevision, setLayoutRevision] = useState(0)
  const panelRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    const observer = new ResizeObserver(([entry]) => {
      setAvailableWidth(Math.round(entry.contentRect.width))
    })
    observer.observe(panel)
    return () => observer.disconnect()
  }, [])

  const width = large && availableWidth >= 320 ? availableWidth : large ? 1000 : 560
  const height = large ? width < 600 ? 600 : 430 : 250
  const points = useMemo(
    () => layoutGraph(graph, width, height, large, layoutRevision),
    [graph, width, height, large, layoutRevision],
  )
  const selected = graph.nodes.find((node) => node.id === selectedId)

  return (
    <article ref={panelRef} className={`graph-panel ${large ? 'graph-panel-large' : ''}`}>
      <header className="graph-header">
        <div>
          <span className="graph-index">{graph.id === 'merged' ? 'FUSION' : graph.id.replace('robot-', 'LOCAL / 0')}</span>
          <h3>{graph.title}</h3>
        </div>
        <div className="graph-header-actions">
          <div className="graph-counts">
            <span>{graph.nodes.length} węzłów</span>
            <span>{graph.edges.length} relacji</span>
          </div>
          <button
            type="button"
            className="graph-layout-refresh"
            title="Przeładuj układ grafu"
            aria-label={`Przeładuj układ grafu: ${graph.title}`}
            onClick={() => setLayoutRevision((revision) => revision + 1)}
          >
            <RotateCcw size={13} strokeWidth={1.7} aria-hidden="true" />
          </button>
        </div>
      </header>
      <svg
        className="graph-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="group"
        aria-label={`${graph.title}: ${graph.nodes.length} węzłów i ${graph.edges.length} relacji`}
      >
        <defs>
          <radialGradient id={`node-glow-${graph.id}`}>
            <stop offset="0" stopColor="#E9E7E2" stopOpacity=".3" />
            <stop offset="1" stopColor="#E9E7E2" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g className="graph-edges">
          {graph.edges.map((edge) => {
            const source = points.get(edge.source)
            const target = points.get(edge.target)
            if (!source || !target) return null
            return (
              <line
                key={edge.id}
                x1={source.x}
                y1={source.y}
                x2={target.x}
                y2={target.y}
                stroke={edge.label === 'wymiana mapy' ? '#FFC09A' : '#CBC6B9'}
                strokeWidth={Math.min(3.2, 0.7 + edge.observations * 0.45)}
                strokeOpacity={edge.label === 'blisko' ? 0.17 : 0.34}
              >
                <title>{edge.label} · {edge.observations} obserwacji</title>
              </line>
            )
          })}
        </g>
        <g className="graph-nodes">
          {graph.nodes.map((node) => {
            const point = points.get(node.id)!
            const color = NODE_COLORS[node.kind]
            const isSelected = selectedId === node.id
            const radius = node.kind === 'ROBOT' ? 10 : large ? 8 : 7
            const sourceCount = new Set(node.sources).size
            return (
              <g
                key={node.id}
                className={`graph-node ${isSelected ? 'selected' : ''}`}
                transform={`translate(${point.x} ${point.y})`}
                role="button"
                tabIndex={0}
                aria-label={`${node.label}, ${node.detail}`}
                onClick={() => setSelectedId(isSelected ? null : node.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    setSelectedId(isSelected ? null : node.id)
                  }
                }}
              >
                {isSelected && <circle r={radius + 11} fill={`url(#node-glow-${graph.id})`} />}
                <circle
                  r={radius + 3}
                  fill="#050100"
                  stroke={color}
                  strokeOpacity={sourceCount > 1 ? 0.75 : 0.25}
                  strokeWidth={sourceCount > 1 ? 2 : 1}
                />
                <circle r={radius} fill={color} fillOpacity={isSelected ? 1 : 0.82} />
                <circle cx={-radius * 0.28} cy={-radius * 0.28} r={radius * 0.22} fill="#fff" fillOpacity=".45" />
                {(node.kind === 'ROBOT' || isSelected || large) && (
                  <text y={radius + 17} textAnchor="middle" fill={isSelected ? '#E9E7E2' : '#CBC6B9'}>
                    {node.label}{large && sourceCount > 1 ? ` ×${sourceCount}` : ''}
                  </text>
                )}
                <title>{node.label} · {node.detail}</title>
                <circle r={22} fill="transparent" />
              </g>
            )
          })}
        </g>
      </svg>
      <footer className="graph-footer">
        {selected ? (
          <>
            <span className="selected-kind" style={{ color: NODE_COLORS[selected.kind] }}>{selected.label}</span>
            <span>{selected.detail}</span>
            <span className="source-list">źródła: {[...new Set(selected.sources)].map((id) => `R${id + 1}`).join(' · ')}</span>
          </>
        ) : (
          <span>Wybierz węzeł, aby zobaczyć dowody i źródła obserwacji.</span>
        )}
      </footer>
    </article>
  )
}
