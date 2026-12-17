import { scrollSiteTo } from '../layout/siteScroll'

const DESCENT_PIXELS_PER_SECOND = 210
const RETURN_DURATION_MS = 1400
const TOP_PAUSE_MS = 1500
const MAX_FRAME_MS = 50

export function installIntroPresentationCommands() {
  const previousCommands = {
    presspect: Object.getOwnPropertyDescriptor(window, 'presspect'),
    end: Object.getOwnPropertyDescriptor(window, 'end'),
  }
  let frame: number | undefined
  let previousTime: number | undefined
  let position = 0
  let returnSpeed = 0
  let resumeAt = 0

  const update = (time: number) => {
    frame = window.requestAnimationFrame(update)
    const elapsed = Math.min(time - Math.max(previousTime ?? time, resumeAt), MAX_FRAME_MS)
    previousTime = time
    if (time < resumeAt) return

    const page = document.scrollingElement ?? document.documentElement
    const bottom = Math.max(0, page.scrollHeight - page.clientHeight)

    if (returnSpeed > 0) {
      position = Math.max(0, Math.min(position, bottom) - returnSpeed * elapsed)
      if (position === 0) {
        returnSpeed = 0
        resumeAt = time + TOP_PAUSE_MS
      }
    } else {
      position = Math.min(bottom, position + (DESCENT_PIXELS_PER_SECOND * elapsed) / 1000)
      if (position === bottom) returnSpeed = bottom / RETURN_DURATION_MS
    }

    scrollSiteTo(position)
  }

  const start = () => {
    if (frame !== undefined) return
    position = window.scrollY
    returnSpeed = 0
    resumeAt = 0
    previousTime = undefined
    frame = window.requestAnimationFrame(update)
  }

  const stop = () => {
    if (frame === undefined) return
    window.cancelAnimationFrame(frame)
    frame = undefined
  }

  // Getters let the console commands run as bare names, without parentheses.
  const commands = { presspect: start, end: stop }
  for (const name of ['presspect', 'end'] as const) {
    Object.defineProperty(window, name, { configurable: true, get: commands[name] })
  }

  return () => {
    stop()
    for (const name of ['presspect', 'end'] as const) {
      if (Object.getOwnPropertyDescriptor(window, name)?.get !== commands[name]) continue
      const previous = previousCommands[name]
      if (previous) Object.defineProperty(window, name, previous)
      else Reflect.deleteProperty(window, name)
    }
  }
}
