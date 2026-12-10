import React, { useEffect, useRef } from 'react'

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  color: string
  isHeart: boolean
}

const COLORS = ['#f9a8d4', '#f472b6', '#fde68a', '#d8b4fe', '#ffffff']

export const StardustCursorOverlay: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const sparks: Spark[] = []
    let width = window.innerWidth
    let height = window.innerHeight

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    let lastMove = 0
    const spawnTrail = (x: number, y: number, count: number, burst = false) => {
      for (let i = 0; i < count; i++) {
        if (sparks.length > 140) sparks.shift()
        const angle = Math.random() * Math.PI * 2
        const speed = burst
          ? 0.9 + Math.random() * 2.6
          : 0.25 + Math.random() * 0.75
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (burst ? 0.4 : 0.2),
          size: burst ? 2.4 + Math.random() * 2.6 : 1.4 + Math.random() * 2.0,
          alpha: 0.95,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          isHeart: burst && i % 4 === 0,
        })
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now()
      if (now - lastMove < 24) return
      lastMove = now
      spawnTrail(e.clientX, e.clientY, 2, false)
    }

    const onPointerDown = (e: PointerEvent) => {
      spawnTrail(e.clientX, e.clientY, 12, true)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })

    let rafId = 0
    const render = () => {
      rafId = requestAnimationFrame(render)
      ctx.clearRect(0, 0, width, height)

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]
        s.x += s.vx
        s.y += s.vy
        s.vy += 0.015
        s.alpha -= 0.022

        if (s.alpha <= 0) {
          sparks.splice(i, 1)
          continue
        }

        ctx.save()
        ctx.globalAlpha = s.alpha
        ctx.fillStyle = s.color
        ctx.shadowColor = s.color
        ctx.shadowBlur = 8

        if (s.isHeart) {
          ctx.font = `${Math.round(s.size * 3.2)}px serif`
          ctx.fillText('💗', s.x - s.size, s.y + s.size)
        } else {
          ctx.beginPath()
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }
    }

    render()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-40"
    />
  )
}
