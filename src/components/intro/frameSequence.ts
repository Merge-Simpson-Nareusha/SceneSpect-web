const COLUMNS = 6
const ROWS = 4
const FRAME_COUNT = COLUMNS * ROWS

type FrameEdge = { left: number; right: number }

export function createFrameSequence(canvas: HTMLCanvasElement, source: string, render: () => void) {
  const context = canvas.getContext('2d')
  const image = new Image()
  let frameWidth = 0
  let frameHeight = 0
  let lastRectangularFrame = -1
  let disposed = false

  const preload = () => {
    image.src = source
    void image.decode().then(() => {
      if (disposed) return

      frameWidth = image.naturalWidth / COLUMNS
      frameHeight = image.naturalHeight / ROWS
      canvas.width = frameWidth * 2
      canvas.height = frameHeight
      render()
    }).catch(() => {
      // The card's placeholder remains visible if the frame sheet cannot load.
    })
  }

  const draw = (progress: number, width: number, height: number, head: FrameEdge, tail: FrameEdge) => {
    if (!context || !frameWidth || !frameHeight) return

    // Finish the clip before the card fades out so its last frames are visible.
    const frame = Math.min(FRAME_COUNT - 1, Math.floor(progress / 0.86 * FRAME_COUNT))
    const rectangular = head.left === tail.left && head.right === tail.right
    if (rectangular && frame === lastRectangularFrame) return
    lastRectangularFrame = rectangular ? frame : -1

    const sourceX = (frame % COLUMNS) * frameWidth
    const sourceY = Math.floor(frame / COLUMNS) * frameHeight
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
    context.clearRect(0, 0, width, height)

    if (rectangular) {
      context.drawImage(image, sourceX, sourceY, frameWidth, frameHeight, head.left, 0, head.right - head.left, height)
      return
    }

    const displacement = Math.max(Math.abs(head.left - tail.left), Math.abs(head.right - tail.right))
    const bands = displacement >= 96 ? 96 : 48
    const sourceBand = frameHeight / bands
    const targetBand = height / bands
    // Overdraw the curved edges slightly so the outer clip stays smooth.
    const bleed = 1 + displacement * 0.04
    for (let index = 0; index < bands; index += 1) {
      const position = (index + 0.5) / bands
      const curve = position * position * (3 - 2 * position)
      const left = head.left + (tail.left - head.left) * curve - bleed
      const right = head.right + (tail.right - head.right) * curve + bleed
      context.drawImage(
        image,
        sourceX, sourceY + index * sourceBand, frameWidth, sourceBand,
        left, index * targetBand, right - left, targetBand,
      )
    }
  }

  const dispose = () => {
    disposed = true
    canvas.width = 0
    canvas.height = 0
  }

  return { preload, draw, dispose }
}
