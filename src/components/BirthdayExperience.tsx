import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Sparkles,
} from 'lucide-react'
import { OCCASION_TEMPLATES, PhotoMemory, WishConfig } from '../types'
import { downloadLetterKeepsake } from '../utils/keepsakeExport'
import { createMemoryArtwork } from '../utils/puzzleHelpers'
import { soundEngine } from '../utils/soundEngine'
import {
  BearPandaChoicePrompt,
  PasscodeLockWidget,
  ScratchCardWidget,
  SlidingPuzzleWidget,
  VelvetCurtainsWidget,
} from './MiniGameWidgets'
import { PhotoAsciiRevealWidget } from './PhotoAsciiRevealWidget'

interface BirthdayExperienceProps {
  config: WishConfig
  photos: PhotoMemory[]
  onChangeBirthdayYear: (year: number) => void
  onBackToSetup: () => void
  onOpenPhotos: () => void
}

type BirthdayScene =
  | 'gift'
  | 'passcode'
  | 'curtains'
  | 'loading'
  | 'photo-portrait'
  | 'intro-note'
  | 'cake-counter'
  | 'memories'
  | 'balloons'
  | 'yes-no'
  | 'puzzle'
  | 'scratch'
  | 'quiz'
  | 'quiz-score'
  | 'letter'

interface AmbientFirefly {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  phase: number
  speed: number
  isHeart: boolean
}

interface BurstParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  alpha: number
  decay: number
  rotation: number
  vr: number
  kind: 'confetti' | 'heart'
}

export const BirthdayExperience: React.FC<BirthdayExperienceProps> = ({
  config,
  photos,
  onChangeBirthdayYear,
  onOpenPhotos,
}) => {
  const recipient = config.recipientName.trim() || 'Cutiepie'
  const sender = config.senderName.trim()
  const currentYear = new Date().getFullYear()
  const activeBirthYear = config.birthdayYear ?? currentYear - 21
  const activeAge = Math.max(1, currentYear - activeBirthYear)

  const [scene, setScene] = useState<BirthdayScene>('gift')
  const [replaySeed, setReplaySeed] = useState(0)

  // Scene 1: Gift box 3D pointer-move rotation & double-click open
  const [giftOpened, setGiftOpened] = useState(false)
  const [giftTilt, setGiftTilt] = useState({ rx: -20, ry: -32 })
  const lastGiftTapRef = useRef(0)

  const openGiftWithLove = () => {
    if (giftOpened) return
    setGiftOpened(true)
    setGiftTilt({ rx: -22, ry: -28 })
    soundEngine.playCelebration()
    triggerBurst('hearts')
    window.setTimeout(() => triggerBurst('hearts'), 260)
    window.setTimeout(() => setScene('passcode'), 1200)
  }

  // Scene 5: Cake & Live Seconds Counter
  const [liveSeconds, setLiveSeconds] = useState(0)
  const [candlesBlown, setCandlesBlown] = useState(false)

  // Scene 6: 5 Birthday Memories Chapters + Photos
  const [memIdx, setMemIdx] = useState(0)

  // Scene 7: Pop the Wishes Balloons (5 balloons)
  const [poppedBalloons, setPoppedBalloons] = useState<number[]>([])
  const [lastWishText, setLastWishText] = useState('')

  // Scene 10: Birthday Quiz (with partial credit & gentle hints)
  const quizQuestions = useMemo(
    () => OCCASION_TEMPLATES.birthday.defaultQuiz(recipient),
    [recipient]
  )
  const [quizIndex, setQuizIndex] = useState(0)
  const [quizScore, setQuizScore] = useState(0)
  const [quizFeedback, setQuizFeedback] = useState<
    'correct' | 'partial' | 'hint' | null
  >(null)
  const [triedOptions, setTriedOptions] = useState<number[]>([])

  // Scene 11: Letter Envelope & Typewriter
  const [envelopeOpened, setEnvelopeOpened] = useState(false)
  const [typedLen, setTypedLen] = useState(0)

  // Live 60fps HTML5 Canvas for drifting golden fireflies + triggered confetti/heart bursts
  const particleCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const burstParticlesRef = useRef<BurstParticle[]>([])

  const triggerBurst = (mode: 'confetti' | 'hearts' = 'confetti') => {
    const w = window.innerWidth || 800
    const h = window.innerHeight || 600
    const palette =
      mode === 'hearts'
        ? ['#f472b6', '#fb7185', '#fbbf24', '#f9a8d4', '#fda4af']
        : ['#fbbf24', '#ec4899', '#38bdf8', '#a855f7', '#34d399', '#fb7185']
    const count = mode === 'hearts' ? 28 : 44
    const next: BurstParticle[] = []
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35
      const speed = 2.2 + Math.random() * 5.2
      next.push({
        x: w * 0.5 + (Math.random() - 0.5) * 80,
        y: h * (mode === 'hearts' ? 0.52 : 0.44) + (Math.random() - 0.5) * 40,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (mode === 'hearts' ? 2.4 : 1.6),
        size: mode === 'hearts' ? 7 + Math.random() * 6 : 5 + Math.random() * 5,
        color: palette[i % palette.length],
        alpha: 1,
        decay: 0.011 + Math.random() * 0.008,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.16,
        kind: mode === 'hearts' ? 'heart' : i % 4 === 0 ? 'heart' : 'confetti',
      })
    }
    burstParticlesRef.current.push(...next)
  }

  useEffect(() => {
    const canvas = particleCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = window.innerWidth * dpr
      canvas.height = window.innerHeight * dpr
      canvas.style.width = `${window.innerWidth}px`
      canvas.style.height = `${window.innerHeight}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const fireflies: AmbientFirefly[] = Array.from({ length: 48 }, (_, i) => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 0.36,
      vy: -0.18 - Math.random() * 0.34,
      radius: 1.8 + Math.random() * 3.1,
      phase: Math.random() * Math.PI * 2,
      speed: 0.016 + Math.random() * 0.028,
      isHeart: i % 6 === 0,
    }))

    const drawHeart = (x: number, y: number, s: number, rot: number) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(rot)
      ctx.beginPath()
      ctx.moveTo(0, s * 0.3)
      ctx.bezierCurveTo(-s * 0.55, -s * 0.3, -s, s * 0.25, 0, s)
      ctx.bezierCurveTo(s, s * 0.25, s * 0.55, -s * 0.3, 0, s * 0.3)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }

    const tick = () => {
      const w = window.innerWidth
      const h = window.innerHeight
      ctx.clearRect(0, 0, w, h)

      // Ambient drifting golden fireflies & subtle luminous floating hearts
      for (const f of fireflies) {
        f.x += f.vx + Math.sin(f.phase * 0.7) * 0.16
        f.y += f.vy
        f.phase += f.speed
        if (f.y < -16) {
          f.y = h + 16
          f.x = Math.random() * w
        }
        if (f.x < -16) f.x = w + 16
        if (f.x > w + 16) f.x = -16

        const glowAlpha = 0.28 + (Math.sin(f.phase) * 0.5 + 0.5) * 0.62
        if (f.isHeart) {
          ctx.save()
          ctx.globalAlpha = glowAlpha * 0.5
          ctx.fillStyle = '#f472b6'
          drawHeart(f.x, f.y, f.radius * 2.2, Math.sin(f.phase) * 0.14)
          ctx.restore()
        } else {
          const grad = ctx.createRadialGradient(
            f.x,
            f.y,
            0,
            f.x,
            f.y,
            f.radius * 4.6
          )
          grad.addColorStop(0, `rgba(253, 224, 71, ${glowAlpha})`)
          grad.addColorStop(0.45, `rgba(251, 191, 36, ${glowAlpha * 0.52})`)
          grad.addColorStop(1, 'rgba(251, 191, 36, 0)')
          ctx.fillStyle = grad
          ctx.beginPath()
          ctx.arc(f.x, f.y, f.radius * 4.6, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // Active burst particles (confetti & rising hearts)
      const bursts = burstParticlesRef.current
      for (let i = bursts.length - 1; i >= 0; i--) {
        const p = bursts[i]
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.085
        p.vx *= 0.992
        p.rotation += p.vr
        p.alpha -= p.decay
        if (p.alpha <= 0) {
          bursts.splice(i, 1)
          continue
        }
        ctx.save()
        ctx.globalAlpha = Math.max(0, p.alpha)
        ctx.fillStyle = p.color
        if (p.kind === 'heart') {
          drawHeart(p.x, p.y, p.size, p.rotation * 0.25)
        } else {
          ctx.translate(p.x, p.y)
          ctx.rotate(p.rotation)
          ctx.fillRect(-p.size * 0.6, -p.size * 0.3, p.size * 1.2, p.size * 0.6)
        }
        ctx.restore()
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  // Scene 4 automatic cosmic loading transition -> photo portrait (if photo exists) or intro-note
  useEffect(() => {
    if (scene !== 'loading') return
    const t = window.setTimeout(
      () => setScene(photos.length > 0 ? 'photo-portrait' : 'intro-note'),
      1200
    )
    return () => clearTimeout(t)
  }, [scene, photos.length])

  // Live clock for Scene 2
  const [nowTime, setNowTime] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNowTime(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  // Live birthday counter tick in Scene 5
  useEffect(() => {
    if (scene !== 'cake-counter') return
    const id = window.setInterval(() => setLiveSeconds((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [scene])

  // 5 Poetic Birthday Memory Chapters + Photos
  const birthdayChapters = useMemo(
    () => OCCASION_TEMPLATES.birthday.defaultMemories(recipient),
    [recipient]
  )

  // 5 Fallback memory illustrations if user didn't upload photos
  const fallbackImages = useMemo(
    () => [
      createMemoryArtwork('Our First Adventure', '#431828', '#1a0b12', '✨'),
      createMemoryArtwork('Your Brightest Smile', '#2d1438', '#110818', '🌙'),
      createMemoryArtwork('Late Nights & Laughs', '#3c1e16', '#160a08', '🍨'),
      createMemoryArtwork('The Way You Care', '#3a1222', '#14060c', '💗'),
      createMemoryArtwork('Every Birthday Ahead', '#411b10', '#160904', '🎂'),
    ],
    []
  )

  const memorySlides = useMemo(() => {
    const count = Math.max(birthdayChapters.length, photos.length)
    return Array.from({ length: count }, (_, idx) => {
      const chapter = birthdayChapters[idx % birthdayChapters.length]
      const uploaded = photos[idx]
      return {
        url: uploaded ? uploaded.dataUrl : fallbackImages[idx % fallbackImages.length],
        caption: uploaded?.caption || chapter.title,
        tag: chapter.tag,
        body: chapter.body,
        dateLabel: uploaded?.dateLabel,
      }
    })
  }, [photos, fallbackImages, birthdayChapters])

  const puzzleImageUrl = useMemo(
    () => memorySlides[0]?.url || fallbackImages[0],
    [memorySlides, fallbackImages]
  )

  const balloonWishes = useMemo(
    () => [
      {
        color: 'from-pink-300 to-rose-500',
        wish: `You deserve the entire universe, ${recipient} ✨`,
      },
      {
        color: 'from-amber-200 to-orange-400',
        wish: `You are my favorite person, always 💗`,
      },
      {
        color: 'from-emerald-200 to-teal-500',
        wish: `I am the luckiest, because of you 🎂`,
      },
      {
        color: 'from-sky-200 to-blue-500',
        wish: `You make my whole world brighter 🌟`,
      },
      {
        color: 'from-purple-200 to-fuchsia-500',
        wish: `May every wish in your heart come true 💖`,
      },
    ],
    [recipient]
  )

  const birthdayLetter = useMemo(() => {
    if (config.customLetter.trim()) return config.customLetter.trim()
    return `My dearest ${recipient},\n\nOn this very special day, I want you to know how deeply you are loved every single second. I never met a gift like a beautiful dream I never want to wake up from.\n\nYou make every ordinary day extraordinary. Your smile is my favorite thing in the entire world, and your laugh — oh, your laugh — is the sweetest sound I have ever heard.\n\nThank you for being you. Thank you for choosing to share so many bright moments. I promise to always be there, to cheer for you, and to celebrate every milestone with you.\n\nHappy Birthday, ${recipient}. You deserve every good thing this universe holds.\n\nForever yours with all my heart ❤️${sender ? `\n${sender}` : ''}`
  }, [config.customLetter, recipient, sender])

  // Birthday Quiz handlers (gentle hints & partial credit)
  const handleAnswerQuiz = (idx: number) => {
    const q = quizQuestions[quizIndex]
    if (idx === q.correctIndex) {
      setQuizScore((s) => s + (triedOptions.length === 0 ? 1 : 0.75))
      soundEngine.playUnlockChime()
      triggerBurst('hearts')
      setQuizFeedback('correct')
    } else if (q.partialIndex !== undefined && idx === q.partialIndex) {
      soundEngine.playUnlockChime()
      setTriedOptions((prev) => (prev.includes(idx) ? prev : [...prev, idx]))
      setQuizFeedback('partial')
    } else {
      soundEngine.playTick(false)
      setTriedOptions((prev) => (prev.includes(idx) ? prev : [...prev, idx]))
      setQuizFeedback('hint')
    }
  }

  const handleNextQuizQuestion = () => {
    setQuizFeedback(null)
    setTriedOptions([])
    if (quizIndex + 1 < quizQuestions.length) {
      setQuizIndex((i) => i + 1)
    } else {
      soundEngine.playCelebration()
      triggerBurst('confetti')
      setScene('quiz-score')
    }
  }

  const handleAcceptPartialAndNext = () => {
    setQuizScore((s) => s + 0.5)
    handleNextQuizQuestion()
  }

  // Letter Typewriter effect
  useEffect(() => {
    if (scene !== 'letter' || !envelopeOpened) return
    if (typedLen >= birthdayLetter.length) return
    const t = window.setTimeout(() => {
      setTypedLen((len) => Math.min(birthdayLetter.length, len + 3))
    }, 24)
    return () => clearTimeout(t)
  }, [scene, envelopeOpened, typedLen, birthdayLetter])

  return (
    <div
      className="fixed inset-0 z-20 overflow-y-auto overflow-x-hidden flex flex-col items-center justify-center px-4 pt-20 pb-10 text-center select-none"
      style={{
        background:
          'radial-gradient(circle at 50% 45%, #38130d 0%, #170705 56%, #070303 100%)',
      }}
    >
      {/* Live 60fps Golden Firefly Bokeh + Confetti & Hearts Canvas */}
      <canvas
        ref={particleCanvasRef}
        className="pointer-events-none fixed inset-0 z-[5]"
      />

      {/* SCENE 1: FULL 3D GIFT BOX (NO TEXT, 360° POINTER ROTATION -> DOUBLE-CLICK TO OPEN WITH LOVE) */}
      {scene === 'gift' && (
        <div
          onPointerMove={(e) => {
            if (giftOpened) return
            const rect = e.currentTarget.getBoundingClientRect()
            const nx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)
            const ny = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)
            setGiftTilt({
              rx: Math.max(-55, Math.min(35, -20 - ny * 42)),
              ry: -32 + nx * 165,
            })
          }}
          onPointerLeave={() => {
            if (!giftOpened) setGiftTilt({ rx: -20, ry: -32 })
          }}
          className="relative z-10 flex flex-col min-h-[75vh] w-full items-center justify-center"
        >
          <div className="mb-10 space-y-1.5 text-center animate-card-3d pointer-events-none">
            <h1 className="font-script text-4xl sm:text-5xl text-shimmer-gold drop-shadow">
              A Surprise Awaits You ✨
            </h1>
            <p className="text-xs sm:text-sm text-amber-100/80 tracking-wide">
              Wrapped with love especially for {recipient}
              {sender ? ` from ${sender}` : ''} 🎁💗
            </p>
          </div>

          <button
            type="button"
            onDoubleClick={openGiftWithLove}
            onPointerUp={(e) => {
              if (e.pointerType === 'touch') {
                const now = Date.now()
                if (now - lastGiftTapRef.current < 380) {
                  openGiftWithLove()
                }
                lastGiftTapRef.current = now
              }
            }}
            className="relative flex flex-col items-center justify-center cursor-grab active:cursor-grabbing focus:outline-none p-10"
            aria-label="3D gift box"
          >
            {/* Bursting Love Symbols rising out of the 3D Gift when opened */}
            {giftOpened && (
              <div className="pointer-events-none absolute -top-6 z-30 flex items-center gap-3 text-3xl sm:text-4xl animate-bounce drop-shadow-[0_0_16px_rgba(244,114,182,0.85)]">
                <span>❤️</span>
                <span>💖</span>
                <span>💗</span>
                <span>💕</span>
              </div>
            )}

            {/* Ambient glow aura under 3D gift */}
            <div className="pointer-events-none absolute w-56 h-56 rounded-full bg-pink-500/25 blur-3xl" />

            {/* Full 3D Cube Gift Box Stage */}
            <div style={{ perspective: '950px' }}>
              <div
                className="relative transition-transform duration-300 ease-out"
                style={{
                  width: '152px',
                  height: '132px',
                  transformStyle: 'preserve-3d',
                  transform: giftOpened
                    ? 'scale(1.08) rotateX(-24deg) rotateY(-28deg)'
                    : `rotateX(${giftTilt.rx}deg) rotateY(${giftTilt.ry}deg)`,
                }}
              >
                {/* 4 Side Faces + Bottom + Inner Cavity of 3D Gift Base */}
                {[
                  {
                    t: 'translateZ(76px)',
                    bg: 'linear-gradient(155deg, #ec4899 0%, #be185d 100%)',
                  },
                  {
                    t: 'rotateY(180deg) translateZ(76px)',
                    bg: 'linear-gradient(155deg, #db2777 0%, #9d174d 100%)',
                  },
                  {
                    t: 'rotateY(90deg) translateZ(76px)',
                    bg: 'linear-gradient(155deg, #db2777 0%, #831843 100%)',
                  },
                  {
                    t: 'rotateY(-90deg) translateZ(76px)',
                    bg: 'linear-gradient(155deg, #f472b6 0%, #be185d 100%)',
                  },
                ].map((face, idx) => (
                  <div
                    key={idx}
                    className="absolute inset-0 rounded-sm border border-pink-300/35 shadow-[inset_0_0_24px_rgba(0,0,0,0.28)] flex items-center justify-center overflow-hidden"
                    style={{
                      transform: face.t,
                      background: face.bg,
                      backfaceVisibility: 'visible',
                    }}
                  >
                    {/* Vertical Gold Ribbon */}
                    <div
                      className="h-full w-7 shadow-inner"
                      style={{
                        background:
                          'linear-gradient(90deg, #f59e0b 0%, #fde68a 50%, #d97706 100%)',
                      }}
                    />
                    {/* Horizontal Accent Band */}
                    <div
                      className="absolute left-0 right-0 h-4 opacity-90"
                      style={{
                        background:
                          'linear-gradient(180deg, #fde68a 0%, #f59e0b 100%)',
                      }}
                    />
                  </div>
                ))}

                {/* Bottom Face */}
                <div
                  className="absolute left-0 right-0"
                  style={{
                    width: '152px',
                    height: '152px',
                    top: '-10px',
                    transform: 'rotateX(-90deg) translateZ(66px)',
                    background: '#701a38',
                    border: '1px solid rgba(251, 207, 232, 0.25)',
                  }}
                />

                {/* Top Open Cavity (glows pink when lid lifts) */}
                <div
                  className="absolute left-0 right-0 flex items-center justify-center"
                  style={{
                    width: '152px',
                    height: '152px',
                    top: '-10px',
                    transform: 'rotateX(90deg) translateZ(66px)',
                    background: giftOpened
                      ? 'radial-gradient(circle, #f472b6 0%, #831843 65%, #3b071e 100%)'
                      : '#4c0519',
                  }}
                >
                  {giftOpened && (
                    <span className="text-4xl animate-pulse">💖</span>
                  )}
                </div>

                {/* Full 3D Overhanging Gift Lid (lifts & tilts open on double-click) */}
                <div
                  className="absolute transition-all duration-700 ease-out"
                  style={{
                    width: '164px',
                    height: '32px',
                    left: '-6px',
                    top: '-14px',
                    transformStyle: 'preserve-3d',
                    transform: giftOpened
                      ? 'translateY(-76px) translateZ(-26px) rotateX(34deg) rotateZ(-14deg)'
                      : 'translateY(0px)',
                  }}
                >
                  {/* 4 Sides of Lid */}
                  {[
                    'translateZ(82px)',
                    'rotateY(180deg) translateZ(82px)',
                    'rotateY(90deg) translateZ(82px)',
                    'rotateY(-90deg) translateZ(82px)',
                  ].map((t, idx) => (
                    <div
                      key={idx}
                      className="absolute inset-0 border border-pink-200/45 flex items-center justify-center"
                      style={{
                        transform: t,
                        background:
                          'linear-gradient(180deg, #f472b6 0%, #db2777 100%)',
                      }}
                    >
                      <div
                        className="h-full w-7"
                        style={{
                          background:
                            'linear-gradient(90deg, #f59e0b 0%, #fde68a 50%, #d97706 100%)',
                        }}
                      />
                    </div>
                  ))}

                  {/* Top Lid Surface with Crossed Ribbons + 3D Bow */}
                  <div
                    className="absolute left-0 right-0 flex items-center justify-center border border-pink-200/45"
                    style={{
                      width: '164px',
                      height: '164px',
                      top: '-66px',
                      transform: 'rotateX(90deg) translateZ(16px)',
                      transformStyle: 'preserve-3d',
                      background:
                        'radial-gradient(circle at 35% 35%, #f9a8d4 0%, #ec4899 70%, #be185d 100%)',
                    }}
                  >
                    {/* Crossed Ribbons */}
                    <div
                      className="absolute top-0 bottom-0 w-7"
                      style={{
                        background:
                          'linear-gradient(90deg, #f59e0b 0%, #fde68a 50%, #d97706 100%)',
                      }}
                    />
                    <div
                      className="absolute left-0 right-0 h-7"
                      style={{
                        background:
                          'linear-gradient(180deg, #f59e0b 0%, #fde68a 50%, #d97706 100%)',
                      }}
                    />
                    {/* 3D Upright Gold Bow Loops */}
                    <div
                      className="relative flex items-center justify-center"
                      style={{
                        transformStyle: 'preserve-3d',
                        transform: 'translateZ(14px) rotateX(-75deg)',
                      }}
                    >
                      <span className="w-10 h-6 rounded-full border-4 border-amber-300 bg-amber-400/80 -mr-1.5 rotate-[-18deg] shadow-md" />
                      <span className="w-5 h-5 rounded-full bg-amber-200 border-2 border-amber-500 z-10 shadow" />
                      <span className="w-10 h-6 rounded-full border-4 border-amber-300 bg-amber-400/80 -ml-1.5 rotate-[18deg] shadow-md" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </button>
        </div>
      )}

      {/* SCENE 2: PASSCODE LOCK SCREEN */}
      {scene === 'passcode' && (
        <PasscodeLockWidget
          key={`bday-lock-${replaySeed}`}
          customPin={config.secretPin}
          passwordHint={config.passwordHint}
          onUnlock={() => setScene('curtains')}
        />
      )}

      {/* SCENE 3: RED VELVET THEATER CURTAINS */}
      {scene === 'curtains' && (
        <VelvetCurtainsWidget
          key={`bday-curtains-${replaySeed}`}
          onOpenStart={() => triggerBurst('confetti')}
          onOpened={() => setScene('loading')}
        />
      )}

      {/* SCENE 3B: LOADING SOMETHING SPECIAL TRANSITION */}
      {scene === 'loading' && (
        <div className="relative z-10 flex flex-col items-center justify-center gap-4 animate-card-3d">
          <div className="relative w-16 h-16 flex items-center justify-center">
            <span className="absolute inset-0 rounded-full border-2 border-amber-300/40 border-t-pink-400 animate-spin" />
            <span className="text-2xl animate-pulse">✨</span>
          </div>
          <p className="text-lg sm:text-xl font-semibold text-amber-100 tracking-wide">
            Loading something special...
          </p>
          <div className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full bg-pink-400 animate-bounce"
              style={{ animationDelay: '0ms' }}
            />
            <span
              className="w-2 h-2 rounded-full bg-amber-300 animate-bounce"
              style={{ animationDelay: '150ms' }}
            />
            <span
              className="w-2 h-2 rounded-full bg-pink-400 animate-bounce"
              style={{ animationDelay: '300ms' }}
            />
          </div>
        </div>
      )}

      {/* SCENE 3C: ASCII PARTICLE PORTRAIT OF USER'S REAL PHOTO (WHEN PHOTO PROVIDED) */}
      {scene === 'photo-portrait' && photos.length > 0 && (
        <PhotoAsciiRevealWidget
          photos={photos}
          recipient={recipient}
          continueLabel="Continue ✨"
          onContinue={() => setScene('intro-note')}
        />
      )}

      {/* SCENE 4: SPECIAL INTRO NOTE WITH 1ST BEAR/PANDA ANIMATION + YES/NO */}
      {scene === 'intro-note' && (
        <BearPandaChoicePrompt
          key={`bday-intro-${replaySeed}`}
          heading="There's something special I want to tell you..."
          subtitle={`I made something special for ${recipient} — do u wanna see it? 💗`}
          yesLabel="YES 💖"
          noLabel="NO 🙈"
          onYes={() => {
            soundEngine.playCelebration()
            triggerBurst('hearts')
            setScene('cake-counter')
          }}
        />
      )}

      {/* SCENE 5: HAPPY BIRTHDAY + LIVE COUNTER + CAKE & CANDLES */}
      {scene === 'cake-counter' && (
        <div className="relative z-10 max-w-xl w-full animate-card-3d space-y-5">
          <div>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-shimmer-gold">
              Happy Birthday {recipient}
            </h1>
            <p className="text-xs text-amber-200/75 mt-1">
              The World Has Been Brighter Since ✨
            </p>
          </div>

          {/* Live 4-Unit Celebratory Counter: Years | Days | Hours | Seconds */}
          {(() => {
            const startOfYear = new Date(currentYear, 0, 1).getTime()
            const daysCount = Math.max(
              0,
              Math.floor((nowTime.getTime() - startOfYear) / 86400000)
            )
            const hoursCount = nowTime.getHours()
            const secsCount = (nowTime.getSeconds() + liveSeconds) % 60
            const stats = [
              { label: 'Years', value: activeAge },
              { label: 'Days', value: daysCount },
              { label: 'Hours', value: hoursCount },
              { label: 'Seconds', value: secsCount },
            ]
            return (
              <div className="space-y-3">
                <div className="grid grid-cols-4 gap-2 sm:gap-3 max-w-md mx-auto text-center">
                  {stats.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl bg-black/45 border border-amber-200/30 px-2.5 py-2.5 shadow-[0_8px_20px_rgba(0,0,0,0.45)] transition-transform hover:scale-105"
                    >
                      <div className="text-lg sm:text-2xl font-extrabold text-amber-200 tabular-nums">
                        {item.value}
                      </div>
                      <div className="text-[10px] uppercase tracking-widest text-amber-100/65">
                        {item.label}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Live Age / Birth Year Selector */}
                <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full bg-black/45 border border-amber-200/25 px-3.5 py-1.5 text-[11px] text-amber-100/90">
                  <label htmlFor="live-age-select" className="text-amber-200/75">
                    Age:
                  </label>
                  <select
                    id="live-age-select"
                    value={activeAge}
                    onChange={(e) =>
                      onChangeBirthdayYear(currentYear - Number(e.target.value))
                    }
                    className="bg-transparent font-semibold text-amber-100 focus:outline-none cursor-pointer"
                  >
                    {Array.from({ length: 100 }, (_, i) => i + 1).map((a) => (
                      <option
                        key={a}
                        value={a}
                        className="bg-[#1b0806] text-white"
                      >
                        {a} yrs
                      </option>
                    ))}
                  </select>
                  <span className="text-amber-200/40">•</span>
                  <label htmlFor="live-year-select" className="text-amber-200/75">
                    Born:
                  </label>
                  <select
                    id="live-year-select"
                    value={activeBirthYear}
                    onChange={(e) =>
                      onChangeBirthdayYear(Number(e.target.value))
                    }
                    className="bg-transparent font-semibold text-amber-100 focus:outline-none cursor-pointer"
                  >
                    {Array.from(
                      { length: 90 },
                      (_, i) => currentYear - 1 - i
                    ).map((yr) => (
                      <option
                        key={yr}
                        value={yr}
                        className="bg-[#1b0806] text-white"
                      >
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )
          })()}

          {/* Birthday Cake with Age Badge on Cake + Layered Flickering Flames */}
          <div className="flex flex-col items-center">
            <svg
              viewBox="0 0 220 190"
              className="w-56 h-48 drop-shadow-[0_12px_28px_rgba(244,114,182,0.3)] animate-float-gentle"
            >
              {/* Candles */}
              {[-36, 0, 36].map((dx, i) => (
                <g key={i} transform={`translate(${110 + dx}, 40)`}>
                  <rect x="-4" y="10" width="8" height="28" rx="3" fill="#fef3c7" />
                  <path d="M-4 18 L4 24" stroke="#f472b6" strokeWidth="2" />
                  {!candlesBlown ? (
                    <g
                      className="animate-flame"
                      style={{
                        transformOrigin: '0px 6px',
                        animationDelay: `${i * 0.18}s`,
                      }}
                    >
                      <ellipse cx="0" cy="0" rx="7" ry="12" fill="rgba(251,191,36,0.35)" />
                      <ellipse cx="0" cy="1" rx="4.5" ry="8.5" fill="#f59e0b" />
                      <ellipse cx="0" cy="3" rx="2.2" ry="4.5" fill="#fef08a" />
                    </g>
                  ) : (
                    <path
                      d="M0 6 Q-4 -4 2 -12"
                      fill="none"
                      stroke="rgba(255,255,255,0.4)"
                      strokeWidth="2"
                      strokeLinecap="round"
                      className="animate-pulse"
                    />
                  )}
                </g>
              ))}
              {/* Glowing Age Topper Badge on Cake */}
              <circle cx="110" cy="64" r="14" fill="#fbbf24" stroke="#fff7ed" strokeWidth="2" />
              <text
                x="110"
                y="69"
                textAnchor="middle"
                fontSize="13"
                fontWeight="800"
                fill="#5e0808"
              >
                {activeAge}
              </text>
              {/* Top Pink Tier + Icing Drips */}
              <rect x="64" y="76" width="92" height="36" rx="10" fill="#ec4899" />
              <path
                d="M64 84 Q76 94 88 84 Q100 94 110 84 Q122 94 134 84 Q146 94 156 84"
                fill="none"
                stroke="#fdf2f8"
                strokeWidth="4"
                strokeLinecap="round"
              />
              {/* Bottom Cream Tier with Years Inscribed on Cake */}
              <rect x="44" y="108" width="132" height="46" rx="12" fill="#fbcfe8" />
              <circle cx="62" cy="131" r="3" fill="#ec4899" />
              <text
                x="110"
                y="136"
                textAnchor="middle"
                fontSize="15"
                fontWeight="800"
                fill="#9d174d"
              >
                {activeAge} {activeAge === 1 ? 'Year' : 'Years'} ✨
              </text>
              <circle cx="158" cy="131" r="3" fill="#ec4899" />
              <rect x="34" y="152" width="152" height="10" rx="5" fill="#fde68a" />
            </svg>

            <button
              type="button"
              onClick={() => {
                if (!candlesBlown) {
                  triggerBurst('confetti')
                }
                setCandlesBlown(true)
                soundEngine.playUnlockChime()
              }}
              className="text-xs text-amber-200 hover:text-white underline underline-offset-4 mb-4"
            >
              {candlesBlown
                ? '✨ Wish made!'
                : '🕯️ Tap to blow out candles'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUnlockChime()
              setScene('memories')
            }}
            className="btn-pink-glow rounded-full px-7 py-2.5 text-sm font-semibold text-white"
          >
            Next Surprise ✨ →
          </button>
        </div>
      )}

      {/* SCENE 6: 5 ROMANTIC BIRTHDAY MEMORIES ONE-BY-ONE (MATCHING REMAINING OCCASIONS) */}
      {scene === 'memories' && (
        <div className="relative z-10 max-w-2xl w-full animate-card-3d space-y-5">
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-bold text-shimmer-gold">
              Birthday Memories 💗
            </h2>
            <p className="text-xs text-amber-200/75">
              Chapter {memIdx + 1} of {memorySlides.length}
            </p>
          </div>

          <div
            key={memIdx}
            className="relative rounded-3xl bg-black/55 backdrop-blur-md border border-amber-200/30 p-5 sm:p-7 shadow-[0_20px_50px_rgba(0,0,0,0.65)] animate-card-3d space-y-5"
          >
            {/* Big Featured Photo */}
            <div className="relative h-64 sm:h-80 rounded-2xl overflow-hidden bg-black/40 border border-amber-200/30 shadow-[0_0_28px_rgba(244,114,182,0.22)]">
              <img
                src={memorySlides[memIdx].url}
                alt={memorySlides[memIdx].caption}
                className="w-full h-full object-cover animate-ken-burns"
              />
            </div>

            {/* Rich Expanded Chapter Content */}
            <div className="px-1 sm:px-3 space-y-2.5 text-center">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="rounded-full bg-amber-500/20 border border-amber-300/35 px-3 py-0.5 text-[11px] uppercase tracking-wider text-amber-200">
                  {memorySlides[memIdx].tag}
                </span>
                {memorySlides[memIdx].dateLabel && (
                  <span className="rounded-full bg-white/10 border border-white/20 px-3 py-0.5 text-[11px] text-amber-100">
                    {memorySlides[memIdx].dateLabel}
                  </span>
                )}
              </div>

              <h3 className="font-script text-3xl sm:text-4xl text-white neon-text-pink">
                {memorySlides[memIdx].caption}
              </h3>

              <p className="text-sm sm:text-base text-amber-50/90 leading-relaxed max-w-xl mx-auto">
                {memorySlides[memIdx].body}
              </p>
            </div>

            {/* One-by-One Chapter Navigation Controls */}
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setMemIdx((i) => Math.max(0, i - 1))}
                disabled={memIdx === 0}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 disabled:pointer-events-none border border-white/20 px-4 py-2 text-xs sm:text-sm font-medium text-white transition"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Prev</span>
              </button>

              {memIdx < memorySlides.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUnlockChime()
                    triggerBurst('hearts')
                    setMemIdx((i) => Math.min(memorySlides.length - 1, i + 1))
                  }}
                  className="btn-pink-glow inline-flex items-center gap-1 rounded-full px-6 py-2.5 text-xs sm:text-sm font-semibold text-white"
                >
                  <span>Next Chapter</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUnlockChime()
                    triggerBurst('confetti')
                    setScene('balloons')
                  }}
                  className="btn-pink-glow inline-flex items-center gap-1.5 rounded-full px-7 py-2.5 text-sm sm:text-base font-semibold text-white"
                >
                  <span>Next Surprise ✨ →</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenPhotos}
                className="rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2 text-xs font-medium text-amber-100 transition"
              >
                {photos.length > 0 ? 'Edit Photos' : 'Add Photos'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SCENE 7: POP THE WISHES BALLOONS */}
      {scene === 'balloons' && (
        <div className="relative z-10 max-w-lg w-full animate-card-3d space-y-5">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-amber-100">
              Pop the Wishes 🎈
            </h2>
            <p className="text-xs text-amber-200/75 mt-1">
              Tap each balloon to reveal a birthday wish
            </p>
          </div>

          <div className="flex items-center justify-center gap-4 sm:gap-5 flex-wrap py-4">
            {balloonWishes.map((b, idx) => {
              const popped = poppedBalloons.includes(idx)
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={popped}
                  onClick={() => {
                    soundEngine.playUnlockChime()
                    triggerBurst('confetti')
                    setPoppedBalloons((prev) => [...prev, idx])
                    setLastWishText(b.wish)
                  }}
                  style={
                    popped
                      ? undefined
                      : { animationDelay: `${idx * 0.32}s` }
                  }
                  className={`flex flex-col items-center transition-all ${
                    popped
                      ? 'opacity-20 scale-75 pointer-events-none'
                      : 'hover:scale-110 cursor-pointer animate-float-gentle'
                  }`}
                >
                  <div
                    className={`relative w-14 h-16 rounded-full bg-gradient-to-br ${b.color} shadow-[0_8px_24px_rgba(244,114,182,0.45)]`}
                  >
                    <span className="absolute top-2.5 left-3 w-3 h-5 rounded-full bg-white/40 rotate-[24deg]" />
                  </div>
                  <div className="w-0.5 h-8 bg-white/40" />
                </button>
              )
            })}
          </div>

          <div className="min-h-[48px] flex items-center justify-center px-4">
            {lastWishText && (
              <p className="rounded-2xl bg-white/10 border border-amber-200/25 px-5 py-2.5 text-sm text-amber-50 animate-card-3d">
                {lastWishText}
              </p>
            )}
          </div>

          <p className="text-xs text-amber-200/70">
            Popped {poppedBalloons.length} / {balloonWishes.length}
          </p>

          {poppedBalloons.length >= balloonWishes.length && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUnlockChime()
                setScene('yes-no')
              }}
              className="btn-pink-glow rounded-full px-7 py-2.5 text-sm font-semibold text-white animate-card-3d"
            >
              Continue ✨ →
            </button>
          )}
        </div>
      )}

      {/* SCENE 7B: YES OR NO BEAR/PANDA CONFIRMATION AFTER BALLOONS */}
      {scene === 'yes-no' && (
        <BearPandaChoicePrompt
          key={`bday-yesno-${replaySeed}`}
          heading={`A special birthday surprise awaits you, ${recipient}!`}
          subtitle="Do u wanna see it? 🎁💗"
          yesLabel="YES 💖"
          noLabel="NO 🙈"
          onYes={() => {
            soundEngine.playCelebration()
            triggerBurst('hearts')
            setScene('puzzle')
          }}
        />
      )}

      {/* SCENE 8: 3x3 BIRTHDAY SLIDING PUZZLE */}
      {scene === 'puzzle' && (
        <SlidingPuzzleWidget
          key={`bday-puzzle-${replaySeed}`}
          title="Birthday Puzzle 🧩"
          subtitle="Slide the tiles to complete the picture"
          imageUrl={puzzleImageUrl}
          continueLabel="Next Surprise ✨ →"
          theme="birthday"
          onSolved={() => triggerBurst('confetti')}
          onContinue={() => setScene('scratch')}
        />
      )}

      {/* SCENE 9: ONE LAST SURPRISE — SCRATCH CARD */}
      {scene === 'scratch' && (
        <ScratchCardWidget
          key={`bday-scratch-${replaySeed}`}
          title="One Last Surprise ✨"
          subtitle="Scratch the card below to reveal it"
          headline="Happy Birthday! 🎂"
          secretMessage={`You have unlocked a special surprise for you, ${recipient} ✨💌`}
          continueLabel="Continue ✨ →"
          theme="birthday"
          onRevealed={() => triggerBurst('hearts')}
          onContinue={() => setScene('quiz')}
        />
      )}

      {/* SCENE 10: BIRTHDAY QUIZ WITH GENTLE HINTS & PARTIAL CREDIT */}
      {scene === 'quiz' && (
        <div className="relative z-10 max-w-lg w-full rounded-3xl bg-black/55 backdrop-blur-xl border border-amber-200/25 px-6 py-8 sm:px-10 sm:py-10 shadow-[0_24px_60px_rgba(0,0,0,0.7)] animate-card-3d">
          <p className="text-xs uppercase tracking-[0.22em] text-amber-200/80 mb-2">
            {OCCASION_TEMPLATES.birthday.quizTitle} • Question {quizIndex + 1} /{' '}
            {quizQuestions.length}
          </p>
          <h3 className="text-lg sm:text-xl font-bold text-amber-50 mb-6">
            {quizQuestions[quizIndex].question}
          </h3>

          {quizFeedback === null ? (
            <div className="space-y-3">
              {quizQuestions[quizIndex].options.map((opt, idx) => {
                const alreadyTried = triedOptions.includes(idx)
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={alreadyTried}
                    onClick={() => handleAnswerQuiz(idx)}
                    className={`w-full rounded-xl border px-4 py-3 text-sm font-medium transition-all text-center ${
                      alreadyTried
                        ? 'bg-white/5 border-white/10 text-white/40 cursor-not-allowed'
                        : 'bg-white/10 hover:bg-pink-500/30 border-amber-200/25 hover:border-pink-300/60 text-white'
                    }`}
                  >
                    {opt}
                  </button>
                )
              })}
            </div>
          ) : quizFeedback === 'correct' ? (
            <div className="py-4 flex flex-col items-center gap-4 animate-card-3d">
              <div className="text-5xl">🥳</div>
              <p className="text-base font-semibold text-amber-100">
                Spot on, {recipient}! Pure magic 💗
              </p>
              <button
                type="button"
                onClick={handleNextQuizQuestion}
                className="btn-pink-glow rounded-full px-7 py-2.5 text-sm font-semibold text-white"
              >
                Continue →
              </button>
            </div>
          ) : (
            <div className="py-3 flex flex-col items-center gap-4 animate-card-3d">
              <div className="text-5xl">
                {quizFeedback === 'partial' ? '😊' : '💡'}
              </div>
              <p className="text-base font-semibold text-amber-100">
                {quizFeedback === 'partial'
                  ? `Ooh, partly right & super sweet, ${recipient}! ✨`
                  : `No worries at all, ${recipient} — here’s a little hint! 💕`}
              </p>

              <div className="w-full rounded-2xl bg-pink-500/15 border border-pink-300/35 px-4 py-3 text-xs sm:text-sm text-pink-50/95 leading-relaxed">
                <span className="font-semibold text-amber-200">Hint: </span>
                {quizQuestions[quizIndex].hint ||
                  `Look for the answer filled with warmth, love, and ${recipient}'s sparkle ✨`}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setQuizFeedback(null)}
                  className="btn-pink-glow rounded-full px-6 py-2.5 text-xs sm:text-sm font-semibold text-white"
                >
                  Try Again 💡
                </button>
                <button
                  type="button"
                  onClick={
                    quizFeedback === 'partial'
                      ? handleAcceptPartialAndNext
                      : handleNextQuizQuestion
                  }
                  className="rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-5 py-2.5 text-xs sm:text-sm font-medium text-amber-100 transition"
                >
                  {quizFeedback === 'partial'
                    ? 'Keep Partial Credit →'
                    : 'Next Question →'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SCENE 10B: BIRTHDAY QUIZ SCORE */}
      {scene === 'quiz-score' && (
        <div className="relative z-10 max-w-md w-full rounded-3xl bg-black/55 backdrop-blur-xl border border-amber-200/25 px-8 py-10 sm:px-12 sm:py-11 shadow-[0_24px_60px_rgba(0,0,0,0.7)] animate-card-3d">
          <h2 className="font-script text-4xl sm:text-5xl text-amber-100 mb-4">
            Your Score
          </h2>
          <div className="text-5xl mb-3">🥰</div>
          <p className="text-3xl sm:text-4xl font-extrabold text-amber-200 mb-2">
            {Math.min(
              100,
              Math.round((quizScore / quizQuestions.length) * 100)
            )}
            % 💗
          </p>
          <p className="text-xs sm:text-sm text-amber-100/85 mb-6 leading-relaxed">
            Whether 100% or anywhere close, no score could ever measure how
            brightly you shine, {recipient} ✨
          </p>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUnlockChime()
              triggerBurst('hearts')
              setScene('letter')
            }}
            className="btn-pink-glow rounded-full px-7 py-2.5 text-sm sm:text-base font-semibold text-white"
          >
            Final Reveal 💗 →
          </button>
        </div>
      )}

      {/* SCENE 10: A LETTER JUST FOR YOU (Envelope + Dark-Amber Typewriter Letter) */}
      {scene === 'letter' && (
        <div className="relative z-10 max-w-xl w-full animate-card-3d">
          {!envelopeOpened ? (
            <div className="flex flex-col items-center space-y-6">
              <h2 className="text-2xl sm:text-3xl font-bold text-amber-100">
                A Letter Just For You 💌
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEnvelopeOpened(true)
                  soundEngine.playUnlockChime()
                }}
                className="group relative w-64 h-44 rounded-2xl bg-gradient-to-br from-[#f3d9b1] to-[#d9b37c] shadow-[0_20px_50px_rgba(0,0,0,0.65)] flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
              >
                <svg viewBox="0 0 260 180" className="w-full h-full">
                  <path
                    d="M0 0 L130 100 L260 0"
                    fill="none"
                    stroke="#b58952"
                    strokeWidth="3"
                  />
                  <circle cx="130" cy="96" r="18" fill="#db2777" />
                  <text x="130" y="103" textAnchor="middle" fontSize="18">
                    💗
                  </text>
                </svg>
              </button>
              <p className="text-xs text-amber-200/75">Tap to open 💌</p>
            </div>
          ) : (
            <div className="relative rounded-3xl bg-[#160b09]/92 border border-amber-300/30 px-7 py-8 sm:px-10 sm:py-9 text-left shadow-[0_24px_70px_rgba(0,0,0,0.8)] animate-card-3d">
              {typedLen < birthdayLetter.length && (
                <button
                  type="button"
                  onClick={() => setTypedLen(birthdayLetter.length)}
                  className="absolute top-4 right-4 rounded-full bg-pink-500 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white hover:bg-pink-600 transition"
                >
                  Skip
                </button>
              )}

              <div className="font-handwriting text-xl sm:text-2xl leading-relaxed text-amber-50 whitespace-pre-wrap max-h-[56vh] overflow-y-auto pr-2">
                {birthdayLetter.slice(0, typedLen)}
                {typedLen < birthdayLetter.length && (
                  <span className="inline-block w-0.5 h-5 bg-pink-400 animate-pulse ml-0.5 align-middle" />
                )}
              </div>

              <div className="mt-7 pt-4 border-t border-amber-200/20 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    downloadLetterKeepsake(
                      recipient,
                      birthdayLetter,
                      'Birthday Wish',
                      sender
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save Letter Card</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setGiftOpened(false)
                    setGiftTilt({ rx: -20, ry: -32 })
                    setCandlesBlown(false)
                    setPoppedBalloons([])
                    setLastWishText('')
                    setMemIdx(0)
                    setReplaySeed((s) => s + 1)
                    setQuizIndex(0)
                    setQuizScore(0)
                    setQuizFeedback(null)
                    setTriedOptions([])
                    setEnvelopeOpened(false)
                    setTypedLen(0)
                    setScene('gift')
                  }}
                  className="btn-pink-glow inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs sm:text-sm font-semibold text-white"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Replay Birthday</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
