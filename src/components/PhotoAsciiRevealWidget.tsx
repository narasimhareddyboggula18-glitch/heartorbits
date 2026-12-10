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

interface TwinkleStar {
  x: number
  y: number
  r: number
  phase: number
  speed: number
  driftX: number
}

interface CloudPuff {
  xRatio: number
  yRatio: number
  rx: number
  ry: number
  speed: number
  alpha: number
  layer: 'back' | 'front'
}

interface BlossomParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  rot: number
  vr: number
  alpha: number
  decay: number
  ambient: boolean
}

interface BrushSeed {
  angle: number
  distFactor: number
  rFactor: number
  delay: number
}

/**
 * Draws a cached 5-petal glowing pink-and-white sakura blossom sprite for silky 60fps canvas rendering.
 */
function createSakuraSprite(): HTMLCanvasElement {
  const size = 48
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')
  if (!ctx) return c

  const cx = size / 2
  const cy = size / 2
  for (let i = 0; i < 5; i++) {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate((i * Math.PI * 2) / 5)
    const grad = ctx.createRadialGradient(0, -10, 1, 0, -10, 12)
    grad.addColorStop(0, '#ffffff')
    grad.addColorStop(0.55, '#fbcfe8')
    grad.addColorStop(1, '#f472b6')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(-8, -7, -9, -18, 0, -20)
    ctx.bezierCurveTo(9, -18, 8, -7, 0, 0)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  ctx.fillStyle = '#fde68a'
  ctx.beginPath()
  ctx.arc(cx, cy, 3.2, 0, Math.PI * 2)
  ctx.fill()
  return c
}

/**
 * Full-page twilight sky + drifting clouds + blossom brush reveal of the user's exact sharp photo
 * followed by a luminous handwritten cursive name animation, matching the uploaded video.
 */
export const PhotoAsciiRevealWidget: React.FC<PhotoAsciiRevealWidgetProps> = ({
  photos,
  recipient,
  continueLabel = 'Continue →',
  onContinue,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const spawnPointerBlossomRef = useRef<((x: number, y: number) => void) | null>(
    null
  )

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
    setReady(false)

    const sakuraSprite = createSakuraSprite()
    const img = new Image()

    img.onload = () => {
      if (cancelled) return

      const viewW = window.innerWidth
      const viewH = window.innerHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 2)

      canvas.width = viewW * dpr
      canvas.height = viewH * dpr
      canvas.style.width = `${viewW}px`
      canvas.style.height = `${viewH}px`

      // Fit full photo clearly & large in upper-center above the bottom controls & clouds
      const maxPhotoW = Math.min(viewW * 0.9, 860)
      const maxPhotoH = viewH * 0.72
      const aspect = img.width / Math.max(1, img.height)

      let drawW = maxPhotoW
      let drawH = Math.round(drawW / aspect)
      if (drawH > maxPhotoH) {
        drawH = Math.round(maxPhotoH)
        drawW = Math.round(drawH * aspect)
      }
      const offsetX = Math.round((viewW - drawW) / 2)
      const offsetY = Math.round(
        Math.max(48, Math.min(viewH * 0.14, (viewH * 0.76 - drawH) / 2 + 24))
      )

      // Pre-render the FULL sharp photo with only a tiny ~6% soft border feather
      const featheredPhoto = document.createElement('canvas')
      featheredPhoto.width = drawW
      featheredPhoto.height = drawH
      const fctx = featheredPhoto.getContext('2d')
      if (!fctx) return

      fctx.imageSmoothingEnabled = true
      fctx.imageSmoothingQuality = 'high'
      fctx.drawImage(img, 0, 0, drawW, drawH)

      fctx.globalCompositeOperation = 'destination-in'
      const hFeather = fctx.createLinearGradient(0, 0, drawW, 0)
      hFeather.addColorStop(0, 'rgba(255,255,255,0)')
      hFeather.addColorStop(0.05, 'rgba(255,255,255,1)')
      hFeather.addColorStop(0.95, 'rgba(255,255,255,1)')
      hFeather.addColorStop(1, 'rgba(255,255,255,0)')
      fctx.fillStyle = hFeather
      fctx.fillRect(0, 0, drawW, drawH)

      const vFeather = fctx.createLinearGradient(0, 0, 0, drawH)
      vFeather.addColorStop(0, 'rgba(255,255,255,0)')
      vFeather.addColorStop(0.05, 'rgba(255,255,255,1)')
      vFeather.addColorStop(0.9, 'rgba(255,255,255,1)')
      vFeather.addColorStop(1, 'rgba(255,255,255,0)')
      fctx.fillStyle = vFeather
      fctx.fillRect(0, 0, drawW, drawH)
      fctx.globalCompositeOperation = 'source-over'

      // Dynamic reveal mask & painted layer
      const maskCanvas = document.createElement('canvas')
      maskCanvas.width = drawW
      maskCanvas.height = drawH
      const mctx = maskCanvas.getContext('2d')
      if (!mctx) return

      const composedPhoto = document.createElement('canvas')
      composedPhoto.width = drawW
      composedPhoto.height = drawH
      const cctx = composedPhoto.getContext('2d')
      if (!cctx) return

      // Precomputed organic outward reveal strokes
      const seeds: BrushSeed[] = Array.from({ length: 68 }, (_, i) => {
        const ring = i < 12 ? 0.12 : i < 34 ? 0.36 : 0.62
        return {
          angle: (i / 17) * Math.PI * 2 + (Math.random() - 0.5) * 0.55,
          distFactor: ring + Math.random() * 0.25,
          rFactor: 0.14 + Math.random() * 0.18,
          delay: ring * 1.9 + Math.random() * 0.45,
        }
      })
      const spawnedSeedBlossom = new Uint8Array(seeds.length)

      // Twinkling background stars
      const stars: TwinkleStar[] = Array.from({ length: 145 }, () => ({
        x: Math.random() * viewW,
        y: Math.random() * viewH * 0.85,
        r: 0.8 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
        speed: 0.02 + Math.random() * 0.035,
        driftX: (Math.random() - 0.5) * 0.08,
      }))

      // Fluffy layered clouds along lower sky
      const clouds: CloudPuff[] = [
        { xRatio: 0.14, yRatio: 0.74, rx: 190, ry: 72, speed: 6, alpha: 0.14, layer: 'back' },
        { xRatio: 0.46, yRatio: 0.68, rx: 230, ry: 82, speed: -4.5, alpha: 0.12, layer: 'back' },
        { xRatio: 0.82, yRatio: 0.73, rx: 210, ry: 75, speed: 5.5, alpha: 0.14, layer: 'back' },
        { xRatio: 0.1, yRatio: 0.88, rx: 220, ry: 96, speed: 8, alpha: 0.32, layer: 'front' },
        { xRatio: 0.32, yRatio: 0.91, rx: 250, ry: 105, speed: -6, alpha: 0.38, layer: 'front' },
        { xRatio: 0.55, yRatio: 0.89, rx: 260, ry: 102, speed: 7, alpha: 0.36, layer: 'front' },
        { xRatio: 0.78, yRatio: 0.91, rx: 240, ry: 108, speed: -7.5, alpha: 0.38, layer: 'front' },
        { xRatio: 0.96, yRatio: 0.88, rx: 200, ry: 92, speed: 5.5, alpha: 0.3, layer: 'front' },
      ]

      // Drifting blossoms
      const blossoms: BlossomParticle[] = Array.from({ length: 28 }, () => ({
        x: offsetX + Math.random() * drawW,
        y: offsetY + Math.random() * drawH,
        vx: (Math.random() - 0.5) * 0.55,
        vy: -0.25 - Math.random() * 0.45,
        size: 14 + Math.random() * 14,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.035,
        alpha: 0.55 + Math.random() * 0.35,
        decay: 0,
        ambient: true,
      }))

      spawnPointerBlossomRef.current = (px: number, py: number) => {
        if (blossoms.length > 90) return
        for (let k = 0; k < 2; k++) {
          blossoms.push({
            x: px + (Math.random() - 0.5) * 18,
            y: py + (Math.random() - 0.5) * 18,
            vx: (Math.random() - 0.5) * 1.4,
            vy: -0.7 - Math.random() * 0.9,
            size: 14 + Math.random() * 14,
            rot: Math.random() * Math.PI * 2,
            vr: (Math.random() - 0.5) * 0.07,
            alpha: 0.95,
            decay: 0.015,
            ambient: false,
          })
        }
      }

      const drawCloudLayer = (layer: 'back' | 'front', elapsed: number) => {
        for (const cl of clouds) {
          if (cl.layer !== layer) continue
          const cx =
            ((cl.xRatio * viewW + elapsed * cl.speed) % (viewW + cl.rx * 2)) -
            cl.rx * 0.2
          const cy = cl.yRatio * viewH
          const g = ctx.createRadialGradient(
            cx,
            cy,
            cl.rx * 0.1,
            cx,
            cy,
            cl.rx
          )
          g.addColorStop(0, `rgba(240, 238, 255, ${cl.alpha})`)
          g.addColorStop(0.55, `rgba(199, 194, 244, ${cl.alpha * 0.65})`)
          g.addColorStop(1, 'rgba(155, 148, 220, 0)')
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.ellipse(cx, cy, cl.rx, cl.ry, 0, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      const startTime = performance.now()
      let unlockedFlag = false

      const render = (now: number) => {
        if (cancelled) return
        const elapsed = (now - startTime) / 1000
        if (!unlockedFlag && elapsed > 2.3) {
          unlockedFlag = true
          setReady(true)
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

        // 1. Dreamy Indigo-Twilight Sky Gradient (matching video 00:04 - 00:21)
        const sky = ctx.createLinearGradient(0, 0, 0, viewH)
        sky.addColorStop(0, '#0c0f30')
        sky.addColorStop(0.45, '#252761')
        sky.addColorStop(0.78, '#4a4789')
        sky.addColorStop(1, '#7169ab')
        ctx.fillStyle = sky
        ctx.fillRect(0, 0, viewW, viewH)

        // 2. Twinkling Starry Sky
        for (const s of stars) {
          s.x += s.driftX
          s.phase += s.speed
          if (s.x < 0) s.x = viewW
          if (s.x > viewW) s.x = 0
          const a = 0.25 + (Math.sin(s.phase) * 0.5 + 0.5) * 0.65
          ctx.fillStyle = `rgba(255, 255, 255, ${a})`
          ctx.beginPath()
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
          ctx.fill()
        }

        // 3. Background Distant Clouds
        drawCloudLayer('back', elapsed)

        // 4. Organic Blossom-Brush Reveal of the FULL Uploaded Photo
        mctx.clearRect(0, 0, drawW, drawH)
        const maxDim = Math.max(drawW, drawH)

        for (let i = 0; i < seeds.length; i++) {
          const sd = seeds[i]
          const t = Math.max(0, Math.min(1, (elapsed - sd.delay * 0.65) / 0.85))
          if (t <= 0) continue

          const px =
            drawW * 0.5 + Math.cos(sd.angle) * (drawW * 0.58 * sd.distFactor)
          const py =
            drawH * 0.5 + Math.sin(sd.angle) * (drawH * 0.58 * sd.distFactor)
          const r = maxDim * (sd.rFactor + 0.14) * (1 - Math.pow(1 - t, 2.2))

          if (spawnedSeedBlossom[i] === 0 && t > 0.15) {
            spawnedSeedBlossom[i] = 1
            for (let b = 0; b < 2; b++) {
              blossoms.push({
                x: offsetX + px + (Math.random() - 0.5) * 26,
                y: offsetY + py + (Math.random() - 0.5) * 26,
                vx: (Math.random() - 0.5) * 1.1,
                vy: -0.4 - Math.random() * 0.75,
                size: 16 + Math.random() * 14,
                rot: Math.random() * Math.PI * 2,
                vr: (Math.random() - 0.5) * 0.06,
                alpha: 0.95,
                decay: 0.0085,
                ambient: false,
              })
            }
          }

          const rg = mctx.createRadialGradient(px, py, r * 0.25, px, py, r)
          rg.addColorStop(0, 'rgba(255,255,255,1)')
          rg.addColorStop(0.68, 'rgba(255,255,255,0.92)')
          rg.addColorStop(1, 'rgba(255,255,255,0)')
          mctx.fillStyle = rg
          mctx.beginPath()
          mctx.arc(px, py, r, 0, Math.PI * 2)
          mctx.fill()
        }

        // Smooth full-photo alpha completion so all 4 corners & edges reveal 100% cleanly
        if (elapsed > 1.75) {
          const fullAlpha = Math.min(1, (elapsed - 1.75) / 0.85)
          mctx.fillStyle = `rgba(255,255,255,${fullAlpha})`
          mctx.fillRect(0, 0, drawW, drawH)
        }

        cctx.globalCompositeOperation = 'source-over'
        cctx.clearRect(0, 0, drawW, drawH)
        cctx.drawImage(featheredPhoto, 0, 0)
        cctx.globalCompositeOperation = 'destination-in'
        cctx.drawImage(maskCanvas, 0, 0)
        cctx.globalCompositeOperation = 'source-over'

        ctx.drawImage(composedPhoto, offsetX, offsetY)

        // 5. Foreground Dreamy Clouds Hugging the Portrait Base
        drawCloudLayer('front', elapsed)

        // 6. Floating Cherry Blossoms Across Photo & Sky
        for (let i = blossoms.length - 1; i >= 0; i--) {
          const b = blossoms[i]
          b.x += b.vx + Math.sin(elapsed * 1.4 + b.rot) * 0.22
          b.y += b.vy
          b.rot += b.vr
          if (!b.ambient) {
            b.alpha -= b.decay
            if (b.alpha <= 0) {
              blossoms.splice(i, 1)
              continue
            }
          } else {
            if (b.y < offsetY - 30) {
              b.y = offsetY + drawH * 0.92
              b.x = offsetX + Math.random() * drawW
            }
          }

          ctx.save()
          ctx.globalAlpha = Math.max(0, b.alpha)
          ctx.translate(b.x, b.y)
          ctx.rotate(b.rot)
          ctx.drawImage(sakuraSprite, -b.size / 2, -b.size / 2, b.size, b.size)
          ctx.restore()
        }

        // 7. Luminous Handwritten Cursive Name Written Below Portrait (matching video 00:11 - 00:21)
        const nameDelay = 2.4
        if (elapsed > nameDelay) {
          const writeProgress = Math.min(1, (elapsed - nameDelay) / 1.45)
          const eased = 1 - Math.pow(1 - writeProgress, 2.2)
          const label = recipient.trim() || 'Someone Special'
          const fontSize = Math.max(40, Math.min(68, Math.round(viewW * 0.06)))
          const nameY = Math.min(viewH - 94, offsetY + drawH + 14)

          ctx.save()
          ctx.font = `400 ${fontSize}px "Great Vibes", "Dancing Script", Pacifico, Georgia, cursive`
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

          ctx.shadowColor = 'rgba(255, 220, 245, 0.92)'
          ctx.shadowBlur = 18
          ctx.fillStyle = '#ffffff'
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
  }, [activePhoto?.dataUrl, recipient, replayCount])

  if (!activePhoto) return null

  return (
    <div className="fixed inset-0 z-[25] bg-[#0c0f30] overflow-hidden select-none">
      {/* Full-Viewport Twilight Clouds, Sharp Photo Blossom Reveal & Cursive Name Canvas */}
      <canvas
        ref={canvasRef}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          spawnPointerBlossomRef.current?.(
            e.clientX - rect.left,
            e.clientY - rect.top
          )
        }}
        className="block w-full h-full cursor-pointer"
      />

      {/* Floating Bottom Controls */}
      <div className="pointer-events-none fixed bottom-5 left-0 right-0 z-30 flex flex-wrap items-center justify-center gap-3 px-4">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 rounded-full bg-black/45 backdrop-blur-md border border-white/20 px-4 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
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
            onClick={() => setReplayCount((c) => c + 1)}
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
