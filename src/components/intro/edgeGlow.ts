const PALETTE = [
  [232, 102, 255],
  [255, 85, 39],
  [96, 247, 255],
  [255, 239, 61],
]

const TAU = Math.PI * 2
const PERIMETER_SAMPLES = 256
const GLOW_REACH = 3.1
const MAX_WAVE_SCALE = 4.6
const FIRST_SWELL_DELAY = 6.5
const SWELL_INTERVAL = 13.5
const SWELL_DURATION = 1.7
const CORNER_GLOW_CYCLE = 3.2
export const EDGE_CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]] as const

export type EdgeLighting = {
  opacity: number
  corners: { color: [number, number, number]; highlight: number }[]
}

const PROFILE_STEPS = 512
const glowProfile = Uint8ClampedArray.from({ length: PROFILE_STEPS + 1 }, (_, index) => {
  const depth = index / PROFILE_STEPS * GLOW_REACH
  const core = Math.max(0, 1 - depth / 0.46) ** 3
  const bloom = Math.max(0, 1 - depth / 1.6) ** 2
  const spill = Math.max(0, 1 - depth / GLOW_REACH) ** 4
  return 255 * Math.min(1, 0.55 * core + 0.41 * bloom + 0.17 * spill)
})

function measureMask(context: CanvasRenderingContext2D, width: number, height: number, edgeWidth: number) {
  const image = context.createImageData(width, height)
  const offsets = new Uint32Array(width * height)
  const depths = new Float32Array(width * height)
  const sectors = new Uint8Array(width * height)
  const sectorWeights = new Float32Array(width * height)
  const bendWeights = new Float32Array(width * height)
  const edgeFalloff = new Float32Array(width * height)
  const maxInset = Math.min(width, height) * 0.27
  const cornerRadius = edgeWidth * 1.5
  const innerHalfWidth = width / 2 - edgeWidth - cornerRadius
  const innerHalfHeight = height / 2 - edgeWidth - cornerRadius
  let count = 0

  for (let y = 0; y < height; y++) {
    const py = y + 0.5 - height / 2
    const dy = Math.abs(py) - innerHalfHeight
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - width / 2
      const edgeDistance = Math.min(width / 2 - Math.abs(px), height / 2 - Math.abs(py))
      if (edgeDistance >= maxInset) continue
      const dx = Math.abs(px) - innerHalfWidth
      const distance =
        Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) +
        Math.min(Math.max(dx, dy), 0) -
        cornerRadius
      const depth = Math.max(0, 1 - distance / edgeWidth)
      if (depth >= GLOW_REACH * MAX_WAVE_SCALE) continue

      // Normalizing both axes keeps the wave continuous around each corner.
      const angle = Math.atan2(py / height, px / width)
      const sectorPosition = (angle + Math.PI) / TAU * PERIMETER_SAMPLES
      const sector = Math.floor(sectorPosition)
      sectors[count] = sector % PERIMETER_SAMPLES
      sectorWeights[count] = sectorPosition - sector
      offsets[count] = (y * width + x) * 4 + 3
      depths[count] = depth
      // Anchor the bright rim and bend the softer light just inside it.
      bendWeights[count] = Math.max(0, Math.min(1, depth * 2.5, 1.9 - depth * 0.65))
      const fade = Math.min(1, (maxInset - edgeDistance) / (maxInset * 0.57))
      edgeFalloff[count] = fade * fade * (3 - 2 * fade)
      count++
    }
  }
  return { image, offsets, depths, sectors, sectorWeights, bendWeights, edgeFalloff, count }
}

function makeColorField() {
  const field = document.createElement('canvas')
  field.width = field.height = 48
  const context = field.getContext('2d')
  if (!context) return field

  const pixels = context.createImageData(field.width, field.height)
  for (let y = 0; y < field.height; y++) {
    const v = colorWeight(y / (field.height - 1))
    for (let x = 0; x < field.width; x++) {
      const u = colorWeight(x / (field.width - 1))
      const offset = (y * field.width + x) * 4
      for (let channel = 0; channel < 3; channel++) {
        pixels.data[offset + channel] = 255 * fieldChannel(u, v, channel)
      }
      pixels.data[offset + 3] = 255
    }
  }
  context.putImageData(pixels, 0, 0)
  return field
}

function colorWeight(value: number) {
  const t = Math.max(0, Math.min(1, (value - 0.12) / 0.76))
  return t * t * (3 - 2 * t)
}

function fieldChannel(u: number, v: number, channel: number) {
  const top = PALETTE[0][channel] * (1 - u) + PALETTE[1][channel] * u
  const bottom = PALETTE[2][channel] * (1 - u) + PALETTE[3][channel] * u
  return Math.min(1, 1.18 * ((top * (1 - v) + bottom * v) / 255) ** 1.8)
}

function sampleCornerLights(
  lighting: EdgeLighting,
  width: number,
  height: number,
  diameter: number,
  angle: number,
  skewX: number,
  skewY: number,
  elapsed: number,
) {
  const phase = (elapsed / CORNER_GLOW_CYCLE % 1) * EDGE_CORNERS.length
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const scale = 1 / (diameter * (1 - skewX * skewY))

  for (const [index, [cornerX, cornerY]] of EDGE_CORNERS.entries()) {
    const lamp = lighting.corners[index]
    const distance = Math.abs(phase - index)
    const wrappedDistance = Math.min(distance, EDGE_CORNERS.length - distance)
    lamp.highlight = wrappedDistance < 1 ? Math.cos(wrappedDistance * Math.PI / 2) ** 1.8 : 0

    // Invert the same rotation and shear used to paint the border palette.
    const x = (cornerX - 0.5) * width
    const y = (cornerY - 0.5) * height
    const rotatedX = cos * x + sin * y
    const rotatedY = cos * y - sin * x
    const u = colorWeight(0.5 + (rotatedX - skewX * rotatedY) * scale)
    const v = colorWeight(0.5 + (rotatedY - skewY * rotatedX) * scale)
    for (let channel = 0; channel < 3; channel++) {
      lamp.color[channel] = fieldChannel(u, v, channel)
    }
  }
}

function drawCornerLights(context: CanvasRenderingContext2D, width: number, height: number, lighting: EdgeLighting) {
  const radius = Math.min(width, height) * 0.145

  for (const [index, [cornerX, cornerY]] of EDGE_CORNERS.entries()) {
    const intensity = lighting.corners[index].highlight
    if (intensity === 0) continue

    const x = cornerX * width
    const y = cornerY * height
    const glow = context.createRadialGradient(x, y, 0, x, y, radius)
    glow.addColorStop(0, `rgba(255, 255, 255, ${0.98 * intensity})`)
    glow.addColorStop(0.24, `rgba(255, 255, 255, ${0.84 * intensity})`)
    glow.addColorStop(0.56, `rgba(255, 255, 255, ${0.3 * intensity})`)
    glow.addColorStop(1, 'transparent')
    context.fillStyle = glow
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
}

export function createEdgeGlow(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')
  const mask = document.createElement('canvas')
  const maskContext = mask.getContext('2d')
  if (!context || !maskContext) return

  const colors = makeColorField()
  const waveScales = new Float32Array(PERIMETER_SAMPLES)
  const waveBrightness = new Float32Array(PERIMETER_SAMPLES)
  const waveBends = new Float32Array(PERIMETER_SAMPLES)
  const lighting: EdgeLighting = {
    opacity: 0,
    corners: EDGE_CORNERS.map(() => ({ color: [0, 0, 0], highlight: 0 })),
  }
  let maskGeometry: ReturnType<typeof measureMask> | undefined
  let startTime: number | undefined
  let previousOpacity = 0

  const resize = () => {
    const { clientWidth, clientHeight } = canvas
    if (!clientWidth || !clientHeight) return
    const ratio = Math.min(1 / 2, 560 / Math.max(clientWidth, clientHeight))
    const width = Math.max(1, Math.round(clientWidth * ratio))
    const height = Math.max(1, Math.round(clientHeight * ratio))
    if (maskGeometry && width === mask.width && height === mask.height) return

    canvas.width = mask.width = width
    canvas.height = mask.height = height
    const edgeWidth = Math.max(1, Math.min(43 * ratio, Math.min(width, height) * 0.07))
    maskGeometry = measureMask(maskContext, width, height, edgeWidth)
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  return {
    lighting,
    render(time: number, opacity: number) {
      lighting.opacity = maskGeometry ? opacity : 0
      if (opacity !== previousOpacity) {
        canvas.style.opacity = String(opacity)
        previousOpacity = opacity
      }
      if (opacity <= 0) {
        startTime = undefined
        return
      }
      if (!maskGeometry) return

      startTime ??= time
      const elapsed = time - startTime
      const swellTime = Math.max(0, elapsed - FIRST_SWELL_DELAY)
      const swellIndex = Math.floor(swellTime / SWELL_INTERVAL)
      const swellProgress = Math.min(1, (swellTime % SWELL_INTERVAL) / SWELL_DURATION)
      const swellEnvelope = Math.sin(Math.PI * swellProgress ** 0.72) ** 1.5
      // Start each swell on a different side and let the widest part travel along the rim.
      const swellCenter = swellIndex * 2.4 - 0.55 + swellProgress * 2.2
      for (let sector = 0; sector < PERIMETER_SAMPLES; sector++) {
        const angle = sector / PERIMETER_SAMPLES * TAU - Math.PI
        const ripple = 0.15 * Math.sin(3 * angle - 4.2 * elapsed)
        const shimmer = 0.055 * Math.sin(7 * angle + 5.5 * elapsed)
        const crest = 0.37 * Math.max(0, Math.cos(angle - 2.1 * elapsed)) ** 6
        const echo = 0.12 * Math.max(0, Math.cos(2 * angle + 3.25 * elapsed)) ** 4
        const swell = swellEnvelope * Math.max(0, Math.cos(angle - swellCenter)) ** 2
        const wake = swellEnvelope * Math.max(0, Math.cos(angle - swellCenter + 0.7)) ** 4
        const widthScale = Math.min(MAX_WAVE_SCALE, 1 + ripple + shimmer + crest + echo + 2.6 * swell + 0.45 * wake)
        waveScales[sector] = PROFILE_STEPS / (GLOW_REACH * widthScale)
        waveBrightness[sector] = 1 + 0.42 * swell + 0.13 * wake
        const bend = Math.sin(5 * angle - 2.8 * elapsed + 0.55 * Math.sin(2 * angle + elapsed))
        waveBends[sector] = (0.047 + 0.06 * swell) * bend + 0.022 * Math.sin(9 * angle + 3.7 * elapsed)
      }

      const { image, offsets, depths, sectors, sectorWeights, bendWeights, edgeFalloff, count } = maskGeometry
      for (let index = 0; index < count; index++) {
        const sector = sectors[index]
        const nextSector = (sector + 1) % PERIMETER_SAMPLES
        const weight = sectorWeights[index]
        const bend = waveBends[sector] + (waveBends[nextSector] - waveBends[sector]) * weight
        const scale = waveScales[sector] + (waveScales[nextSector] - waveScales[sector]) * weight
        const brightness = waveBrightness[sector] + (waveBrightness[nextSector] - waveBrightness[sector]) * weight
        const bentDepth = Math.max(0, depths[index] + bend * bendWeights[index])
        const profileIndex = Math.min(PROFILE_STEPS, Math.floor(bentDepth * scale))
        image.data[offsets[index]] = glowProfile[profileIndex] * brightness * edgeFalloff[index]
      }
      maskContext.putImageData(image, 0, 0)

      const { width, height } = canvas
      const diameter = Math.hypot(width, height) * 1.02 + 2
      const angle = (-elapsed * TAU) / 1.35
      const skewX = Math.sin(elapsed * 2.1) * 0.009
      const skewY = Math.sin(elapsed * 2.7 + 0.8) * 0.007
      sampleCornerLights(lighting, width, height, diameter, angle, skewX, skewY, elapsed)

      context.clearRect(0, 0, width, height)
      context.save()
      context.translate(width / 2, height / 2)
      context.rotate(angle)
      context.transform(1, skewY, skewX, 1, 0, 0)
      context.drawImage(colors, -diameter / 2, -diameter / 2, diameter, diameter)
      context.restore()

      context.globalCompositeOperation = 'screen'
      drawCornerLights(context, width, height, lighting)

      const pulse = elapsed / 1.8
      if (pulse < 1) {
        const x = width * (1.13 - 1.58 * pulse)
        const y = height * (0.35 + 0.27 * pulse)
        const light = context.createRadialGradient(x, y, 0, x, y, width * 0.63)
        light.addColorStop(0, `rgba(255, 246, 228, ${Math.sin(pulse * Math.PI) * 0.62})`)
        light.addColorStop(1, 'transparent')
        context.fillStyle = light
        context.fillRect(0, 0, width, height)
      }

      context.globalCompositeOperation = 'destination-in'
      context.drawImage(mask, 0, 0)
      context.globalCompositeOperation = 'source-over'
    },
    dispose() {
      observer.disconnect()
      canvas.style.removeProperty('opacity')
    },
  }
}
