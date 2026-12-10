import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, RotateCcw, Sparkles } from 'lucide-react'
import { PhotoMemory } from '../types'
import { soundEngine } from '../utils/soundEngine'

interface PhotoAsciiRevealWidgetProps {
  photos: PhotoMemory[]
  recipient: string
  continueLabel?: string
  onContinue: () => void
}

interface PortraitParticle {
  hx: number
  hy: number
  tx: number
  ty: number
  color: string
  char: string
  delay: number
  waveAmp: number
  waveFreq: number
  phase: number
  size: number
}

interface BgDot {
  x: number
  y: number
  r: number
  phase: number
  speed: number
}

interface SparkParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  color: string
}

const ASCII_RAMP = ' .:-=+*#%@'

function heartPoint(t: number, scale: number, fillFactor: number) {
  const sx = 16 * Math.pow(Math.sin(t), 3)
  const sy = -(
    13 * Math.cos(t) -
    5 * Math.cos(2 * t) -
    2 * Math.cos(3 * t) -
    Math.cos(4 * t)
  )
  return {
    x: sx * scale * fillFactor,
    y: sy * scale * fillFactor,
  }
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.lineTo(x + w - rad, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad)
  ctx.lineTo(x + w, y + h - rad)
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h)
  ctx.lineTo(x + rad, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad)
  ctx.lineTo(x, y + rad)
  ctx.quadraticCurveTo(x, y, x + rad, y)
  ctx.closePath()
}

/**
 * Animated Heart-to-ASCII-Matrix-to-4K-HD Portrait Reveal:
 * Opens on a deep obsidian canvas with a pulsing parametric heart of particles,
 * streams them into a crisp colored ASCII portrait of the user's photo, and
 * resolves seamlessly into the uncropped, razor-sharp HiDPI 4K original image.
 */
export const PhotoAsciiRevealWidget: React.FC<PhotoAsciiRevealWidgetProps> = ({
  photos,
  recipient,
  continueLabel = 'Continue ✨',
  onContinue,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const spawnSparkRef = useRef<((x: number, y: number) => void) | null>(null)
  const matrixOnlyRef = useRef(false)

  const [photoIdx, setPhotoIdx] = useState(0)
  const [replayCount, setReplayCount] = useState(0)
  const [matrixOnly, setMatrixOnly] = useState(false)
  const [ready, setReady] = useState(false)

  const activePhoto = photos[photoIdx] || photos[0]

  useEffect(() => {
    matrixOnlyRef.current = matrixOnly
  }, [matrixOnly])

  useEffect(() => {
    if (!activePhoto) {
      onContinue()
    }
  }, [activePhoto, onContinue])

  useEffect(() => {
    if (!activePhoto?.dataUrl) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let cancelled = false
    let rafId = 0
    let cleanupResize: (() => void) | undefined
    setReady(false)

    const img = new Image()

    img.onload = () => {
      if (cancelled) return

      let viewW = window.innerWidth
      let viewH = window.innerHeight
      let dpr = Math.min(window.devicePixelRatio || 1, 3)

      const computeLayout = () => {
        viewW = window.innerWidth
        viewH = window.innerHeight
        dpr = Math.min(window.devicePixelRatio || 1, 3)

        canvas.width = Math.round(viewW * dpr)
        canvas.height = Math.round(viewH * dpr)
        canvas.style.width = `${viewW}px`
        canvas.style.height = `${viewH}px`

        const topMargin = 72
        const bottomMargin = 136
        const availW = Math.min(viewW * 0.92, 1080)
        const availH = Math.max(220, viewH - topMargin - bottomMargin)
        const scale = Math.min(
          availW / Math.max(1, img.width),
          availH / Math.max(1, img.height)
        )
        const drawW = Math.max(120, Math.round(img.width * scale))
        const drawH = Math.max(120, Math.round(img.height * scale))
        const offsetX = Math.round((viewW - drawW) / 2)
        const offsetY = Math.round(topMargin + (availH - drawH) / 2)
        return { drawW, drawH, offsetX, offsetY }
      }

      let layout = computeLayout()

      // Sample pixel colors cleanly from the portrait on a dense grid (~2,400 particles)
      const buildParticles = (
        drawW: number,
        drawH: number,
        offsetX: number,
        offsetY: number
      ): PortraitParticle[] => {
        const targetCount = 2400
        const cell = Math.max(
          5,
          Math.round(Math.sqrt((drawW * drawH) / targetCount))
        )
        const cols = Math.max(18, Math.floor(drawW / cell))
        const rows = Math.max(18, Math.floor(drawH / cell))

        const sampler = document.createElement('canvas')
        sampler.width = cols
        sampler.height = rows
        const sctx = sampler.getContext('2d')
        if (!sctx) return []
        sctx.imageSmoothingEnabled = true
        sctx.imageSmoothingQuality = 'high'
        sctx.drawImage(img, 0, 0, cols, rows)
        const data = sctx.getImageData(0, 0, cols, rows).data

        const cx = viewW / 2
        const cy = offsetY + drawH / 2
        const heartScale = Math.min(drawW, drawH) * 0.017

        const list: PortraitParticle[] = []
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const idx = (r * cols + c) * 4
            const red = data[idx]
            const green = data[idx + 1]
            const blue = data[idx + 2]
            const lum = (0.299 * red + 0.587 * green + 0.114 * blue) / 255
            if (lum < 0.045) continue

            const tx = offsetX + (c + 0.5) * (drawW / cols)
            const ty = offsetY + (r + 0.5) * (drawH / rows)

            const angle = Math.random() * Math.PI * 2
            const fill = 0.28 + Math.pow(Math.random(), 0.55) * 0.72
            const hp = heartPoint(angle, heartScale, fill)

            const charIndex = Math.min(
              ASCII_RAMP.length - 1,
              Math.max(1, Math.floor(lum * (ASCII_RAMP.length - 1)))
            )
            const glyph =
              Math.random() < 0.06
                ? '♡'
                : Math.random() < 0.08
                ? '✦'
                : ASCII_RAMP[charIndex]

            const distNorm = Math.hypot(
              (tx - cx) / (drawW * 0.6),
              (ty - cy) / (drawH * 0.6)
            )

            list.push({
              hx: cx + hp.x,
              hy: cy + hp.y,
              tx,
              ty,
              color: `rgb(${red},${green},${blue})`,
              char: glyph,
              delay: 0.52 + distNorm * 0.58 + Math.random() * 0.25,
              waveAmp: (Math.random() - 0.5) * 84,
              waveFreq: 1.5 + Math.random() * 2.5,
              phase: Math.random() * Math.PI * 2,
              size: Math.max(7, Math.round(cell * 1.12)),
            })
          }
        }
        return list
      }

      let particles = buildParticles(
        layout.drawW,
        layout.drawH,
        layout.offsetX,
        layout.offsetY
      )

      const bgDots: BgDot[] = Array.from({ length: 130 }, () => ({
        x: Math.random() * viewW,
        y: Math.random() * viewH,
        r: 0.7 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.018 + Math.random() * 0.03,
      }))

      const sparks: SparkParticle[] = []
      spawnSparkRef.current = (sx: number, sy: number) => {
        if (sparks.length > 70) return
        const colors = ['#f9a8d4', '#fde68a', '#e9d5ff', '#ffffff']
        for (let i = 0; i < 2; i++) {
          sparks.push({
            x: sx + (Math.random() - 0.5) * 14,
            y: sy + (Math.random() - 0.5) * 14,
            vx: (Math.random() - 0.5) * 1.2,
            vy: -0.5 - Math.random() * 0.9,
            size: 1.2 + Math.random() * 2,
            alpha: 0.9,
            color: colors[Math.floor(Math.random() * colors.length)],
          })
        }
      }

      const handleResize = () => {
        layout = computeLayout()
        particles = buildParticles(
          layout.drawW,
          layout.drawH,
          layout.offsetX,
          layout.offsetY
        )
      }
      window.addEventListener('resize', handleResize)

      const startTime = performance.now()
      let unlockedFlag = false

      const render = (now: number) => {
        if (cancelled) return
        const elapsed = (now - startTime) / 1000
        if (!unlockedFlag && elapsed > 2.4) {
          unlockedFlag = true
          setReady(true)
        }

        const { drawW, drawH, offsetX, offsetY } = layout
        const cx = viewW / 2
        const cy = offsetY + drawH / 2

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'

        // 1. Deep Obsidian Studio Backdrop (matching video 00:04 - 00:18)
        const bgGrad = ctx.createRadialGradient(
          cx,
          cy,
          40,
          cx,
          cy,
          Math.max(viewW, viewH) * 0.78
        )
        bgGrad.addColorStop(0, '#12081e')
        bgGrad.addColorStop(0.45, '#070611')
        bgGrad.addColorStop(1, '#030307')
        ctx.fillStyle = bgGrad
        ctx.fillRect(0, 0, viewW, viewH)

        // Subtle ambient studio dots
        for (const d of bgDots) {
          d.phase += d.speed
          const a = 0.12 + (Math.sin(d.phase) * 0.5 + 0.5) * 0.34
          ctx.fillStyle = `rgba(244, 180, 224, ${a})`
          ctx.beginPath()
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
          ctx.fill()
        }

        // 2. Smooth 4K HD Proper Image Cross-Fade (2.15s -> 3.15s, crisp forever after)
        const hdProgress = matrixOnlyRef.current
          ? 0
          : Math.max(0, Math.min(1, (elapsed - 2.15) / 1.0))
        const hdAlpha = hdProgress * hdProgress * (3 - 2 * hdProgress)

        if (hdAlpha > 0.01) {
          ctx.save()
          // Soft luminous halo behind the framed 4K image
          ctx.shadowColor = 'rgba(244, 114, 182, 0.32)'
          ctx.shadowBlur = 42 * hdAlpha
          ctx.fillStyle = `rgba(10, 6, 18, ${hdAlpha})`
          roundedRectPath(ctx, offsetX, offsetY, drawW, drawH, 20)
          ctx.fill()
          ctx.restore()

          ctx.save()
          ctx.globalAlpha = hdAlpha
          roundedRectPath(ctx, offsetX, offsetY, drawW, drawH, 20)
          ctx.clip()
          // Draw directly onto the HiDPI canvas at native physical pixel precision
          ctx.drawImage(img, offsetX, offsetY, drawW, drawH)
          ctx.restore()

          // Subtle crisp glass rim
          ctx.save()
          ctx.globalAlpha = hdAlpha * 0.72
          ctx.strokeStyle = 'rgba(255, 228, 242, 0.28)'
          ctx.lineWidth = 1.25
          roundedRectPath(ctx, offsetX, offsetY, drawW, drawH, 20)
          ctx.stroke()
          ctx.restore()
        }

        // 3. Heart-Stream Particle -> Glowing Colored ASCII Portrait Layer
        const asciiAlpha = matrixOnlyRef.current ? 1 : Math.max(0, 1 - hdAlpha * 1.12)
        if (asciiAlpha > 0.01) {
          const beat =
            elapsed < 1.1 ? 1 + Math.sin(elapsed * 7.2) * 0.045 : 1

          ctx.save()
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.font = `700 ${particles[0]?.size ?? 10}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`

          for (let i = 0; i < particles.length; i++) {
            const p = particles[i]
            const rawT = Math.max(0, Math.min(1, (elapsed - p.delay) / 1.25))
            const ease = 1 - Math.pow(1 - rawT, 3)

            const hx = cx + (p.hx - cx) * beat
            const hy = cy + (p.hy - cy) * beat

            const streamArc = Math.sin(ease * Math.PI)
            const px =
              hx +
              (p.tx - hx) * ease +
              Math.sin(ease * p.waveFreq + p.phase) * p.waveAmp * streamArc
            const py =
              hy +
              (p.ty - hy) * ease +
              Math.cos(ease * p.waveFreq + p.phase) *
                (p.waveAmp * 0.45) *
                streamArc

            const shimmer =
              rawT >= 1 ? 0.88 + Math.sin(elapsed * 2.5 + p.phase) * 0.12 : 0.95
            ctx.globalAlpha = asciiAlpha * shimmer
            ctx.fillStyle = p.color
            ctx.fillText(p.char, px, py)
          }
          ctx.restore()
        }

        // 4. Interactive Cursor Stardust Sparks
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i]
          sp.x += sp.vx
          sp.y += sp.vy
          sp.alpha -= 0.022
          if (sp.alpha <= 0) {
            sparks.splice(i, 1)
            continue
          }
          ctx.save()
          ctx.globalAlpha = sp.alpha
          ctx.fillStyle = sp.color
          ctx.beginPath()
          ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }

        // 5. Recipient Cursive Signature Below Portrait (never overlapping photo or buttons)
        const nameDelay = 2.05
        if (elapsed > nameDelay) {
          const writeProgress = Math.min(1, (elapsed - nameDelay) / 1.2)
          const eased = 1 - Math.pow(1 - writeProgress, 2.2)
          const label = recipient.trim() || 'Someone Special'
          const fontSize = Math.max(30, Math.min(50, Math.round(viewW * 0.042)))
          const nameY = Math.min(viewH - 86, offsetY + drawH + 34)

          ctx.save()
          ctx.font = `400 ${fontSize}px "Great Vibes", "Dancing Script", Georgia, cursive`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'

          const measuredW = ctx.measureText(label).width + 64
          const leftClip = viewW / 2 - measuredW / 2
          ctx.beginPath()
          ctx.rect(
            leftClip,
            nameY - fontSize * 0.85,
            measuredW * eased,
            fontSize * 1.7
          )
          ctx.clip()

          ctx.shadowColor = 'rgba(244, 114, 182, 0.85)'
          ctx.shadowBlur = 16
          ctx.fillStyle = '#fff5fb'
          ctx.fillText(label, viewW / 2, nameY)
          ctx.restore()
        }

        rafId = requestAnimationFrame(render)
      }

      rafId = requestAnimationFrame(render)
      cleanupResize = () => {
        window.removeEventListener('resize', handleResize)
      }
    }

    img.src = activePhoto.dataUrl

    return () => {
      cancelled = true
      cancelAnimationFrame(rafId)
      cleanupResize?.()
    }
  }, [activePhoto?.dataUrl, recipient, replayCount])

  if (!activePhoto) return null

  return (
    <div className="fixed inset-0 z-[25] bg-[#040409] overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          spawnSparkRef.current?.(
            e.clientX - rect.left,
            e.clientY - rect.top
          )
        }}
        className="block w-full h-full cursor-pointer"
      />

      {/* Floating Bottom Controls */}
      <div className="pointer-events-none fixed bottom-4 left-0 right-0 z-30 flex flex-wrap items-center justify-center gap-3 px-4">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-full bg-black/60 backdrop-blur-md border border-white/20 px-4 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.55)]">
          {photos.length > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setPhotoIdx((i) => (i - 1 + photos.length) % photos.length)
                }
                className="rounded-full bg-white/10 hover:bg-white/20 border border-white/20 p-2 text-white transition"
                aria-label="Previous photo"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <span className="text-xs text-pink-100/90 tabular-nums">
                {photoIdx + 1} / {photos.length}
              </span>
              <button
                type="button"
                onClick={() => setPhotoIdx((i) => (i + 1) % photos.length)}
                className="rounded-full bg-white/10 hover:bg-white/20 border border-white/20 p-2 text-white transition"
                aria-label="Next photo"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMatrixOnly((m) => !m)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition ${
              matrixOnly
                ? 'bg-pink-500/30 border-pink-300/60 text-pink-100'
                : 'bg-white/10 hover:bg-white/20 border-white/20 text-purple-100'
            }`}
            title="Switch between 4K HD Photo and ASCII Matrix Portrait"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{matrixOnly ? '4K HD' : 'ASCII Art'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMatrixOnly(false)
              setReplayCount((c) => c + 1)
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2 text-xs font-medium text-purple-100 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUnlockChime()
              onContinue()
            }}
            className={`btn-pink-glow inline-flex items-center gap-2 rounded-full px-7 py-2 text-sm font-semibold text-white transition-opacity duration-500 ${
              ready ? 'opacity-100' : 'opacity-85'
            }`}
          >
            <span>{continueLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
