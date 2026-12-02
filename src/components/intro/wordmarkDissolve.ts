type Point = { x: number; y: number }

const clampUnit = (value: number) => Math.min(1, Math.max(0, value))

function blendPixel(data: Uint8ClampedArray, index: number, opacity: number) {
  data[index] = data[index + 1] = data[index + 2] = 255
  data[index + 3] += (255 - data[index + 3]) * opacity
}

function paintGrain(image: ImageData, x: number, y: number, opacity: number) {
  const { width, height, data } = image
  if (x < 0 || y < 0 || x >= width - 1 || y >= height - 1) return

  const left = Math.floor(x)
  const top = Math.floor(y)
  const horizontal = x - left
  const vertical = y - top
  const index = (top * width + left) * 4
  blendPixel(data, index, opacity * (1 - horizontal) * (1 - vertical))
  blendPixel(data, index + 4, opacity * horizontal * (1 - vertical))
  blendPixel(data, index + width * 4, opacity * (1 - horizontal) * vertical)
  blendPixel(data, index + (width + 1) * 4, opacity * horizontal * vertical)
}

function rasterWordmark(text: HTMLElement, bounds: DOMRect, canvas: HTMLCanvasElement, canvasBounds: DOMRect) {
  const sample = document.createElement('canvas')
  sample.width = canvas.width
  sample.height = canvas.height
  const context = sample.getContext('2d', { willReadFrequently: true })
  if (!context) return

  const style = getComputedStyle(text)
  const lineHeight = parseFloat(style.lineHeight)
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  context.fontKerning = 'none'
  context.fillStyle = style.color
  const content = text.textContent ?? ''
  const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = context.measureText(content)
  const baseline = (lineHeight + ascent - descent) / 2
  const letterSpacing = parseFloat(style.letterSpacing) || 0
  const wordSpacing = parseFloat(style.wordSpacing) || 0
  context.scale(canvas.width / canvasBounds.width, canvas.height / canvasBounds.height)
  context.translate(bounds.left - canvasBounds.left, bounds.top - canvasBounds.top)
  context.scale(1, bounds.height / lineHeight)
  let advance = 0
  for (const character of content) {
    context.fillText(character, advance, baseline)
    advance += context.measureText(character).width + letterSpacing
    if (character === ' ') advance += wordSpacing
  }

  return context.getImageData(0, 0, sample.width, sample.height)
}

export function attachWordmarkDissolve(wordmark: HTMLDivElement) {
  const text = wordmark.querySelector('p')
  const canvas = wordmark.querySelector('canvas')
  const context = canvas?.getContext('2d')
  if (!text || !canvas || !context) return

  const allowMotion = window.matchMedia('(any-hover: hover) and (prefers-reduced-motion: no-preference)')
  let pointer: Point | null = null
  let center: Point | null = null
  let strength = 0
  let frame = 0
  let lastTime = 0
  const grains: number[] = []

  const measure = () => {
    const textBounds = text.getBoundingClientRect()
    const canvasBounds = canvas.getBoundingClientRect()
    if (!canvasBounds.width || !canvasBounds.height) return
    const pixelRatio = Math.min(window.devicePixelRatio, 1.5, 4096 / canvasBounds.width)
    canvas.width = Math.ceil(canvasBounds.width * pixelRatio)
    canvas.height = Math.ceil(canvasBounds.height * pixelRatio)
    const raster = rasterWordmark(text, textBounds, canvas, canvasBounds)
    if (!raster) return
    return {
      raster,
      image: context.createImageData(canvas.width, canvas.height),
      scaleX: canvas.width / canvasBounds.width,
      scaleY: canvas.height / canvasBounds.height,
      radius: Math.min(224, Math.max(57, textBounds.height * 0.78)),
    }
  }
  let geometry: ReturnType<typeof measure> | undefined

  const clear = () => {
    cancelAnimationFrame(frame)
    frame = 0
    lastTime = 0
    strength = 0
    pointer = center = null
    wordmark.removeAttribute('data-dissolving')
    context.clearRect(0, 0, canvas.width, canvas.height)
  }

  const render = (time: number) => {
    frame = 0
    const delta = lastTime ? Math.min(time - lastTime, 48) : 16
    lastTime = time
    strength += ((pointer ? 1 : 0) - strength) * (1 - Math.exp(-delta / 105))
    if (!pointer && strength < 0.015) {
      clear()
      return
    }
    if (strength > 0.99) strength = 1

    const bounds = wordmark.getBoundingClientRect()
    if (!geometry) {
      try {
        geometry = measure()
      } catch {
        clear()
        return
      }
    }
    if (!geometry) {
      clear()
      return
    }

    if (pointer) {
      const target = { x: pointer.x - bounds.left, y: pointer.y - bounds.top }
      center ??= target
      const follow = 1 - Math.exp(-delta / 95)
      center = {
        x: center.x + (target.x - center.x) * follow,
        y: center.y + (target.y - center.y) * follow,
      }
    }
    if (!center) return

    const { image, raster, scaleX, scaleY } = geometry
    const radius = geometry.radius * Math.sqrt(strength)
    const centerX = center.x * scaleX
    const centerY = center.y * scaleY
    const left = Math.max(0, Math.floor(centerX - radius * scaleX))
    const right = Math.min(image.width, Math.ceil(centerX + radius * scaleX))
    const top = Math.max(0, Math.floor(centerY - radius * scaleY))
    const bottom = Math.min(image.height, Math.ceil(centerY + radius * scaleY))
    const flow = Math.sin(time * 0.0028) * 0.15
    const dustWidth = Math.max(0, Math.min(radius * scaleX * 0.22, centerX, image.width - 1 - centerX))
    const dustHeight = Math.max(0, Math.min(radius * scaleY * 0.22, centerY, image.height - 1 - centerY))

    image.data.set(raster.data)
    grains.length = 0
    for (let y = top; y < bottom; y++) {
      const dy = (y - centerY) / scaleY
      for (let x = left; x < right; x++) {
        const pixel = y * image.width + x
        const index = pixel * 4 + 3
        const alpha = raster.data[index]
        if (!alpha) continue

        const dx = (x - centerX) / scaleX
        const distance = Math.sqrt(dx * dx + dy * dy) / radius
        const mixed = Math.imul(pixel ^ (pixel >>> 16), 0x45d9f3b)
        const seed = Math.imul(mixed ^ (mixed >>> 16), 0x45d9f3b)
        const threshold = (seed & 255) / 256
        const rim = clampUnit((1 - distance) / 0.22)
        const release = rim * rim * (3 - 2 * rim) * strength
        const displacement = clampUnit((release - threshold) * 2.6)
        if (displacement <= 0.002) continue

        const driftX = (((seed >>> 8) & 255) / 127.5 - 1) * (1 - Math.abs(flow))
        const driftY = (((seed >>> 16) & 255) / 127.5 - 1) * (1 - Math.abs(flow))
        const dustX = centerX + dustWidth * (driftX + driftY * flow)
        const dustY = centerY + dustHeight * (driftY - driftX * flow)
        // Keep newly detached grains near the stroke before drawing them into the center.
        const interior = clampUnit((1 - distance) / 0.46)
        const dissolve = displacement * interior * interior * (3 - 2 * interior)
        const pull = dissolve * 0.68
        const grainX = x + (dustX - x) * pull
        const grainY = y + (dustY - y) * pull
        const opacity = (alpha / 255) * (1 - dissolve * 0.96)
        image.data[index] = 0
        grains.push(grainX, grainY, opacity)
      }
    }

    // Paint after clearing the original pixels so a grain never sits over a copy of its glyph.
    for (let index = 0; index < grains.length; index += 3) {
      paintGrain(image, grains[index], grains[index + 1], grains[index + 2])
    }
    context.putImageData(image, 0, 0)
    wordmark.toggleAttribute('data-dissolving', true)
    queueFrame()
  }

  const queueFrame = () => {
    if (!frame) frame = requestAnimationFrame(render)
  }
  const onPointerMove = (event: PointerEvent) => {
    if (!allowMotion.matches || event.pointerType === 'touch') return
    pointer = { x: event.clientX, y: event.clientY }
    queueFrame()
  }
  const onPointerLeave = () => {
    pointer = null
    if (center) queueFrame()
  }
  const invalidate = () => {
    geometry = undefined
    if (pointer || center) queueFrame()
  }

  const resize = new ResizeObserver(invalidate)
  resize.observe(wordmark)
  resize.observe(canvas)
  document.fonts.addEventListener('loadingdone', invalidate)
  window.addEventListener('scroll', onPointerLeave, { passive: true })
  wordmark.addEventListener('pointermove', onPointerMove, { passive: true })
  wordmark.addEventListener('pointerleave', onPointerLeave)
  allowMotion.addEventListener('change', clear)

  return () => {
    clear()
    resize.disconnect()
    document.fonts.removeEventListener('loadingdone', invalidate)
    window.removeEventListener('scroll', onPointerLeave)
    wordmark.removeEventListener('pointermove', onPointerMove)
    wordmark.removeEventListener('pointerleave', onPointerLeave)
    allowMotion.removeEventListener('change', clear)
  }
}
