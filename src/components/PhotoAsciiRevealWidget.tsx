import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react'
import { PhotoMemory } from '../types'
import { soundEngine } from '../utils/soundEngine'

interface PhotoAsciiRevealWidgetProps {
  photos: PhotoMemory[]
  recipient: string
  continueLabel?: string
  onContinue: () => void
}

interface StreamParticle {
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

interface TwinkleCell {
  x: number
  y: number
  color: string
  char: string
  phase: number
  speed: number
}

const TIER_DARK = ['.', ':', ',', ';']
const TIER_MID = ['-', '~', '=', '+']
const TIER_LIGHT = ['*', 'x', 'o', '?']
const TIER_BRIGHT = ['#', '%', '&', '$', '@']

function pickCodedGlyph(lum: number, row: number, col: number): string {
  const hash = (row * 31 + col * 17) >>> 0
  if (lum < 0.24) return TIER_DARK[hash % TIER_DARK.length]
  if (lum < 0.48) return TIER_MID[hash % TIER_MID.length]
  if (lum < 0.72) return TIER_LIGHT[hash % TIER_LIGHT.length]
  return TIER_BRIGHT[hash % TIER_BRIGHT.length]
}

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

/**
 * Pure Coded ASCII Portrait Reveal matching the reference animated-ascii-portrait video:
 * Deep black studio backdrop with subtle dim matrix dots, a central beating particle heart
 * that launches curved particle streams, settling into a high-density razor-sharp colored
 * monospace ASCII portrait filling the full screen cleanly with living character twinkle.
 */
export const PhotoAsciiRevealWidget: React.FC<PhotoAsciiRevealWidgetProps> = ({
  photos,
  continueLabel = 'Continue ✨',
  onContinue,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const pointerPosRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  })

  const [photoIdx, setPhotoIdx] = useState(0)
  const [replayCount, setReplayCount] = useState(0)
  const [ready, setReady] = useState(false)

  const activePhoto = photos[photoIdx] || photos[0]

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
      let dpr = Math.min(window.devicePixelRatio || 1, 2.5)

      const buildSceneAssets = () => {
        viewW = window.innerWidth
        viewH = window.innerHeight
        dpr = Math.min(window.devicePixelRatio || 1, 2.5)

        canvas.width = Math.round(viewW * dpr)
        canvas.height = Math.round(viewH * dpr)
        canvas.style.width = `${viewW}px`
        canvas.style.height = `${viewH}px`

        // Fill full screen cleanly without cropping out the subject:
        // Use cover when aspect ratios align reasonably; otherwise fill height/width cleanly on dark coded grid
        const coverScale = Math.max(
          viewW / Math.max(1, img.width),
          viewH / Math.max(1, img.height)
        )
        const containScale = Math.min(
          viewW / Math.max(1, img.width),
          viewH / Math.max(1, img.height)
        )
        const ratioMismatch = coverScale / Math.max(0.0001, containScale)
        const scale =
          ratioMismatch <= 1.65
            ? coverScale
            : Math.min(coverScale, containScale * 1.35)

        const drawW = Math.round(img.width * scale)
        const drawH = Math.round(img.height * scale)
        const offsetX = Math.round((viewW - drawW) / 2)
        const offsetY = Math.round((viewH - drawH) * 0.24)

        // Crisp ~145 columns on desktop (~9-10px cells) & ~95 cols on mobile so every code character is clearly visible
        const cell =
          viewW < 640
            ? Math.max(4.5, viewW / 95)
            : Math.max(7, Math.min(10, Math.round(viewW / 145)))
        const cols = Math.max(60, Math.floor(viewW / cell))
        const rows = Math.max(45, Math.floor(viewH / cell))
        const cellW = viewW / cols
        const cellH = viewH / rows

        // Sample source image cleanly onto grid coordinates
        const sourceCanvas = document.createElement('canvas')
        sourceCanvas.width = cols
        sourceCanvas.height = rows
        const sctx = sourceCanvas.getContext('2d')

        const asciiCanvas = document.createElement('canvas')
        asciiCanvas.width = Math.round(viewW * dpr)
        asciiCanvas.height = Math.round(viewH * dpr)
        const actx = asciiCanvas.getContext('2d')

        const streamParticles: StreamParticle[] = []
        const twinkleCells: TwinkleCell[] = []
        const cx = viewW / 2
        const cy = viewH / 2
        const heartScale = Math.min(viewW, viewH) * 0.015

        if (sctx && actx) {
          sctx.imageSmoothingEnabled = true
          sctx.imageSmoothingQuality = 'high'
          sctx.fillStyle = '#000000'
          sctx.fillRect(0, 0, cols, rows)

          // Map draw rect into grid coordinates
          const gx = (offsetX / viewW) * cols
          const gy = (offsetY / viewH) * rows
          const gw = (drawW / viewW) * cols
          const gh = (drawH / viewH) * rows
          sctx.drawImage(img, gx, gy, gw, gh)

          const data = sctx.getImageData(0, 0, cols, rows).data

          actx.setTransform(dpr, 0, 0, dpr, 0, 0)
          actx.fillStyle = '#040407'
          actx.fillRect(0, 0, viewW, viewH)

          const fontPx = Math.max(6, Math.round(cell * 1.18))
          actx.font = `700 ${fontPx}px Consolas, "Courier New", ui-monospace, SFMono-Regular, monospace`
          actx.textAlign = 'center'
          actx.textBaseline = 'middle'

          // Sub-sample ~2,800 particles for the flying heart -> portrait stream animation
          const stride = Math.max(
            1,
            Math.round(Math.sqrt((cols * rows) / 2800))
          )

          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const idx = (r * cols + c) * 4
              const red = data[idx]
              const green = data[idx + 1]
              const blue = data[idx + 2]
              const lum = (0.299 * red + 0.587 * green + 0.114 * blue) / 255

              const tx = (c + 0.5) * cellW
              const ty = (r + 0.5) * cellH

              // Outside portrait / very dark margin: subtle dim perspective dot-matrix like video top-left
              if (lum < 0.045) {
                if ((r + c) % 2 === 0) {
                  actx.fillStyle = 'rgba(130, 140, 185, 0.14)'
                  actx.fillText('·', tx, ty)
                }
                continue
              }

              // Soft contrast & brightness lift so ASCII glyphs pop crisply on pure black
              const lumBoost = Math.pow(lum, 0.8)
              const glyph = pickCodedGlyph(lumBoost, r, c)

              const mul = 1.24
              const cr = Math.min(255, Math.round(red * mul + 8))
              const cg = Math.min(255, Math.round(green * mul + 6))
              const cb = Math.min(255, Math.round(blue * mul + 8))
              const colorStr = `rgb(${cr},${cg},${cb})`

              actx.fillStyle = colorStr
              actx.fillText(glyph, tx, ty)

              // Collect subtle living twinkle highlights
              if (lum > 0.25 && Math.random() < 0.018 && twinkleCells.length < 220) {
                twinkleCells.push({
                  x: tx,
                  y: ty,
                  color: colorStr,
                  char: glyph,
                  phase: Math.random() * Math.PI * 2,
                  speed: 2.2 + Math.random() * 3.5,
                })
              }

              if (r % stride === 0 && c % stride === 0) {
                const angle = Math.random() * Math.PI * 2
                const fill = 0.22 + Math.pow(Math.random(), 0.55) * 0.78
                const hp = heartPoint(angle, heartScale, fill)
                const distNorm = Math.hypot(
                  (tx - cx) / (viewW * 0.65),
                  (ty - cy) / (viewH * 0.65)
                )

                streamParticles.push({
                  hx: cx + hp.x,
                  hy: cy + hp.y,
                  tx,
                  ty,
                  color: colorStr,
                  char: glyph,
                  delay: 0.48 + distNorm * 0.52 + Math.random() * 0.25,
                  waveAmp: (Math.random() - 0.5) * 95,
                  waveFreq: 1.4 + Math.random() * 2.4,
                  phase: Math.random() * Math.PI * 2,
                  size: Math.max(7, Math.round(cell * 1.2)),
                })
              }
            }
          }
        }

        return { asciiCanvas, streamParticles, twinkleCells, fontPx: Math.max(6, Math.round(cell * 1.18)) }
      }

      let scene = buildSceneAssets()

      const handleResize = () => {
        scene = buildSceneAssets()
      }
      window.addEventListener('resize', handleResize)
      cleanupResize = () => {
        window.removeEventListener('resize', handleResize)
      }

      const startTime = performance.now()
      let unlockedFlag = false

      const render = (now: number) => {
        if (cancelled) return
        const elapsed = (now - startTime) / 1000
        if (!unlockedFlag && elapsed > 2.2) {
          unlockedFlag = true
          setReady(true)
        }

        const cx = viewW / 2
        const cy = viewH / 2

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.fillStyle = '#040407'
        ctx.fillRect(0, 0, viewW, viewH)

        // 1. Settled Pure Coded ASCII Portrait (1.65s -> 2.55s)
        const revealProgress = Math.max(0, Math.min(1, (elapsed - 1.65) / 0.9))
        const revealEase =
          revealProgress * revealProgress * (3 - 2 * revealProgress)

        if (revealEase > 0.01) {
          ctx.save()
          ctx.globalAlpha = revealEase
          ctx.drawImage(scene.asciiCanvas, 0, 0, viewW, viewH)
          ctx.restore()

          // Subtle living twinkle on random coded characters across the portrait (like video 00:08 - 00:18)
          if (revealEase > 0.65 && scene.twinkleCells.length > 0) {
            ctx.save()
            ctx.font = `700 ${scene.fontPx}px Consolas, "Courier New", ui-monospace, SFMono-Regular, monospace`
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            for (const tw of scene.twinkleCells) {
              const pulse = Math.sin(elapsed * tw.speed + tw.phase)
              if (pulse > 0.55) {
                ctx.globalAlpha = (pulse - 0.55) * 0.95 * revealEase
                ctx.fillStyle = '#ffffff'
                ctx.fillText(tw.char, tw.x, tw.y)
              }
            }
            ctx.restore()
          }

          // Soft diagonal light shimmer pass (like video screen sheen)
          const wavePos = ((elapsed * 0.16) % 1.8) - 0.4
          const sweep = ctx.createLinearGradient(
            wavePos * viewW - viewW * 0.2,
            0,
            wavePos * viewW + viewW * 0.2,
            viewH
          )
          sweep.addColorStop(0, 'rgba(255,255,255,0)')
          sweep.addColorStop(0.5, 'rgba(255,240,248,0.06)')
          sweep.addColorStop(1, 'rgba(255,255,255,0)')
          ctx.save()
          ctx.globalAlpha = revealEase
          ctx.fillStyle = sweep
          ctx.fillRect(0, 0, viewW, viewH)
          ctx.restore()
        }

        // 2. Heart Particle Intro -> Flying Wave Streams Into Portrait Grid
        const streamAlpha = Math.max(0, 1 - revealEase * 1.05)
        if (streamAlpha > 0.01) {
          const beat =
            elapsed < 1.0 ? 1 + Math.sin(elapsed * 7.2) * 0.048 : 1

          ctx.save()
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.font = `700 ${scene.streamParticles[0]?.size ?? 8}px Consolas, "Courier New", ui-monospace, SFMono-Regular, monospace`

          for (let i = 0; i < scene.streamParticles.length; i++) {
            const p = scene.streamParticles[i]
            const rawT = Math.max(0, Math.min(1, (elapsed - p.delay) / 1.15))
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

            ctx.globalAlpha = streamAlpha * 0.96
            ctx.fillStyle = p.color
            ctx.fillText(p.char, px, py)
          }
          ctx.restore()
        }

        // 3. Subtle Interactive Cursor Highlight
        if (pointerPosRef.current.active && revealEase > 0.3) {
          const { x: mx, y: my } = pointerPosRef.current
          const spot = ctx.createRadialGradient(mx, my, 0, mx, my, 150)
          spot.addColorStop(0, 'rgba(255, 255, 255, 0.1)')
          spot.addColorStop(1, 'rgba(255, 255, 255, 0)')
          ctx.save()
          ctx.fillStyle = spot
          ctx.fillRect(0, 0, viewW, viewH)
          ctx.restore()
        }

        rafId = requestAnimationFrame(render)
      }

      rafId = requestAnimationFrame(render)
    }

    img.src = activePhoto.dataUrl

    return () => {
      cancelled = true
      cancelAnimationFrame(rafId)
      cleanupResize?.()
    }
  }, [activePhoto?.dataUrl, replayCount])

  if (!activePhoto) return null

  return (
    <div className="fixed inset-0 z-[25] bg-[#040407] overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          pointerPosRef.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            active: true,
          }
        }}
        onPointerLeave={() => {
          pointerPosRef.current.active = false
        }}
        className="block w-screen h-screen cursor-pointer"
      />

      {/* Minimal Floating Bottom-Right Controls (keeps 98% of portrait clean) */}
      <div className="pointer-events-none fixed bottom-4 right-4 z-30 flex items-center gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-black/65 backdrop-blur-md border border-white/20 px-3 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.65)]">
          {photos.length > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setPhotoIdx((i) => (i - 1 + photos.length) % photos.length)
                }
                className="rounded-full bg-white/10 hover:bg-white/20 border border-white/20 p-1.5 text-white transition"
                aria-label="Previous photo"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] text-pink-100/90 tabular-nums px-1">
                {photoIdx + 1}/{photos.length}
              </span>
              <button
                type="button"
                onClick={() => setPhotoIdx((i) => (i + 1) % photos.length)}
                className="rounded-full bg-white/10 hover:bg-white/20 border border-white/20 p-1.5 text-white transition"
                aria-label="Next photo"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setReplayCount((c) => c + 1)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-1.5 text-xs font-medium text-purple-100 transition"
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
            className={`btn-pink-glow inline-flex items-center gap-1.5 rounded-full px-5 py-1.5 text-xs sm:text-sm font-semibold text-white transition-opacity duration-500 ${
              ready ? 'opacity-100' : 'opacity-85'
            }`}
          >
            <span>{continueLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
