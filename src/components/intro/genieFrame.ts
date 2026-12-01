import { createFrameSequence } from './frameSequence'

function smoothstep(start: number, end: number, value: number) {
  const progress = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return progress * progress * (3 - 2 * progress)
}

export function createGenieFrame(
  element: HTMLDivElement,
  layer: HTMLDivElement,
  path: { x: number; rotation: number; frames: string },
) {
  const motion = { progress: 0 }
  const canvas = element.querySelector('canvas')
  const sequence = canvas ? createFrameSequence(canvas, path.frames, () => render()) : undefined
  let width = 0
  let height = 0
  let travel = 0
  let endX = 0

  const render = () => {
    if (height === 0) return

    const { progress } = motion
    const lift = smoothstep(0.1, 0.55, progress)
    const glide = smoothstep(0.36, 1, progress)
    const rise = 0.2 * progress + 0.48 * lift + 0.32 * glide
    const open = smoothstep(0.11, 0.37, progress)
    const stretch = smoothstep(0.28, 0.4, progress) - smoothstep(0.4, 0.55, progress)
    const release = smoothstep(0.24, 0.63, progress)
    const spread = smoothstep(0.22, 0.94, progress)
    const top = -travel * rise
    const stretchedHeight = -top * (1 - release) + height * release
    const center = width / 2
    const cardWidth = center
    const bend = cardWidth * path.x * open
    const x = bend + (endX - bend) * spread
    const tailCenter = center - x * (1 - release)
    const headWidth = cardWidth * (0.07 + 0.93 * open + 0.1 * stretch)
    const tailWidth = cardWidth * (0.025 + 0.975 * release ** 2)
    const headLeft = center - headWidth / 2
    const headRight = center + headWidth / 2
    const tailLeft = tailCenter - tailWidth / 2
    const tailRight = tailCenter + tailWidth / 2
    const headRadius = Math.min(8, headWidth / 4)
    const tailRadius = Math.min(8, tailWidth / 4)
    const rotation = path.rotation * smoothstep(0.58, 0.95, progress)

    // The bottom of the frame stays near the outlet as the leading edge opens.
    element.style.clipPath = `path('M ${headLeft + headRadius} 0 H ${headRight - headRadius}
      Q ${headRight} 0 ${headRight} ${headRadius}
      C ${headRight} ${height * 0.38} ${tailRight} ${height * 0.62} ${tailRight} ${height - tailRadius}
      Q ${tailRight} ${height} ${tailRight - tailRadius} ${height} H ${tailLeft + tailRadius}
      Q ${tailLeft} ${height} ${tailLeft} ${height - tailRadius}
      C ${tailLeft} ${height * 0.62} ${headLeft} ${height * 0.38} ${headLeft} ${headRadius}
      Q ${headLeft} 0 ${headLeft + headRadius} 0 Z')`.replace(/\s+/g, ' ')
    element.style.transform = `translate3d(${x}px, ${top}px, 0) rotate(${rotation}deg) scaleY(${stretchedHeight / height})`

    if (progress > 0 && progress < 1) {
      sequence?.draw(progress, width, height, { left: headLeft, right: headRight }, { left: tailLeft, right: tailRight })
    }
  }

  const refresh = () => {
    width = element.offsetWidth
    height = element.offsetHeight
    travel = layer.clientHeight + height * 0.7
    endX = layer.clientWidth * path.x
    render()
  }

  refresh()
  return { element, motion, render, refresh, preload: sequence?.preload, dispose: sequence?.dispose }
}

export function getFullscreenGenieShape(
  width: number,
  height: number,
  progress: number,
  origin = { x: width / 2, y: height },
) {
  const rise = 0.1 * progress + 0.62 * smoothstep(0.1, 0.7, progress) + 0.28 * smoothstep(0.5, 1, progress)
  const headProgress = smoothstep(0.1, 0.67, progress)
  const tailProgress = smoothstep(0.35, 1, progress)
  const top = origin.y * (1 - rise)
  const bottom = origin.y + (height - origin.y) * tailProgress
  const head = width * (0.025 + 0.975 * headProgress)
  const tail = width * (0.015 + 0.985 * tailProgress)
  const centerShift = width / 2 - origin.x
  const headLeft = origin.x + centerShift * headProgress - head / 2
  const tailLeft = origin.x + centerShift * tailProgress - tail / 2
  const headRight = headLeft + head
  const tailRight = tailLeft + tail
  const curve = (bottom - top) / 3
  const clipPath = progress === 1 ? 'none' : `path('M ${headLeft} ${top} H ${headRight}
    C ${headRight} ${top + curve} ${tailRight} ${bottom - curve} ${tailRight} ${bottom}
    H ${tailLeft} C ${tailLeft} ${bottom - curve} ${headLeft} ${top + curve} ${headLeft} ${top} Z')`.replace(/\s+/g, ' ')

  return { top, rise, headScale: head / width, clipPath }
}

export function createFullscreenGenieFrame(
  element: HTMLDivElement,
  framesPerSecond: number,
  onLeadingEdge: (top: number) => void,
) {
  const video = element.querySelector('video')
  const motion = { progress: 0, videoProgress: 0 }
  let width = 0
  let height = 0
  let requestedFrame = 0

  const seekVideo = () => {
    if (!video || video.readyState < video.HAVE_METADATA || video.seeking || !Number.isFinite(video.duration)) return

    const frameCount = Math.max(1, Math.round(video.duration * framesPerSecond))
    const frame = Math.min(frameCount - 1, Math.floor(motion.videoProgress * frameCount))
    if (frame === requestedFrame) return

    requestedFrame = frame
    video.currentTime = frame === 0 ? 0 : (frame + 0.5) / framesPerSecond
  }

  video?.addEventListener('loadedmetadata', seekVideo)
  video?.addEventListener('seeked', seekVideo)

  const render = () => {
    const { progress } = motion
    const { top, rise, headScale, clipPath } = getFullscreenGenieShape(width, height, progress)
    onLeadingEdge(top)

    if (progress === 1) {
      element.style.clipPath = 'none'
      video?.style.removeProperty('transform')
      return
    }

    if (progress === 0 || !width || !height) {
      element.style.removeProperty('clip-path')
      video?.style.removeProperty('transform')
      return
    }

    element.style.clipPath = clipPath
    if (video) video.style.transform = `translateY(${top}px) scale(${headScale}, ${rise})`
  }

  const refresh = () => {
    const bounds = element.getBoundingClientRect()
    width = bounds.width
    height = bounds.height
    render()
  }

  refresh()

  const preload = () => {
    if (!video) return
    video.preload = 'auto'
    video.load()
  }

  const dispose = () => {
    element.style.removeProperty('clip-path')
    if (!video) return
    video.removeEventListener('loadedmetadata', seekVideo)
    video.removeEventListener('seeked', seekVideo)
    video.style.removeProperty('transform')
    if (video.currentTime > 0) video.currentTime = 0
  }

  return { motion, render, refresh, preload, seekVideo, dispose }
}
