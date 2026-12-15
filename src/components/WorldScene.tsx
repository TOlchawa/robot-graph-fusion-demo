import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Crosshair, RotateCcw, Scan } from 'lucide-react'
import type { DemoSnapshot, EntityKind, RobotView, WorldObjectView } from '@/types/demo'

type SceneController = {
  update: (snapshot: DemoSnapshot) => void
  setView: (view: 'iso' | 'top') => void
  setAutoRotate: (value: boolean) => void
  dispose: () => void
}

const KIND_COLORS: Record<EntityKind, string> = {
  ROBOT: '#8AB2D1',
  RESOURCE: '#EFEDBD',
  OBSTACLE: '#8a8178',
  BEACON: '#C6A1CE',
  CHARGER: '#AAF7B3',
}

function material(color: string, roughness = 0.55, metalness = 0.25) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness })
}

function box(
  parent: THREE.Group,
  size: [number, number, number],
  position: [number, number, number],
  surface: THREE.Material,
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), surface)
  mesh.position.set(...position)
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function cylinder(
  parent: THREE.Group,
  radius: number,
  height: number,
  position: [number, number, number],
  surface: THREE.Material,
  segments = 20,
) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, segments), surface)
  mesh.position.set(...position)
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function ring(radius: number, color: string, opacity = 0.5) {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.92, radius, 64),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  )
  mesh.rotation.x = -Math.PI / 2
  return mesh
}

function labelSprite(text: string, color: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 72
  const context = canvas.getContext('2d')!
  context.fillStyle = 'rgba(5, 1, 0, .82)'
  context.roundRect(36, 8, 184, 52, 10)
  context.fill()
  context.strokeStyle = color
  context.lineWidth = 2
  context.stroke()
  context.fillStyle = '#E9E7E2'
  context.font = '500 25px "JetBrains Mono", monospace'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(text, 128, 35)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }))
  sprite.scale.set(2.5, 0.7, 1)
  sprite.position.y = 1.65
  return sprite
}

function createRobot(robot: RobotView) {
  const group = new THREE.Group()
  const paint = material(robot.color, 0.32, 0.55)
  const dark = material('#181412', 0.72, 0.15)
  const metal = material('#CBC6B9', 0.28, 0.8)
  box(group, [1.05, 0.28, 0.76], [0, 0.39, 0], paint)
  box(group, [0.64, 0.18, 0.56], [-0.05, 0.59, 0], dark)
  for (const side of [-1, 1]) {
    for (const axle of [-0.31, 0.31]) {
      const wheel = cylinder(group, 0.19, 0.12, [axle, 0.27, side * 0.43], dark, 16)
      wheel.rotation.x = Math.PI / 2
      const hub = cylinder(group, 0.075, 0.125, [axle, 0.27, side * 0.43], metal, 12)
      hub.rotation.x = Math.PI / 2
    }
  }
  cylinder(group, 0.19, 0.12, [-0.08, 0.76, 0], metal)
  const lidar = cylinder(group, 0.135, 0.13, [-0.08, 0.875, 0], new THREE.MeshStandardMaterial({
    color: robot.color,
    emissive: robot.color,
    emissiveIntensity: 0.8,
    roughness: 0.2,
  }))
  lidar.userData.spin = true
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.38, 3), paint)
  nose.rotation.z = -Math.PI / 2
  nose.position.set(0.68, 0.45, 0)
  group.add(nose)
  const sensor = ring(5.2, robot.color, 0.1)
  sensor.position.y = 0.022
  group.add(sensor)
  const footprint = ring(0.85, robot.color, 0.55)
  footprint.position.y = 0.025
  group.add(footprint)
  group.add(labelSprite(robot.name, robot.color))
  group.userData.target = new THREE.Vector3(robot.x, 0, robot.z)
  group.userData.targetHeading = -robot.heading
  return group
}

function createObject(object: WorldObjectView) {
  const group = new THREE.Group()
  const color = KIND_COLORS[object.kind]
  const surface = material(color, 0.48, object.kind === 'OBSTACLE' ? 0.05 : 0.35)
  if (object.kind === 'RESOURCE') {
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.24,
      roughness: 0.25,
      metalness: 0.45,
    }))
    crystal.position.y = 0.62
    crystal.castShadow = true
    crystal.userData.hover = true
    group.add(crystal)
    const base = ring(0.55, color, 0.5)
    base.position.y = 0.03
    group.add(base)
  } else if (object.kind === 'OBSTACLE') {
    box(group, [1.05, 0.85, 0.95], [0, 0.43, 0], surface)
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.08, 0.88, 0.98)),
      new THREE.LineBasicMaterial({ color: '#CBC6B9', transparent: true, opacity: 0.22 }),
    )
    edges.position.y = 0.43
    group.add(edges)
  } else if (object.kind === 'BEACON') {
    cylinder(group, 0.34, 0.12, [0, 0.06, 0], material('#181412'))
    cylinder(group, 0.06, 0.82, [0, 0.48, 0], material('#CBC6B9', 0.3, 0.8))
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 12), new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.8,
    }))
    lamp.position.y = 0.96
    group.add(lamp)
    const pulse = ring(0.68, color, 0.55)
    pulse.position.y = 0.035
    pulse.userData.pulse = true
    group.add(pulse)
  } else if (object.kind === 'CHARGER') {
    cylinder(group, 0.72, 0.16, [0, 0.08, 0], material('#1F2926', 0.6, 0.4), 40)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.055, 10, 40), new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.7,
    }))
    rim.rotation.x = Math.PI / 2
    rim.position.y = 0.19
    group.add(rim)
    box(group, [0.26, 0.62, 0.34], [-0.62, 0.31, 0], surface)
  }
  group.position.set(object.x, 0, object.z)
  group.rotation.y = object.rotation
  group.userData.target = new THREE.Vector3(object.x, 0, object.z)
  group.userData.targetRotation = object.rotation
  return group
}

function disposeObject(object: THREE.Object3D) {
  object.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.LineSegments || child instanceof THREE.Sprite) {
      child.geometry?.dispose()
      const materials = Array.isArray(child.material) ? child.material : [child.material]
      materials.forEach((item) => {
        if (item instanceof THREE.SpriteMaterial) item.map?.dispose()
        item.dispose()
      })
    }
  })
}

function createController(container: HTMLDivElement): SceneController {
  const probe = document.createElement('canvas')
  if (!probe.getContext('webgl2')) throw new Error('WebGL2 is unavailable')
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#050100')
  scene.fog = new THREE.FogExp2('#050100', 0.025)
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
  camera.position.set(13, 15, 17)
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.domElement.setAttribute('aria-label', 'Interaktywna scena 3D świata robotów')
  renderer.domElement.setAttribute('role', 'img')
  container.appendChild(renderer.domElement)

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.06
  controls.target.set(0, 0, 0)
  controls.maxPolarAngle = Math.PI * 0.48
  controls.minDistance = 8
  controls.maxDistance = 34
  controls.autoRotateSpeed = 0.55

  scene.add(new THREE.HemisphereLight('#E9E7E2', '#1F2926', 1.7))
  const key = new THREE.DirectionalLight('#FFF4D6', 3.2)
  key.position.set(-6, 15, 8)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.camera.left = -14
  key.shadow.camera.right = 14
  key.shadow.camera.top = 14
  key.shadow.camera.bottom = -14
  scene.add(key)
  const fill = new THREE.DirectionalLight('#8AB2D1', 1.0)
  fill.position.set(9, 7, -10)
  scene.add(fill)

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), material('#1F2926', 0.88, 0.05))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)
  const grid = new THREE.GridHelper(18, 18, '#52675d', '#30403b')
  grid.scale.z = 14 / 18
  grid.position.y = 0.012
  scene.add(grid)

  const boundary = new THREE.Group()
  const borderMaterial = material('#30403b', 0.75, 0.2)
  box(boundary, [18.3, 0.22, 0.16], [0, 0.11, -7.08], borderMaterial)
  box(boundary, [18.3, 0.22, 0.16], [0, 0.11, 7.08], borderMaterial)
  box(boundary, [0.16, 0.22, 14.3], [-9.08, 0.11, 0], borderMaterial)
  box(boundary, [0.16, 0.22, 14.3], [9.08, 0.11, 0], borderMaterial)
  scene.add(boundary)

  const dynamic = new THREE.Group()
  scene.add(dynamic)
  const robots = new Map<number, THREE.Group>()
  const objects = new Map<string, THREE.Group>()
  const clock = new THREE.Clock()
  let animation = 0

  const resize = () => {
    const width = container.clientWidth
    const height = container.clientHeight
    if (!width || !height) return
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setSize(width, height)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(container)
  resize()

  const animate = () => {
    animation = requestAnimationFrame(animate)
    const delta = Math.min(clock.getDelta(), 0.05)
    const elapsed = clock.elapsedTime
    dynamic.children.forEach((child) => {
      const target = child.userData.target as THREE.Vector3 | undefined
      if (target) {
        child.position.x = THREE.MathUtils.damp(child.position.x, target.x, 7, delta)
        child.position.z = THREE.MathUtils.damp(child.position.z, target.z, 7, delta)
      }
      if (typeof child.userData.targetHeading === 'number') {
        child.rotation.y = THREE.MathUtils.damp(child.rotation.y, child.userData.targetHeading, 7, delta)
      }
      if (typeof child.userData.targetRotation === 'number') {
        child.rotation.y = THREE.MathUtils.damp(child.rotation.y, child.userData.targetRotation, 5, delta)
      }
      child.traverse((part) => {
        if (part.userData.spin) part.rotation.y += delta * 2.4
        if (part.userData.hover) {
          part.position.y = 0.62 + Math.sin(elapsed * 2 + child.position.x) * 0.08
          part.rotation.y += delta * 0.8
        }
        if (part.userData.pulse) {
          const scale = 1 + (Math.sin(elapsed * 2.2 + child.position.z) + 1) * 0.22
          part.scale.setScalar(scale)
        }
      })
    })
    controls.update()
    renderer.render(scene, camera)
  }
  animate()

  const originalDispose = renderer.dispose.bind(renderer)
  renderer.dispose = () => {
    cancelAnimationFrame(animation)
    observer.disconnect()
    controls.dispose()
    disposeObject(scene)
    originalDispose()
  }

  return {
    update(snapshot) {
      const robotIds = new Set(snapshot.robots.map((robot) => robot.id))
      for (const [id, group] of robots) {
        if (!robotIds.has(id)) {
          dynamic.remove(group)
          disposeObject(group)
          robots.delete(id)
        }
      }
      snapshot.robots.forEach((robot) => {
        let group = robots.get(robot.id)
        if (!group) {
          group = createRobot(robot)
          group.position.set(robot.x, 0, robot.z)
          robots.set(robot.id, group)
          dynamic.add(group)
        }
        group.userData.target.set(robot.x, 0, robot.z)
        group.userData.targetHeading = -robot.heading
      })

      const objectIds = new Set(snapshot.objects.map((object) => object.id))
      for (const [id, group] of objects) {
        if (!objectIds.has(id)) {
          dynamic.remove(group)
          disposeObject(group)
          objects.delete(id)
        }
      }
      snapshot.objects.forEach((object) => {
        let group = objects.get(object.id)
        if (!group) {
          group = createObject(object)
          objects.set(object.id, group)
          dynamic.add(group)
        }
        group.userData.target.set(object.x, 0, object.z)
        group.userData.targetRotation = object.rotation
      })
    },
    setView(view) {
      camera.position.set(...(view === 'top' ? [0.01, 24, 0.01] : [13, 15, 17]) as [number, number, number])
      controls.target.set(0, 0, 0)
      controls.update()
    },
    setAutoRotate(value) {
      controls.autoRotate = value
    },
    dispose() {
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}

function FallbackWorld({ snapshot, view }: { snapshot: DemoSnapshot; view: 'iso' | 'top' }) {
  const project = (x: number, z: number) => view === 'top'
    ? { x: 500 + x * 42, y: 300 + z * 36 }
    : { x: 500 + (x - z) * 35, y: 135 + (x + z) * 19 }
  const corners = [project(-9, -7), project(9, -7), project(9, 7), project(-9, 7)]
  const grid = Array.from({ length: 17 }, (_, index) => index - 8)
  const items = [
    ...snapshot.objects.map((object) => ({ ...object, robot: false as const })),
    ...snapshot.robots.map((robot) => ({ ...robot, kind: 'ROBOT' as const, robot: true as const })),
  ].sort((a, b) => a.x + a.z - b.x - b.z)

  return (
    <svg className="fallback-world" viewBox="0 0 1000 600" role="img" aria-label="Awaryjny widok izometryczny pozycji robotów i obiektów">
      <defs>
        <linearGradient id="fallback-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24332e" />
          <stop offset="1" stopColor="#131b18" />
        </linearGradient>
      </defs>
      <polygon points={corners.map((point) => `${point.x},${point.y}`).join(' ')} fill="url(#fallback-floor)" stroke="#52675d" strokeWidth="2" />
      {grid.map((value) => {
        const vertical = Math.abs(value) <= 9
        const start = vertical ? project(value, -7) : project(-9, value)
        const end = vertical ? project(value, 7) : project(9, value)
        return <line key={value} x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke="#8AB2D1" strokeOpacity=".09" />
      })}
      {items.map((item) => {
        const point = project(item.x, item.z)
        const color = item.robot ? item.color : KIND_COLORS[item.kind]
        const key = item.robot ? `robot-${item.id}` : item.id
        return (
          <g key={key} transform={`translate(${point.x} ${point.y})`}>
            <ellipse cx="5" cy="7" rx={item.kind === 'OBSTACLE' ? 25 : 18} ry="8" fill="#050100" opacity=".45" />
            {item.kind === 'RESOURCE' && <path d="M0 -31 L14 -15 L0 1 L-14 -15 Z" fill={color} stroke="#E9E7E2" strokeOpacity=".4" />}
            {item.kind === 'OBSTACLE' && <>
              <path d="M-24 -27 L0 -40 L24 -27 L0 -14 Z" fill="#9b9389" />
              <path d="M-24 -27 L0 -14 L0 14 L-24 1 Z" fill="#625c55" />
              <path d="M0 -14 L24 -27 L24 1 L0 14 Z" fill={color} />
            </>}
            {item.kind === 'BEACON' && <>
              <ellipse cy="1" rx="17" ry="7" fill="none" stroke={color} strokeWidth="2" opacity=".6" />
              <path d="M0 0 L0 -40" stroke="#CBC6B9" strokeWidth="4" />
              <circle cy="-43" r="8" fill={color} stroke="#E9E7E2" strokeWidth="2" />
            </>}
            {item.kind === 'CHARGER' && <>
              <ellipse rx="27" ry="11" fill="#1F2926" stroke={color} strokeWidth="4" />
              <path d="M-24 0 L-24 -30 L-12 -36 L-12 -5" fill={color} opacity=".8" />
            </>}
            {item.robot && <>
              <path d="M-22 -13 L0 -25 L22 -13 L0 0 Z" fill={color} stroke="#E9E7E2" strokeOpacity=".5" />
              <path d="M-22 -13 L0 0 L0 12 L-22 -1 Z" fill={color} opacity=".55" />
              <path d="M0 0 L22 -13 L22 -1 L0 12 Z" fill={color} opacity=".75" />
              <circle cy="-27" r="7" fill={color} stroke="#E9E7E2" strokeWidth="2" />
              <text y="-48" textAnchor="middle" fill="#E9E7E2" fontSize="16" fontFamily="JetBrains Mono, monospace">{item.name}</text>
            </>}
          </g>
        )
      })}
    </svg>
  )
}

export function WorldScene({ snapshot }: { snapshot: DemoSnapshot }) {
  const container = useRef<HTMLDivElement>(null)
  const controller = useRef<SceneController | null>(null)
  const [view, setView] = useState<'iso' | 'top'>('iso')
  const [autoRotate, setAutoRotate] = useState(false)
  const [webglError, setWebglError] = useState(false)

  useEffect(() => {
    if (!container.current) return
    let cancelled = false
    try {
      controller.current = createController(container.current)
    } catch {
      setTimeout(() => {
        if (!cancelled) setWebglError(true)
      }, 0)
    }
    return () => {
      cancelled = true
      controller.current?.dispose()
      controller.current = null
    }
  }, [])

  useEffect(() => {
    controller.current?.update(snapshot)
  }, [snapshot])

  const changeView = (next: 'iso' | 'top') => {
    setView(next)
    controller.current?.setView(next)
  }

  return (
    <div className="world-scene">
      <div ref={container} className="canvas-host" />
      {webglError && <FallbackWorld snapshot={snapshot} view={view} />}
      {webglError && <div className="webgl-error">WebGL jest niedostępny — pokazano ruchomy widok awaryjny.</div>}
      <div className="scene-controls" aria-label="Sterowanie kamerą">
        <button className={view === 'iso' ? 'active' : ''} onClick={() => changeView('iso')} title="Widok izometryczny">
          <Scan size={15} /> 3D
        </button>
        <button className={view === 'top' ? 'active' : ''} onClick={() => changeView('top')} title="Widok z góry">
          <Crosshair size={15} /> Plan
        </button>
        <button
          className={autoRotate ? 'active' : ''}
          onClick={() => {
            setAutoRotate(!autoRotate)
            controller.current?.setAutoRotate(!autoRotate)
          }}
          title={webglError ? 'Automatyczna orbita wymaga WebGL' : 'Automatyczny obrót kamery'}
          aria-pressed={autoRotate}
          disabled={webglError}
        >
          <RotateCcw size={15} /> Orbita
        </button>
      </div>
      <div className="scene-hint">{webglError ? 'widok awaryjny · pozycje na żywo' : <>przeciągnij · obrót&nbsp;&nbsp; / &nbsp;&nbsp;kółko · skala</>}</div>
    </div>
  )
}
