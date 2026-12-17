/**
 * MeshBackdrop - Ultra-Cinematic WebGL MeshBackdrop Background Component
 * WebGL2 GLSL fluid shader canvas matching ok/index.html exactly (z-index: 0)
 */

'use client'

import { useEffect, useRef } from 'react'
import {
  DEFAULT_MESH_COLORS,
  FS_SOURCE,
  hexToRgba,
  VS_SOURCE,
} from './shader'

export function MeshBackdropBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    // Do not run heavy WebGL shader loop on mobile devices (< 768px)
    const mediaQuery = window.matchMedia('(max-width: 767px)')
    if (mediaQuery.matches) return

    const gl = canvas.getContext('webgl2')
    if (!gl) return

    let animationFrameId: number

    // Shader & Program Initialization
    const createShader = (glCtx: WebGL2RenderingContext, type: number, source: string) => {
      const shader = glCtx.createShader(type)
      if (!shader) return null
      glCtx.shaderSource(shader, source)
      glCtx.compileShader(shader)
      return shader
    }

    const vertShader = createShader(gl, gl.VERTEX_SHADER, VS_SOURCE)
    const fragShader = createShader(gl, gl.FRAGMENT_SHADER, FS_SOURCE)
    if (!vertShader || !fragShader) return

    const program = gl.createProgram()
    if (!program) return
    gl.attachShader(program, vertShader)
    gl.attachShader(program, fragShader)
    gl.linkProgram(program)
    gl.useProgram(program)

    const posBuffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    )

    const aPos = gl.getAttribLocation(program, 'a_position')
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

    const uRes = gl.getUniformLocation(program, 'u_resolution')
    const uTime = gl.getUniformLocation(program, 'u_time')
    const uColors = gl.getUniformLocation(program, 'u_colors')
    const uColorsCount = gl.getUniformLocation(program, 'u_colorsCount')
    const uDistortion = gl.getUniformLocation(program, 'u_distortion')
    const uSwirl = gl.getUniformLocation(program, 'u_swirl')
    const uGrainMixer = gl.getUniformLocation(program, 'u_grainMixer')
    const uGrainOverlay = gl.getUniformLocation(program, 'u_grainOverlay')
    const uWavesLoc = gl.getUniformLocation(program, 'u_waves')
    const uWaveCountLoc = gl.getUniformLocation(program, 'u_waveCount')

    const colorData: number[] = []
    DEFAULT_MESH_COLORS.forEach(h => colorData.push(...hexToRgba(h)))
    while (colorData.length < 40) colorData.push(0, 0, 0, 0)

    gl.uniform4fv(uColors, new Float32Array(colorData))
    gl.uniform1f(uColorsCount, 5.0)
    gl.uniform1f(uDistortion, 0.95)
    gl.uniform1f(uSwirl, 0.18)
    gl.uniform1f(uGrainMixer, 0.0)
    gl.uniform1f(uGrainOverlay, 0.04)

    // RippleDistortion Waves Physics Setup
    const MAX_WAVES = 40
    const START_SCALE = 1.5
    const LIFE_CONSTANT = Math.log(500)
    const waveConfig = {
      brushSize: 160,
      spread: 5,
      fade: 3,
      spacing: 12,
      clickStrength: 2.5,
    }

    interface Wave {
      x: number
      y: number
      scale: number
      target: number
      size: number
      opacity: number
    }

    const waves: Wave[] = Array.from({ length: MAX_WAVES }, () => ({
      x: 0,
      y: 0,
      scale: START_SCALE,
      target: START_SCALE,
      size: 1,
      opacity: 0,
    }))
    let currentWaveIdx = 0

    const setNewWave = (x: number, y: number, power: number) => {
      const wave = waves[currentWaveIdx]
      currentWaveIdx = (currentWaveIdx + 1) % MAX_WAVES
      wave.x = x
      wave.y = y
      wave.scale = START_SCALE * power
      wave.target = START_SCALE * Math.max(1, waveConfig.spread) * power
      wave.size = Math.max(1, waveConfig.brushSize)
      wave.opacity = 1
    }

    let previousX = 0
    let previousY = 0

    const handlePointerMove = (e: PointerEvent) => {
      const px = e.clientX / window.innerWidth
      const py = 1.0 - (e.clientY / window.innerHeight)
      const step = 0.008
      if (Math.abs(px - previousX) > step || Math.abs(py - previousY) > step) {
        setNewWave(px, py, 1.0)
        previousX = px
        previousY = py
      }
    }

    const handlePointerDown = (e: PointerEvent) => {
      const px = e.clientX / window.innerWidth
      const py = 1.0 - (e.clientY / window.innerHeight)
      setNewWave(px, py, waveConfig.clickStrength)
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('pointerdown', handlePointerDown, { passive: true })

    const resizeCanvas = () => {
      if (!canvas || !gl) return
      // Cap DPR at 1.5 for optimal performance
      const dpr = Math.min(1.5, window.devicePixelRatio || 1)
      canvas.width = Math.round(window.innerWidth * dpr)
      canvas.height = Math.round(window.innerHeight * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
    }

    window.addEventListener('resize', resizeCanvas)
    resizeCanvas()

    const startTime = performance.now()
    let previousTime = performance.now()
    const speed = 0.18

    const renderMeshBackdrop = (now?: number) => {
      if (!gl) return
      const currentTime = now || performance.now()
      const elapsed = (currentTime - startTime) * 0.001 * speed
      const delta = Math.min(0.05, (currentTime - previousTime) / 1000)
      previousTime = currentTime

      const growth = 1.0 - Math.exp(-delta * 1.09)
      const decay = Math.exp((-delta * LIFE_CONSTANT) / Math.max(0.15, waveConfig.fade))

      const waveData: number[] = []
      for (let i = 0; i < MAX_WAVES; i++) {
        const wave = waves[i]
        if (wave.opacity > 0.002) {
          wave.opacity *= decay
          wave.scale += (wave.target - wave.scale) * growth
          waveData.push(wave.x, wave.y, wave.scale * (wave.size / 160.0), wave.opacity)
        }
        else {
          wave.opacity = 0
          waveData.push(0, 0, 0, 0)
        }
      }

      gl.uniform4fv(uWavesLoc, new Float32Array(waveData))
      gl.uniform1i(uWaveCountLoc, MAX_WAVES)

      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uTime, elapsed)

      gl.drawArrays(gl.TRIANGLES, 0, 6)
      animationFrameId = requestAnimationFrame(renderMeshBackdrop)
    }

    renderMeshBackdrop()

    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('resize', resizeCanvas)
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId)
      }
    }
  }, [])

  return (
    <div className="mesh-backdrop-container pointer-events-none fixed inset-0 z-0 select-none bg-[#060507]">
      <canvas ref={canvasRef} id="getlayers-mesh-canvas" className="block h-full w-full" />
    </div>
  )
}

export default MeshBackdropBackground
