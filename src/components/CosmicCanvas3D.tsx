import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { ExperienceStage, PhotoMemory } from '../types'

interface CosmicCanvas3DProps {
  stage: ExperienceStage
  chargeProgress: number
  burstTrigger: number
  photos: PhotoMemory[]
  galaxyNodeRefs?: React.MutableRefObject<(HTMLButtonElement | null)[]>
  onSelectPhoto?: (index: number) => void
}

const PARTICLE_COUNT = 5800

function getModeForStage(
  stage: ExperienceStage
): 'intro' | 'galaxy' | 'heart' | 'celebration' {
  if (stage === 'rose-entry' || stage === 'setup' || stage === 'universe-intro') {
    return 'intro'
  }
  if (stage === 'universe-reveal' || stage === 'universe-galaxy') return 'galaxy'
  if (stage === 'universe-reveal-heart' || stage === 'universe-heart') return 'heart'
  return 'celebration'
}

function createGlowSpriteTexture(
  innerHex: string,
  outerHex: string
): THREE.Texture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    )
    grad.addColorStop(0, innerHex)
    grad.addColorStop(0.45, outerHex)
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

function createCircularPhotoTexture(dataUrl: string): Promise<THREE.Texture> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const size = 256
      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        const fallback = new THREE.Texture(img)
        fallback.needsUpdate = true
        resolve(fallback)
        return
      }

      const center = size / 2
      const radius = size * 0.42

      ctx.clearRect(0, 0, size, size)
      const glow = ctx.createRadialGradient(
        center,
        center,
        radius * 0.85,
        center,
        center,
        size * 0.5
      )
      glow.addColorStop(0, 'rgba(244, 114, 182, 0.92)')
      glow.addColorStop(0.6, 'rgba(168, 85, 247, 0.45)')
      glow.addColorStop(1, 'rgba(168, 85, 247, 0)')
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(center, center, size * 0.5, 0, Math.PI * 2)
      ctx.fill()

      ctx.save()
      ctx.beginPath()
      ctx.arc(center, center, radius, 0, Math.PI * 2)
      ctx.closePath()
      ctx.clip()

      const scale = Math.max(
        (radius * 2) / img.width,
        (radius * 2) / img.height
      )
      const drawW = img.width * scale
      const drawH = img.height * scale
      ctx.drawImage(img, center - drawW / 2, center - drawH / 2, drawW, drawH)
      ctx.restore()

      ctx.strokeStyle = 'rgba(255, 236, 248, 0.95)'
      ctx.lineWidth = 4.5
      ctx.beginPath()
      ctx.arc(center, center, radius, 0, Math.PI * 2)
      ctx.stroke()

      const texture = new THREE.CanvasTexture(canvas)
      texture.colorSpace = THREE.SRGBColorSpace
      texture.needsUpdate = true
      resolve(texture)
    }
    img.onerror = () => {
      const canvas = document.createElement('canvas')
      canvas.width = 64
      canvas.height = 64
      const tex = new THREE.CanvasTexture(canvas)
      resolve(tex)
    }
    img.src = dataUrl
  })
}

export const CosmicCanvas3D: React.FC<CosmicCanvas3DProps> = ({
  stage,
  chargeProgress,
  burstTrigger,
  photos,
  galaxyNodeRefs,
  onSelectPhoto,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const modeRef = useRef<'intro' | 'galaxy' | 'heart' | 'celebration'>(
    getModeForStage(stage)
  )
  const stageRef = useRef<ExperienceStage>(stage)
  const chargeRef = useRef(chargeProgress)
  const onSelectPhotoRef = useRef(onSelectPhoto)
  const galaxyNodeRefsRef = useRef(galaxyNodeRefs)
  const photoGroupRef = useRef<THREE.Group | null>(null)
  const burstActionRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    stageRef.current = stage
    modeRef.current = getModeForStage(stage)
  }, [stage])

  useEffect(() => {
    galaxyNodeRefsRef.current = galaxyNodeRefs
  }, [galaxyNodeRefs])

  useEffect(() => {
    chargeRef.current = chargeProgress
  }, [chargeProgress])

  useEffect(() => {
    onSelectPhotoRef.current = onSelectPhoto
  }, [onSelectPhoto])

  useEffect(() => {
    if (burstTrigger > 0 && burstActionRef.current) {
      burstActionRef.current()
    }
  }, [burstTrigger])

  // Rebuild 3D orbiting photo medallions whenever photos change
  useEffect(() => {
    const group = photoGroupRef.current
    if (!group) return

    while (group.children.length > 0) {
      const child = group.children[0] as THREE.Sprite
      if (child.material instanceof THREE.SpriteMaterial) {
        child.material.map?.dispose()
        child.material.dispose()
      }
      group.remove(child)
    }

    let cancelled = false
    photos.forEach((photo, idx) => {
      createCircularPhotoTexture(photo.dataUrl).then((texture) => {
        if (cancelled || !photoGroupRef.current) {
          texture.dispose()
          return
        }
        const material = new THREE.SpriteMaterial({
          map: texture,
          transparent: true,
          opacity: 0.96,
          depthWrite: false,
        })
        const sprite = new THREE.Sprite(material)
        sprite.scale.set(3.0, 3.0, 1)
        sprite.userData = {
          photoIndex: idx,
          orbitRadius: 6.4 + (idx % 3) * 2.5,
          orbitAngle: (idx / Math.max(photos.length, 1)) * Math.PI * 2,
          orbitSpeed: 0.17 - (idx % 3) * 0.025,
          heightOffset: ((idx % 3) - 1) * 1.2,
        }
        photoGroupRef.current.add(sprite)
      })
    })

    return () => {
      cancelled = true
    }
  }, [photos])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      55,
      container.clientWidth / container.clientHeight,
      0.1,
      200
    )
    camera.position.set(0, 0, 26)

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.setClearColor(0x000000, 0)
    container.appendChild(renderer.domElement)

    // Atmospheric volumetric nebula core glow sprites
    const nebulaTex1 = createGlowSpriteTexture(
      'rgba(236, 72, 153, 0.28)',
      'rgba(168, 85, 247, 0.12)'
    )
    const nebulaTex2 = createGlowSpriteTexture(
      'rgba(253, 230, 138, 0.22)',
      'rgba(244, 114, 182, 0.08)'
    )
    const nebulaSprite1 = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: nebulaTex1,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    nebulaSprite1.scale.set(34, 34, 1)
    nebulaSprite1.position.set(0, 0, -8)
    scene.add(nebulaSprite1)

    const nebulaSprite2 = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: nebulaTex2,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    nebulaSprite2.scale.set(22, 22, 1)
    nebulaSprite2.position.set(0, 0.5, -5)
    scene.add(nebulaSprite2)

    // Precompute 4 formations for smooth 3D morphing
    const introPos = new Float32Array(PARTICLE_COUNT * 3)
    const galaxyPos = new Float32Array(PARTICLE_COUNT * 3)
    const heartPos = new Float32Array(PARTICLE_COUNT * 3)
    const celebPos = new Float32Array(PARTICLE_COUNT * 3)

    const introCol = new Float32Array(PARTICLE_COUNT * 3)
    const galaxyCol = new Float32Array(PARTICLE_COUNT * 3)
    const heartCol = new Float32Array(PARTICLE_COUNT * 3)
    const celebCol = new Float32Array(PARTICLE_COUNT * 3)

    const currentPos = new Float32Array(PARTICLE_COUNT * 3)
    const currentCol = new Float32Array(PARTICLE_COUNT * 3)
    const sizes = new Float32Array(PARTICLE_COUNT)
    const seeds = new Float32Array(PARTICLE_COUNT)

    const cPurple = new THREE.Color('#a855f7')
    const cViolet = new THREE.Color('#d8b4fe')
    const cPink = new THREE.Color('#f472b6')
    const cHotPink = new THREE.Color('#ec4899')
    const cGold = new THREE.Color('#fde68a')
    const cWhite = new THREE.Color('#fff5fb')
    const tempColor = new THREE.Color()

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3
      seeds[i] = Math.random() * Math.PI * 2
      sizes[i] = 0.8 + Math.pow(Math.random(), 2.1) * 2.7

      // 1) INTRO: deep 3D starfield
      const rIntro = 5 + Math.random() * 29
      const thetaIntro = Math.random() * Math.PI * 2
      const phiIntro = Math.acos(2 * Math.random() - 1)
      introPos[i3] = rIntro * Math.sin(phiIntro) * Math.cos(thetaIntro)
      introPos[i3 + 1] = rIntro * Math.sin(phiIntro) * Math.sin(thetaIntro)
      introPos[i3 + 2] = rIntro * Math.cos(phiIntro) * 0.72 - 2

      tempColor.lerpColors(cPurple, cWhite, Math.random() * 0.75)
      if (Math.random() > 0.7) tempColor.lerp(cPink, 0.65)
      if (Math.random() > 0.9) tempColor.lerp(cGold, 0.65)
      introCol[i3] = tempColor.r
      introCol[i3 + 1] = tempColor.g
      introCol[i3 + 2] = tempColor.b

      // 2) GALAXY: 4-arm 3D spiral galaxy tilted toward viewer
      const armCount = 4
      const arm = i % armCount
      const radiusNorm = Math.pow(Math.random(), 1.32)
      const radius = radiusNorm * 16.0
      const spinAngle = radius * 0.43
      const branchAngle = (arm / armCount) * Math.PI * 2
      const spread = (Math.random() - 0.5) * (0.65 + radiusNorm * 1.85)
      const angle = branchAngle + spinAngle + spread * 0.35

      const gx = Math.cos(angle) * radius + (Math.random() - 0.5) * 0.85
      const gz = Math.sin(angle) * radius + (Math.random() - 0.5) * 0.85
      const gy = (Math.random() - 0.5) * (2.3 * (1 - radiusNorm * 0.65))

      const tilt = 0.48
      galaxyPos[i3] = gx
      galaxyPos[i3 + 1] = gy * Math.cos(tilt) - gz * Math.sin(tilt)
      galaxyPos[i3 + 2] = gy * Math.sin(tilt) + gz * Math.cos(tilt)

      tempColor.lerpColors(cGold, cPink, Math.min(1, radiusNorm * 1.28))
      if (radiusNorm > 0.42) {
        tempColor.lerp(cPurple, (radiusNorm - 0.42) * 1.45)
      }
      galaxyCol[i3] = tempColor.r
      galaxyCol[i3 + 1] = tempColor.g
      galaxyCol[i3 + 2] = tempColor.b

      // 3) HEART + DOUBLE SATURN RINGS (bright, large, positioned cleanly in upper-center above UI)
      if (i < PARTICLE_COUNT * 0.76) {
        const t = Math.random() * Math.PI * 2
        // Concentrate 45% of particles near the luminous rim so the heart silhouette pops crisply
        const isRim = i % 2 === 0
        const fill = isRim
          ? 0.88 + Math.random() * 0.12
          : 0.35 + Math.pow(Math.random(), 0.6) * 0.65
        const hx = 16 * Math.pow(Math.sin(t), 3)
        const hy =
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)
        const hz =
          (Math.random() - 0.5) *
          7.0 *
          Math.sqrt(1 - (Math.abs(t - Math.PI) / Math.PI) * 0.35)

        heartPos[i3] = hx * 0.42 * fill
        heartPos[i3 + 1] = hy * 0.42 * fill + 2.2
        heartPos[i3 + 2] = hz * 0.65 * fill

        tempColor.lerpColors(cHotPink, cGold, Math.random() * 0.42)
        if (isRim || Math.random() > 0.6) tempColor.lerp(cWhite, 0.55)
        heartCol[i3] = tempColor.r
        heartCol[i3 + 1] = tempColor.g
        heartCol[i3 + 2] = tempColor.b
      } else {
        const ringAngle = Math.random() * Math.PI * 2
        const outerRing = i % 2 === 0
        const ringR = outerRing
          ? 9.4 + (Math.random() - 0.5) * 2.4
          : 12.0 + (Math.random() - 0.5) * 1.6
        const rx = Math.cos(ringAngle) * ringR
        const rz = Math.sin(ringAngle) * ringR
        const ry = (Math.random() - 0.5) * 0.32

        const ringTiltX = outerRing ? 0.38 : -0.32
        const ringTiltZ = outerRing ? -0.18 : 0.22
        const y1 = ry * Math.cos(ringTiltX) - rz * Math.sin(ringTiltX)
        const z1 = ry * Math.sin(ringTiltX) + rz * Math.cos(ringTiltX)
        heartPos[i3] = rx * Math.cos(ringTiltZ) - y1 * Math.sin(ringTiltZ)
        heartPos[i3 + 1] = rx * Math.sin(ringTiltZ) + y1 * Math.cos(ringTiltZ) + 1.9
        heartPos[i3 + 2] = z1

        tempColor.lerpColors(
          outerRing ? cViolet : cGold,
          cWhite,
          Math.random() * 0.65
        )
        heartCol[i3] = tempColor.r
        heartCol[i3 + 1] = tempColor.g
        heartCol[i3 + 2] = tempColor.b
      }

      // 4) CELEBRATION NEBULA
      const cRadius = 6 + Math.random() * 27
      const cTheta = Math.random() * Math.PI * 2
      const cPhi = Math.acos(2 * Math.random() - 1)
      celebPos[i3] = cRadius * Math.sin(cPhi) * Math.cos(cTheta)
      celebPos[i3 + 1] = cRadius * Math.sin(cPhi) * Math.sin(cTheta)
      celebPos[i3 + 2] = cRadius * Math.cos(cPhi) - 4

      tempColor.lerpColors(cHotPink, cPurple, Math.random())
      if (Math.random() > 0.78) tempColor.lerp(cGold, 0.6)
      celebCol[i3] = tempColor.r
      celebCol[i3 + 1] = tempColor.g
      celebCol[i3 + 2] = tempColor.b

      currentPos[i3] = introPos[i3]
      currentPos[i3 + 1] = introPos[i3 + 1]
      currentPos[i3 + 2] = introPos[i3 + 2]

      currentCol[i3] = introCol[i3]
      currentCol[i3 + 1] = introCol[i3 + 1]
      currentCol[i3 + 2] = introCol[i3 + 2]
    }

    const geometry = new THREE.BufferGeometry()
    const posAttr = new THREE.BufferAttribute(currentPos, 3)
    const colAttr = new THREE.BufferAttribute(currentCol, 3)
    geometry.setAttribute('position', posAttr)
    geometry.setAttribute('aColor', colAttr)
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uPulse: { value: 1 },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aSeed;
        attribute vec3 aColor;
        varying vec3 vColor;
        varying float vTwinkle;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uPulse;

        void main() {
          vColor = aColor;
          vTwinkle = 0.62 + 0.38 * sin(uTime * 2.3 + aSeed * 3.2);
          vec4 mvPosition = modelViewMatrix * vec4(position * uPulse, 1.0);
          gl_PointSize = aSize * uPixelRatio * (188.0 / max(-mvPosition.z, 1.0));
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vTwinkle;

        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float core = smoothstep(0.5, 0.04, dist);
          float glow = pow(core, 1.6);
          gl_FragColor = vec4(vColor * (0.95 + 0.4 * glow), glow * vTwinkle);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    const particles = new THREE.Points(geometry, material)
    scene.add(particles)

    // 8 3D Memory Planet Anchors attached directly to the rotating Spiral Galaxy
    const galaxyTilt = 0.48
    const memoryAnchors: THREE.Object3D[] = Array.from(
      { length: 8 },
      (_, idx) => {
        const anchor = new THREE.Object3D()
        const armAngle = (idx / 8) * Math.PI * 2
        const r = 5.2 + (idx % 3) * 2.7
        const gx = Math.cos(armAngle) * r
        const gz = Math.sin(armAngle) * r
        const gy = ((idx % 2) - 0.5) * 0.65
        anchor.position.set(
          gx,
          gy * Math.cos(galaxyTilt) - gz * Math.sin(galaxyTilt),
          gy * Math.sin(galaxyTilt) + gz * Math.cos(galaxyTilt)
        )
        particles.add(anchor)
        return anchor
      }
    )
    const projVec = new THREE.Vector3()

    // Smooth Shooting Stars
    const shootingLineGeo = new THREE.BufferGeometry()
    const shootingVerts = new Float32Array(6)
    shootingLineGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(shootingVerts, 3)
    )
    const shootingLineMat = new THREE.LineBasicMaterial({
      color: 0xffd6f0,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    })
    const shootingLine = new THREE.Line(shootingLineGeo, shootingLineMat)
    scene.add(shootingLine)

    const comet = {
      active: false,
      x: 0,
      y: 0,
      z: -4,
      vx: 0,
      vy: 0,
      life: 0,
      nextSpawn: 2.5,
    }

    // Photo group
    const photoGroup = new THREE.Group()
    photoGroupRef.current = photoGroup
    scene.add(photoGroup)

    // Multi-colored Burst shockwave particles
    const BURST_COUNT = 280
    const burstPositions = new Float32Array(BURST_COUNT * 3)
    const burstColors = new Float32Array(BURST_COUNT * 3)
    const burstVelocities = new Float32Array(BURST_COUNT * 3)
    const burstLife = { value: 0 }
    const burstGeo = new THREE.BufferGeometry()
    burstGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(burstPositions, 3)
    )
    burstGeo.setAttribute('color', new THREE.BufferAttribute(burstColors, 3))
    const burstMat = new THREE.PointsMaterial({
      size: 0.42,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const burstPoints = new THREE.Points(burstGeo, burstMat)
    scene.add(burstPoints)

    const burstPalette = [cPink, cGold, cViolet, cWhite]
    burstActionRef.current = () => {
      burstLife.value = 1.0
      for (let i = 0; i < BURST_COUNT; i++) {
        const i3 = i * 3
        burstPositions[i3] = 0
        burstPositions[i3 + 1] = 0
        burstPositions[i3 + 2] = 2
        const theta = Math.random() * Math.PI * 2
        const phi = Math.acos(2 * Math.random() - 1)
        const speed = 0.16 + Math.random() * 0.34
        burstVelocities[i3] = Math.sin(phi) * Math.cos(theta) * speed
        burstVelocities[i3 + 1] = Math.sin(phi) * Math.sin(theta) * speed
        burstVelocities[i3 + 2] = Math.cos(phi) * speed * 0.65

        const col = burstPalette[i % burstPalette.length]
        burstColors[i3] = col.r
        burstColors[i3 + 1] = col.g
        burstColors[i3 + 2] = col.b
      }
      burstGeo.attributes.position.needsUpdate = true
      burstGeo.attributes.color.needsUpdate = true
    }

    const pointer = new THREE.Vector2(0, 0)
    const targetParallax = { x: 0, y: 0, rotY: 0, rotX: 0 }
    const targetZoom = { z: 26 }
    let pinchStartDist: number | null = null
    const raycaster = new THREE.Raycaster()

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1
      pointer.set(nx, ny)
      targetParallax.x = nx * 4.2
      targetParallax.y = ny * 2.8
      targetParallax.rotY = nx * 0.24
      targetParallax.rotX = -ny * 0.16

      if (photoGroup.visible && photoGroup.children.length > 0) {
        raycaster.setFromCamera(pointer, camera)
        const hits = raycaster.intersectObjects(photoGroup.children)
        renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'default'
      } else {
        renderer.domElement.style.cursor = 'default'
      }
    }

    const handleWheel = (e: WheelEvent) => {
      const targetEl = e.target as HTMLElement | null
      const scrollable = targetEl?.closest('.overflow-y-auto')
      if (
        scrollable &&
        scrollable.scrollHeight > scrollable.clientHeight + 2
      ) {
        return
      }
      targetZoom.z = Math.min(44, Math.max(10, targetZoom.z + e.deltaY * 0.018))
    }

    const getTouchDist = (t1: Touch, t2: Touch) =>
      Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY)

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        pinchStartDist = getTouchDist(e.touches[0], e.touches[1])
      }
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchStartDist !== null) {
        const dist = getTouchDist(e.touches[0], e.touches[1])
        const delta = pinchStartDist - dist
        pinchStartDist = dist
        targetZoom.z = Math.min(44, Math.max(10, targetZoom.z + delta * 0.08))
      }
    }

    const handleTouchEnd = () => {
      pinchStartDist = null
    }

    const handleClick = (e: MouseEvent) => {
      if (!photoGroup.visible || photoGroup.children.length === 0) return
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      )
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(photoGroup.children)
      if (hits.length > 0) {
        const idx = hits[0].object.userData.photoIndex
        if (typeof idx === 'number' && onSelectPhotoRef.current) {
          onSelectPhotoRef.current(idx)
        }
      }
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('wheel', handleWheel, { passive: true })
    window.addEventListener('touchstart', handleTouchStart, { passive: true })
    window.addEventListener('touchmove', handleTouchMove, { passive: true })
    window.addEventListener('touchend', handleTouchEnd)
    renderer.domElement.addEventListener('click', handleClick)

    const handleResize = () => {
      if (!container) return
      camera.aspect = container.clientWidth / container.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(container.clientWidth, container.clientHeight)
    }
    window.addEventListener('resize', handleResize)

    let rafId = 0
    const clock = new THREE.Clock()

    const animate = () => {
      rafId = requestAnimationFrame(animate)
      const elapsed = clock.getElapsedTime()
      material.uniforms.uTime.value = elapsed

      const mode = modeRef.current
      const charge = chargeRef.current

      const targetPos =
        mode === 'intro'
          ? introPos
          : mode === 'galaxy'
            ? galaxyPos
            : mode === 'heart'
              ? heartPos
              : celebPos

      const targetCol =
        mode === 'intro'
          ? introCol
          : mode === 'galaxy'
            ? galaxyCol
            : mode === 'heart'
              ? heartCol
              : celebCol

      const morphSpeed = mode === 'galaxy' || mode === 'heart' ? 0.058 : 0.036

      for (let i = 0; i < PARTICLE_COUNT * 3; i += 3) {
        let tx = targetPos[i]
        let ty = targetPos[i + 1]
        let tz = targetPos[i + 2]

        if (mode === 'intro' && charge > 0) {
          const pull = 1 - charge * 0.48
          tx *= pull
          ty *= pull
          tz *= pull
        }

        currentPos[i] += (tx - currentPos[i]) * morphSpeed
        currentPos[i + 1] += (ty - currentPos[i + 1]) * morphSpeed
        currentPos[i + 2] += (tz - currentPos[i + 2]) * morphSpeed

        currentCol[i] += (targetCol[i] - currentCol[i]) * 0.045
        currentCol[i + 1] += (targetCol[i + 1] - currentCol[i + 1]) * 0.045
        currentCol[i + 2] += (targetCol[i + 2] - currentCol[i + 2]) * 0.045
      }

      posAttr.needsUpdate = true
      colAttr.needsUpdate = true

      // Atmospheric nebula breathing
      nebulaSprite1.scale.setScalar(32 + Math.sin(elapsed * 0.7) * 2.5)
      nebulaSprite2.scale.setScalar(
        mode === 'heart'
          ? 24 + Math.sin(elapsed * 3.1) * 1.4
          : 20 + Math.cos(elapsed * 0.9) * 2
      )

      if (mode === 'galaxy') {
        particles.rotation.y = elapsed * 0.15
        particles.rotation.x += (0.08 - particles.rotation.x) * 0.04
        material.uniforms.uPulse.value = 1.0
      } else if (mode === 'heart') {
        particles.rotation.y = Math.sin(elapsed * 0.55) * 0.28
        particles.rotation.x += (0 - particles.rotation.x) * 0.05
        material.uniforms.uPulse.value = 1.0 + Math.sin(elapsed * 3.1) * 0.038
      } else if (mode === 'intro') {
        particles.rotation.y = elapsed * (0.045 + charge * 0.5)
        particles.rotation.x += (0 - particles.rotation.x) * 0.03
        material.uniforms.uPulse.value = 1.0
      } else {
        particles.rotation.y = elapsed * 0.035
        particles.rotation.x = Math.sin(elapsed * 0.12) * 0.06
        material.uniforms.uPulse.value = 1.0
      }

      // Smooth shooting star across sky
      if (!comet.active && elapsed > comet.nextSpawn) {
        comet.active = true
        comet.life = 1.0
        comet.x = -18 + Math.random() * 14
        comet.y = 10 + Math.random() * 6
        comet.vx = 0.42 + Math.random() * 0.18
        comet.vy = -0.22 - Math.random() * 0.1
      }
      if (comet.active) {
        comet.x += comet.vx
        comet.y += comet.vy
        comet.life -= 0.022
        shootingVerts[0] = comet.x
        shootingVerts[1] = comet.y
        shootingVerts[2] = comet.z
        shootingVerts[3] = comet.x - comet.vx * 5.2
        shootingVerts[4] = comet.y - comet.vy * 5.2
        shootingVerts[5] = comet.z
        shootingLineGeo.attributes.position.needsUpdate = true
        shootingLineMat.opacity = Math.max(0, comet.life * 0.75)
        if (comet.life <= 0) {
          comet.active = false
          comet.nextSpawn = elapsed + 3.5 + Math.random() * 4.5
        }
      }

      // Keep 3D Heart silhouette completely clear & unobstructed on universe-heart
      photoGroup.visible = false
      if (photoGroup.visible) {
        photoGroup.children.forEach((obj) => {
          const sprite = obj as THREE.Sprite
          const {
            orbitRadius,
            orbitAngle,
            orbitSpeed,
            heightOffset,
          } = sprite.userData
          const a = orbitAngle + elapsed * orbitSpeed
          const r = mode === 'heart' ? orbitRadius * 1.18 : orbitRadius
          sprite.position.set(
            Math.cos(a) * r,
            heightOffset + Math.sin(a * 0.5) * 0.9,
            Math.sin(a) * r * 0.55
          )
          const depthScale = 2.4 + (sprite.position.z / 12) * 0.68
          sprite.scale.set(depthScale, depthScale, 1)
        })
      }

      if (burstLife.value > 0) {
        burstLife.value = Math.max(0, burstLife.value - 0.017)
        burstMat.opacity = burstLife.value
        for (let i = 0; i < BURST_COUNT * 3; i += 3) {
          burstPositions[i] += burstVelocities[i]
          burstPositions[i + 1] += burstVelocities[i + 1]
          burstPositions[i + 2] += burstVelocities[i + 2]
        }
        burstGeo.attributes.position.needsUpdate = true
      } else {
        burstMat.opacity = 0
      }

      camera.position.x += (targetParallax.x - camera.position.x) * 0.055
      camera.position.y += (targetParallax.y - camera.position.y) * 0.055
      camera.position.z += (targetZoom.z - camera.position.z) * 0.08
      scene.rotation.y += (targetParallax.rotY - scene.rotation.y) * 0.05
      scene.rotation.x += (targetParallax.rotX - scene.rotation.x) * 0.05
      camera.lookAt(0, 0, 0)

      renderer.render(scene, camera)

      // Project 3D galaxy memory planet coordinates onto screen so memories move 1:1 with the 3D universe
      const refs = galaxyNodeRefsRef.current?.current
      if (refs && stageRef.current === 'universe-galaxy') {
        const w = container.clientWidth
        const h = container.clientHeight
        scene.updateMatrixWorld()
        memoryAnchors.forEach((anchor, idx) => {
          const el = refs[idx]
          if (!el) return
          anchor.getWorldPosition(projVec)
          const camDist = projVec.distanceTo(camera.position)
          projVec.project(camera)

          if (projVec.z > 1) {
            el.style.opacity = '0'
            el.style.pointerEvents = 'none'
            return
          }
          const sx = (projVec.x * 0.5 + 0.5) * w
          const sy = (-projVec.y * 0.5 + 0.5) * h
          const depthScale = Math.min(1.45, Math.max(0.62, 24 / Math.max(camDist, 8)))
          el.style.opacity = '1'
          el.style.pointerEvents = 'auto'
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${depthScale.toFixed(3)})`
        })
      }
    }

    animate()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('wheel', handleWheel)
      window.removeEventListener('touchstart', handleTouchStart)
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', handleTouchEnd)
      window.removeEventListener('resize', handleResize)
      renderer.domElement.removeEventListener('click', handleClick)
      geometry.dispose()
      material.dispose()
      shootingLineGeo.dispose()
      shootingLineMat.dispose()
      nebulaTex1.dispose()
      nebulaTex2.dispose()
      burstGeo.dispose()
      burstMat.dispose()
      renderer.dispose()
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
      photoGroupRef.current = null
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-0 overflow-hidden"
      style={{
        background:
          stage === 'setup' || stage.startsWith('universe')
            ? 'radial-gradient(circle at 50% 45%, #32115c 0%, #14062a 55%, #06010f 100%)'
            : 'radial-gradient(circle at 50% 45%, #3d0933 0%, #1a0421 58%, #08010e 100%)',
      }}
    />
  )
}
