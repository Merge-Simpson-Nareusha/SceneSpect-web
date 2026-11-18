import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { AnimationMixer, LoopRepeat, MathUtils, OrthographicCamera, SkinnedMesh, Vector3 } from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { createFistStrike, ENTRY_END, STRIKE_DURATION } from './fistStrike'

const MODEL_URL = '/models/fps-fists.glb'
const PASS_CLIP = 'Opposite Pass Loop'

export type FistsScrollControl = {
  progress: number | 'detection'
  render?: () => void
}

export type FistsPointer = { x: number; y: number; active: boolean }

export default function FistsModel({ scrollControl, pointerRef, onRenderReady }: {
  scrollControl?: RefObject<FistsScrollControl>
  pointerRef?: RefObject<FistsPointer>
  onRenderReady?: (render: (() => void) | undefined) => void
}) {
  const { scene, animations } = useGLTF(MODEL_URL)
  // Each scene animates its own skeleton and shares the GLB geometry and textures.
  const model = useMemo(() => clone(scene), [scene])
  const mixer = useMemo(() => scrollControl ? undefined : new AnimationMixer(model), [model, scrollControl])
  const strikeRef = useRef<ReturnType<typeof createFistStrike>>(undefined)
  const idleMotion = useRef({ progress: 0, stillFor: 0, elapsed: 0, weight: 0 })
  const pointerMotion = useRef({ x: 0, y: 0, weight: 0, point: new Vector3(), direction: new Vector3() })
  const invalidate = useThree((state) => state.invalidate)

  useFrame(({ camera }, delta) => {
    if (!scrollControl) {
      mixer?.update(delta)
      return
    }

    const { progress } = scrollControl.current
    const time = progress === 'detection' ? ENTRY_END : progress * STRIKE_DURATION
    const strike = strikeRef.current
    if (!strike || !(camera instanceof OrthographicCamera)) return

    const halfWidth = (camera.right - camera.left) / (2 * camera.zoom)
    const idle = idleMotion.current
    const aim = pointerMotion.current
    if (progress === 'detection' || progress <= 0 || progress >= 1) {
      idle.progress = 0
      idle.stillFor = 0
      idle.elapsed = 0
      idle.weight = 0
      aim.weight = 0
      strike.pose(time, halfWidth, 0, 0)
      return
    }

    const frameDelta = Math.min(delta, 0.05)
    idle.stillFor = idle.progress === progress ? idle.stillFor + frameDelta : 0
    idle.progress = progress
    idle.elapsed += frameDelta
    idle.weight = MathUtils.damp(idle.weight, idle.stillFor >= 0.14 ? 1 : 0, 8, frameDelta)

    const pointer = pointerRef?.current
    aim.weight = MathUtils.damp(aim.weight, pointer?.active ? 1 : 0, 9, frameDelta)
    if (pointer?.active) {
      aim.x = MathUtils.damp(aim.x, MathUtils.clamp(pointer.x, -1, 1), 9, frameDelta)
      aim.y = MathUtils.damp(aim.y, MathUtils.clamp(pointer.y, -1, 1), 9, frameDelta)
    }
    if (aim.weight > 0.001) {
      // Put the cursor on a plane in front of both hands.
      aim.point.set(aim.x, aim.y, -1).unproject(camera)
      camera.getWorldDirection(aim.direction)
      aim.point.addScaledVector(aim.direction, (0.42 - aim.point.z) / aim.direction.z)
    }

    const weight = idle.weight > 0.001 ? idle.weight : 0
    strike.pose(time, halfWidth, weight > 0 ? idle.elapsed : 0, weight, aim.weight > 0.001 ? aim : undefined)
  })

  useEffect(() => {
    if (scrollControl) {
      strikeRef.current = createFistStrike(model)
      onRenderReady?.(invalidate)
      invalidate()
    } else {
      const clip = animations.find(({ name }) => name === PASS_CLIP)
      if (clip) mixer?.clipAction(clip).reset().setLoop(LoopRepeat, Infinity).play()
    }

    return () => {
      onRenderReady?.(undefined)
      strikeRef.current?.restore()
      strikeRef.current = undefined
      mixer?.stopAllAction()
      mixer?.uncacheRoot(model)
      model.traverse((object) => {
        if (object instanceof SkinnedMesh) object.skeleton.dispose()
      })
    }
  }, [animations, invalidate, mixer, model, onRenderReady, scrollControl])

  return <primitive object={model} dispose={null} />
}
