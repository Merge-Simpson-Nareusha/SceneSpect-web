import { Suspense, useLayoutEffect, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Color, MathUtils, OrthographicCamera, SRGBColorSpace, type PointLight } from 'three'
import { EDGE_CORNERS, type EdgeLighting } from './edgeGlow'
import FistsModel, { type FistsPointer, type FistsScrollControl } from './FistsModel'

const CAMERA_POSITION: [number, number, number] = [0, 0.2, 3]
const WARM_WHITE = new Color('#fff4e9')

function fitCamera(camera: OrthographicCamera, width: number, height: number) {
  const fitWidth = MathUtils.lerp(1.08, 1.29, MathUtils.smoothstep(width, 500, 920))
  camera.position.set(...CAMERA_POSITION)
  camera.lookAt(0, -0.018, 0)
  camera.zoom = Math.max(width / 1.37, Math.min(width / fitWidth, height / 0.65))
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

function FistsCameraFit() {
  const camera = useThree((state) => state.camera)
  const { width, height } = useThree((state) => state.size)
  const invalidate = useThree((state) => state.invalidate)

  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera) || width <= 0 || height <= 0) return
    fitCamera(camera, width, height)
    invalidate()
  }, [camera, height, invalidate, width])

  return null
}

function FistsEdgeLights({ edgeLightingRef }: { edgeLightingRef: RefObject<EdgeLighting | null> }) {
  const lights = useRef<(PointLight | null)[]>([])

  useFrame(({ camera }) => {
    if (!(camera instanceof OrthographicCamera)) return

    const lighting = edgeLightingRef.current
    const halfWidth = (camera.right - camera.left) / (2 * camera.zoom)
    const halfHeight = (camera.top - camera.bottom) / (2 * camera.zoom)

    for (const [index, [x, y]] of EDGE_CORNERS.entries()) {
      const light = lights.current[index]
      if (!light) continue

      const sample = lighting?.corners[index]
      if (!sample || !lighting?.opacity) {
        light.intensity = 0
        continue
      }

      light.position.set((2 * x - 1) * halfWidth * 0.96, (1 - 2 * y) * Math.min(halfHeight * 0.84, 0.48), 0.55)
      light.color.setRGB(...sample.color, SRGBColorSpace).lerp(WARM_WHITE, sample.highlight * 0.46)
      light.intensity = lighting.opacity * (0.19 + 0.15 * sample.highlight)
    }
  })

  return EDGE_CORNERS.map(([x, y], index) => (
    <pointLight key={`${x},${y}`} ref={(light) => { lights.current[index] = light }} intensity={0} />
  ))
}

export default function IntroFists({ edgeLightingRef, pointerRef, scrollControl, onRenderReady }: {
  edgeLightingRef: RefObject<EdgeLighting | null>
  pointerRef: RefObject<FistsPointer>
  scrollControl: RefObject<FistsScrollControl>
  onRenderReady: (render: (() => void) | undefined) => void
}) {
  return (
    <div className="intro-fists__canvas" aria-hidden="true">
      <Canvas
        orthographic
        flat
        frameloop="demand"
        camera={{ position: CAMERA_POSITION, near: 0.01, far: 12 }}
        dpr={[1, 1.5]}
      >
        <hemisphereLight args={['#fff1e7', '#483d46', 1.08]} />
        <directionalLight position={[-3, 4, 5]} intensity={1.35} />
        <directionalLight position={[3, 1, -4]} color="#9bb9ff" intensity={0.55} />
        <FistsCameraFit />
        <FistsEdgeLights edgeLightingRef={edgeLightingRef} />
        <Suspense fallback={null}>
          <FistsModel scrollControl={scrollControl} pointerRef={pointerRef} onRenderReady={onRenderReady} />
        </Suspense>
      </Canvas>
    </div>
  )
}
