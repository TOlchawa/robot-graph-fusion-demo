export type EntityKind = 'ROBOT' | 'RESOURCE' | 'OBSTACLE' | 'BEACON' | 'CHARGER'

export interface GraphNodeView {
  id: string
  label: string
  kind: EntityKind
  x: number
  y: number
  sources: number[]
  detail: string
}

export interface GraphEdgeView {
  id: string
  source: string
  target: string
  label: string
  observations: number
}

export interface GraphView {
  id: string
  title: string
  nodes: GraphNodeView[]
  edges: GraphEdgeView[]
}

export interface RobotView {
  id: number
  name: string
  x: number
  z: number
  heading: number
  battery: number
  status: string
  observedCount: number
  color: string
}

export interface WorldObjectView {
  id: string
  kind: EntityKind
  label: string
  x: number
  z: number
  rotation: number
}

export interface FusionMetrics {
  cycle: number
  fitness: number
  previousFitness: number
  improved: boolean
  generations: number
  evaluations: number
  inputVertices: number
  mergedVertices: number
  inputEdges: number
  mergedEdges: number
  durationMs: number
}

export interface DemoSnapshot {
  cycle: number
  timestamp: number
  running: boolean
  speed: number
  robotCount: number
  robots: RobotView[]
  objects: WorldObjectView[]
  localGraphs: GraphView[]
  mergedGraph: GraphView
  metrics: FusionMetrics
  events: string[]
}

export type ControlAction = 'pause' | 'resume' | 'reset' | 'robots' | 'speed'
