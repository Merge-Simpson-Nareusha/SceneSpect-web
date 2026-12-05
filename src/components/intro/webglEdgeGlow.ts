import blueNoiseUrl from '../../assets/intro/analysis-blue-noise.png'
import appleEfx from './oryzoAppleEfx.frag?raw'

const VERTEX_SOURCE = `#version 300 es
out vec2 v_uv;

void main() {
  v_uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(v_uv * 2.0 - 1.0, 0.0, 1.0);
}`

const CROP_SOURCE = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D videoFrame;
uniform vec2 videoCrop;
out vec4 fragmentColor;

void main() {
  fragmentColor = texture(videoFrame, 0.5 + (v_uv - 0.5) * videoCrop);
}`

// The extracted fragment stays intact on disk. Expand its includes and adapt
// the GLSL ES 1.00 declarations for our WebGL2 canvas when compiling it.
const APPLE_EFX_SOURCE = `#version 300 es
precision highp float;
out vec4 fragmentColor;
#define varying in
#define texture2D texture
#define gl_FragColor fragmentColor
${appleEfx
  .replace('#include <getBlueNoise>', `
uniform sampler2D u_blueNoiseTexture;
uniform vec2 u_blueNoiseTexelSize;
uniform vec2 u_blueNoiseCoordOffset;

vec3 getBlueNoise(vec2 coord) {
  return texture2D(u_blueNoiseTexture, coord * u_blueNoiseTexelSize + u_blueNoiseCoordOffset).rgb;
}`)
  .replace('#include <linearstep>', `
float linearstep(float edge0, float edge1, float x) {
  return clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
}`)}
`

const PALETTE = [
  [255, 156, 255],
  [255, 150, 56],
  [255, 255, 34],
  [84, 255, 255],
] as const

function srgbToLinear(channel: number) {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
}

function makePalette() {
  // AppleEfx initializes Three.js colors from sRGB and then converts them again.
  const colors = PALETTE.map((color) => color.map((channel) => srgbToLinear(srgbToLinear(channel / 255))))
  const average = colors[0].map((_, channel) => colors.reduce((sum, color) => sum + color[channel], 0) / 4)
  return new Float32Array([...colors, colors[0], average].flatMap((color) => [...color, 0]))
}

function compileShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader
  gl.deleteShader(shader)
  return null
}

function createProgram(gl: WebGL2RenderingContext, fragmentSource: string) {
  const program = gl.createProgram()
  if (!program) return null

  const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SOURCE)
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource)
  if (vertex && fragment) {
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)
  }
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program
  gl.deleteProgram(program)
  return null
}

export function createWebglEdgeGlow(canvas: HTMLCanvasElement, video: HTMLVideoElement | null, widthScale: number) {
  if (!video) return
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, alpha: false })
  if (!gl) return

  const program = createProgram(gl, APPLE_EFX_SOURCE)
  const cropProgram = createProgram(gl, CROP_SOURCE)
  const cropFramebuffer = gl.createFramebuffer()
  const textures = Array.from({ length: 4 }, () => gl.createTexture())
  const [videoTexture, croppedTexture, , noiseTexture] = textures

  const release = () => {
    gl.useProgram(null)
    textures.forEach((texture) => gl.deleteTexture(texture))
    gl.deleteFramebuffer(cropFramebuffer)
    gl.deleteProgram(cropProgram)
    gl.deleteProgram(program)
  }
  if (!program || !cropProgram || !cropFramebuffer || textures.some((texture) => !texture)) {
    release()
    return
  }

  textures.forEach((texture, unit) => {
    const filter = unit === 0 ? gl.LINEAR : gl.NEAREST
    const wrap = unit < 2 ? gl.CLAMP_TO_EDGE : gl.REPEAT
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
  })

  gl.activeTexture(gl.TEXTURE2)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 6, 1, 0, gl.RGBA, gl.FLOAT, makePalette())
  gl.activeTexture(gl.TEXTURE3)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
  const noise = new Image()
  noise.onload = () => {
    gl.activeTexture(gl.TEXTURE3)
    gl.bindTexture(gl.TEXTURE_2D, noiseTexture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, noise)
  }
  noise.src = blueNoiseUrl

  gl.bindFramebuffer(gl.FRAMEBUFFER, cropFramebuffer)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, croppedTexture, 0)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)

  gl.useProgram(cropProgram)
  gl.uniform1i(gl.getUniformLocation(cropProgram, 'videoFrame'), 0)
  const videoCrop = gl.getUniformLocation(cropProgram, 'videoCrop')
  gl.useProgram(program)
  gl.uniform1i(gl.getUniformLocation(program, 'u_texture'), 1)
  gl.uniform1i(gl.getUniformLocation(program, 'u_lmsTexture'), 2)
  gl.uniform1i(gl.getUniformLocation(program, 'u_blueNoiseTexture'), 3)
  gl.uniform2f(gl.getUniformLocation(program, 'u_blueNoiseTexelSize'), 1 / 128, 1 / 128)
  const resolution = gl.getUniformLocation(program, 'u_resolution')
  const amount = gl.getUniformLocation(program, 'u_amount')
  const coverAspect = gl.getUniformLocation(program, 'u_coverAspect')
  const padding = gl.getUniformLocation(program, 'u_padding')
  const clock = gl.getUniformLocation(program, 'u_time')
  const pulse = gl.getUniformLocation(program, 'u_pulse')
  const pulseCenter = gl.getUniformLocation(program, 'u_pulseCenter')
  const noiseOffset = gl.getUniformLocation(program, 'u_blueNoiseCoordOffset')

  let cropReady = false
  let videoTextureAllowed = true
  let uploadedTime = -1
  let visible = false
  let scrollThumbSize = 0
  const resize = () => {
    const { clientWidth, clientHeight } = canvas
    if (!clientWidth || !clientHeight) return
    scrollThumbSize = Math.min(1, (clientWidth < 768 ? 100 : 200) / clientHeight)
    const ratio = Math.min(1.5, window.devicePixelRatio, Math.sqrt(2560 * 1440 / (clientWidth * clientHeight)))
    const width = Math.ceil(clientWidth * ratio)
    const height = Math.ceil(clientHeight * ratio)
    if (cropReady && canvas.width === width && canvas.height === height) return

    canvas.width = width
    canvas.height = height
    gl.activeTexture(gl.TEXTURE1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    gl.bindFramebuffer(gl.FRAMEBUFFER, cropFramebuffer)
    cropReady = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, width, height)
    gl.useProgram(program)
    gl.uniform2f(resolution, width, height)
    const aspectScale = height / Math.hypot(width, height)
    gl.uniform2f(coverAspect, width / height * aspectScale, aspectScale)
    gl.uniform1f(padding, Math.min(50, Math.min(width, height) * 0.1) * widthScale)
    uploadedTime = -1
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  canvas.style.mixBlendMode = 'normal'

  const prepareFrame = () => {
    if (!cropReady || !videoTextureAllowed || !video.videoWidth || video.readyState < video.HAVE_CURRENT_DATA) return false
    if (video.seeking) return false
    if (uploadedTime === video.currentTime) return true

    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, videoTexture)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, video)
    } catch {
      videoTextureAllowed = false
      return false
    } finally {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    }

    const viewportAspect = canvas.width / canvas.height
    const videoAspect = video.videoWidth / video.videoHeight
    gl.bindFramebuffer(gl.FRAMEBUFFER, cropFramebuffer)
    gl.useProgram(cropProgram)
    gl.uniform2f(videoCrop, Math.min(1, viewportAspect / videoAspect), Math.min(1, videoAspect / viewportAspect))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.useProgram(program)
    uploadedTime = video.currentTime
    return true
  }

  return {
    render(time: number, opacity: number, progress: number, scroll: number) {
      const canRender = opacity > 0 && prepareFrame()
      if (canRender !== visible) {
        canvas.style.opacity = canRender ? '1' : '0'
        visible = canRender
      }
      if (!canRender) return opacity <= 0

      const scrollThumbCenter = scrollThumbSize / 2 + scroll * (1 - scrollThumbSize)
      gl.uniform1f(clock, time)
      gl.uniform1f(amount, 1 - Math.cos(opacity * Math.PI / 2))
      gl.uniform1f(pulse, progress)
      gl.uniform2f(pulseCenter, 1.001, 1 - scrollThumbCenter)
      gl.uniform2f(noiseOffset, Math.random(), Math.random())
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      return true
    },
    dispose() {
      observer.disconnect()
      noise.onload = null
      release()
    },
  }
}
