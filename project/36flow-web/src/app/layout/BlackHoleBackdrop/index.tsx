/**
 * BlackHoleBackdrop - Accretion Disk Shader Background Component
 * Ported directly from ok/marketing/index.html (Three.js shader converted to pure zero-dep WebGL)
 */

'use client'

import { useEffect, useRef, useState } from 'react'
import { BLACKHOLE_FS, BLACKHOLE_VS } from './shader'

export function BlackHoleBackdrop() {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDesktop, setIsDesktop] = useState(false)

  // Only activate on desktop (>= 1024px) to preserve battery and prevent GPU throttling on mobile & tablet
  useEffect(() => {
    const desktopMedia = window.matchMedia('(min-width: 1024px)')
    setIsDesktop(desktopMedia.matches)

    const handleMediaChange = (e: MediaQueryListEvent) => {
      setIsDesktop(e.matches)
    }

    desktopMedia.addEventListener('change', handleMediaChange)
    return () => desktopMedia.removeEventListener('change', handleMediaChange)
  }, [])

  useEffect(() => {
    if (!isDesktop)
      return

    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container)
      return

    const gl = (canvas.getContext('webgl', {
      alpha: false,
      depth: false,
      stencil: false,
      antialias: false,
      powerPreference: 'high-performance',
    }) || canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null

    if (!gl)
      return

    const isDesktopQuery = window.matchMedia('(min-width: 1024px)')
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    const centerDesktop: [number, number] = [0.34, 0.04]
    const centerMobile: [number, number] = [0, 0.28]
    let currentCenter: [number, number] = isDesktopQuery.matches ? centerDesktop : centerMobile

    // Compile Shaders
    const createShader = (glCtx: WebGLRenderingContext, type: number, source: string) => {
      const shader = glCtx.createShader(type)
      if (!shader)
        return null
      glCtx.shaderSource(shader, source)
      glCtx.compileShader(shader)
      if (!glCtx.getShaderParameter(shader, glCtx.COMPILE_STATUS)) {
        console.error('[BlackHoleBackdrop] Shader compile error:', glCtx.getShaderInfoLog(shader))
        glCtx.deleteShader(shader)
        return null
      }
      return shader
    }

    const vertShader = createShader(gl, gl.VERTEX_SHADER, BLACKHOLE_VS)
    const fragShader = createShader(gl, gl.FRAGMENT_SHADER, BLACKHOLE_FS)
    if (!vertShader || !fragShader)
      return

    const program = gl.createProgram()
    if (!program)
      return
    gl.attachShader(program, vertShader)
    gl.attachShader(program, fragShader)
    gl.linkProgram(program)

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('[BlackHoleBackdrop] Program link error:', gl.getProgramInfoLog(program))
      return
    }

    gl.useProgram(program)

    // Fullscreen quad buffer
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

    // Uniform locations
    const uTime = gl.getUniformLocation(program, 'uTime')
    const uResolution = gl.getUniformLocation(program, 'uResolution')
    const uMouse = gl.getUniformLocation(program, 'uMouse')
    const uCenter = gl.getUniformLocation(program, 'uCenter')
    const uSeed = gl.getUniformLocation(program, 'uSeed')
    const uTintA = gl.getUniformLocation(program, 'uTintA')
    const uTintB = gl.getUniformLocation(program, 'uTintB')
    const uTintC = gl.getUniformLocation(program, 'uTintC')
    const uInnerWhite = gl.getUniformLocation(program, 'uInnerWhite')

    // Radiant Jade & Cyan tints + expanded inner white/cyan core
    gl.uniform1f(uSeed, Math.random() * 100.0)
    gl.uniform3f(uTintA, 0.15, 0.94, 0.95) // Radiant Cyan-Turquoise (Xanh dương ngọc cyan tươi sáng)
    gl.uniform3f(uTintB, 0.24, 0.95, 0.65) // Fresh Spring Jade Green (Xanh ngọc lục bảo tươi)
    gl.uniform3f(uTintC, 0.10, 0.60, 0.80) // Deep Aquamarine Jade (Xanh lam ngọc sâu thẳm)
    gl.uniform1f(uInnerWhite, 0.68) // Tăng độ rộng và độ rực của vùng sáng trắng pha cyan từ trong ra
    gl.uniform2f(uCenter, currentCenter[0], currentCenter[1])

    let accumulatedTime = 0
    let lastTime = performance.now()
    let animFrameId: number | null = null
    let isRunning = false
    let isVisible = true
    const curMouse = { x: 0, y: 0 }
    const targetMouse = { x: 0, y: 0 }

    const renderScene = () => {
      if (!gl)
        return
      const timeVal = prefersReducedMotion.matches ? 8.0 : accumulatedTime
      gl.uniform1f(uTime, timeVal)
      gl.uniform2f(uMouse, curMouse.x, curMouse.y)
      gl.uniform2f(uCenter, currentCenter[0], currentCenter[1])
      gl.drawArrays(gl.TRIANGLES, 0, 6)
    }

    const tick = (now: number) => {
      if (!isRunning)
        return
      animFrameId = requestAnimationFrame(tick)
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now
      accumulatedTime += dt
      if (accumulatedTime > 6283.1853) {
        accumulatedTime -= 6283.1853
      }

      // Smooth cursor interpolation
      curMouse.x += (targetMouse.x - curMouse.x) * 0.045
      curMouse.y += (targetMouse.y - curMouse.y) * 0.045

      renderScene()
    }

    const startAnimation = () => {
      if (!isRunning && isVisible && !document.hidden && !prefersReducedMotion.matches) {
        isRunning = true
        lastTime = performance.now()
        animFrameId = requestAnimationFrame(tick)
      }
    }

    const stopAnimation = () => {
      if (isRunning) {
        isRunning = false
        if (animFrameId)
          cancelAnimationFrame(animFrameId)
      }
    }

    const onResize = () => {
      if (!canvas || !gl || !container)
        return
      const width = container.clientWidth || window.innerWidth
      const height = container.clientHeight || window.innerHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const w = Math.round(width * dpr)
      const h = Math.round(height * dpr)
      canvas.width = w
      canvas.height = h
      gl.viewport(0, 0, w, h)
      gl.uniform2f(uResolution, w, h)
      renderScene()
    }

    const updateCenter = () => {
      currentCenter = isDesktopQuery.matches ? centerDesktop : centerMobile
      if (gl) {
        gl.uniform2f(uCenter, currentCenter[0], currentCenter[1])
        renderScene()
      }
    }

    const handlePointerMove = (e: PointerEvent) => {
      targetMouse.x = (e.clientX / window.innerWidth) * 2 - 1
      targetMouse.y = -((e.clientY / window.innerHeight) * 2 - 1)
    }

    const handleVisibilityChange = () => {
      if (document.hidden)
        stopAnimation()
      else startAnimation()
    }

    const handleMotionChange = () => {
      if (prefersReducedMotion.matches) {
        stopAnimation()
        renderScene()
      }
      else {
        startAnimation()
      }
    }

    window.addEventListener('resize', onResize)
    isDesktopQuery.addEventListener('change', updateCenter)
    prefersReducedMotion.addEventListener('change', handleMotionChange)
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    document.addEventListener('visibilitychange', handleVisibilityChange)

    const observer = new IntersectionObserver((entries) => {
      isVisible = entries[0].isIntersecting
      if (isVisible)
        startAnimation()
      else stopAnimation()
    })
    observer.observe(container)

    // Initial setup matching ok/marketing/index.html
    onResize()
    updateCenter()
    startAnimation()

    // Smooth fade in
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (canvas) {
          canvas.style.opacity = '1'
        }
      })
    })

    return () => {
      stopAnimation()
      window.removeEventListener('resize', onResize)
      isDesktopQuery.removeEventListener('change', updateCenter)
      prefersReducedMotion.removeEventListener('change', handleMotionChange)
      window.removeEventListener('pointermove', handlePointerMove)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      observer.disconnect()

      if (posBuffer)
        gl.deleteBuffer(posBuffer)
      if (vertShader)
        gl.deleteShader(vertShader)
      if (fragShader)
        gl.deleteShader(fragShader)
      if (program)
        gl.deleteProgram(program)
    }
  }, [isDesktop])

  if (!isDesktop)
    return null

  return (
    <div
      ref={containerRef}
      id="blackhole-canvas-container"
      className="pointer-events-none fixed inset-0 z-0 select-none hidden lg:block bg-black overflow-hidden"
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full opacity-0 transition-opacity duration-1000"
      />
    </div>
  )
}

export default BlackHoleBackdrop
