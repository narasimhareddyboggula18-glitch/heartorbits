import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { ArrowRight } from 'lucide-react'
import { OCCASION_TEMPLATES, WishConfig } from '../types'
import { soundEngine } from '../utils/soundEngine'

interface BouquetShowcaseProps {
  config: WishConfig
  onContinue: () => void
  onTriggerBurst: () => void
}

function createPetalTexture(isBlush: boolean): THREE.Texture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size * 0.45,
      size * 0.45,
      6,
      size * 0.5,
      size * 0.5,
      size * 0.48
    )
    if (isBlush) {
      grad.addColorStop(0, '#fbcfe8')
      grad.addColorStop(0.55, '#f472b6')
      grad.addColorStop(1, '#be185d')
    } else {
      grad.addColorStop(0, '#ef4444')
      grad.addColorStop(0.55, '#b91c1c')
      grad.addColorStop(1, '#5c0a14')
    }

    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.moveTo(size * 0.5, size * 0.08)
    ctx.bezierCurveTo(
      size * 0.86,
      size * 0.18,
      size * 0.92,
      size * 0.68,
      size * 0.54,
      size * 0.92
    )
    ctx.bezierCurveTo(
      size * 0.14,
      size * 0.82,
      size * 0.12,
      size * 0.24,
      size * 0.5,
      size * 0.08
    )
    ctx.closePath()
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

export const BouquetShowcase: React.FC<BouquetShowcaseProps> = ({
  config,
  onContinue,
  onTriggerBurst,
}) => {
  const recipient = config.recipientName.trim() || 'Someone Special'
  const sender = config.senderName.trim()
  const template = OCCASION_TEMPLATES[config.occasion]
  const isLightTheme =
    template.bouquetTheme === 'blush' || template.bouquetTheme === 'peach'

  // Intro bloom sequence -> Bouquet Showcase
  const [animPhase, setAnimPhase] = useState<
    'vortex' | 'bloom' | 'dive' | 'bouquet'
  >('vortex')
  const animPhaseRef = useRef<'vortex' | 'bloom' | 'dive' | 'bouquet'>('vortex')

  const canvasMountRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    animPhaseRef.current = animPhase
  }, [animPhase])

  useEffect(() => {
    setAnimPhase('vortex')
    const t1 = window.setTimeout(() => setAnimPhase('bloom'), 650)
    const t2 = window.setTimeout(() => setAnimPhase('dive'), 1750)
    const t3 = window.setTimeout(() => {
      setAnimPhase('bouquet')
      soundEngine.playUnlockChime()
      onTriggerBurst()
    }, 2480)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Three.js Petals: vortex on intro, and ONLY spawn & drift petals when cursor moves on bouquet page
  useEffect(() => {
    const container = canvasMountRef.current
    if (!container) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      48,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    )
    camera.position.set(0, 0, 12)

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    container.appendChild(renderer.domElement)

    const petalTex = createPetalTexture(isLightTheme)
    const petalGeo = new THREE.PlaneGeometry(0.62, 0.72)

    interface IntroPetal {
      mesh: THREE.Mesh
      angle: number
      radius: number
      speed: number
      rx: number
      ry: number
      rz: number
    }
    const introPetals: IntroPetal[] = []

    for (let i = 0; i < 42; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: petalTex,
        transparent: true,
        opacity: i < 10 ? 0.65 : 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
      const mesh = new THREE.Mesh(petalGeo, mat)
      mesh.scale.setScalar(i < 10 ? 1.35 : 0.5 + Math.random() * 0.55)
      const angle = Math.random() * Math.PI * 2
      const radius = 2.4 + Math.random() * 7.2
      mesh.position.set(
        Math.cos(angle) * radius,
        Math.sin(angle) * radius * 0.75,
        (Math.random() - 0.5) * 6
      )
      scene.add(mesh)
      introPetals.push({
        mesh,
        angle,
        radius,
        speed: 0.025 + Math.random() * 0.03,
        rx: (Math.random() - 0.5) * 0.035,
        ry: (Math.random() - 0.5) * 0.035,
        rz: (Math.random() - 0.5) * 0.03,
      })
    }

    // Cursor-only spawned rose petals for the Bouquet page
    interface CursorPetal {
      mesh: THREE.Mesh
      mat: THREE.MeshBasicMaterial
      vx: number
      vy: number
      vz: number
      rx: number
      ry: number
      rz: number
      life: number
    }
    const cursorPetals: CursorPetal[] = []
    let lastSpawn = 0
    let prevPointer = { x: 0, y: 0 }

    const spawnCursorPetals = (nx: number, ny: number, dx: number, dy: number) => {
      // Convert normalized cursor (-1..1) to world space at z=0
      const halfH = Math.tan((48 * Math.PI) / 360) * 12
      const halfW = halfH * camera.aspect
      const wx = nx * halfW
      const wy = ny * halfH

      for (let i = 0; i < 2; i++) {
        if (cursorPetals.length > 65) {
          const old = cursorPetals.shift()
          if (old) {
            scene.remove(old.mesh)
            old.mat.dispose()
          }
        }
        const mat = new THREE.MeshBasicMaterial({
          map: petalTex,
          transparent: true,
          opacity: 0.95,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
        const mesh = new THREE.Mesh(petalGeo, mat)
        mesh.scale.setScalar(0.55 + Math.random() * 0.65)
        mesh.position.set(
          wx + (Math.random() - 0.5) * 0.45,
          wy + (Math.random() - 0.5) * 0.45,
          (Math.random() - 0.5) * 2
        )
        mesh.rotation.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        )
        scene.add(mesh)
        cursorPetals.push({
          mesh,
          mat,
          vx: dx * 0.14 + (Math.random() - 0.5) * 0.04,
          vy: dy * 0.14 - 0.015 - Math.random() * 0.025,
          vz: (Math.random() - 0.5) * 0.025,
          rx: (Math.random() - 0.5) * 0.05,
          ry: (Math.random() - 0.5) * 0.05,
          rz: (Math.random() - 0.5) * 0.05,
          life: 1.0,
        })
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1
      const ny = -(e.clientY / window.innerHeight) * 2 + 1
      const dx = nx - prevPointer.x
      const dy = ny - prevPointer.y
      prevPointer = { x: nx, y: ny }

      if (animPhaseRef.current === 'bouquet') {
        const now = performance.now()
        if (now - lastSpawn > 28) {
          lastSpawn = now
          spawnCursorPetals(nx, ny, dx, dy)
        }
      }
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })

    const onResize = () => {
      if (!container) return
      camera.aspect = container.clientWidth / container.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(container.clientWidth, container.clientHeight)
    }
    window.addEventListener('resize', onResize)

    let rafId = 0
    const animate = () => {
      rafId = requestAnimationFrame(animate)
      const phase = animPhaseRef.current

      if (phase === 'bouquet') {
        introPetals.forEach((p) => {
          p.mesh.visible = false
        })
        for (let i = cursorPetals.length - 1; i >= 0; i--) {
          const cp = cursorPetals[i]
          cp.mesh.position.x += cp.vx
          cp.mesh.position.y += cp.vy
          cp.mesh.position.z += cp.vz
          cp.vy -= 0.0007
          cp.vx *= 0.98
          cp.mesh.rotation.x += cp.rx
          cp.mesh.rotation.y += cp.ry
          cp.mesh.rotation.z += cp.rz
          cp.life -= 0.015
          cp.mat.opacity = Math.max(0, cp.life)
          if (cp.life <= 0) {
            scene.remove(cp.mesh)
            cp.mat.dispose()
            cursorPetals.splice(i, 1)
          }
        }
      } else {
        introPetals.forEach((p) => {
          p.mesh.visible = true
          p.mesh.rotation.x += p.rx
          p.mesh.rotation.y += p.ry
          p.mesh.rotation.z += p.rz
          if (phase === 'vortex' || phase === 'bloom') {
            p.angle += p.speed * 1.45
            p.radius = Math.max(0.25, p.radius * 0.968)
            p.mesh.position.x = Math.cos(p.angle) * p.radius
            p.mesh.position.y = Math.sin(p.angle) * p.radius * 0.78
          } else if (phase === 'dive') {
            p.mesh.position.z += 0.32
            p.mesh.position.x *= 1.05
            p.mesh.position.y *= 1.05
          }
        })
      }

      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('resize', onResize)
      petalGeo.dispose()
      petalTex.dispose()
      introPetals.forEach((p) => (p.mesh.material as THREE.Material).dispose())
      cursorPetals.forEach((cp) => cp.mat.dispose())
      renderer.dispose()
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [isLightTheme])

  return (
    <div
      className="relative z-10 min-h-screen w-full overflow-hidden transition-colors duration-700"
      style={{
        background:
          animPhase !== 'bouquet'
            ? '#f5f2ec'
            : isLightTheme
              ? 'radial-gradient(circle at 68% 48%, #f7f2eb 0%, #f3ece3 60%, #ebe2d7 100%)'
              : 'radial-gradient(circle at 68% 48%, #0e241d 0%, #091a15 58%, #040d0a 100%)',
      }}
    >
      {/* Petals Canvas Layer */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 z-20 pointer-events-none"
      />

      {animPhase !== 'bouquet' ? (
        /* Blooming Rose Vortex -> Zoom Dive */
        <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 text-center">
          <div
            className="relative flex items-center justify-center transition-all ease-in-out"
            style={{
              transitionDuration: animPhase === 'dive' ? '750ms' : '950ms',
              transform:
                animPhase === 'vortex'
                  ? 'scale(0.18) rotate(-35deg)'
                  : animPhase === 'bloom'
                    ? 'scale(1) rotate(8deg)'
                    : 'scale(6.8) rotate(32deg)',
              opacity: animPhase === 'vortex' ? 0.35 : 1,
            }}
          >
            <img
              src="/assets/rose-bloom.jpg"
              alt="Blooming crimson rose"
              className="w-72 h-72 sm:w-96 sm:h-96 object-contain select-none"
              style={{
                mixBlendMode: 'multiply',
                WebkitMaskImage:
                  'radial-gradient(circle at 50% 50%, black 52%, transparent 74%)',
                maskImage:
                  'radial-gradient(circle at 50% 50%, black 52%, transparent 74%)',
              }}
            />
          </div>
        </div>
      ) : (
        /* Editorial Font Strictly on Left + Huge Rose Bouquet Strictly on Right */
        <div className="relative z-10 min-h-screen w-full max-w-7xl mx-auto flex items-center px-5 sm:px-10 lg:px-14 pt-16 pb-8">
          <div className="w-full grid grid-cols-12 items-center gap-4 sm:gap-6">
            {/* Left Side: Editorial Typography */}
            <div className="relative z-20 col-span-5 text-left space-y-4 sm:space-y-5 animate-card-3d">
              <p
                className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.24em] ${
                  isLightTheme ? 'text-rose-700' : 'text-rose-400'
                }`}
              >
                {template.bouquetTag(recipient)}
              </p>

              <h1 className="leading-[0.93] tracking-tight">
                <span
                  className={`block font-serifDisplay font-semibold text-3xl sm:text-5xl lg:text-7xl ${
                    isLightTheme ? 'text-[#261419]' : 'text-white'
                  }`}
                >
                  {template.bouquetHeadlinePre}
                </span>
                <span
                  className={`block font-serifDisplay italic text-3xl sm:text-5xl lg:text-7xl mt-1 ${
                    isLightTheme ? 'text-rose-700' : 'text-rose-300'
                  }`}
                >
                  {template.bouquetHeadlineItalic}
                </span>
              </h1>

              <p
                className={`text-xs sm:text-sm lg:text-base leading-relaxed max-w-md ${
                  isLightTheme ? 'text-[#4e343b]' : 'text-emerald-50/85'
                }`}
              >
                {template.bouquetMatter(recipient, sender)}
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUnlockChime()
                    onContinue()
                  }}
                  className={`inline-flex items-center gap-2 rounded-full px-6 sm:px-7 py-3 text-xs sm:text-sm font-bold uppercase tracking-[0.16em] transition-all shadow-lg ${
                    isLightTheme
                      ? 'bg-[#261419] hover:bg-rose-900 text-white'
                      : 'bg-rose-600 hover:bg-rose-500 text-white shadow-[0_0_28px_rgba(225,29,72,0.5)]'
                  }`}
                >
                  <span>Continue ✨</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Right Side: Huge Photorealistic Rose Bouquet */}
            <div className="col-span-7 flex items-center justify-end">
              <div className="relative w-60 h-60 sm:w-[440px] sm:h-[440px] lg:w-[600px] lg:h-[600px] xl:w-[660px] xl:h-[660px] animate-float-gentle">
                <img
                  src={
                    isLightTheme
                      ? '/assets/bouquet-blush.jpg'
                      : '/assets/bouquet-red.jpg'
                  }
                  alt={
                    isLightTheme
                      ? 'Blush pink rose bouquet'
                      : 'Scarlet red rose bouquet'
                  }
                  className="w-full h-full object-contain select-none"
                  style={{
                    mixBlendMode: isLightTheme ? 'multiply' : 'lighten',
                    WebkitMaskImage:
                      'radial-gradient(ellipse 72% 72% at 50% 50%, black 56%, transparent 96%)',
                    maskImage:
                      'radial-gradient(ellipse 72% 72% at 50% 50%, black 56%, transparent 96%)',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
