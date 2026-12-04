import { Suspense, useLayoutEffect, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { MathUtils, OrthographicCamera } from 'three'
import FistsModel from '../components/intro/FistsModel'

const TARGET: [number, number, number] = [0.002, -0.01, 0.009]
const CAMERA_POSITION: [number, number, number] = [0.002, 0.055, 3]
const MAX_TILT = MathUtils.degToRad(20)

function PreviewControls() {
  const getSceneState = useThree((state) => state.get)
  const { width, height } = useThree((state) => state.size)
  const previousMaxZoom = useRef(0)
  // Envelope of the whole clip in any azimuth and at up to 20° elevation.
  const maxZoom = Math.min(width / 1.58, height / 0.84) * 0.96
  const minZoom = maxZoom * 0.55

  useLayoutEffect(() => {
    const { camera } = getSceneState()
    if (!(camera instanceof OrthographicCamera) || maxZoom <= 0) return
    const zoomRatio = previousMaxZoom.current > 0
      ? camera.zoom / previousMaxZoom.current
      : 0.87
    camera.zoom = MathUtils.clamp(maxZoom * zoomRatio, minZoom, maxZoom)
    camera.updateProjectionMatrix()
    previousMaxZoom.current = maxZoom
  }, [getSceneState, minZoom, maxZoom])

  return (
    <OrbitControls
      target={TARGET}
      enablePan={false}
      enableDamping
      minPolarAngle={Math.PI / 2 - MAX_TILT}
      maxPolarAngle={Math.PI / 2 + MAX_TILT}
      minZoom={minZoom}
      maxZoom={maxZoom}
    />
  )
}

export default function FpsFistsPage() {
  return (
    <section aria-label="FPS Fists 3D 미리보기" className="h-svh w-full overflow-hidden bg-[#f5f5f5]">
      <Canvas
        orthographic
        flat
        camera={{ position: CAMERA_POSITION, near: 0.01, far: 12 }}
        dpr={[1, 1.75]}
        className="touch-none cursor-grab active:cursor-grabbing"
        fallback={<p role="status" className="p-6">이 브라우저에서 3D 미리보기를 표시할 수 없습니다.</p>}
      >
        <hemisphereLight args={['#ffffff', '#c5b5ad', 1.7]} />
        <directionalLight position={[-3, 4, 5]} intensity={1.8} />
        <directionalLight position={[3, 1, -4]} intensity={0.65} />
        <PreviewControls />
        <Suspense fallback={null}>
          <FistsModel />
        </Suspense>
      </Canvas>
    </section>
  )
}
