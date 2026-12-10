import React, { useEffect, useMemo, useState } from 'react'
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  ImagePlus,
  RotateCcw,
  Sparkles,
  Stars,
} from 'lucide-react'
import {
  ExperienceStage,
  OCCASION_TEMPLATES,
  PhotoMemory,
  QuizQuestion,
  WishConfig,
} from '../types'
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

interface Phase2CelebrationProps {
  stage: ExperienceStage
  config: WishConfig
  photos: PhotoMemory[]
  onAdvanceStage: (next: ExperienceStage) => void
  onTriggerBurst: () => void
  onOpenPhotos: () => void
  onSelectPhoto: (index: number) => void
}

const FLOATING_PETALS = Array.from({ length: 16 }, (_, idx) => ({
  id: idx,
  left: `${5 + ((idx * 6.1) % 90)}%`,
  duration: `${11 + (idx % 5) * 2.2}s`,
  delay: `${-(idx * 1.3)}s`,
  symbol: idx % 3 === 0 ? '💗' : idx % 3 === 1 ? '🌸' : '✦',
}))

export const Phase2Celebration: React.FC<Phase2CelebrationProps> = ({
  stage,
  config,
  photos,
  onAdvanceStage,
  onTriggerBurst,
  onOpenPhotos,
  onSelectPhoto,
}) => {
  const recipient = config.recipientName.trim() || 'Someone Special'
  const template = OCCASION_TEMPLATES[config.occasion]

  // Stage 2B: 3-2-1 Countdown
  const [countNum, setCountNum] = useState(3)
  // Stage 2D: Memory Chapters (starts directly at Chapter 1)
  const [activeMemoryIndex, setActiveMemoryIndex] = useState(0)
  // Stage 2E: Proposal dodging No-button state
  const [noClicks, setNoClicks] = useState(0)
  const [noDodged, setNoDodged] = useState(false)
  const [noPos, setNoPos] = useState({ x: 0, y: 0 })
  // Stage 2F: Quiz
  const [quizIndex, setQuizIndex] = useState(0)
  const [quizScore, setQuizScore] = useState(0)
  const [quizFeedback, setQuizFeedback] = useState<
    'correct' | 'partial' | 'hint' | null
  >(null)
  const [triedOptions, setTriedOptions] = useState<number[]>([])
  // Stage 2G: Letter Jar & Typewriter
  const [jarOpened, setJarOpened] = useState(false)
  const [typedLen, setTypedLen] = useState(0)

  const memories = useMemo(
    () => template.defaultMemories(recipient),
    [recipient, template]
  )

  const quizQuestions: QuizQuestion[] = useMemo(
    () => template.defaultQuiz(recipient),
    [recipient, template]
  )

  const fullLetter = useMemo(() => {
    if (config.customLetter.trim()) return config.customLetter.trim()
    return template.defaultLetter(recipient, config.senderName.trim())
  }, [config.customLetter, config.senderName, recipient, template])

  const puzzleImageUrl = useMemo(() => {
    if (photos.length > 0) return photos[0].dataUrl
    return createMemoryArtwork(
      template.label,
      '#4a1238',
      '#160624',
      template.emoji
    )
  }, [photos, template.label, template.emoji])

  // 3 - 2 - 1 Countdown ticker -> directly into Rose Bouquet Showcase
  useEffect(() => {
    if (stage !== 'countdown-321') return
    setCountNum(3)
    soundEngine.playTick(true)
    onTriggerBurst()

    const t1 = window.setTimeout(() => {
      setCountNum(2)
      soundEngine.playTick(true)
      onTriggerBurst()
    }, 1000)

    const t2 = window.setTimeout(() => {
      setCountNum(1)
      soundEngine.playTick(true)
      onTriggerBurst()
    }, 2000)

    const t3 = window.setTimeout(() => {
      soundEngine.playCelebration()
      onTriggerBurst()
      onAdvanceStage(photos.length > 0 ? 'photo-portrait' : 'universe-galaxy')
    }, 3050)

    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
    }
  }, [stage, photos.length, onAdvanceStage, onTriggerBurst])

  // Reset stage-local states when entering stages
  useEffect(() => {
    if (stage === 'memory-garden') {
      setActiveMemoryIndex(0)
    }
    if (stage === 'proposal') {
      setNoClicks(0)
      setNoDodged(false)
      setNoPos({ x: 0, y: 0 })
    }
    if (stage === 'quiz') {
      setQuizIndex(0)
      setQuizScore(0)
      setQuizFeedback(null)
      setTriedOptions([])
    }
    if (stage === 'letter') {
      setJarOpened(false)
      setTypedLen(0)
    }
  }, [stage])

  // Letter typewriter
  useEffect(() => {
    if (stage !== 'letter' || !jarOpened) return
    if (typedLen >= fullLetter.length) return

    const timer = window.setTimeout(() => {
      setTypedLen((prev) => Math.min(fullLetter.length, prev + 3))
    }, 24)

    return () => clearTimeout(timer)
  }, [stage, jarOpened, typedLen, fullLetter])

  const wishTitle = config.customWishTitle.trim()
    ? config.customWishTitle.trim()
    : `${template.titlePrefix} ${recipient}`

  const wishMessage = config.customWishMessage.trim()
    ? config.customWishMessage.trim()
    : template.defaultMessage(recipient)

  const proposalText = config.proposalQuestion.trim()
    ? config.proposalQuestion.trim()
    : template.defaultProposal

  const noPrompts = [
    '',
    'Are you sure? 👀',
    'Think again 🤭',
    'Try catching me! 💕',
    'Nice try! Yes is right there 💖',
    'Nope, you cannot click No! 😜💗',
  ]

  const dodgeNoButton = (e?: React.SyntheticEvent) => {
    e?.preventDefault()
    e?.stopPropagation()
    setNoClicks((c) => c + 1)
    setNoDodged(true)
    // Safe bounded offsets inside the 150px button arena so it always stays clear of Yes
    const spots = [
      { x: -115, y: -44 },
      { x: 115, y: -44 },
      { x: -115, y: 46 },
      { x: 115, y: 46 },
      { x: 0, y: 56 },
      { x: 0, y: -52 },
    ]
    const candidates = spots.filter(
      (s) => Math.hypot(s.x - noPos.x, s.y - noPos.y) > 70
    )
    const next = candidates[Math.floor(Math.random() * candidates.length)] || spots[0]
    setNoPos(next)
  }

  const handleAnswerQuiz = (idx: number) => {
    const q = quizQuestions[quizIndex]
    if (idx === q.correctIndex) {
      setQuizScore((s) => s + (triedOptions.length === 0 ? 1 : 0.75))
      soundEngine.playUnlockChime()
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

  const handleAcceptPartialAndNext = () => {
    setQuizScore((s) => s + 0.5)
    handleNextQuestion()
  }

  const handleNextQuestion = () => {
    setQuizFeedback(null)
    setTriedOptions([])
    if (quizIndex + 1 < quizQuestions.length) {
      setQuizIndex((i) => i + 1)
    } else {
      soundEngine.playCelebration()
      onTriggerBurst()
      onAdvanceStage('quiz-score')
    }
  }

  const activeMemory = memories[activeMemoryIndex]
  const activePhoto = photos[activeMemoryIndex]

  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 pt-20 pb-12 overflow-hidden">
      {/* Smooth vertical rising ambient petals/hearts (strictly straight/smooth, zero zig-zag) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        {FLOATING_PETALS.map((p) => (
          <span
            key={p.id}
            className="absolute text-sm sm:text-base text-pink-300/60 animate-rise-smooth select-none"
            style={{
              left: p.left,
              animationDuration: p.duration,
              animationDelay: p.delay,
            }}
          >
            {p.symbol}
          </span>
        ))}
      </div>

      {/* STAGE 2B: 3 - 2 - 1 COUNTDOWN WITH SHOCKWAVE RING */}
      {stage === 'countdown-321' && (
        <div
          key={countNum}
          className="relative z-10 flex flex-col items-center justify-center text-center"
        >
          <span className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full border-2 border-pink-400/70 shadow-[0_0_40px_rgba(236,72,153,0.6)] animate-shockwave pointer-events-none" />
          <span className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full border border-purple-300/60 animate-shockwave pointer-events-none" style={{ animationDelay: '0.15s' }} />
          <div className="animate-count-burst flex flex-col items-center">
            <span className="font-sans font-black text-[130px] sm:text-[175px] leading-none text-shimmer-gold select-none">
              {countNum}
            </span>
            <span className="mt-2 text-xs uppercase tracking-[0.38em] text-pink-200/85">
              For {recipient}
            </span>
          </div>
        </div>
      )}

      {/* STAGE 2A-LOCK: PASSCODE LOCK SCREEN (AFTER 14s UNIVERSE) */}
      {stage === 'passcode' && (
        <PasscodeLockWidget
          key={`${config.occasion}-passcode`}
          subtitle={`Unlock ${recipient}'s surprise ✨`}
          customPin={config.secretPin}
          passwordHint={config.passwordHint}
          onUnlock={() => {
            onTriggerBurst()
            onAdvanceStage('curtains')
          }}
        />
      )}

      {/* STAGE 2B-1B: RED VELVET CURTAINS OPEN */}
      {stage === 'curtains' && (
        <VelvetCurtainsWidget
          key={`${config.occasion}-curtains`}
          buttonLabel="💌 Open"
          onOpenStart={onTriggerBurst}
          onOpened={() => {
            onTriggerBurst()
            onAdvanceStage('countdown-321')
          }}
        />
      )}

      {/* STAGE 2B-1C: ASCII PARTICLE PORTRAIT OF USER PHOTO (AFTER 3-2-1 WHEN PHOTO PROVIDED) */}
      {stage === 'photo-portrait' && (
        <PhotoAsciiRevealWidget
          photos={photos}
          recipient={recipient}
          continueLabel="Continue ✨"
          onContinue={() => onAdvanceStage('universe-galaxy')}
        />
      )}

      {/* STAGE 2B-2: SOMETHING SPECIAL TO TELL YOU (AFTER 3-2-1 + BOUQUET) */}
      {stage === 'intro-note' && (
        <div className="relative z-10 glass-card-rose rounded-3xl px-7 py-9 sm:px-11 sm:py-11 max-w-xl w-full text-center animate-card-3d space-y-5">
          <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
            <span className="absolute inset-0 rounded-full border border-pink-400/50 animate-ping opacity-40" />
            <div className="relative w-16 h-16 rounded-full bg-pink-500/20 border border-pink-300/45 flex items-center justify-center text-3xl animate-float-gentle shadow-[0_0_24px_rgba(244,114,182,0.4)]">
              🧸
            </div>
          </div>

          <div className="space-y-2">
            <span className="inline-block rounded-full bg-pink-500/25 border border-pink-300/35 px-3.5 py-1 text-[11px] uppercase tracking-[0.2em] text-pink-100">
              {template.emoji} {template.label}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white neon-text-pink">
              There&apos;s something special I want to tell you...
            </h2>
            <p className="text-xs sm:text-sm text-pink-100/80">
              And it&apos;s why I made something special for {recipient} 💗
            </p>
          </div>

          <p className="text-sm sm:text-base text-pink-50/90 leading-relaxed">
            {wishMessage}
          </p>

          {config.senderName.trim() && (
            <p className="font-script text-2xl text-pink-200">
              With love from {config.senderName.trim()} 💗
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUnlockChime()
                onTriggerBurst()
                onAdvanceStage('memory-garden')
              }}
              className="btn-pink-glow inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm sm:text-base font-semibold text-white"
            >
              <Heart className="w-4 h-4 fill-current" />
              <span>Continue ✨ →</span>
            </button>

            <button
              type="button"
              onClick={onOpenPhotos}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-pink-300/30 px-4 py-3 text-xs sm:text-sm font-medium text-pink-100 transition"
            >
              <Camera className="w-4 h-4 text-pink-300" />
              <span>{photos.length > 0 ? 'Manage Photos' : 'Add Photos'}</span>
            </button>
          </div>
        </div>
      )}

      {/* STAGE 2C: MAIN WISH CARD */}
      {stage === 'wish-card' && (
        <div className="relative z-10 glass-card-rose rounded-3xl px-7 py-9 sm:px-11 sm:py-11 max-w-xl w-full text-center animate-card-3d">
          <span className="inline-block rounded-full bg-pink-500/25 border border-pink-300/35 px-3.5 py-1 text-[11px] uppercase tracking-[0.2em] text-pink-100 mb-3">
            {template.emoji} {template.label}
          </span>
          <h1 className="font-script text-5xl sm:text-6xl text-shimmer-gold leading-tight mb-5">
            {wishTitle} <span className="inline-block animate-pulse text-white">💗</span>
          </h1>

          <p className="text-sm sm:text-base text-pink-50/90 leading-relaxed mb-6">
            {wishMessage}
          </p>

          {config.senderName.trim() && (
            <p className="font-script text-2xl text-pink-200 mb-5">
              With love from {config.senderName.trim()} 💗
            </p>
          )}

          {/* Uniform Centered Photo Strip if user uploaded photos */}
          {photos.length > 0 && (
            <div className="mb-6">
              <p className="text-[11px] uppercase tracking-[0.22em] text-pink-200/75 mb-2.5">
                Our Captured Moments ({photos.length})
              </p>
              <div className="flex items-center justify-center gap-2.5 flex-wrap">
                {photos.slice(0, 5).map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => onSelectPhoto(idx)}
                    className="w-16 h-16 rounded-xl overflow-hidden border border-pink-300/50 hover:scale-105 transition-transform shadow-md"
                  >
                    <img
                      src={photo.dataUrl}
                      alt={photo.caption || `Photo ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUnlockChime()
                onAdvanceStage('memory-garden')
              }}
              className="btn-pink-glow inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm sm:text-base font-semibold text-white"
            >
              <Heart className="w-4 h-4 fill-current" />
              <span>Continue ✨</span>
            </button>

            <button
              type="button"
              onClick={onOpenPhotos}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-pink-300/30 px-4 py-3 text-xs sm:text-sm font-medium text-pink-100 transition"
            >
              <Camera className="w-4 h-4 text-pink-300" />
              <span>{photos.length > 0 ? 'Manage Photos' : 'Add Photos'}</span>
            </button>
          </div>
        </div>
      )}

      {/* STAGE 2D: MEMORIES CHAPTERS ONE-BY-ONE WITH BIG PHOTO */}
      {stage === 'memory-garden' && (
        <div className="relative z-10 flex flex-col items-center gap-5 max-w-2xl w-full animate-card-3d">
          <div className="glass-card-rose rounded-3xl p-5 sm:p-7 w-full text-center">
            <div key={activeMemoryIndex} className="animate-card-3d space-y-5">
              {/* Big Featured Photo */}
              <div className="w-full">
                {activePhoto ? (
                  <button
                    type="button"
                    onClick={() => onSelectPhoto(activeMemoryIndex)}
                    className="group relative w-full h-64 sm:h-80 rounded-2xl overflow-hidden border border-pink-300/50 shadow-[0_0_28px_rgba(244,114,182,0.28)] block"
                  >
                    <img
                      src={activePhoto.dataUrl}
                      alt={
                        activePhoto.caption ||
                        activeMemory?.title ||
                        `Memory ${activeMemoryIndex + 1}`
                      }
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                    />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenPhotos}
                    aria-label="Add photo"
                    className="w-full h-48 sm:h-60 rounded-2xl border-2 border-dashed border-pink-300/35 bg-pink-500/10 hover:bg-pink-500/15 flex items-center justify-center transition group"
                  >
                    <div className="w-14 h-14 rounded-full bg-pink-500/25 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <ImagePlus className="w-7 h-7 text-pink-200" />
                    </div>
                  </button>
                )}
              </div>

              {/* Rich Expanded Memory Content */}
              <div className="px-1 sm:px-3 space-y-2.5 text-center">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <span className="rounded-full bg-pink-500/25 border border-pink-300/35 px-3 py-0.5 text-[11px] uppercase tracking-wider text-pink-100">
                    {activeMemory.tag}
                  </span>
                  {activePhoto?.dateLabel && (
                    <span className="rounded-full bg-white/10 border border-white/20 px-3 py-0.5 text-[11px] text-purple-100">
                      {activePhoto.dateLabel}
                    </span>
                  )}
                </div>

                <h3 className="font-script text-3xl sm:text-4xl text-white neon-text-pink">
                  {activePhoto?.caption
                    ? activePhoto.caption
                    : activeMemory.title}
                </h3>

                <p className="text-sm sm:text-base text-pink-50/90 leading-relaxed max-w-xl mx-auto">
                  {activeMemory.body}
                </p>
              </div>

              {/* One-by-One Chapter Navigation Controls */}
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setActiveMemoryIndex((i) => Math.max(0, i - 1))
                  }
                  disabled={activeMemoryIndex === 0}
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 disabled:pointer-events-none border border-white/20 px-4 py-2 text-xs sm:text-sm font-medium text-white transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Prev</span>
                </button>

                {activeMemoryIndex < memories.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUnlockChime()
                      onTriggerBurst()
                      setActiveMemoryIndex((i) =>
                        Math.min(memories.length - 1, i + 1)
                      )
                    }}
                    className="btn-pink-glow inline-flex items-center gap-1 rounded-full px-6 py-2.5 text-xs sm:text-sm font-semibold text-white"
                  >
                    <span>Next Chapter</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUnlockChime()
                      onAdvanceStage('yes-no')
                    }}
                    className="btn-pink-glow inline-flex items-center gap-1.5 rounded-full px-7 py-2.5 text-sm sm:text-base font-semibold text-white"
                  >
                    <span>Continue 💗</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 2E: PROPOSAL / SPECIAL QUESTION */}
      {stage === 'proposal' && (
        <div className="relative z-10 glass-card-rose rounded-3xl px-8 py-10 sm:px-12 sm:py-12 max-w-md w-full text-center animate-card-3d">
          <div className="text-4xl sm:text-5xl mb-3 animate-float-gentle">
            {template.emoji}
          </div>
          <h2 className="font-script text-4xl sm:text-5xl text-white neon-text-pink leading-snug mb-2">
            {proposalText}
          </h2>
          <p className="text-xs sm:text-sm text-pink-200/85 min-h-[20px] mb-7">
            {noPrompts[Math.min(noClicks, noPrompts.length - 1)] ||
              `Answer from the heart, ${recipient} ✨`}
          </p>

          {/* Bounded Stage Arena: Yes stays steady, No continuously dodges and cannot be clicked */}
          <div className="relative flex items-center justify-center gap-4 min-h-[156px] w-full">
            <button
              type="button"
              onClick={() => {
                soundEngine.playCelebration()
                onTriggerBurst()
                onAdvanceStage('congrats')
              }}
              style={{
                transform: `scale(${1 + Math.min(noClicks, 5) * 0.06})`,
              }}
              className="btn-pink-glow relative z-20 rounded-full px-8 py-2.5 text-sm sm:text-base font-semibold text-white transition-transform"
            >
              Yes 💗
            </button>

            <button
              type="button"
              tabIndex={-1}
              onMouseEnter={dodgeNoButton}
              onPointerEnter={dodgeNoButton}
              onPointerDown={dodgeNoButton}
              onClick={dodgeNoButton}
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
              className="z-10 rounded-full bg-white/10 border border-white/25 px-6 py-2.5 text-sm font-medium text-pink-100/85 transition-all duration-200 ease-out select-none cursor-not-allowed"
            >
              No 🙈
            </button>
          </div>
        </div>
      )}

      {/* STAGE 2F: CONGRATULATIONS */}
      {stage === 'congrats' && (
        <div className="relative z-10 glass-card-rose rounded-3xl px-8 py-10 sm:px-12 sm:py-11 max-w-md w-full text-center animate-card-3d">
          <h2 className="font-script text-4xl sm:text-5xl text-white neon-text-pink mb-5">
            {template.congratsTitle}
          </h2>

          {/* Cute Heart Celebration Emblem */}
          <div className="mx-auto mb-5 flex items-center justify-center gap-3 rounded-2xl bg-white/10 border border-pink-300/25 py-5 px-6 max-w-[240px]">
            <span className="text-4xl animate-bounce">🧸</span>
            <span className="text-3xl animate-pulse">💖</span>
            <span className="text-4xl animate-bounce">🐰</span>
          </div>

          <p className="font-script text-2xl sm:text-3xl text-pink-100 mb-6">
            {template.congratsSubtitle(recipient)}
          </p>

          <button
            type="button"
            onClick={() => onAdvanceStage('quiz')}
            className="btn-pink-glow rounded-full px-7 py-2.5 text-sm sm:text-base font-semibold text-white"
          >
            Continue ✨ →
          </button>
        </div>
      )}

      {/* STAGE 2G: OCCASION-TAILORED QUIZ WITH GENTLE HINTS & PARTIAL CREDIT */}
      {stage === 'quiz' && (
        <div className="relative z-10 glass-card-rose rounded-3xl px-6 py-8 sm:px-10 sm:py-10 max-w-lg w-full text-center animate-card-3d">
          <p className="text-xs uppercase tracking-[0.22em] text-pink-200/80 mb-2">
            {template.quizTitle} • Question {quizIndex + 1} /{' '}
            {quizQuestions.length}
          </p>
          <h3 className="text-lg sm:text-xl font-bold text-white mb-6">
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
                        : 'bg-white/10 hover:bg-pink-500/30 border-pink-300/25 hover:border-pink-300/60 text-white'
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
              <p className="text-base font-semibold text-pink-100">
                Spot on, {recipient}! Pure magic 💗
              </p>
              <button
                type="button"
                onClick={handleNextQuestion}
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
              <p className="text-base font-semibold text-pink-100">
                {quizFeedback === 'partial'
                  ? `Ooh, partly right & super sweet, ${recipient}! ✨`
                  : `No worries at all, ${recipient} — here’s a little hint! 💕`}
              </p>

              {/* Warm Helpful Hint Box */}
              <div className="w-full rounded-2xl bg-pink-500/15 border border-pink-300/35 px-4 py-3 text-xs sm:text-sm text-pink-50/95 leading-relaxed">
                <span className="font-semibold text-pink-200">Hint: </span>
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
                      : handleNextQuestion
                  }
                  className="rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-5 py-2.5 text-xs sm:text-sm font-medium text-pink-100 transition"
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

      {/* STAGE 2H: QUIZ SCORE */}
      {stage === 'quiz-score' && (
        <div className="relative z-10 glass-card-rose rounded-3xl px-8 py-10 sm:px-12 sm:py-11 max-w-md w-full text-center animate-card-3d">
          <h2 className="font-script text-4xl sm:text-5xl text-white neon-text-pink mb-4">
            Your Score
          </h2>
          <div className="text-5xl mb-3">🥰</div>
          <p className="text-3xl sm:text-4xl font-extrabold text-white mb-2">
            {Math.min(
              100,
              Math.round((quizScore / quizQuestions.length) * 100)
            )}
            % 💗
          </p>
          <p className="text-xs sm:text-sm text-pink-100/85 mb-6 leading-relaxed">
            Whether 100% or anywhere close, no score could ever measure how
            special you are to me, {recipient} ✨
          </p>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUnlockChime()
              onTriggerBurst()
              onAdvanceStage('letter')
            }}
            className="btn-pink-glow inline-flex items-center gap-2 rounded-full px-7 py-2.5 text-sm sm:text-base font-semibold text-white"
          >
            <Sparkles className="w-4 h-4" />
            <span>Final Reveal 💗 →</span>
          </button>
        </div>
      )}

      {/* STAGE 2D-2: BEAR & PANDA YES/NO ANIMATION (AFTER MEMORIES) */}
      {stage === 'yes-no' && (
        <BearPandaChoicePrompt
          key={`${config.occasion}-yesno`}
          heading={`I made something special for you, ${recipient} 💗`}
          subtitle="Do u wanna see your next surprise? ✨"
          yesLabel="YES 💖"
          noLabel="NO 🙈"
          onYes={() => {
            soundEngine.playCelebration()
            onTriggerBurst()
            onAdvanceStage('puzzle')
          }}
        />
      )}

      {/* STAGE 2E-1: MEMORY SLIDING PUZZLE (AFTER YES/NO) */}
      {stage === 'puzzle' && (
        <SlidingPuzzleWidget
          key={`${config.occasion}-puzzle`}
          title={`${template.label} Puzzle 🧩`}
          subtitle="Slide the tiles to unlock your next surprise"
          imageUrl={puzzleImageUrl}
          continueLabel="Next Surprise ✨ →"
          theme="cosmic"
          onSolved={onTriggerBurst}
          onContinue={() => {
            soundEngine.playUnlockChime()
            onAdvanceStage('scratch')
          }}
        />
      )}

      {/* STAGE 2E-2: SCRATCH PAD SURPRISE (AFTER PUZZLE -> QUIZ) */}
      {stage === 'scratch' && (
        <ScratchCardWidget
          key={`${config.occasion}-scratch`}
          title="One Last Surprise ✨"
          subtitle="Scratch across the shimmering card to reveal your surprise"
          headline={`${template.titlePrefix}! ${template.emoji}`}
          secretMessage={`From my heart to yours, ${recipient}: every moment with you is a treasure I never want to let go 💌`}
          continueLabel="Continue ✨ →"
          theme="cosmic"
          onRevealed={onTriggerBurst}
          onContinue={() => {
            soundEngine.playUnlockChime()
            onTriggerBurst()
            onAdvanceStage('quiz')
          }}
        />
      )}

      {/* STAGE 2I: CRYSTAL LOVE JAR & KEEPSAKE LETTER */}
      {stage === 'letter' && (
        <div className="relative z-10 max-w-xl w-full text-center animate-card-3d">
          {!jarOpened ? (
            <div className="glass-card-rose rounded-3xl px-8 py-10 sm:px-12 sm:py-12">
              <h2 className="font-script text-4xl sm:text-5xl text-shimmer-gold mb-6">
                A special letter for {recipient}...
              </h2>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUnlockChime()
                  onTriggerBurst()
                  setJarOpened(true)
                }}
                aria-label="Open love jar letter"
                className="group mx-auto relative flex items-center justify-center w-44 h-52 cursor-pointer transition-transform duration-300 hover:scale-105 focus:outline-none"
              >
                <span className="absolute inset-4 rounded-full bg-pink-500/25 blur-2xl group-hover:bg-pink-400/40 transition-colors" />
                <svg
                  viewBox="0 0 180 220"
                  className="relative w-44 h-52 drop-shadow-[0_0_24px_rgba(244,114,182,0.45)]"
                >
                  <defs>
                    <linearGradient id="jarGlass" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="rgba(255,255,255,0.34)" />
                      <stop offset="50%" stopColor="rgba(244,114,182,0.12)" />
                      <stop offset="100%" stopColor="rgba(168,85,247,0.22)" />
                    </linearGradient>
                    <linearGradient id="jarLid" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#f9a8d4" />
                      <stop offset="50%" stopColor="#fde68a" />
                      <stop offset="100%" stopColor="#f472b6" />
                    </linearGradient>
                  </defs>
                  {/* Metallic Rose-Gold Lid */}
                  <rect x="48" y="18" width="84" height="18" rx="7" fill="url(#jarLid)" />
                  <rect x="54" y="34" width="72" height="10" rx="4" fill="rgba(255,255,255,0.45)" />
                  {/* Crystal Jar Body */}
                  <rect
                    x="28"
                    y="44"
                    width="124"
                    height="156"
                    rx="30"
                    fill="url(#jarGlass)"
                    stroke="rgba(255,214,240,0.7)"
                    strokeWidth="3"
                  />
                  {/* Glass Highlight */}
                  <path
                    d="M44 64 L44 176"
                    stroke="rgba(255,255,255,0.45)"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  {/* Floating Fireflies Inside */}
                  <circle cx="54" cy="84" r="3" fill="#fde68a" className="animate-pulse" />
                  <circle cx="128" cy="78" r="2.5" fill="#fbcfe8" className="animate-pulse" />
                  <circle cx="132" cy="154" r="3" fill="#fde68a" className="animate-pulse" />
                  <circle cx="52" cy="162" r="2.5" fill="#ffffff" className="animate-pulse" />
                  {/* Sealed Parchment Letter Inside */}
                  <rect
                    x="52"
                    y="80"
                    width="76"
                    height="92"
                    rx="12"
                    fill="#fff5fa"
                    stroke="#fbcfe8"
                    strokeWidth="2"
                    className="group-hover:-translate-y-1 transition-transform duration-300"
                  />
                  <path
                    d="M52 94 L90 122 L128 94"
                    fill="none"
                    stroke="#f472b6"
                    strokeWidth="2.5"
                  />
                  {/* Heart Wax Seal */}
                  <text
                    x="90"
                    y="148"
                    textAnchor="middle"
                    fontSize="26"
                    className="animate-pulse"
                  >
                    💗
                  </text>
                </svg>
              </button>
              <p className="mt-4 text-xs sm:text-sm text-pink-200/85">
                Tap the crystal jar to unseal your letter 💌
              </p>
            </div>
          ) : (
            <div className="relative rounded-3xl bg-[#fff8fb] text-[#3a1228] px-7 py-8 sm:px-10 sm:py-9 shadow-[0_0_56px_rgba(244,114,182,0.45)] border-2 border-pink-200/70 text-left animate-card-3d">
              {typedLen < fullLetter.length && (
                <button
                  type="button"
                  onClick={() => setTypedLen(fullLetter.length)}
                  className="absolute top-4 right-4 rounded-full bg-pink-500 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white hover:bg-pink-600 transition"
                >
                  Skip
                </button>
              )}

              <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-pink-500">
                <span>
                  {template.emoji} {template.label}
                  {config.senderName.trim()
                    ? ` • From ${config.senderName.trim()}`
                    : ''}
                </span>
              </div>

              <div className="font-handwriting text-xl sm:text-2xl leading-relaxed whitespace-pre-wrap max-h-[54vh] overflow-y-auto pr-2">
                {fullLetter.slice(0, typedLen)}
                {typedLen < fullLetter.length && (
                  <span className="inline-block w-0.5 h-5 bg-pink-500 animate-pulse ml-0.5 align-middle" />
                )}
              </div>

              <div className="mt-7 pt-4 border-t border-pink-200/70 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    downloadLetterKeepsake(
                      recipient,
                      fullLetter,
                      template.label,
                      config.senderName
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition shadow-md"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save Letter Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAdvanceStage('countdown-321')}
                  className="btn-pink-glow inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs sm:text-sm font-semibold text-white"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Love Loop</span>
                </button>
                {config.occasion !== 'birthday' && (
                  <button
                    type="button"
                    onClick={() => onAdvanceStage('universe-galaxy')}
                    className="inline-flex items-center gap-1.5 rounded-full bg-purple-600 hover:bg-purple-500 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition"
                  >
                    <Stars className="w-3.5 h-3.5" />
                    <span>3D Universe</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenPhotos}
                  className="inline-flex items-center gap-1.5 rounded-full bg-pink-100 hover:bg-pink-200 text-pink-900 px-4 py-2 text-xs sm:text-sm font-semibold transition"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Photos ({photos.length})</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
