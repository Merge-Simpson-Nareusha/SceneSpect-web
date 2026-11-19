const SPECTRUM = [
  [97, 250, 183], // Mint
  [83, 241, 255], // Cyan
  [124, 145, 255], // Periwinkle
  [230, 61, 255], // Violet
  [255, 40, 142], // Magenta
  [255, 62, 39], // Coral
  [255, 165, 47], // Amber
  [246, 246, 64], // Yellow
  [165, 255, 110], // Lime
] as const

const TAU = Math.PI * 2
const FLOW_PERIOD = 2.4
const SPECTRUM_STEPS = 64
const GLOW_REACH = 3.1
const CORNER_GLOW_CYCLE = 3.2
export const EDGE_CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]] as const

export type EdgeLighting = {
  opacity: number
  corners: { color: [number, number, number]; highlight: number }[]
}

function paintRimMask(context: CanvasRenderingContext2D, width: number, height: number, edgeWidth: number) {
  const image = context.createImageData(width, height)
  const maxInset = Math.min(width, height) * 0.27
  const cornerRadius = edgeWidth * 1.5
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
      const depth = Math.max(0, 1 - distance / edgeWidth) / 1.14
      if (depth >= GLOW_REACH) continue

      const core = Math.max(0, 1 - depth / 0.46) ** 3
      const bloom = Math.max(0, 1 - depth / 1.9) ** 2.4
      const spill = (1 - depth / GLOW_REACH) ** 3
      const alpha = Math.min(1, 0.49 * core + 0.39 * bloom + 0.18 * spill)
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

function drawSpectrum(context: CanvasRenderingContext2D, width: number, height: number, colors: Float32Array, elapsed: number) {
  const phase = (elapsed / FLOW_PERIOD % 1) * TAU
  context.save()
  context.scale(width, height)
  const gradient = context.createConicGradient(-Math.PI, 0.5, 0.5)

  for (let step = 0; step <= SPECTRUM_STEPS; step++) {
    const position = step / SPECTRUM_STEPS
    const angle = position * TAU
    const flowAngle = angle + phase
    // Vary the spacing between hues while the rim's opacity stays fixed.
    const hue = flowAngle / TAU + 0.025 * Math.sin(2 * flowAngle) + 0.009 * Math.sin(3 * angle - phase)
    const offset = step * 3
    writeSpectrumColor(colors, offset, hue)
    gradient.addColorStop(position, `rgb(${colors[offset]} ${colors[offset + 1]} ${colors[offset + 2]})`)
  }

  context.fillStyle = gradient
  context.fillRect(0, 0, 1, 1)
  context.restore()
}

function sampleCornerLights(lighting: EdgeLighting, colors: Float32Array, elapsed: number) {
  const highlightPhase = (elapsed / CORNER_GLOW_CYCLE % 1) * EDGE_CORNERS.length
  const cornerInterval = SPECTRUM_STEPS / EDGE_CORNERS.length
  for (const [index, lamp] of lighting.corners.entries()) {
    const distance = Math.abs(highlightPhase - index)
    const wrappedDistance = Math.min(distance, EDGE_CORNERS.length - distance)
    lamp.highlight = wrappedDistance < 1 ? Math.cos(wrappedDistance * Math.PI / 2) ** 1.8 : 0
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
  const radius = Math.min(width, height) * 0.145
  for (const [index, [cornerX, cornerY]] of EDGE_CORNERS.entries()) {
    const intensity = lighting.corners[index].highlight
    if (intensity === 0) continue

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
    const intensity = y ? 0.27 : 0.19
    const [red, green, blue] = lighting.corners[index].color
    // Warm the diffuse light so it reads as a reflection on the dark background.
    const color = `${red * 178 + 54} ${green * 162 + 30} ${blue * 164 + 23}`
    context.save()
    context.translate(x, y)
    context.scale(0.71, 0.91)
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

export function createEdgeGlow(canvas: HTMLCanvasElement) {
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
    const edgeWidth = Math.max(1, Math.min(43 * ratio, Math.min(width, height) * 0.07))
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
      const { width, height } = canvas
      drawSpectrum(context, width, height, colors, elapsed)
      sampleCornerLights(lighting, colors, elapsed)

      context.globalCompositeOperation = 'screen'
      drawCornerHighlights(context, width, height, lighting)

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
