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

type PortraitStyle = 'hybrid-4k' | 'pure-4k' | 'ascii-matrix'

interface StarDot {
  x: number
  y: number
  r: number
  phase: number
  speed: number
  baseAlpha: number
}

interface ConvergingGlyph {
  sx: number
  sy: number
  tx: number
  ty: number
  cpOffsetX: number
  cpOffsetY: number
  delay: number
  color: string
  char: string
  size: number
  twinklePhase: number
  twinkleSpeed: number
  bright: boolean
}

interface GlintSpark {
  x: number
  y: number
  color: string
  phase: number
  speed: number
  size: number
}

const ASCII_RAMP = ' .:-=+*#%@'

/**
 * Full-viewport 4K cosmic particle-matrix reveal inspired by animated-ascii-portrait:
 * 1. Preserves exact aspect ratio & full portrait framing (no cropping or stretching).
 * 2. Renders at up to 3x retina/4K backing pixel resolution with high-quality resampling.
 * 3. Assembles from swirling luminous glyphs into a razor-sharp 4K portrait fused with
 *    a fine starlight ASCII mosaic, live twinkling highlights, and interactive cursor focus.
 */
export const PhotoAsciiRevealWidget: React.FC<PhotoAsciiRevealWidgetProps> = ({
  photos,
  recipient,
  continueLabel = 'Continue ✨',
  onContinue,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  })
  const styleRef = useRef<PortraitStyle>('hybrid-4k')

  const [photoIdx, setPhotoIdx] = useState(0)
  const [replayCount, setReplayCount] = useState(0)
  const [styleMode, setStyleMode] = useState<PortraitStyle>('hybrid-4k')
  const [resizeTick, setResizeTick] = useState(0)
  const [ready, setReady] = useState(false)

  const activePhoto = photos[photoIdx] || photos[0]

  useEffect(() => {
    styleRef.current = styleMode
  }, [styleMode])

  useEffect(() => {
    if (!activePhoto) {
      onContinue()
    }
  }, [activePhoto, onContinue])

  useEffect(() => {
    const onResize = () => setResizeTick((t) => t + 1)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    if (!activePhoto?.dataUrl) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let cancelled = false
    let rafId = 0
    setReady(false)

    const img = new Image()

    img.onload = () => {
      if (cancelled) return

      const viewW = window.innerWidth
      const viewH = window.innerHeight
      // High-DPI up to 3x for crisp 4K display clarity
      const dpr = Math.min(window.devicePixelRatio || 1, 3)

      canvas.width = Math.round(viewW * dpr)
      canvas.height = Math.round(viewH * dpr)
      canvas.style.width = `${viewW}px`
      canvas.style.height = `${viewH}px`

      // Safe viewport frame ensuring 100% of the full image always fits cleanly
      const topPad = 68
      const bottomPad = 128
      const sidePad = Math.max(20, Math.round(viewW * 0.04))
      const availW = Math.max(240, viewW - sidePad * 2)
      const availH = Math.max(220, viewH - topPad - bottomPad)

      const natW = Math.max(1, img.naturalWidth || img.width)
      const natH = Math.max(1, img.naturalHeight || img.height)
      const fitScale = Math.min(availW / natW, availH / natH)

      const drawW = Math.max(120, Math.round(natW * fitScale))
      const drawH = Math.max(120, Math.round(natH * fitScale))
      const offsetX = Math.round((viewW - drawW) / 2)
      const offsetY = Math.round(topPad + (availH - drawH) / 2)

      // 1. Pre-render 4K-crisp full photo layer with subtle outer vignette only (outer 4% edge)
      const sharpCanvas = document.createElement('canvas')
      sharpCanvas.width = Math.round(drawW * dpr)
      sharpCanvas.height = Math.round(drawH * dpr)
      const sctx = sharpCanvas.getContext('2d')
      if (!sctx) return

      sctx.scale(dpr, dpr)
      sctx.imageSmoothingEnabled = true
      sctx.imageSmoothingQuality = 'high'
      sctx.drawImage(img, 0, 0, drawW, drawH)

      // Very delicate outer-edge fade so the photo blends organically into the dark cosmos
      sctx.globalCompositeOperation = 'destination-in'
      const hEdge = sctx.createLinearGradient(0, 0, drawW, 0)
      hEdge.addColorStop(0, 'rgba(255,255,255,0)')
      hEdge.addColorStop(0.035, 'rgba(255,255,255,1)')
      hEdge.addColorStop(0.965, 'rgba(255,255,255,1)')
      hEdge.addColorStop(1, 'rgba(255,255,255,0)')
      sctx.fillStyle = hEdge
      sctx.fillRect(0, 0, drawW, drawH)

      const vEdge = sctx.createLinearGradient(0, 0, 0, drawH)
      vEdge.addColorStop(0, 'rgba(255,255,255,0)')
      vEdge.addColorStop(0.035, 'rgba(255,255,255,1)')
      vEdge.addColorStop(0.955, 'rgba(255,255,255,1)')
      vEdge.addColorStop(1, 'rgba(255,255,255,0)')
      sctx.fillStyle = vEdge
      sctx.fillRect(0, 0, drawW, drawH)
      sctx.globalCompositeOperation = 'source-over'

      // 2. Sample portrait pixels onto high-density ASCII grid
      const cellSize = Math.max(4, Math.min(6, Math.round(Math.min(drawW, drawH) / 135)))
      const cols = Math.max(24, Math.floor(drawW / cellSize))
      const rows = Math.max(24, Math.floor(drawH / cellSize))

      const sampleCanvas = document.createElement('canvas')
      sampleCanvas.width = cols
      sampleCanvas.height = rows
      const smCtx = sampleCanvas.getContext('2d')
      if (!smCtx) return
      smCtx.imageSmoothingEnabled = true
      smCtx.imageSmoothingQuality = 'high'
      smCtx.drawImage(img, 0, 0, cols, rows)
      const pixelData = smCtx.getImageData(0, 0, cols, rows).data

      // Pre-render the ultra-sharp ASCII mosaic layer ONCE at full DPR resolution
      const asciiCanvas = document.createElement('canvas')
      asciiCanvas.width = Math.round(drawW * dpr)
      asciiCanvas.height = Math.round(drawH * dpr)
      const actx = asciiCanvas.getContext('2d')
      if (!actx) return

      actx.scale(dpr, dpr)
      actx.fillStyle = 'rgba(4, 5, 10, 0.96)'
      actx.fillRect(0, 0, drawW, drawH)
      actx.textAlign = 'center'
      actx.textBaseline = 'middle'
      const glyphFontSize = Math.max(5, cellSize + 1.1)
      actx.font = `700 ${glyphFontSize}px "JetBrains Mono", "Fira Code", Consolas, monospace`

      const convergingGlyphs: ConvergingGlyph[] = []
      const glints: GlintSpark[] = []
      const centerX = offsetX + drawW / 2
      const centerY = offsetY + drawH / 2
      const stepForParticles = cols * rows > 14000 ? 2 : 1

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = (r * cols + c) * 4
          const red = pixelData[idx]
          const green = pixelData[idx + 1]
          const blue = pixelData[idx + 2]
          const alpha = pixelData[idx + 3]
          if (alpha < 15) continue

          const lum = (0.299 * red + 0.587 * green + 0.114 * blue) / 255
          const charIdx = Math.min(
            ASCII_RAMP.length - 1,
            Math.max(1, Math.floor(lum * (ASCII_RAMP.length - 1)))
          )
          const ch = ASCII_RAMP[charIdx]

          // Boost dark tone readability slightly inside ASCII-only mode without washing out contrast
          const boost = lum < 0.14 ? 1.35 : 1.08
          const cr = Math.min(255, Math.round(red * boost))
          const cg = Math.min(255, Math.round(green * boost))
          const cb = Math.min(255, Math.round(blue * boost))
          const colorStr = `rgb(${cr},${cg},${cb})`

          const localX = (c + 0.5) * cellSize
          const localY = (r + 0.5) * cellSize

          // Edge vignette fade on ASCII canvas too
          const nx = c / cols
          const ny = r / rows
          const edgeAlpha =
            Math.min(1, nx / 0.04, (1 - nx) / 0.04) *
            Math.min(1, ny / 0.04, (1 - ny) / 0.045)

          if (edgeAlpha > 0.04) {
            actx.globalAlpha = edgeAlpha * (0.28 + lum * 0.72)
            actx.fillStyle = colorStr
            actx.fillText(ch, localX, localY)
          }

          // Collect representative twinkling highlight specks (like video 00:08-00:19)
          if (lum > 0.58 && (r * 31 + c * 17) % 29 === 0 && glints.length < 240) {
            glints.push({
              x: offsetX + localX,
              y: offsetY + localY,
              color: `rgba(${Math.min(255, cr + 45)},${Math.min(255, cg + 45)},${Math.min(255, cb + 55)},1)`,
              phase: Math.random() * Math.PI * 2,
              speed: 2.2 + Math.random() * 2.6,
              size: 1.2 + Math.random() * 1.4,
            })
          }

          // Build converging particle-stars for the opening swirl assembly
          if (
            (r % stepForParticles === 0 && c % stepForParticles === 0) ||
            (lum > 0.65 && (r + c) % 2 === 0)
          ) {
            if (convergingGlyphs.length < 4400) {
              const angle = Math.random() * Math.PI * 2
              const burstDist = 20 + Math.random() * Math.min(drawW, drawH) * 0.58
              const distFromCenter = Math.hypot(
                offsetX + localX - centerX,
                offsetY + localY - centerY
              )
              const normDist =
                distFromCenter / Math.max(1, Math.hypot(drawW / 2, drawH / 2))

              convergingGlyphs.push({
                sx: centerX + Math.cos(angle) * burstDist,
                sy: centerY + Math.sin(angle) * burstDist,
                tx: offsetX + localX,
                ty: offsetY + localY,
                cpOffsetX: (Math.random() - 0.5) * 140,
                cpOffsetY: (Math.random() - 0.5) * 140,
                delay: normDist * 0.55 + Math.random() * 0.35,
                color: colorStr,
                char: ch,
                size: Math.max(5.5, cellSize * (stepForParticles === 2 ? 1.2 : 1.0)),
                twinklePhase: Math.random() * Math.PI * 2,
                twinkleSpeed: 2 + Math.random() * 3,
                bright: lum > 0.45,
              })
            }
          }
        }
      }
      actx.globalAlpha = 1

      // Background cosmic starfield
      const stars: StarDot[] = Array.from({ length: 165 }, () => ({
        x: Math.random() * viewW,
        y: Math.random() * viewH,
        r: 0.6 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.018 + Math.random() * 0.032,
        baseAlpha: 0.2 + Math.random() * 0.55,
      }))

      const startTime = performance.now()
      let unlockedFlag = false

      const render = (now: number) => {
        if (cancelled) return
        const elapsed = (now - startTime) / 1000
        if (!unlockedFlag && elapsed > 2.2) {
          unlockedFlag = true
          setReady(true)
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

        // 1. Deep Cosmic Obsidian Canvas (#04050b -> #0b0d1e -> #04050b)
        const bgGrad = ctx.createRadialGradient(
          centerX,
          centerY,
          40,
          centerX,
          centerY,
          Math.max(viewW, viewH) * 0.72
        )
        bgGrad.addColorStop(0, '#0f1229')
        bgGrad.addColorStop(0.55, '#070914')
        bgGrad.addColorStop(1, '#030408')
        ctx.fillStyle = bgGrad
        ctx.fillRect(0, 0, viewW, viewH)

        // 2. Ambient Cosmic Stars
        for (const s of stars) {
          s.phase += s.speed
          const a = s.baseAlpha * (0.45 + 0.55 * Math.sin(s.phase))
          ctx.fillStyle = `rgba(226, 232, 255, ${a})`
          ctx.beginPath()
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
          ctx.fill()
        }

        const activeStyle = styleRef.current

        // 3. Converging Luminous Particles (0.0s -> 2.3s)
        if (elapsed < 2.6) {
          const particleFadeOut = elapsed > 1.85 ? Math.max(0, 1 - (elapsed - 1.85) / 0.75) : 1
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.font = `700 ${Math.max(6, cellSize + 1)}px "JetBrains Mono", Consolas, monospace`

          for (let i = 0; i < convergingGlyphs.length; i++) {
            const g = convergingGlyphs[i]
            const t = Math.max(0, Math.min(1, (elapsed - g.delay) / 1.35))
            const ease = 1 - Math.pow(1 - t, 3)

            // Smooth curved convergence from burst center to exact portrait coordinate
            const curve = Math.sin(t * Math.PI) * (1 - ease)
            const x = g.sx + (g.tx - g.sx) * ease + g.cpOffsetX * curve
            const y = g.sy + (g.ty - g.sy) * ease + g.cpOffsetY * curve

            const alpha =
              Math.min(1, elapsed * 3.5) *
              particleFadeOut *
              (g.bright ? 0.95 : 0.7)
            if (alpha <= 0.02) continue

            ctx.globalAlpha = alpha
            ctx.fillStyle = g.color
            if (t < 0.45) {
              ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4)
            } else {
              ctx.fillText(g.char, x, y)
            }
          }
          ctx.globalAlpha = 1
        }

        // 4. Sharp 4K Portrait + Fine ASCII Mosaic Fusion (fades in smoothly as particles land)
        const revealAlpha =
          elapsed < 0.85 ? 0 : Math.min(1, (elapsed - 0.85) / 1.35)

        if (revealAlpha > 0) {
          // Subtle ambient glow halo framing the portrait
          const halo = ctx.createRadialGradient(
            centerX,
            centerY,
            Math.min(drawW, drawH) * 0.15,
            centerX,
            centerY,
            Math.max(drawW, drawH) * 0.7
          )
          halo.addColorStop(0, `rgba(236, 72, 153, ${0.14 * revealAlpha})`)
          halo.addColorStop(0.55, `rgba(99, 102, 241, ${0.08 * revealAlpha})`)
          halo.addColorStop(1, 'rgba(0, 0, 0, 0)')
          ctx.fillStyle = halo
          ctx.fillRect(0, 0, viewW, viewH)

          if (activeStyle === 'ascii-matrix') {
            ctx.globalAlpha = revealAlpha
            ctx.drawImage(asciiCanvas, offsetX, offsetY, drawW, drawH)
            ctx.globalAlpha = 1
          } else if (activeStyle === 'pure-4k') {
            ctx.globalAlpha = revealAlpha
            ctx.drawImage(sharpCanvas, offsetX, offsetY, drawW, drawH)
            ctx.globalAlpha = 1
          } else {
            // 'hybrid-4k': Razor-sharp 4K photo foundation + delicate luminous ASCII matrix texture
            ctx.globalAlpha = revealAlpha * 0.94
            ctx.drawImage(sharpCanvas, offsetX, offsetY, drawW, drawH)

            ctx.save()
            ctx.globalAlpha = revealAlpha * 0.38
            ctx.globalCompositeOperation = 'screen'
            ctx.drawImage(asciiCanvas, offsetX, offsetY, drawW, drawH)
            ctx.restore()
            ctx.globalAlpha = 1
          }
        }

        // 5. Shimmering Starlight Glints across Bright Portrait Highlights (video 00:08-00:19)
        if (elapsed > 1.7) {
          const glintFade = Math.min(1, (elapsed - 1.7) / 0.8)
          for (let i = 0; i < glints.length; i++) {
            const gl = glints[i]
            const pulse = Math.pow(
              Math.max(0, Math.sin(elapsed * gl.speed + gl.phase)),
              4
            )
            if (pulse < 0.15) continue
            ctx.globalAlpha = pulse * 0.72 * glintFade
            ctx.fillStyle = gl.color
            ctx.beginPath()
            ctx.arc(gl.x, gl.y, gl.size * (0.7 + pulse * 0.7), 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.globalAlpha = 1
        }

        // 6. Interactive Cursor Spotlight Halo (reveals ultra-crisp 4K focus & glow under pointer)
        if (pointerRef.current.active && elapsed > 1.4) {
          const px = pointerRef.current.x
          const py = pointerRef.current.y
          if (
            px >= offsetX - 80 &&
            px <= offsetX + drawW + 80 &&
            py >= offsetY - 80 &&
            py <= offsetY + drawH + 80
          ) {
            ctx.save()
            ctx.beginPath()
            ctx.arc(px, py, 96, 0, Math.PI * 2)
            ctx.clip()
            ctx.drawImage(sharpCanvas, offsetX, offsetY, drawW, drawH)
            ctx.restore()

            const ring = ctx.createRadialGradient(px, py, 10, px, py, 108)
            ring.addColorStop(0, 'rgba(255, 255, 255, 0.12)')
            ring.addColorStop(0.7, 'rgba(244, 114, 182, 0.08)')
            ring.addColorStop(1, 'rgba(244, 114, 182, 0)')
            ctx.fillStyle = ring
            ctx.beginPath()
            ctx.arc(px, py, 108, 0, Math.PI * 2)
            ctx.fill()
          }
        }

        // 7. Recipient Name Written Smoothly Below Portrait
        if (elapsed > 2.0) {
          const textAlpha = Math.min(1, (elapsed - 2.0) / 0.9)
          const label = recipient.trim() || 'Someone Special'
          const fontSize = Math.max(32, Math.min(54, Math.round(viewW * 0.048)))
          const nameY = Math.min(viewH - 86, offsetY + drawH + 34)

          ctx.save()
          ctx.globalAlpha = textAlpha
          ctx.font = `400 ${fontSize}px "Great Vibes", "Dancing Script", Georgia, cursive`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.shadowColor = 'rgba(244, 114, 182, 0.78)'
          ctx.shadowBlur = 16
          ctx.fillStyle = '#fff5fa'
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
    }
  }, [activePhoto?.dataUrl, recipient, replayCount, resizeTick])

  if (!activePhoto) return null

  return (
    <div className="fixed inset-0 z-[25] bg-[#030408] overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          pointerRef.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            active: true,
          }
        }}
        onPointerLeave={() => {
          pointerRef.current.active = false
        }}
        className="block w-full h-full cursor-crosshair"
      />

      {/* Floating Bottom Controls */}
      <div className="pointer-events-none fixed bottom-4 left-0 right-0 z-30 flex flex-wrap items-center justify-center gap-3 px-4">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 sm:gap-3 rounded-full bg-black/65 backdrop-blur-md border border-white/20 px-3.5 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.6)]">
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
                <ArrowLeft className="w-4 h-4" />
              </button>
              <span className="text-xs text-pink-100/90 tabular-nums px-1">
                {photoIdx + 1} / {photos.length}
              </span>
              <button
                type="button"
                onClick={() => setPhotoIdx((i) => (i + 1) % photos.length)}
                className="rounded-full bg-white/10 hover:bg-white/20 border border-white/20 p-1.5 text-white transition"
                aria-label="Next photo"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Render Mode Toggle */}
          <div className="flex items-center rounded-full bg-white/10 border border-white/15 p-0.5 text-[11px] font-medium">
            {(
              [
                { id: 'hybrid-4k', label: '4K + Matrix' },
                { id: 'pure-4k', label: '4K HD' },
                { id: 'ascii-matrix', label: 'ASCII' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStyleMode(opt.id)}
                className={`rounded-full px-2.5 py-1 transition ${
                  styleMode === opt.id
                    ? 'bg-pink-500 text-white shadow-sm'
                    : 'text-purple-100/75 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setReplayCount((c) => c + 1)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-3.5 py-1.5 text-xs font-medium text-purple-100 transition"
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
            className={`btn-pink-glow inline-flex items-center gap-2 rounded-full px-6 py-1.5 text-xs sm:text-sm font-semibold text-white transition-opacity duration-500 ${
              ready ? 'opacity-100' : 'opacity-85'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{continueLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
