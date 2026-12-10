import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { soundEngine } from '../utils/soundEngine'

interface RoseEntryPageProps {
  onUnlockDetails: () => void
}

function createCrimsonPetalTexture(): THREE.Texture {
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
    grad.addColorStop(0, '#ef4444')
    grad.addColorStop(0.55, '#b91c1c')
    grad.addColorStop(1, '#5c0a14')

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

export const RoseEntryPage: React.FC<RoseEntryPageProps> = ({
  onUnlockDetails,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const [zoomProgress, setZoomProgress] = useState(0)
  const [diving, setDiving] = useState(false)
  const divingRef = useRef(false)
  const zoomRef = useRef(0)

  const triggerDive = () => {
    if (divingRef.current) return
    divingRef.current = true
    setDiving(true)
    setZoomProgress(1)
    soundEngine.playUnlockChime()
    window.setTimeout(() => {
      onUnlockDetails()
    }, 760)
  }

  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (divingRef.current) return
      // Zooming in (scrolling up / negative deltaY, or trackpad pinch)
      if (e.deltaY < 0) {
        const next = Math.min(1, zoomRef.current + Math.abs(e.deltaY) * 0.0042)
        zoomRef.current = next
        setZoomProgress(next)
        if (next >= 0.85) {
          triggerDive()
        }
      } else if (e.deltaY > 0 && zoomRef.current > 0) {
        const next = Math.max(0, zoomRef.current - e.deltaY * 0.0025)
        zoomRef.current = next
        setZoomProgress(next)
      }
    }

    let pinchStart: number | null = null
    const getDist = (a: Touch, b: Touch) =>
      Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        pinchStart = getDist(e.touches[0], e.touches[1])
      }
    }

    const onTouchMove = (e: TouchEvent) => {
      if (divingRef.current) return
      if (e.touches.length === 2 && pinchStart !== null) {
        const dist = getDist(e.touches[0], e.touches[1])
        const delta = dist - pinchStart
        pinchStart = dist
        if (delta > 0) {
          const next = Math.min(1, zoomRef.current + delta * 0.008)
          zoomRef.current = next
          setZoomProgress(next)
          if (next >= 0.8) {
            triggerDive()
          }
        }
      }
    }

    const onTouchEnd = () => {
      pinchStart = null
    }

    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('touchend', onTouchEnd)

    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Swirling 3D Rose Petals on the White / Ivory Canvas
  useEffect(() => {
    const container = mountRef.current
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

    const petalTex = createCrimsonPetalTexture()
    const petalGeo = new THREE.PlaneGeometry(0.62, 0.72)

    const petals: {
      mesh: THREE.Mesh
      angle: number
      radius: number
      speed: number
      rx: number
      ry: number
      rz: number
    }[] = []

    for (let i = 0; i < 46; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: petalTex,
        transparent: true,
        opacity: i < 10 ? 0.65 : 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
      const mesh = new THREE.Mesh(petalGeo, mat)
      mesh.scale.setScalar(i < 10 ? 1.25 : 0.48 + Math.random() * 0.5)
      const angle = Math.random() * Math.PI * 2
      const radius = 2.0 + Math.random() * 6.5
      mesh.position.set(
        Math.cos(angle) * radius,
        Math.sin(angle) * radius * 0.78,
        (Math.random() - 0.5) * 6
      )
      scene.add(mesh)
      petals.push({
        mesh,
        angle,
        radius,
        speed: 0.008 + Math.random() * 0.012,
        rx: (Math.random() - 0.5) * 0.025,
        ry: (Math.random() - 0.5) * 0.025,
        rz: (Math.random() - 0.5) * 0.02,
      })
    }

    const pointer = { x: 0, y: 0 }
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1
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

      petals.forEach((p) => {
        p.mesh.rotation.x += p.rx
        p.mesh.rotation.y += p.ry
        p.mesh.rotation.z += p.rz

        if (divingRef.current) {
          p.mesh.position.z += 0.36
          p.mesh.position.x *= 1.06
          p.mesh.position.y *= 1.06
        } else {
          p.angle += p.speed
          const pullRadius = Math.max(0.9, p.radius * (1 - zoomRef.current * 0.35))
          p.mesh.position.x = Math.cos(p.angle) * pullRadius
          p.mesh.position.y = Math.sin(p.angle) * pullRadius * 0.78
        }
      })

      camera.position.x += (pointer.x * 0.55 - camera.position.x) * 0.06
      camera.position.y += (pointer.y * 0.45 - camera.position.y) * 0.06
      camera.lookAt(0, 0, 0)
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('resize', onResize)
      petalGeo.dispose()
      petalTex.dispose()
      petals.forEach((p) => (p.mesh.material as THREE.Material).dispose())
      renderer.dispose()
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  const roseScale = diving ? 6.8 : 1 + zoomProgress * 1.45

  return (
    <div
      onDoubleClick={triggerDive}
      className="relative z-20 min-h-screen w-full overflow-hidden select-none cursor-zoom-in"
      style={{
        background:
          'radial-gradient(circle at 50% 48%, #ffffff 0%, #f7f3ed 62%, #eee7dd 100%)',
      }}
    >
      {/* Swirling 3D Petals */}
      <div
        ref={mountRef}
        className="fixed inset-0 z-10 pointer-events-none"
      />

      {/* Centered Blooming Crimson Rose + Poetic Opening Typography */}
      <div className="relative z-20 flex min-h-screen flex-col items-center justify-center px-4 py-10 text-center">
        <div
          className={`mb-5 space-y-1.5 transition-opacity duration-300 pointer-events-none ${
            diving ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.34em] text-[#9f1239]/75">
            ✦ HeartOrbits • A Timeless Keepsake ✦
          </p>
          <h1 className="font-serifDisplay italic text-3xl sm:text-5xl font-medium text-[#2b0f17] leading-tight">
            Every petal holds a secret wish
          </h1>
        </div>

        <div
          onDoubleClick={triggerDive}
          className="relative flex items-center justify-center transition-all ease-in-out"
          style={{
            transitionDuration: diving ? '720ms' : '160ms',
            transform: `scale(${roseScale}) rotate(${
              diving ? 32 : zoomProgress * 18
            }deg)`,
          }}
        >
          <img
            src="/assets/rose-bloom.jpg"
            alt="Crimson rose"
            className="w-64 h-64 sm:w-80 sm:h-80 object-contain animate-float-gentle"
            style={{
              mixBlendMode: 'multiply',
              WebkitMaskImage:
                'radial-gradient(circle at 50% 50%, black 52%, transparent 74%)',
              maskImage:
                'radial-gradient(circle at 50% 50%, black 52%, transparent 74%)',
            }}
          />
        </div>

        <div
          className={`mt-5 space-y-2 transition-opacity duration-300 pointer-events-none ${
            diving ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <p className="font-script text-2xl sm:text-3xl text-[#9f1239]/85">
            Crafted with love, just for you
          </p>
          <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-[#5c2a38]/65">
            Scroll to zoom or double-click the rose ✨
          </p>
        </div>
      </div>
    </div>
  )
}
