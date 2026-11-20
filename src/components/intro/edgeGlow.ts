import { createWebglEdgeGlow } from './webglEdgeGlow'

const SPECTRUM = [
  [255, 50, 58], // Scarlet
  [255, 81, 35], // Orange
  [255, 153, 39], // Amber
  [240, 252, 58], // Yellow
  [126, 255, 86], // Lime
  [55, 248, 157], // Mint
  [50, 227, 255], // Cyan
  [105, 148, 255], // Periwinkle
  [199, 72, 248], // Violet
  [255, 55, 162], // Magenta
] as const

const TAU = Math.PI * 2
const FLOW_PERIOD = 1.9
const SPECTRUM_STEPS = 96
const GLEAM_PERIOD = 3.6
const GLOW_WIDTH_SCALE = 1.25
export const EDGE_CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]] as const

export type EdgeLighting = {
  opacity: number
  corners: { color: [number, number, number]; highlight: number }[]
}

function paintRimMask(context: CanvasRenderingContext2D, width: number, height: number, edgeWidth: number) {
  const image = context.createImageData(width, height)
  const maxInset = Math.min(width, height) * 0.31 * GLOW_WIDTH_SCALE
  const cornerRadius = edgeWidth * 1.16
  const innerHalfWidth = width / 2 - edgeWidth - cornerRadius
  const innerHalfHeight = height / 2 - edgeWidth - cornerRadius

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
      const core = 0.70 * Math.exp(-depth * 4.8)
      const bloom = 0.26 * Math.exp(-depth * 2.6)
      const spill = 0.08 * Math.exp(-depth * 0.96)
      const alpha = Math.min(1, core + bloom + spill)
      const fade = Math.min(1, (maxInset - edgeDistance) / (maxInset * 0.57))
      image.data[(y * width + x) * 4 + 3] = 255 * alpha * fade * fade * (3 - 2 * fade)
    }
  }
  context.putImageData(image, 0, 0)
}

function writeSpectrumColor(colors: Float32Array, offset: number, position: number) {
  const colorPosition = (position - Math.floor(position)) * SPECTRUM.length
  const index = Math.floor(colorPosition)
  const start = SPECTRUM[index % SPECTRUM.length]
  const end = SPECTRUM[(index + 1) % SPECTRUM.length]
  const fraction = colorPosition - index
  const weight = fraction * fraction * (3 - 2 * fraction)
  for (let channel = 0; channel < 3; channel++) {
    colors[offset + channel] = start[channel] + (end[channel] - start[channel]) * weight
  }
}

function sampleGleam(position: number, center: number) {
  const distance = Math.abs(position - center)
  const wrappedDistance = Math.min(distance, 1 - distance)
  return Math.exp(-((wrappedDistance / 0.052) ** 2))
}

function drawSpectrum(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  colors: Float32Array,
  elapsed: number,
  gleamCenter: number,
) {
  const phase = elapsed / FLOW_PERIOD % 1
  context.save()
  context.scale(width, height)
  const gradient = context.createConicGradient(-Math.PI, 0.5, 0.5)

  for (let step = 0; step <= SPECTRUM_STEPS; step++) {
    const position = step / SPECTRUM_STEPS
    // Vary the spacing between hues while the rim's opacity stays fixed.
    const flow = position - phase
    const hue = flow - 0.035 + 0.026 * Math.sin(2 * TAU * flow)
    const offset = step * 3
    writeSpectrumColor(colors, offset, hue)
    const gleam = 0.40 * sampleGleam(position, gleamCenter)
    const red = colors[offset] + (255 - colors[offset]) * gleam
    const green = colors[offset + 1] + (252 - colors[offset + 1]) * gleam
    const blue = colors[offset + 2] + (234 - colors[offset + 2]) * gleam
    gradient.addColorStop(position, `rgb(${red} ${green} ${blue})`)
  }

  context.fillStyle = gradient
  context.fillRect(0, 0, 1, 1)
  context.restore()
}

function sampleCornerLights(lighting: EdgeLighting, colors: Float32Array, gleamCenter: number) {
  const cornerInterval = SPECTRUM_STEPS / EDGE_CORNERS.length
  for (const [index, lamp] of lighting.corners.entries()) {
    const position = (index + 0.5) / EDGE_CORNERS.length
    lamp.highlight = sampleGleam(position, gleamCenter)
    const colorOffset = (index + 0.5) * cornerInterval * 3
    for (let channel = 0; channel < 3; channel++) {
      lamp.color[channel] = colors[colorOffset + channel] / 255
    }
  }
}

function drawCornerHighlights(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  lighting: EdgeLighting,
) {
  const radius = Math.min(width, height) * 0.135 * GLOW_WIDTH_SCALE
  for (const [index, [cornerX, cornerY]] of EDGE_CORNERS.entries()) {
    const intensity = 0.78 * lighting.corners[index].highlight
    if (intensity < 0.01) continue

    const x = cornerX * width
    const y = cornerY * height
    const glow = context.createRadialGradient(x, y, 0, x, y, radius)
    glow.addColorStop(0, `rgb(255 255 255 / ${intensity})`)
    glow.addColorStop(0.24, `rgb(255 255 255 / ${0.9 * intensity})`)
    glow.addColorStop(0.56, `rgb(255 255 255 / ${0.32 * intensity})`)
    glow.addColorStop(1, 'transparent')
    context.fillStyle = glow
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
}

function drawAmbientGlow(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  lighting: EdgeLighting,
) {
  context.save()
  context.scale(width, height)
  for (const [index, [x, y]] of EDGE_CORNERS.entries()) {
    const intensity = y ? 0.24 : 0.18
    const [red, green, blue] = lighting.corners[index].color
    // Warm the diffuse light so it reads as a reflection on the dark background.
    const color = `${red * 194 + 38} ${green * 177 + 26} ${blue * 176 + 32}`
    context.save()
    context.translate(x, y)
    context.scale(0.66, 0.85)
    const wash = context.createRadialGradient(0, 0, 0, 0, 0, 1)
    wash.addColorStop(0, `rgb(${color} / ${intensity})`)
    wash.addColorStop(0.35, `rgb(${color} / ${intensity * 0.63})`)
    wash.addColorStop(0.68, `rgb(${color} / ${intensity * 0.19})`)
    wash.addColorStop(1, `rgb(${color} / 0)`)
    context.fillStyle = wash
    context.fillRect(-1, -1, 2, 2)
    context.restore()
  }
  context.restore()
}

function createCanvasEdgeGlow(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')
  const mask = document.createElement('canvas')
  const maskContext = mask.getContext('2d')
  if (!context || !maskContext) return

  const colors = new Float32Array((SPECTRUM_STEPS + 1) * 3)
  const lighting: EdgeLighting = {
    opacity: 0,
    corners: EDGE_CORNERS.map(() => ({ color: [0, 0, 0], highlight: 0 })),
  }
  let maskReady = false
  let startTime: number | undefined
  let previousOpacity = 0

  const resize = () => {
    const { clientWidth, clientHeight } = canvas
    if (!clientWidth || !clientHeight) return
    const ratio = Math.min(1 / 2, 560 / Math.max(clientWidth, clientHeight))
    const width = Math.max(1, Math.round(clientWidth * ratio))
    const height = Math.max(1, Math.round(clientHeight * ratio))
    if (maskReady && width === canvas.width && height === canvas.height) return

    canvas.width = mask.width = width
    canvas.height = mask.height = height
    const edgeWidth = Math.max(1, Math.min(60 * ratio, Math.min(width, height) * 0.091) * GLOW_WIDTH_SCALE)
    paintRimMask(maskContext, width, height, edgeWidth)
    maskReady = true
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  return {
    lighting,
    render(time: number, opacity: number) {
      lighting.opacity = maskReady ? opacity : 0
      if (opacity !== previousOpacity) {
        canvas.style.opacity = String(opacity)
        previousOpacity = opacity
      }
      if (opacity <= 0) {
        startTime = undefined
        return
      }
      if (!maskReady) return

      startTime ??= time
      const elapsed = time - startTime
      const gleamCenter = (0.37 + elapsed / GLEAM_PERIOD) % 1
      const { width, height } = canvas
      drawSpectrum(context, width, height, colors, elapsed, gleamCenter)
      sampleCornerLights(lighting, colors, gleamCenter)

      context.globalCompositeOperation = 'screen'
      drawCornerHighlights(context, width, height, lighting)

      context.globalCompositeOperation = 'destination-in'
      context.drawImage(mask, 0, 0)
      context.globalCompositeOperation = 'destination-over'
      drawAmbientGlow(context, width, height, lighting)
      context.globalCompositeOperation = 'source-over'
    },
    dispose() {
      observer.disconnect()
      canvas.style.removeProperty('opacity')
    },
  }
}

export function createEdgeGlow(canvas: HTMLCanvasElement, video: HTMLVideoElement | null) {
  const shaderCanvas = document.createElement('canvas')
  shaderCanvas.className = canvas.className
  shaderCanvas.setAttribute('aria-hidden', 'true')
  canvas.after(shaderCanvas)

  const shader = createWebglEdgeGlow(shaderCanvas, video, GLOW_WIDTH_SCALE)
  if (!shader) {
    shaderCanvas.remove()
    return createCanvasEdgeGlow(canvas)
  }

  let webgl: ReturnType<typeof createWebglEdgeGlow> = shader
  let fallback: ReturnType<typeof createCanvasEdgeGlow>
  const useFallback = () => {
    shader.dispose()
    webgl = undefined
    shaderCanvas.remove()
    fallback ??= createCanvasEdgeGlow(canvas)
  }
  shaderCanvas.addEventListener('webglcontextlost', useFallback, { once: true })

  return {
    render(time: number, opacity: number, pulseProgress: number, scrollProgress: number) {
      if (webgl?.render(time, opacity, pulseProgress, scrollProgress)) {
        fallback?.render(time, 0)
        return
      }
      if (opacity > 0) fallback ??= createCanvasEdgeGlow(canvas)
      fallback?.render(time, opacity)
    },
    dispose() {
      shaderCanvas.removeEventListener('webglcontextlost', useFallback)
      webgl?.dispose()
      shaderCanvas.remove()
      fallback?.dispose()
    },
  }
}
