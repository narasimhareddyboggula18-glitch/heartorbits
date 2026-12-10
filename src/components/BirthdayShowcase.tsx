import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { ArrowRight, Flame, Gift, Sparkles } from 'lucide-react'
import { WishConfig } from '../types'
import { soundEngine } from '../utils/soundEngine'

interface BirthdayShowcaseProps {
  config: WishConfig
  mode: 'birthday' | 'special'
  onContinue: () => void
  onTriggerBurst: () => void
}

type BirthdayStep = 'gift' | 'balloons' | 'cake' | 'heart'

export const BirthdayShowcase: React.FC<BirthdayShowcaseProps> = ({
  config,
  mode,
  onContinue,
  onTriggerBurst,
}) => {
  const recipient = config.recipientName.trim() || 'Someone Special'
  const sender = config.senderName.trim()

  const [step, setStep] = useState<BirthdayStep>('gift')
  const stepRef = useRef<BirthdayStep>('gift')
  const [candlesLit, setCandlesLit] = useState(true)
  const candlesLitRef = useRef(true)
  const mountRef = useRef<HTMLDivElement | null>(null)
  const celebrateBurstRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    stepRef.current = step
  }, [step])

  useEffect(() => {
    candlesLitRef.current = candlesLit
  }, [candlesLit])

  // Auto-advance Gift -> Balloons -> Cake (or Heart for 'special')
  useEffect(() => {
    if (step === 'gift') {
      const t = window.setTimeout(() => {
        soundEngine.playUnlockChime()
        celebrateBurstRef.current?.()
        setStep('balloons')
      }, 2400)
      return () => clearTimeout(t)
    }
    if (step === 'balloons') {
      const t = window.setTimeout(() => {
        soundEngine.playUnlockChime()
        celebrateBurstRef.current?.()
        setStep(mode === 'birthday' ? 'cake' : 'heart')
      }, 2600)
      return () => clearTimeout(t)
    }
  }, [step, mode])

  const handleBlowCandles = () => {
    if (!candlesLit) return
    setCandlesLit(false)
    soundEngine.playCelebration()
    celebrateBurstRef.current?.()
    onTriggerBurst()
    window.setTimeout(() => {
      setStep('heart')
      soundEngine.playCelebration()
      celebrateBurstRef.current?.()
    }, 950)
  }

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      44,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    )
    camera.position.set(0, 0.35, 9.2)

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    container.appendChild(renderer.domElement)

    // Studio Lighting for Glossy 3D Balloons, Gift, Cake & Heart
    const ambient = new THREE.AmbientLight(0xfce7f3, 1.05)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.1)
    keyLight.position.set(4, 7, 7)
    scene.add(keyLight)

    const pinkRim = new THREE.PointLight(0xf472b6, 3.0, 22)
    pinkRim.position.set(-5, 2, 5)
    scene.add(pinkRim)

    const coolFill = new THREE.DirectionalLight(0xddd6fe, 0.9)
    coolFill.position.set(0, -4, 4)
    scene.add(coolFill)

    // --- 1. 3D GIFT BOX GROUP ---
    const giftGroup = new THREE.Group()
    const boxMat = new THREE.MeshStandardMaterial({
      color: 0xfbcfe8,
      roughness: 0.38,
      metalness: 0.06,
    })
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0xec4899,
      roughness: 0.28,
      metalness: 0.25,
    })
    const baseBox = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.65, 2.1), boxMat)
    baseBox.position.y = -0.25
    giftGroup.add(baseBox)

    const rib1 = new THREE.Mesh(
      new THREE.BoxGeometry(2.16, 1.68, 0.32),
      ribbonMat
    )
    rib1.position.y = -0.25
    giftGroup.add(rib1)

    const rib2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 1.68, 2.16),
      ribbonMat
    )
    rib2.position.y = -0.25
    giftGroup.add(rib2)

    const lidGroup = new THREE.Group()
    const lid = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.42, 2.26), boxMat)
    lid.position.y = 0.72
    lidGroup.add(lid)

    const lidRib1 = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.45, 0.34),
      ribbonMat
    )
    lidRib1.position.y = 0.72
    lidGroup.add(lidRib1)

    const lidRib2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.45, 2.3),
      ribbonMat
    )
    lidRib2.position.y = 0.72
    lidGroup.add(lidRib2)

    // Bow loops on lid
    const bowGeo = new THREE.TorusGeometry(0.34, 0.09, 14, 28)
    const b1 = new THREE.Mesh(bowGeo, ribbonMat)
    b1.position.set(-0.34, 1.15, 0)
    b1.rotation.set(0.3, 0, 0.4)
    lidGroup.add(b1)

    const b2 = new THREE.Mesh(bowGeo, ribbonMat)
    b2.position.set(0.34, 1.15, 0)
    b2.rotation.set(0.3, 0, -0.4)
    lidGroup.add(b2)

    giftGroup.add(lidGroup)
    scene.add(giftGroup)

    // --- 2. 3D PASTEL BALLOONS GROUP ---
    const balloonsGroup = new THREE.Group()
    balloonsGroup.visible = false
    const balloonSpecs: { x: number; y: number; z: number; color: number; scale: number }[] = [
      { x: 0, y: 0.45, z: 0.3, color: 0xfbcfe8, scale: 1.05 }, // blush pink center
      { x: -1.35, y: 0.2, z: -0.2, color: 0xa7f3d0, scale: 0.88 }, // mint
      { x: 1.35, y: 0.25, z: -0.15, color: 0xbae6fd, scale: 0.9 }, // baby blue
      { x: -0.68, y: -0.35, z: 0.45, color: 0xfef3c7, scale: 0.82 }, // cream yellow
      { x: 0.72, y: -0.3, z: 0.4, color: 0xe9d5ff, scale: 0.84 }, // lavender
    ]
    const balloonGeo = new THREE.SphereGeometry(0.72, 32, 32)
    balloonGeo.scale(0.92, 1.14, 0.92)
    const stringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.5,
    })

    const balloonMeshes: { grp: THREE.Group; baseY: number; phase: number }[] = []
    balloonSpecs.forEach((b, idx) => {
      const grp = new THREE.Group()
      const mat = new THREE.MeshPhysicalMaterial({
        color: b.color,
        roughness: 0.18,
        metalness: 0.05,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
      })
      const mesh = new THREE.Mesh(balloonGeo, mat)
      mesh.scale.setScalar(b.scale)
      grp.add(mesh)

      const str = new THREE.Mesh(
        new THREE.CylinderGeometry(0.01, 0.01, 2.2, 6),
        stringMat
      )
      str.position.y = -1.75 * b.scale
      grp.add(str)

      grp.position.set(b.x, b.y, b.z)
      balloonsGroup.add(grp)
      balloonMeshes.push({ grp, baseY: b.y, phase: idx * 1.1 })
    })
    scene.add(balloonsGroup)

    // --- 3. 3D BIRTHDAY CAKE WITH 3 CANDLES ---
    const cakeGroup = new THREE.Group()
    cakeGroup.visible = false
    const cakeFrostingMat = new THREE.MeshStandardMaterial({
      color: 0xfff5f9,
      roughness: 0.45,
    })
    const cakePinkMat = new THREE.MeshStandardMaterial({
      color: 0xf9a8d4,
      roughness: 0.42,
    })

    const bottomTier = new THREE.Mesh(
      new THREE.CylinderGeometry(1.65, 1.7, 0.95, 40),
      cakeFrostingMat
    )
    bottomTier.position.y = -0.65
    cakeGroup.add(bottomTier)

    const bottomBand = new THREE.Mesh(
      new THREE.CylinderGeometry(1.68, 1.72, 0.2, 40),
      cakePinkMat
    )
    bottomBand.position.y = -1.0
    cakeGroup.add(bottomBand)

    const topTier = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.16, 0.78, 36),
      cakePinkMat
    )
    topTier.position.y = 0.2
    cakeGroup.add(topTier)

    // Scalloped frosting pearls around cake rims
    const pearlGeo = new THREE.SphereGeometry(0.11, 12, 12)
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2
      const p1 = new THREE.Mesh(pearlGeo, cakeFrostingMat)
      p1.position.set(Math.cos(a) * 1.12, 0.58, Math.sin(a) * 1.12)
      cakeGroup.add(p1)

      const p2 = new THREE.Mesh(pearlGeo, cakePinkMat)
      p2.position.set(Math.cos(a) * 1.62, -0.18, Math.sin(a) * 1.62)
      cakeGroup.add(p2)
    }

    // 3 Candles + Animated Flames
    const candleGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.62, 14)
    const candleMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.35,
    })
    const flameGeo = new THREE.ConeGeometry(0.08, 0.24, 14)
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xfde047 })
    const flames: THREE.Mesh[] = []

    const candlePositions = [-0.42, 0, 0.42]
    candlePositions.forEach((cx, idx) => {
      const candle = new THREE.Mesh(candleGeo, candleMat)
      candle.position.set(cx, 0.88, idx === 1 ? 0.15 : -0.08)
      cakeGroup.add(candle)

      const flame = new THREE.Mesh(flameGeo, flameMat)
      flame.position.set(cx, 1.32, idx === 1 ? 0.15 : -0.08)
      cakeGroup.add(flame)
      flames.push(flame)
    })

    const candleGlow = new THREE.PointLight(0xfbbf24, 2.2, 6)
    candleGlow.position.set(0, 1.5, 0.3)
    cakeGroup.add(candleGlow)
    scene.add(cakeGroup)

    // --- 4. 3D GLOSSY PINK HEART BALLOON FINALE ---
    const heartGroup = new THREE.Group()
    heartGroup.visible = false
    const heartShape = new THREE.Shape()
    heartShape.moveTo(0, -0.95)
    heartShape.bezierCurveTo(0.2, -0.95, 1.35, -0.2, 1.35, 0.55)
    heartShape.bezierCurveTo(1.35, 1.15, 0.72, 1.45, 0.15, 1.02)
    heartShape.bezierCurveTo(0.05, 0.94, 0, 0.85, 0, 0.85)
    heartShape.bezierCurveTo(0, 0.85, -0.05, 0.94, -0.15, 1.02)
    heartShape.bezierCurveTo(-0.72, 1.45, -1.35, 1.15, -1.35, 0.55)
    heartShape.bezierCurveTo(-1.35, -0.2, -0.2, -0.95, 0, -0.95)

    const heartGeo = new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.45,
      bevelEnabled: true,
      bevelSegments: 8,
      steps: 2,
      bevelSize: 0.24,
      bevelThickness: 0.26,
    })
    heartGeo.center()

    const heartMat = new THREE.MeshPhysicalMaterial({
      color: 0xf9a8d4,
      emissive: 0x9d174d,
      emissiveIntensity: 0.22,
      roughness: 0.16,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    })
    const heartMesh = new THREE.Mesh(heartGeo, heartMat)
    heartMesh.scale.setScalar(1.22)
    heartGroup.add(heartMesh)

    // Flanking mint & baby-blue side balloons
    const sideMint = new THREE.Mesh(
      balloonGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0xa7f3d0,
        roughness: 0.18,
        clearcoat: 0.9,
      })
    )
    sideMint.position.set(-1.65, -0.1, -0.75)
    sideMint.scale.setScalar(0.82)
    heartGroup.add(sideMint)

    const sideBlue = new THREE.Mesh(
      balloonGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        roughness: 0.18,
        clearcoat: 0.9,
      })
    )
    sideBlue.position.set(1.65, -0.05, -0.75)
    sideBlue.scale.setScalar(0.84)
    heartGroup.add(sideBlue)

    scene.add(heartGroup)

    // --- 5. SWIRLING 3D CONFETTI & RIBBONS ---
    const confettiColors = [0xf472b6, 0xfde68a, 0xa7f3d0, 0xbae6fd, 0xffffff]
    const confettiGeo = new THREE.PlaneGeometry(0.16, 0.26)
    const confettiItems: {
      mesh: THREE.Mesh
      vx: number
      vy: number
      rx: number
      ry: number
    }[] = []
    for (let i = 0; i < 65; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: confettiColors[i % confettiColors.length],
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
      })
      const mesh = new THREE.Mesh(confettiGeo, mat)
      mesh.position.set(
        (Math.random() - 0.5) * 11,
        (Math.random() - 0.5) * 7,
        (Math.random() - 0.5) * 4
      )
      mesh.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      )
      scene.add(mesh)
      confettiItems.push({
        mesh,
        vx: (Math.random() - 0.5) * 0.02,
        vy: -0.015 - Math.random() * 0.018,
        rx: (Math.random() - 0.5) * 0.06,
        ry: (Math.random() - 0.5) * 0.06,
      })
    }

    celebrateBurstRef.current = () => {
      confettiItems.forEach((c) => {
        c.mesh.position.set(
          (Math.random() - 0.5) * 2.2,
          (Math.random() - 0.5) * 1.5,
          (Math.random() - 0.5) * 2
        )
        c.vx = (Math.random() - 0.5) * 0.14
        c.vy = 0.04 + Math.random() * 0.09
      })
    }

    const pointer = { x: 0, y: 0 }
    let targetZoom = 9.2
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1
    }
    const onWheel = (e: WheelEvent) => {
      targetZoom = Math.min(13, Math.max(5.5, targetZoom + e.deltaY * 0.005))
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('wheel', onWheel, { passive: true })

    const onResize = () => {
      if (!container) return
      camera.aspect = container.clientWidth / container.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(container.clientWidth, container.clientHeight)
    }
    window.addEventListener('resize', onResize)

    let rafId = 0
    const clock = new THREE.Clock()

    const animate = () => {
      rafId = requestAnimationFrame(animate)
      const t = clock.getElapsedTime()
      const current = stepRef.current

      giftGroup.visible = current === 'gift'
      balloonsGroup.visible = current === 'balloons'
      cakeGroup.visible = current === 'cake'
      heartGroup.visible = current === 'heart'

      if (current === 'gift') {
        giftGroup.rotation.y = t * 0.65 + pointer.x * 0.35
        giftGroup.position.y = -0.35 + Math.sin(t * 2) * 0.12
        // Gentle lid bounce
        lidGroup.position.y = Math.max(0, Math.sin(t * 2.4) * 0.18)
        lidGroup.rotation.z = Math.sin(t * 2.4) * 0.05
      } else if (current === 'balloons') {
        balloonsGroup.rotation.y = pointer.x * 0.3 + Math.sin(t * 0.5) * 0.12
        balloonMeshes.forEach((b) => {
          b.grp.position.y = b.baseY + Math.sin(t * 1.8 + b.phase) * 0.16
        })
      } else if (current === 'cake') {
        cakeGroup.rotation.y = t * 0.35 + pointer.x * 0.4
        cakeGroup.position.y = -0.25 + Math.sin(t * 1.4) * 0.06
        const lit = candlesLitRef.current
        candleGlow.intensity = lit ? 2.0 + Math.sin(t * 14) * 0.45 : 0
        flames.forEach((f, idx) => {
          f.visible = lit
          if (lit) {
            f.scale.set(
              1 + Math.sin(t * 18 + idx) * 0.14,
              1 + Math.cos(t * 22 + idx) * 0.18,
              1
            )
          }
        })
      } else if (current === 'heart') {
        heartGroup.rotation.y = Math.sin(t * 0.9) * 0.28 + pointer.x * 0.35
        heartGroup.position.y = -0.15 + Math.sin(t * 1.8) * 0.12
        const beat = 1.2 + Math.sin(t * 3.2) * 0.04
        heartMesh.scale.setScalar(beat)
      }

      confettiItems.forEach((c) => {
        c.mesh.position.x += c.vx + pointer.x * 0.01
        c.mesh.position.y += c.vy
        c.mesh.rotation.x += c.rx
        c.mesh.rotation.y += c.ry
        c.vy = Math.max(-0.025, c.vy - 0.0012)
        c.vx *= 0.985
        if (c.mesh.position.y < -4.5) {
          c.mesh.position.y = 4.6
          c.mesh.position.x = (Math.random() - 0.5) * 11
          c.vy = -0.014 - Math.random() * 0.016
        }
      })

      camera.position.x += (pointer.x * 0.65 - camera.position.x) * 0.06
      camera.position.y += (0.35 + pointer.y * 0.4 - camera.position.y) * 0.06
      camera.position.z += (targetZoom - camera.position.z) * 0.08
      camera.lookAt(0, 0, 0)

      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('resize', onResize)
      boxMat.dispose()
      ribbonMat.dispose()
      balloonGeo.dispose()
      stringMat.dispose()
      pearlGeo.dispose()
      candleGeo.dispose()
      candleMat.dispose()
      flameGeo.dispose()
      flameMat.dispose()
      heartGeo.dispose()
      heartMat.dispose()
      confettiGeo.dispose()
      confettiItems.forEach((c) => (c.mesh.material as THREE.Material).dispose())
      renderer.dispose()
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return (
    <div
      className="relative z-10 min-h-screen w-full overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% 42%, #4a2a5c 0%, #271439 54%, #12071e 100%)',
      }}
    >
      {/* 3D WebGL Celebration Stage */}
      <div
        ref={mountRef}
        className="fixed inset-0 z-10 pointer-events-none"
      />

      {/* Video-Matched Editorial Overlay */}
      <div className="relative z-20 min-h-screen flex flex-col items-center justify-between px-4 pt-24 pb-12 text-center pointer-events-none">
        {/* Top Headline matching video ("Just for you.", "More joy.", "Make a wish.", "Happy birthday!") */}
        <div key={step} className="animate-card-3d max-w-2xl">
          <p className="text-[11px] uppercase tracking-[0.28em] text-pink-200/75 mb-2">
            {mode === 'birthday' ? `For ${recipient}` : `Especially for ${recipient}`}
            {sender ? ` • From ${sender}` : ''}
          </p>

          {step === 'gift' && (
            <h1 className="font-sans font-bold text-4xl sm:text-6xl text-white tracking-tight">
              Just for{' '}
              <span className="font-serifDisplay italic font-semibold text-pink-200">
                you.
              </span>
            </h1>
          )}

          {step === 'balloons' && (
            <h1 className="font-sans font-bold text-4xl sm:text-6xl text-white tracking-tight">
              More{' '}
              <span className="font-serifDisplay italic font-semibold text-pink-200">
                joy.
              </span>
            </h1>
          )}

          {step === 'cake' && (
            <h1 className="font-sans font-bold text-4xl sm:text-6xl text-white tracking-tight">
              Make a{' '}
              <span className="font-serifDisplay italic font-semibold text-pink-200">
                wish.
              </span>
            </h1>
          )}

          {step === 'heart' && (
            <h1 className="font-sans font-bold text-4xl sm:text-6xl text-white tracking-tight">
              {mode === 'birthday' ? (
                <>
                  Happy{' '}
                  <span className="font-serifDisplay italic font-semibold text-pink-200">
                    birthday, {recipient}!
                  </span>
                </>
              ) : (
                <>
                  You are{' '}
                  <span className="font-serifDisplay italic font-semibold text-pink-200">
                    special, {recipient}!
                  </span>
                </>
              )}
            </h1>
          )}
        </div>

        {/* Bottom Interactive Action matching video */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
          {step === 'gift' && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUnlockChime()
                celebrateBurstRef.current?.()
                setStep('balloons')
              }}
              className="inline-flex items-center gap-2 rounded-full bg-white/15 hover:bg-white/25 border border-pink-200/40 px-6 py-2.5 text-xs sm:text-sm font-semibold text-white backdrop-blur-md transition"
            >
              <Gift className="w-4 h-4 text-pink-200" />
              <span>Unwrap Gift</span>
            </button>
          )}

          {step === 'balloons' && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUnlockChime()
                celebrateBurstRef.current?.()
                setStep(mode === 'birthday' ? 'cake' : 'heart')
              }}
              className="inline-flex items-center gap-2 rounded-full bg-white/15 hover:bg-white/25 border border-pink-200/40 px-6 py-2.5 text-xs sm:text-sm font-semibold text-white backdrop-blur-md transition"
            >
              <Sparkles className="w-4 h-4 text-pink-200" />
              <span>Continue</span>
            </button>
          )}

          {step === 'cake' && (
            <button
              type="button"
              onClick={handleBlowCandles}
              className="btn-pink-glow inline-flex items-center gap-2 rounded-full px-7 py-3 text-xs sm:text-sm font-semibold text-white"
            >
              <Flame className="w-4 h-4 text-amber-200" />
              <span>
                {candlesLit ? 'Blow out the candles' : 'Making magic...'}
              </span>
            </button>
          )}

          {step === 'heart' && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUnlockChime()
                onContinue()
              }}
              className="btn-pink-glow inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm sm:text-base font-semibold text-white"
            >
              <span>Continue ✨</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
