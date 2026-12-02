import { type RefObject, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import BrandLogo from '../common/BrandLogo'
import './ThreeLogoModel.css'

const MODEL_URL = '/models/scenespect-symbol.glb'
type ScrollTurnControl = { progress: number; direction: number; render?: () => void }

function ThreeLogoModel({
  paused = false,
  scrollTurnRef,
}: {
  paused?: boolean
  scrollTurnRef: RefObject<ScrollTurnControl>
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const pausedRef = useRef(paused)
  const previousPausedRef = useRef(paused)
  const scrollSettledRef = useRef(false)
  const frameRef = useRef(0)
  const elapsedRef = useRef(0)
  const resumeBlendRef = useRef(1)
  const previousFrameTimeRef = useRef<number | null>(null)
  const startAnimationRef = useRef<(() => void) | undefined>(undefined)
  const [modelReady, setModelReady] = useState(false)

  useEffect(() => {
    if (!previousPausedRef.current && paused) scrollSettledRef.current = false
    if (previousPausedRef.current && !paused) resumeBlendRef.current = 0
    pausedRef.current = paused
    previousPausedRef.current = paused
    previousFrameTimeRef.current = null
    startAnimationRef.current?.()
  }, [paused])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scrollTurn = scrollTurnRef.current
    let disposed = false
    let modelGroup: THREE.Group | null = null
    let modelRadius = 0
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
    const defaultCameraDistance = 6.3
    camera.position.z = defaultCameraDistance

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.NoToneMapping
    renderer.setClearColor(0xffffff, 0)
    renderer.domElement.className = 'three-logo-model__canvas'
    renderer.domElement.setAttribute('aria-hidden', 'true')
    container.appendChild(renderer.domElement)

    scene.add(new THREE.HemisphereLight(0xf7f9ff, 0x9ba9c5, 0.42))

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.8)
    keyLight.position.set(-3.5, 5, 7)
    scene.add(keyLight)

    const fillLight = new THREE.DirectionalLight(0x8db2ff, 0.12)
    fillLight.position.set(5, -1, 4)
    scene.add(fillLight)

    const resize = () => {
      if (disposed) return
      const width = renderer.domElement.clientWidth
      const height = renderer.domElement.clientHeight
      if (!width || !height) return
      camera.aspect = width / height
      const verticalHalfFov = THREE.MathUtils.degToRad(camera.fov / 2)
      const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * camera.aspect * 0.96)
      camera.position.z = Math.max(defaultCameraDistance, modelRadius / Math.sin(horizontalHalfFov))
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
      if (modelGroup) renderer.render(scene, camera)
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(renderer.domElement)
    resize()

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const outboundAxis = new THREE.Vector3(Math.SQRT1_2, Math.SQRT1_2, 0)
    const returnAxis = new THREE.Vector3(Math.SQRT1_2, -Math.SQRT1_2, 0)
    const blendedAxis = new THREE.Vector3()
    const returnRotation = new THREE.Quaternion()
    const renderScrollTurn = () => {
      if (!pausedRef.current || !scrollSettledRef.current || !modelGroup) return
      const { progress, direction } = scrollTurn
      const angle = THREE.MathUtils.smoothstep(progress, 0, 1) * Math.PI * 2
      modelGroup.quaternion.setFromAxisAngle(outboundAxis, Math.min(angle, Math.PI) * direction)

      if (angle > Math.PI) {
        const returnAngle = angle - Math.PI
        // Begin the return on the outgoing axis so the speed stays continuous at the back pose.
        const axisBlend = THREE.MathUtils.smoothstep(returnAngle, 0, Math.PI * 0.4)
        blendedAxis.lerpVectors(outboundAxis, returnAxis, axisBlend).normalize()
        returnRotation.setFromAxisAngle(blendedAxis, returnAngle * direction)
        modelGroup.quaternion.premultiply(returnRotation)
      }

      modelGroup.position.y = 0
      renderer.render(scene, camera)
    }
    scrollTurn.render = renderScrollTurn

    const loader = new GLTFLoader()
    loader.load(
      MODEL_URL,
      ({ scene: gltfScene }) => {
        if (disposed) {
          disposeObject(gltfScene)
          return
        }

        modelGroup = new THREE.Group()
        gltfScene.rotation.x = Math.PI / 2
        gltfScene.updateMatrixWorld(true)

        const bounds = new THREE.Box3().setFromObject(gltfScene)
        const center = bounds.getCenter(new THREE.Vector3())
        const size = bounds.getSize(new THREE.Vector3())
        gltfScene.position.sub(center)
        gltfScene.scale.setScalar(3.3 / Math.max(size.y, 0.001))
        const sphere = bounds.setFromObject(gltfScene).getBoundingSphere(new THREE.Sphere())
        modelRadius = sphere.radius + sphere.center.length()

        modelGroup.add(gltfScene)
        scene.add(modelGroup)
        resize()
        setModelReady(true)
        if (!reduceMotion && pausedRef.current) {
          scrollSettledRef.current = true
          renderScrollTurn()
        }
      },
      undefined,
      (error) => {
        if (!disposed) console.error('SceneSpect 3D 로고를 불러오지 못했습니다.', error)
      },
    )

    const render = (timestamp: number) => {
      frameRef.current = 0
      if (disposed || reduceMotion) {
        previousFrameTimeRef.current = null
        return
      }

      const delta = previousFrameTimeRef.current === null
        ? 0
        : Math.min((timestamp - previousFrameTimeRef.current) / 1000, 0.05)
      previousFrameTimeRef.current = timestamp

      if (modelGroup) {
        if (pausedRef.current && !scrollSettledRef.current) {
          const settle = 1 - Math.exp(-8 * delta)
          modelGroup.rotation.x *= 1 - settle
          modelGroup.rotation.y *= 1 - settle
          modelGroup.rotation.z *= 1 - settle
          modelGroup.position.y *= 1 - settle

          const settled =
            Math.abs(modelGroup.rotation.x) < 0.001 &&
            Math.abs(modelGroup.rotation.y) < 0.001 &&
            Math.abs(modelGroup.rotation.z) < 0.001 &&
            Math.abs(modelGroup.position.y) < 0.001

          if (settled) {
            modelGroup.rotation.set(0, 0, 0)
            modelGroup.position.y = 0
            scrollSettledRef.current = true
          }
        }

        if (pausedRef.current && scrollSettledRef.current) {
          renderScrollTurn()
          previousFrameTimeRef.current = null
          return
        } else if (!pausedRef.current) {
          elapsedRef.current += delta
          const elapsed = elapsedRef.current
          const resumeBlend = Math.min(1, resumeBlendRef.current + delta * 3.5)
          resumeBlendRef.current = resumeBlend
          modelGroup.rotation.y = Math.sin(elapsed * 0.45) * 0.22 * resumeBlend
          modelGroup.rotation.x = Math.sin(elapsed * 0.35) * 0.045 * resumeBlend
          modelGroup.position.y = Math.sin(elapsed * 0.7) * 0.035 * resumeBlend

          const segmentDuration = 2.8
          const segmentPosition = elapsed / segmentDuration
          const segmentIndex = Math.floor(segmentPosition)
          const segmentProgress = segmentPosition - segmentIndex
          const startAngle =
            segmentIndex === 0 ? 0 : segmentIndex % 2 === 1 ? 5 : -5
          const endAngle = segmentIndex === 0 ? 5 : segmentIndex % 2 === 1 ? -5 : 5
          const easedSegmentProgress = segmentProgress * segmentProgress * (3 - 2 * segmentProgress)
          const angle = startAngle + (endAngle - startAngle) * easedSegmentProgress
          modelGroup.rotation.z = THREE.MathUtils.degToRad(angle) * resumeBlend
        }
      } else if (pausedRef.current) {
        renderer.render(scene, camera)
        previousFrameTimeRef.current = null
        return
      }

      renderer.render(scene, camera)
      if (pausedRef.current && modelGroup) {
        const isSettled =
          modelGroup.rotation.x === 0 &&
          modelGroup.rotation.y === 0 &&
          modelGroup.rotation.z === 0 &&
          modelGroup.position.y === 0
        if (isSettled) {
          previousFrameTimeRef.current = null
          return
        }
      }
      frameRef.current = window.requestAnimationFrame(render)
    }
    const startAnimation = () => {
      if (disposed || reduceMotion || frameRef.current) return
      frameRef.current = window.requestAnimationFrame(render)
    }
    startAnimationRef.current = startAnimation
    elapsedRef.current = 0
    previousFrameTimeRef.current = null
    renderer.render(scene, camera)
    startAnimation()

    return () => {
      disposed = true
      window.cancelAnimationFrame(frameRef.current)
      frameRef.current = 0
      previousFrameTimeRef.current = null
      startAnimationRef.current = undefined
      if (scrollTurn.render === renderScrollTurn) {
        scrollTurn.render = undefined
      }
      resizeObserver.disconnect()
      if (modelGroup) disposeObject(modelGroup)
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [scrollTurnRef])

  return (
    <div ref={containerRef} className="three-logo-model" role="img" aria-label="SceneSpect 3D 로고">
      <div className={`three-logo-model__fallback${modelReady ? ' is-hidden' : ''}`}>
        <BrandLogo variant="symbol" width={248} decorative />
      </div>
    </div>
  )
}

function disposeObject(object: THREE.Object3D) {
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return
    child.geometry.dispose()

    const materials = Array.isArray(child.material) ? child.material : [child.material]
    materials.forEach((material) => {
      Object.values(material).forEach((value) => {
        if (value instanceof THREE.Texture) value.dispose()
      })
      material.dispose()
    })
  })
}

export default ThreeLogoModel
