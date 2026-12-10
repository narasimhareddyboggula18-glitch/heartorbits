import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, RotateCcw, Sparkles } from 'lucide-react'
import { PhotoMemory } from '../types'
import { soundEngine } from '../utils/soundEngine'

type ViewMode = 'coded' | 'ascii' | 'hd'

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

interface SparkParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  color: string
}

const ASCII_RAMP = ' .:-=+*#%@&$8'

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
 * Computes full-screen cover geometry with upper-biased vertical focal point
 * so portraits remain edge-to-edge without clipping faces at the top edge.
 */
function computeFullScreenDrawRect(
  imgW: number,
  imgH: number,
  viewW: number,
  viewH: number
) {
  const safeW = Math.max(1, imgW)
  const safeH = Math.max(1, imgH)
  const coverScale = Math.max(viewW / safeW, viewH / safeH)
  const containScale = Math.min(viewW / safeW, viewH / safeH)
  const ratioMismatch = coverScale / Math.max(0.0001, containScale)

  // If aspect ratios differ drastically (e.g. vertical phone photo on wide monitor),
  // cap zoom so the whole subject stays visible while surrounding edge fills edge-to-edge.
  const useScale =
    ratioMismatch <= 1.85 ? coverScale : Math.min(coverScale, containScale * 1.55)

  const drawW = Math.round(safeW * useScale)
  const drawH = Math.round(safeH * useScale)
  const offsetX = Math.round((viewW - drawW) / 2)
  const offsetY = Math.round((viewH - drawH) * 0.24)

  return {
    drawW,
    drawH,
    offsetX,
    offsetY,
    coverScale,
    needsBackdropFill: drawW < viewW || drawH < viewH,
  }
}

/**
 * Full-Screen Heart-Stream to High-Definition Coded ASCII Portrait Reveal:
 * Covers the entire viewport (100vw x 100vh). Begins as a pulsing parametric heart,
 * bursts along curved particle streams, and locks into a dense ~12,000-glyph
 * coded ASCII photo layered over the razor-sharp 4K source image so both the
 * code character texture and exact facial/photo details are unmistakably clear.
 */
export const PhotoAsciiRevealWidget: React.FC<PhotoAsciiRevealWidgetProps> = ({
  photos,
  recipient,
  continueLabel = 'Continue ✨',
  onContinue,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const spawnSparkRef = useRef<((x: number, y: number) => void) | null>(null)
  const pointerPosRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  })
  const viewModeRef = useRef<ViewMode>('coded')

  const [photoIdx, setPhotoIdx] = useState(0)
  const [replayCount, setReplayCount] = useState(0)
  const [viewMode, setViewMode] = useState<ViewMode>('coded')
  const [ready, setReady] = useState(false)

  const activePhoto = photos[photoIdx] || photos[0]

  useEffect(() => {
    viewModeRef.current = viewMode
  }, [viewMode])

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

        const rect = computeFullScreenDrawRect(
          img.width,
          img.height,
          viewW,
          viewH
        )

        // 1. Pre-render crisp full-screen HiDPI 4K base photo (edge-to-edge)
        const fullPhotoCanvas = document.createElement('canvas')
        fullPhotoCanvas.width = Math.round(viewW * dpr)
        fullPhotoCanvas.height = Math.round(viewH * dpr)
        const pctx = fullPhotoCanvas.getContext('2d')
        if (pctx) {
          pctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          pctx.imageSmoothingEnabled = true
          pctx.imageSmoothingQuality = 'high'
          pctx.fillStyle = '#030306'
          pctx.fillRect(0, 0, viewW, viewH)

          if (rect.needsBackdropFill) {
            // Subtle dark-toned cover backdrop only behind narrow side/top gaps
            const bgScale = rect.coverScale
            const bgW = Math.round(img.width * bgScale)
            const bgH = Math.round(img.height * bgScale)
            const bgX = Math.round((viewW - bgW) / 2)
            const bgY = Math.round((viewH - bgH) * 0.25)
            pctx.save()
            pctx.globalAlpha = 0.28
            pctx.filter = 'blur(26px) brightness(0.65)'
            pctx.drawImage(img, bgX, bgY, bgW, bgH)
            pctx.restore()
          }

          // Draw razor-sharp primary portrait with soft edge blending where narrower than viewport
          if (rect.needsBackdropFill && (rect.drawW < viewW || rect.drawH < viewH)) {
            const temp = document.createElement('canvas')
            temp.width = Math.round(rect.drawW * dpr)
            temp.height = Math.round(rect.drawH * dpr)
            const tctx = temp.getContext('2d')
            if (tctx) {
              tctx.setTransform(dpr, 0, 0, dpr, 0, 0)
              tctx.imageSmoothingEnabled = true
              tctx.imageSmoothingQuality = 'high'
              tctx.drawImage(img, 0, 0, rect.drawW, rect.drawH)
              tctx.globalCompositeOperation = 'destination-in'
              if (rect.drawW < viewW) {
                const hFade = tctx.createLinearGradient(0, 0, rect.drawW, 0)
                hFade.addColorStop(0, 'rgba(255,255,255,0)')
                hFade.addColorStop(0.08, 'rgba(255,255,255,1)')
                hFade.addColorStop(0.92, 'rgba(255,255,255,1)')
                hFade.addColorStop(1, 'rgba(255,255,255,0)')
                tctx.fillStyle = hFade
                tctx.fillRect(0, 0, rect.drawW, rect.drawH)
              }
              if (rect.drawH < viewH) {
                const vFade = tctx.createLinearGradient(0, 0, 0, rect.drawH)
                vFade.addColorStop(0, 'rgba(255,255,255,0)')
                vFade.addColorStop(0.08, 'rgba(255,255,255,1)')
                vFade.addColorStop(0.92, 'rgba(255,255,255,1)')
                vFade.addColorStop(1, 'rgba(255,255,255,0)')
                tctx.fillStyle = vFade
                tctx.fillRect(0, 0, rect.drawW, rect.drawH)
              }
              pctx.drawImage(
                temp,
                rect.offsetX,
                rect.offsetY,
                rect.drawW,
                rect.drawH
              )
            }
          } else {
            pctx.drawImage(
              img,
              rect.offsetX,
              rect.offsetY,
              rect.drawW,
              rect.drawH
            )
          }
        }

        // 2. Build ultra-dense (~11,000-15,000 glyph) full-screen ASCII mosaic canvas
        const cell = Math.max(7, Math.min(10, Math.round(Math.min(viewW, viewH) / 105)))
        const cols = Math.max(40, Math.floor(viewW / cell))
        const rows = Math.max(30, Math.floor(viewH / cell))

        const sampler = document.createElement('canvas')
        sampler.width = cols
        sampler.height = rows
        const sctx = sampler.getContext('2d')

        const asciiCanvas = document.createElement('canvas')
        asciiCanvas.width = Math.round(viewW * dpr)
        asciiCanvas.height = Math.round(viewH * dpr)
        const actx = asciiCanvas.getContext('2d')

        const streamParticles: StreamParticle[] = []
        const cx = viewW / 2
        const cy = viewH / 2
        const heartScale = Math.min(viewW, viewH) * 0.0155

        if (sctx && actx) {
          sctx.imageSmoothingEnabled = true
          sctx.imageSmoothingQuality = 'high'
          sctx.drawImage(fullPhotoCanvas, 0, 0, cols, rows)
          const data = sctx.getImageData(0, 0, cols, rows).data

          actx.setTransform(dpr, 0, 0, dpr, 0, 0)
          actx.fillStyle = '#030306'
          actx.fillRect(0, 0, viewW, viewH)

          const fontPx = Math.max(7, Math.round(cell * 1.15))
          actx.font = `700 ${fontPx}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
          actx.textAlign = 'center'
          actx.textBaseline = 'middle'

          const cellW = viewW / cols
          const cellH = viewH / rows
          // Sub-sample ~2,400 particles for the animated flying heart streams
          const stride = Math.max(1, Math.round(Math.sqrt((cols * rows) / 2400)))

          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const idx = (r * cols + c) * 4
              const red = data[idx]
              const green = data[idx + 1]
              const blue = data[idx + 2]
              const lum = (0.299 * red + 0.587 * green + 0.114 * blue) / 255

              const tx = (c + 0.5) * cellW
              const ty = (r + 0.5) * cellH

              // Subtle dark-code background glyphs even in dark margins so whole screen feels coded
              const charIndex = Math.min(
                ASCII_RAMP.length - 1,
                Math.max(1, Math.floor(Math.pow(lum, 0.78) * (ASCII_RAMP.length - 1)))
              )
              const glyph =
                lum > 0.06
                  ? ASCII_RAMP[charIndex]
                  : (r + c) % 3 === 0
                  ? '·'
                  : ':'

              // Boost brightness gently so dark-bg monospace glyphs pop vibrantly
              const boost = lum > 0.06 ? 1.24 : 0.75
              const br = Math.min(255, Math.round(red * boost + (lum > 0.08 ? 10 : 0)))
              const bg = Math.min(255, Math.round(green * boost + (lum > 0.08 ? 8 : 0)))
              const bb = Math.min(255, Math.round(blue * boost + (lum > 0.08 ? 14 : 0)))
              const colorStr =
                lum > 0.05
                  ? `rgb(${br},${bg},${bb})`
                  : 'rgba(110, 90, 145, 0.22)'

              actx.fillStyle = colorStr
              actx.fillText(glyph, tx, ty)

              if (lum > 0.06 && r % stride === 0 && c % stride === 0) {
                const angle = Math.random() * Math.PI * 2
                const fill = 0.24 + Math.pow(Math.random(), 0.55) * 0.76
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
                  char: Math.random() < 0.07 ? '♡' : glyph,
                  delay: 0.45 + distNorm * 0.55 + Math.random() * 0.24,
                  waveAmp: (Math.random() - 0.5) * 95,
                  waveFreq: 1.4 + Math.random() * 2.4,
                  phase: Math.random() * Math.PI * 2,
                  size: Math.max(8, Math.round(cell * 1.18)),
                })
              }
            }
          }
        }

        return { fullPhotoCanvas, asciiCanvas, streamParticles }
      }

      let scene = buildSceneAssets()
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
        const mode = viewModeRef.current

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'

        // 1. Deep Obsidian Studio Backdrop
        ctx.fillStyle = '#030306'
        ctx.fillRect(0, 0, viewW, viewH)

        // 2. Settled Full-Screen Reveal Progress (1.85s -> 2.85s)
        const revealProgress = Math.max(0, Math.min(1, (elapsed - 1.85) / 1.0))
        const revealEase =
          revealProgress * revealProgress * (3 - 2 * revealProgress)

        if (revealEase > 0.01) {
          if (mode === 'hd') {
            // Pure 4K full-screen HD photograph
            ctx.save()
            ctx.globalAlpha = revealEase
            ctx.drawImage(scene.fullPhotoCanvas, 0, 0, viewW, viewH)
            ctx.restore()
          } else if (mode === 'ascii') {
            // Pure dense 12,000-glyph colored ASCII matrix
            ctx.save()
            ctx.globalAlpha = revealEase
            ctx.drawImage(scene.asciiCanvas, 0, 0, viewW, viewH)
            ctx.restore()
          } else {
            // Hybrid "Coded Photo" (default — matches uploaded video!):
            // Crisp 4K photo foundation + vibrant full-screen ASCII code matrix layered cleanly over it
            ctx.save()
            ctx.globalAlpha = revealEase * 0.56
            ctx.drawImage(scene.fullPhotoCanvas, 0, 0, viewW, viewH)
            ctx.restore()

            ctx.save()
            ctx.globalAlpha = revealEase * 0.88
            ctx.globalCompositeOperation = 'screen'
            ctx.drawImage(scene.asciiCanvas, 0, 0, viewW, viewH)
            ctx.restore()
          }

          // Subtle diagonal living light wave across the coded portrait (matches video 00:08 - 00:18)
          const wavePos = ((elapsed * 0.18) % 1.6) - 0.3
          const sweep = ctx.createLinearGradient(
            wavePos * viewW - viewW * 0.25,
            0,
            wavePos * viewW + viewW * 0.25,
            viewH
          )
          sweep.addColorStop(0, 'rgba(255,255,255,0)')
          sweep.addColorStop(0.5, 'rgba(255,215,245,0.08)')
          sweep.addColorStop(1, 'rgba(255,255,255,0)')
          ctx.save()
          ctx.globalAlpha = revealEase
          ctx.fillStyle = sweep
          ctx.fillRect(0, 0, viewW, viewH)
          ctx.restore()
        }

        // 3. Animated Heart -> Flying Wave-Stream Particles
        const streamAlpha = Math.max(0, 1 - revealEase * 0.92)
        if (streamAlpha > 0.01) {
          const beat =
            elapsed < 1.05 ? 1 + Math.sin(elapsed * 7.2) * 0.048 : 1

          ctx.save()
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.font = `700 ${scene.streamParticles[0]?.size ?? 10}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`

          for (let i = 0; i < scene.streamParticles.length; i++) {
            const p = scene.streamParticles[i]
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

            ctx.globalAlpha = streamAlpha * 0.96
            ctx.fillStyle = p.color
            ctx.fillText(p.char, px, py)
          }
          ctx.restore()
        }

        // 4. Interactive Cursor Spotlight Glow & Stardust Sparks
        if (pointerPosRef.current.active && revealEase > 0.2) {
          const { x: mx, y: my } = pointerPosRef.current
          const spot = ctx.createRadialGradient(mx, my, 0, mx, my, 170)
          spot.addColorStop(0, 'rgba(255, 225, 248, 0.14)')
          spot.addColorStop(1, 'rgba(255, 225, 248, 0)')
          ctx.save()
          ctx.fillStyle = spot
          ctx.fillRect(0, 0, viewW, viewH)
          ctx.restore()
        }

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

        // 5. Subtle Luminous Recipient Signature Above Bottom Bar
        const nameDelay = 2.0
        if (elapsed > nameDelay) {
          const writeProgress = Math.min(1, (elapsed - nameDelay) / 1.15)
          const eased = 1 - Math.pow(1 - writeProgress, 2.2)
          const label = recipient.trim() || 'Someone Special'
          const fontSize = Math.max(32, Math.min(54, Math.round(viewW * 0.045)))
          const nameY = viewH - 96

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

          ctx.shadowColor = 'rgba(0, 0, 0, 0.92)'
          ctx.shadowBlur = 14
          ctx.fillStyle = '#fff5fb'
          ctx.fillText(label, viewW / 2, nameY)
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
  }, [activePhoto?.dataUrl, recipient, replayCount])

  if (!activePhoto) return null

  const cycleViewMode = () => {
    setViewMode((prev) =>
      prev === 'coded' ? 'ascii' : prev === 'ascii' ? 'hd' : 'coded'
    )
  }

  const modeLabel =
    viewMode === 'coded'
      ? 'Coded Photo'
      : viewMode === 'ascii'
      ? 'ASCII Art'
      : '4K HD'

  return (
    <div className="fixed inset-0 z-[25] bg-[#030306] overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          const px = e.clientX - rect.left
          const py = e.clientY - rect.top
          pointerPosRef.current = { x: px, y: py, active: true }
          spawnSparkRef.current?.(px, py)
        }}
        onPointerLeave={() => {
          pointerPosRef.current.active = false
        }}
        className="block w-screen h-screen cursor-pointer"
      />

      {/* Compact Floating Bottom Controls */}
      <div className="pointer-events-none fixed bottom-4 left-0 right-0 z-30 flex flex-wrap items-center justify-center gap-3 px-4">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-full bg-black/65 backdrop-blur-md border border-white/20 px-4 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.65)]">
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
            onClick={cycleViewMode}
            className="inline-flex items-center gap-1.5 rounded-full bg-pink-500/25 hover:bg-pink-500/35 border border-pink-300/55 px-3.5 py-2 text-xs font-medium text-pink-100 transition"
            title="Switch between Coded Photo, Pure ASCII Art, and Pure 4K HD"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{modeLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => {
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
