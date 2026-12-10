import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Fingerprint,
  Plus,
  RotateCcw,
  Share2,
  X,
} from 'lucide-react'
import { ExperienceStage, OCCASION_TEMPLATES, PhotoMemory, WishConfig } from '../types'
import { soundEngine } from '../utils/soundEngine'
import { buildFullShareUrl } from '../utils/storage'

interface Phase1UniverseProps {
  stage: ExperienceStage
  config: WishConfig
  photos: PhotoMemory[]
  chargeProgress: number
  galaxyNodeRefs: React.MutableRefObject<(HTMLButtonElement | null)[]>
  onChargeChange: (val: number) => void
  onAdvanceStage: (next: ExperienceStage) => void
  onTriggerBurst: () => void
  onOpenSetup: () => void
  onOpenPhotos: () => void
  onSelectPhoto: (index: number) => void
}

interface GalaxyMemoryItem {
  id: string
  title: string
  dateLabel: string
  description: string
  photoUrl?: string
  photoIndex?: number
}

const DEFAULT_MEMORY_NAMES = [
  'First Spark ✨',
  'Sweetest Smile 💗',
  'Golden Hour 🌟',
  'Starlit Bond 💫',
  'Forever Us 💖',
]

export const Phase1Universe: React.FC<Phase1UniverseProps> = ({
  stage,
  config,
  photos,
  chargeProgress,
  galaxyNodeRefs,
  onChargeChange,
  onAdvanceStage,
  onTriggerBurst,
  onOpenPhotos,
  onSelectPhoto,
}) => {
  const recipient = config.recipientName.trim() || 'Someone Special'
  const sender = config.senderName.trim()
  const template = OCCASION_TEMPLATES[config.occasion]

  const [holding, setHolding] = useState(false)
  const [selectedMemoryIdx, setSelectedMemoryIdx] = useState<number | null>(
    null
  )
  const [foreverAccepted, setForeverAccepted] = useState(false)
  const [copiedShare, setCopiedShare] = useState(false)
  const [noPos, setNoPos] = useState({ x: 0, y: 0 })
  const [noDodged, setNoDodged] = useState(false)

  const rafRef = useRef<number | null>(null)
  const progressRef = useRef(chargeProgress)

  useEffect(() => {
    progressRef.current = chargeProgress
  }, [chargeProgress])

  // Support both Press & Hold AND Hold Space key (matching Clip 1 video!)
  useEffect(() => {
    if (stage !== 'universe-intro') {
      setHolding(false)
      return
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault()
        setHolding(true)
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault()
        setHolding(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [stage])

  // Charge animation on intro orb -> enters 'universe-reveal' (Galaxy -> Heart+Names -> Galaxy)
  useEffect(() => {
    if (stage !== 'universe-intro') return

    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now

      if (holding) {
        const next = Math.min(1, progressRef.current + dt * 0.78)
        progressRef.current = next
        onChargeChange(next)
        if (next >= 1) {
          setHolding(false)
          soundEngine.playUnlockChime()
          onTriggerBurst()
          onAdvanceStage('universe-reveal')
          return
        }
      } else if (progressRef.current > 0) {
        const next = Math.max(0, progressRef.current - dt * 0.9)
        progressRef.current = next
        onChargeChange(next)
      }

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [holding, stage, onChargeChange, onAdvanceStage, onTriggerBurst])

  // Automatic Video Morph Sequence: Galaxy swirl (6.5s) -> Heart + Names (7.5s) = 14s total -> Passcode Lock
  useEffect(() => {
    if (stage === 'universe-reveal') {
      const t = window.setTimeout(() => {
        soundEngine.playUnlockChime()
        onAdvanceStage('universe-reveal-heart')
      }, 6500)
      return () => clearTimeout(t)
    }
    if (stage === 'universe-reveal-heart') {
      const t = window.setTimeout(() => {
        soundEngine.playUnlockChime()
        onAdvanceStage('passcode')
      }, 7500)
      return () => clearTimeout(t)
    }
  }, [stage, onAdvanceStage])

  // Reset stage-local states
  useEffect(() => {
    if (stage !== 'universe-galaxy') {
      setSelectedMemoryIdx(null)
    }
    if (stage !== 'universe-heart') {
      setForeverAccepted(false)
      setNoDodged(false)
      setNoPos({ x: 0, y: 0 })
    }
  }, [stage])

  // Merge user photos + rich wish memories for the interactive Spiral Galaxy planets
  const galaxyMemories: GalaxyMemoryItem[] = useMemo(() => {
    const chapters = template.defaultMemories(recipient)
    const count = Math.max(5, photos.length)
    return Array.from({ length: count }, (_, idx) => {
      const photo = photos[idx]
      const chapter = chapters[idx % chapters.length]
      return {
        id: photo?.id || `chapter-${idx}`,
        title: photo?.caption || chapter.title,
        dateLabel:
          photo?.dateLabel ||
          DEFAULT_MEMORY_NAMES[idx % DEFAULT_MEMORY_NAMES.length],
        description: chapter.body,
        photoUrl: photo?.dataUrl,
        photoIndex: photo ? idx : undefined,
      }
    })
  }, [photos, recipient, template])

  // Up to 8 Memory Planets projected live in 3D inside the rotating, zooming, cursor-panning Spiral Galaxy
  const orbitNodes = useMemo(() => {
    const total = Math.min(galaxyMemories.length, 8)
    return galaxyMemories.slice(0, total).map((item, idx) => ({
      item,
      idx,
    }))
  }, [galaxyMemories])

  const explosionHearts = useMemo(
    () =>
      Array.from({ length: 48 }, (_, idx) => ({
        id: idx,
        left: `${2 + ((idx * 2.08) % 96)}%`,
        duration: `${2.8 + (idx % 5) * 0.65}s`,
        delay: `${(idx % 8) * 0.11}s`,
        symbol: idx % 3 === 0 ? '💗' : idx % 3 === 1 ? '💛' : '🤍',
        size: 16 + (idx % 4) * 7,
      })),
    []
  )

  const ringCircumference = 2 * Math.PI * 56

  // 1. STAGE: universe-intro ("for <Name> / someone rearranged the stars for you" + Press & Hold / Hold Space)
  if (stage === 'universe-intro') {
    return (
      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 pt-16 pb-10 text-center">
        <p className="mb-3 tracking-wide flex flex-col items-center">
          <span className="font-serifDisplay italic text-base sm:text-lg text-purple-200/80">
            for
          </span>
          <span className="font-script text-5xl sm:text-7xl text-shimmer-gold leading-tight">
            {recipient}
          </span>
        </p>

        <h1 className="font-serifDisplay italic text-4xl sm:text-6xl font-medium text-white neon-text-cosmic leading-[1.08] max-w-md mb-10">
          someone
          <br />
          rearranged the
          <br />
          stars for you
        </h1>

        <div className="relative flex flex-col items-center">
          <button
            type="button"
            onPointerDown={() => setHolding(true)}
            onPointerUp={() => setHolding(false)}
            onPointerLeave={() => setHolding(false)}
            onPointerCancel={() => setHolding(false)}
            onClick={() => {
              // Quick tap fallback if not held
              if (progressRef.current < 0.15) {
                onChargeChange(1)
                soundEngine.playUnlockChime()
                onTriggerBurst()
                onAdvanceStage('universe-reveal')
              }
            }}
            aria-label="Press and hold or hold space to unlock"
            className="relative flex items-center justify-center w-40 h-40 rounded-full cursor-pointer select-none group focus:outline-none"
          >
            <span
              className="absolute inset-0 rounded-full transition-transform duration-300"
              style={{
                background:
                  'radial-gradient(circle, rgba(236,72,153,0.34) 0%, rgba(168,85,247,0.12) 60%, transparent 74%)',
                transform: `scale(${1 + chargeProgress * 0.4})`,
              }}
            />

            {/* Delicate Constellation + Progress Heart SVG matching Video 00:01 */}
            <svg className="w-40 h-40 -rotate-90" viewBox="0 0 128 128">
              <circle
                cx="64"
                cy="64"
                r="56"
                fill="none"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="1.5"
              />
              <circle
                cx="64"
                cy="64"
                r="56"
                fill="none"
                stroke="url(#cosmicGrad)"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringCircumference * (1 - chargeProgress)}
                className="transition-[stroke-dashoffset] duration-75"
              />
              <defs>
                <linearGradient id="cosmicGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f9a8d4" />
                  <stop offset="100%" stopColor="#ffffff" />
                </linearGradient>
              </defs>
            </svg>

            {/* Constellation Heart Lines + Fingerprint inside Circle */}
            <svg
              className="absolute w-24 h-24 pointer-events-none"
              viewBox="0 0 100 100"
            >
              <path
                d="M50 76 C28 60, 18 44, 24 30 C29 20, 42 20, 50 30 C58 20, 71 20, 76 30 C82 44, 72 60, 50 76 Z"
                fill="none"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="1.4"
                strokeDasharray="180"
                strokeDashoffset={180 * (1 - Math.max(0.18, chargeProgress))}
                className="transition-all duration-100"
              />
              {/* Tiny star nodes */}
              {[
                [24, 30],
                [50, 30],
                [76, 30],
                [50, 76],
              ].map(([sx, sy], i) => (
                <circle
                  key={i}
                  cx={sx}
                  cy={sy}
                  r="2.2"
                  fill="rgba(255,235,248,0.85)"
                />
              ))}
            </svg>

            <div className="absolute flex flex-col items-center justify-center">
              <Fingerprint
                className={`w-8 h-8 transition-all duration-300 ${
                  holding
                    ? 'text-pink-200 scale-110'
                    : 'text-purple-100/85 group-hover:scale-105'
                }`}
              />
            </div>
          </button>

          <p className="mt-4 text-xs text-purple-100/80 tracking-wide">
            {holding ? 'keep holding...' : 'press & hold (or hold space)'}
          </p>
        </div>
      </div>
    )
  }

  // 2. STAGE: universe-reveal (Spiral Galaxy swirl 00:03-00:05)
  if (stage === 'universe-reveal') {
    return <div className="relative z-10 min-h-screen pointer-events-none" />
  }

  // 3. STAGE: universe-reveal-heart (Pure 3D Heart above, combined names positioned 14px below the heart)
  if (stage === 'universe-reveal-heart') {
    return (
      <div className="relative z-10 flex min-h-screen flex-col items-center justify-start px-4 pt-[calc(67vh+14px)] pb-6 text-center pointer-events-none">
        <div className="flex flex-col items-center gap-1 animate-card-3d">
          <h2 className="font-script text-4xl sm:text-6xl text-shimmer-gold drop-shadow leading-tight">
            {recipient}
            {sender && (
              <>
                <span className="text-pink-300 mx-2.5 text-2xl sm:text-4xl align-middle">
                  ♥
                </span>
                {sender}
              </>
            )}
          </h2>
        </div>
      </div>
    )
  }

  // 4. STAGE: universe-galaxy (Interactive Orbiting Memory Planets + Floating "photo/memory 1 of N" Card 00:11-00:22)
  if (stage === 'universe-galaxy') {
    const activeMemory =
      selectedMemoryIdx !== null ? galaxyMemories[selectedMemoryIdx] : null

    return (
      <div className="relative z-10 min-h-screen w-full overflow-hidden">
        {/* Orbiting Memory Planets projected live in 3D space (move 1:1 with galaxy rotation, cursor movement, and zoom) */}
        <div className="fixed inset-0 z-10 pointer-events-none">
          {orbitNodes.map(({ item, idx }) => {
            const isSelected = selectedMemoryIdx === idx
            return (
              <button
                key={item.id}
                ref={(el) => {
                  galaxyNodeRefs.current[idx] = el
                }}
                type="button"
                onClick={() => {
                  soundEngine.playUnlockChime()
                  setSelectedMemoryIdx(idx)
                }}
                style={{
                  left: 0,
                  top: 0,
                  transform: 'translate3d(50vw, 45vh, 0) translate(-50%, -50%)',
                }}
                className="pointer-events-auto absolute flex flex-col items-center gap-1.5 group focus:outline-none will-change-transform"
              >
                <span
                  className={`w-12 h-12 rounded-full overflow-hidden border-2 flex items-center justify-center transition-shadow duration-300 ${
                    isSelected
                      ? 'border-white scale-115 shadow-[0_0_26px_rgba(255,255,255,0.9)]'
                      : 'border-pink-200/80 group-hover:scale-110 shadow-[0_0_18px_rgba(244,114,182,0.55)]'
                  }`}
                  style={{
                    background: item.photoUrl
                      ? 'transparent'
                      : 'radial-gradient(circle, #fde68a 0%, #f472b6 55%, #581c87 100%)',
                  }}
                >
                  {item.photoUrl ? (
                    <img
                      src={item.photoUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-sm">✨</span>
                  )}
                </span>
                <span className="rounded-full bg-[#120422]/85 border border-white/20 px-2.5 py-0.5 text-[10px] font-medium text-purple-100 backdrop-blur-md whitespace-nowrap shadow-md">
                  {item.dateLabel}
                </span>
              </button>
            )
          })}
        </div>

        {/* Exact Video Floating Memory / Photo Card when a planet is clicked (00:16-00:20) */}
        {activeMemory && selectedMemoryIdx !== null && (
          <div className="fixed inset-0 z-30 flex items-center justify-center sm:justify-end sm:pr-12 p-4 pointer-events-none">
            <div className="pointer-events-auto glass-card-cosmic rounded-3xl w-full max-w-sm p-5 text-left animate-card-3d relative">
              <div className="flex items-center justify-between text-xs text-purple-200/80 mb-3">
                <span>
                  {activeMemory.photoUrl ? 'photo' : 'memory'}{' '}
                  {selectedMemoryIdx + 1} of {galaxyMemories.length}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedMemoryIdx(null)}
                  className="rounded-full bg-white/10 hover:bg-white/20 p-1.5 text-white transition"
                  aria-label="Close memory card"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {activeMemory.photoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    if (activeMemory.photoIndex !== undefined) {
                      onSelectPhoto(activeMemory.photoIndex)
                    }
                  }}
                  className="w-full aspect-square rounded-2xl overflow-hidden border border-pink-300/35 mb-4 block"
                >
                  <img
                    src={activeMemory.photoUrl}
                    alt={activeMemory.title}
                    className="w-full h-full object-cover"
                  />
                </button>
              )}

              <span className="inline-block text-xs text-pink-200/85 mb-1">
                {activeMemory.dateLabel}
              </span>
              <h3 className="font-serifDisplay italic text-2xl text-white mb-2">
                {activeMemory.title}
              </h3>
              <p className="text-xs sm:text-sm text-purple-100/85 leading-relaxed mb-4">
                {activeMemory.description}
              </p>

              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedMemoryIdx(
                      (selectedMemoryIdx - 1 + galaxyMemories.length) %
                        galaxyMemories.length
                    )
                  }
                  className="rounded-full bg-white/10 hover:bg-white/20 p-2 text-white transition"
                  aria-label="Previous memory"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs text-purple-200/75">
                  {selectedMemoryIdx + 1} / {galaxyMemories.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedMemoryIdx(
                      (selectedMemoryIdx + 1) % galaxyMemories.length
                    )
                  }
                  className="rounded-full bg-white/10 hover:bg-white/20 p-2 text-white transition"
                  aria-label="Next memory"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Caption & Action Pills matching Video 00:13 - 00:22 */}
        <div className="relative z-20 flex min-h-screen flex-col items-center justify-end px-4 pb-8 pt-20 text-center pointer-events-none">
          <div className="pointer-events-auto max-w-xl w-full flex flex-col items-center gap-3.5 animate-card-3d">
            <p className="font-serifDisplay italic text-2xl sm:text-3xl text-white neon-text-cosmic">
              you&apos;re my favourite place in the universe
            </p>

            {/* Mobile-friendly quick planet chips */}
            <div className="flex sm:hidden items-center justify-center gap-2 flex-wrap">
              {galaxyMemories.slice(0, 5).map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMemoryIdx(idx)}
                  className="rounded-full bg-white/15 border border-pink-300/40 px-3 py-1 text-xs text-white"
                >
                  {m.dateLabel}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenPhotos}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2 text-xs font-medium text-purple-100 backdrop-blur-md transition"
              >
                <Plus className="w-3.5 h-3.5 text-pink-300" />
                <span>Add a Memory</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playUnlockChime()
                  onAdvanceStage('universe-heart')
                }}
                className="btn-pink-glow inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs sm:text-sm font-semibold text-white"
              >
                <span>Continue ✨</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // 5. STAGE: universe-heart ("Forever?" -> Exploding Hearts 00:27 -> "<Name> + <Sender>" 00:28)
  const dodgeNo = (e?: React.SyntheticEvent) => {
    e?.preventDefault()
    e?.stopPropagation()
    setNoDodged(true)
    const spots = [
      { x: -95, y: -38 },
      { x: 95, y: -38 },
      { x: -95, y: 42 },
      { x: 95, y: 42 },
      { x: 0, y: 48 },
    ]
    const next =
      spots.find((s) => Math.hypot(s.x - noPos.x, s.y - noPos.y) > 60) ||
      spots[0]
    setNoPos(next)
  }

  const handleCopyShare = async () => {
    try {
      const link = await buildFullShareUrl(config, photos)
      await navigator.clipboard.writeText(link)
      setCopiedShare(true)
      setTimeout(() => setCopiedShare(false), 2400)
    } catch {
      // ignore
    }
  }

  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center justify-start px-4 pt-[calc(67vh+14px)] pb-6 text-center pointer-events-none overflow-hidden">
      {/* Massive Exploding Heart Shower (00:27 of Special Love Video) */}
      {foreverAccepted && (
        <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
          {explosionHearts.map((h) => (
            <span
              key={h.id}
              className="absolute animate-rise-smooth select-none"
              style={{
                left: h.left,
                animationDuration: h.duration,
                animationDelay: h.delay,
                fontSize: `${h.size}px`,
              }}
            >
              {h.symbol}
            </span>
          ))}
        </div>
      )}

      {/* Question / Celebration Controls Positioned Cleanly 14px Below the 3D Heart (Nothing Above Heart) */}
      {!foreverAccepted ? (
        <div className="pointer-events-auto relative z-20 px-6 flex flex-col items-center gap-1.5 animate-card-3d max-w-sm w-full">
          <span className="text-[10px] uppercase tracking-[0.26em] text-purple-200/90 font-semibold drop-shadow">
            one final question
          </span>
          <h3 className="font-serifDisplay italic text-3xl sm:text-4xl text-white neon-text-cosmic">
            Forever?
          </h3>
          <p className="text-xs sm:text-sm text-pink-100 font-medium drop-shadow">
            {recipient}, will you stay in my universe?
          </p>
          <div className="relative flex items-center justify-center gap-4 min-h-[64px] w-full">
            <button
              type="button"
              onClick={() => {
                setForeverAccepted(true)
                soundEngine.playCelebration()
                onTriggerBurst()
              }}
              className="btn-pink-glow relative z-20 rounded-full px-7 py-2 text-sm font-semibold text-white"
            >
              yes ❤️
            </button>
            <button
              type="button"
              tabIndex={-1}
              onMouseEnter={dodgeNo}
              onPointerEnter={dodgeNo}
              onPointerDown={dodgeNo}
              onClick={dodgeNo}
              style={
                noDodged
                  ? {
                      position: 'absolute',
                      left: '50%',
                      top: '50%',
                      transform: `translate(calc(-50% + ${noPos.x}px), calc(-50% + ${noPos.y}px))`,
                    }
                  : undefined
              }
              className="z-10 rounded-full bg-white/10 border border-white/25 px-5 py-2 text-sm font-medium text-purple-100/85 transition-all duration-200 cursor-not-allowed"
            >
              no
            </button>
          </div>
        </div>
      ) : (
        <div className="pointer-events-auto relative z-20 flex flex-col items-center gap-2 animate-card-3d">
          <h2 className="font-script text-4xl sm:text-5xl text-shimmer-gold drop-shadow leading-tight">
            {recipient}
            {sender && (
              <>
                <span className="text-pink-300 mx-2 text-2xl sm:text-3xl align-middle">
                  ♥
                </span>
                {sender}
              </>
            )}
          </h2>
          <p className="text-[10px] sm:text-xs tracking-[0.28em] uppercase text-pink-100/90 drop-shadow mb-1">
            forever in our universe
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUnlockChime()
                onAdvanceStage('bouquet-reveal')
              }}
              className="btn-pink-glow inline-flex items-center gap-2 rounded-full px-7 py-2.5 text-sm font-semibold text-white"
            >
              <span>Continue ✨</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                onChargeChange(0)
                onAdvanceStage('universe-intro')
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-black/35 hover:bg-black/55 border border-white/20 px-4 py-2.5 text-xs font-medium text-white backdrop-blur-md transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart</span>
            </button>

            <button
              type="button"
              onClick={handleCopyShare}
              className="inline-flex items-center gap-1.5 rounded-full bg-black/35 hover:bg-black/55 border border-white/20 px-4 py-2.5 text-xs font-medium text-white backdrop-blur-md transition"
            >
              {copiedShare ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
