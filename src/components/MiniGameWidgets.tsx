import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Delete, Lock, RotateCcw } from 'lucide-react'
import { createSolvablePuzzle, isPuzzleSolved } from '../utils/puzzleHelpers'
import { soundEngine } from '../utils/soundEngine'

/**
 * Animated Bear & Panda greeting clip extracted directly from the uploaded reference video.
 */
export const BearPandaIntroArt: React.FC = () => (
  <div className="relative mx-auto w-64 sm:w-72 py-2 flex items-center justify-center">
    <img
      src="/assets/bear-panda-intro.webp"
      alt="Cute bears with gift box"
      className="w-full h-auto max-h-44 object-contain mix-blend-multiply select-none"
      draggable={false}
    />
  </div>
)

/**
 * Animated grumpy panda squishing bear clip ("Why did u click no!?" / wrong code reaction) extracted from the uploaded video.
 */
export const BearPandaGrumpyArt: React.FC = () => (
  <div className="relative mx-auto w-52 sm:w-56 py-1 flex items-center justify-center">
    <img
      src="/assets/bear-panda-no.webp"
      alt="Why did u click no bear animation"
      className="w-full h-auto max-h-44 object-contain mix-blend-multiply select-none"
      draggable={false}
    />
  </div>
)

const PASTEL_HEART_CARD_STYLE: React.CSSProperties = {
  background:
    'radial-gradient(circle at 50% 48%, rgba(251, 182, 206, 0.55) 0%, rgba(253, 242, 248, 0.96) 52%, rgba(238, 244, 250, 0.98) 100%)',
  backgroundImage:
    'radial-gradient(circle at 50% 48%, rgba(244, 114, 182, 0.24) 0%, rgba(255, 245, 248, 0.72) 55%, rgba(235, 243, 252, 0.9) 100%), repeating-linear-gradient(90deg, #fff8fb 0px, #fff8fb 22px, #eef5fc 22px, #eef5fc 44px)',
}

interface BearPandaChoicePromptProps {
  heading: string
  subtitle?: string
  yesLabel?: string
  noLabel?: string
  onYes: () => void
  onNoRejected?: () => void
}

/**
 * Reusable Bear & Panda Yes/No surprise prompt matching the uploaded video aesthetic and clip animations.
 */
export const BearPandaChoicePrompt: React.FC<BearPandaChoicePromptProps> = ({
  heading,
  subtitle,
  yesLabel = 'YES',
  noLabel = 'NO',
  onYes,
  onNoRejected,
}) => {
  const [clickedNo, setClickedNo] = useState(false)

  if (clickedNo) {
    return (
      <div
        style={PASTEL_HEART_CARD_STYLE}
        className="relative z-10 max-w-md w-full rounded-3xl border-2 border-rose-200/90 px-6 py-8 shadow-[0_24px_60px_rgba(0,0,0,0.65)] animate-card-3d space-y-3 text-center"
      >
        <h2 className="font-script text-4xl sm:text-5xl font-bold text-[#c0392b] drop-shadow-[0_1px_0_rgba(255,255,255,0.9)]">
          Why did u click no!?
        </h2>
        <BearPandaGrumpyArt />
        <p className="text-xs text-[#7f1d1d]/80 font-medium">
          Pretty please click Yes this time 🥺💗
        </p>
        <div className="pt-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.playTick(false)
              setClickedNo(false)
            }}
            className="rounded-full bg-gradient-to-b from-[#e05246] to-[#b52b27] hover:from-[#eb6054] hover:to-[#c4342f] border-2 border-[#7b1d19] shadow-[0_5px_0_#7b1d19,0_10px_20px_rgba(181,43,39,0.4)] active:translate-y-1 px-9 py-2.5 text-sm font-extrabold tracking-wider text-white uppercase transition-all"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      style={PASTEL_HEART_CARD_STYLE}
      className="relative z-10 max-w-lg w-full rounded-3xl border-2 border-pink-200/90 px-6 py-8 shadow-[0_24px_60px_rgba(0,0,0,0.65)] animate-card-3d space-y-3 text-center"
    >
      <h2 className="text-xl sm:text-2xl font-extrabold text-[#9b2c2c] leading-snug">
        {heading}
      </h2>
      {subtitle && (
        <p className="text-xs sm:text-sm font-semibold text-[#b8324f]/90">
          {subtitle}
        </p>
      )}
      <BearPandaIntroArt />
      <div className="flex flex-wrap items-center justify-center gap-5 pt-1">
        <button
          type="button"
          onClick={onYes}
          className="rounded-full bg-gradient-to-b from-[#e05246] to-[#b52b27] hover:from-[#eb6054] hover:to-[#c4342f] border-2 border-[#7b1d19] shadow-[0_5px_0_#7b1d19,0_10px_20px_rgba(181,43,39,0.4)] active:translate-y-1 px-9 py-2 text-sm font-extrabold tracking-wider text-white uppercase transition-all"
        >
          {yesLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            soundEngine.playTick(false)
            setClickedNo(true)
            onNoRejected?.()
          }}
          className="rounded-full bg-gradient-to-b from-[#e05246] to-[#b52b27] hover:from-[#eb6054] hover:to-[#c4342f] border-2 border-[#7b1d19] shadow-[0_5px_0_#7b1d19,0_10px_20px_rgba(181,43,39,0.4)] active:translate-y-1 px-9 py-2 text-sm font-extrabold tracking-wider text-white uppercase transition-all"
        >
          {noLabel}
        </button>
      </div>
    </div>
  )
}

interface PasscodeLockWidgetProps {
  subtitle?: string
  customPin?: string
  passwordHint?: string
  onUnlock: () => void
}

/**
 * Reusable interactive lock screen with live digital clock, modifiable PIN keypad, and non-leaking custom hint support.
 */
export const PasscodeLockWidget: React.FC<PasscodeLockWidgetProps> = ({
  subtitle = 'Enter the secret code ✨',
  customPin,
  passwordHint,
  onUnlock,
}) => {
  const sanitizedPin = (customPin || '').replace(/\D/g, '')
  const expectedPin = sanitizedPin.length >= 4 ? sanitizedPin.slice(0, 6) : '1234'
  const isCustomPin = expectedPin !== '1234'
  const displayHint = isCustomPin
    ? passwordHint?.trim() || 'Important date / special clue 💫'
    : passwordHint?.trim() || 'PIN 1234'

  const [pin, setPin] = useState('')
  const [pinError, setPinError] = useState(false)
  const [wrongCodeModal, setWrongCodeModal] = useState(false)
  const [nowTime, setNowTime] = useState(() => new Date())

  useEffect(() => {
    const id = window.setInterval(() => setNowTime(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const handleDigit = (digit: string) => {
    if (pin.length >= expectedPin.length || wrongCodeModal) return
    soundEngine.playTick(false)
    const next = pin + digit
    setPin(next)
    setPinError(false)

    if (next.length === expectedPin.length) {
      if (next === expectedPin) {
        soundEngine.playUnlockChime()
        window.setTimeout(onUnlock, 320)
      } else {
        setPinError(true)
        window.setTimeout(() => {
          setPin('')
          setPinError(false)
          setWrongCodeModal(true)
        }, 420)
      }
    }
  }

  if (wrongCodeModal) {
    return (
      <div
        style={PASTEL_HEART_CARD_STYLE}
        className="relative z-10 w-full max-w-[330px] mx-auto rounded-3xl border-2 border-rose-200/90 px-6 py-7 text-center shadow-[0_24px_60px_rgba(0,0,0,0.8)] animate-card-3d space-y-3"
      >
        <h3 className="font-script text-4xl font-bold text-[#c0392b] drop-shadow-[0_1px_0_rgba(255,255,255,0.9)]">
          Wrong passcode!?
        </h3>
        <BearPandaGrumpyArt />
        <p className="text-xs font-semibold text-[#7f1d1d]/85">
          {isCustomPin ? (
            <>Clue: {displayHint} 🥺</>
          ) : (
            <>
              Hint: Secret PIN is <strong>1234</strong> 🥺
            </>
          )}
        </p>
        <button
          type="button"
          onClick={() => {
            soundEngine.playTick(false)
            setWrongCodeModal(false)
          }}
          className="rounded-full bg-gradient-to-b from-[#e05246] to-[#b52b27] hover:from-[#eb6054] hover:to-[#c4342f] border-2 border-[#7b1d19] shadow-[0_5px_0_#7b1d19,0_10px_20px_rgba(181,43,39,0.4)] active:translate-y-1 px-8 py-2 text-sm font-extrabold text-white uppercase tracking-wider transition-all"
        >
          Try Again
        </button>
      </div>
    )
  }

  return (
    <div
      className={`relative z-10 w-full max-w-[300px] mx-auto rounded-3xl bg-black/65 backdrop-blur-xl border border-amber-200/25 px-6 py-7 text-center shadow-[0_24px_60px_rgba(0,0,0,0.75)] animate-card-3d ${
        pinError ? 'animate-shake border-red-400/75' : ''
      }`}
    >
      <div className="text-4xl font-bold tracking-wider text-white tabular-nums">
        {nowTime.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })}
      </div>
      <p className="text-[11px] text-amber-100/65 mb-4">
        {nowTime.toLocaleDateString(undefined, {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
        })}
      </p>

      <Lock className="w-5 h-5 text-amber-300 mx-auto mb-2" />
      <p className="text-xs text-white/90 font-medium">{subtitle}</p>
      <p className="text-[11px] text-amber-200/80 mb-3">
        Hint: <strong>{displayHint}</strong>
      </p>

      <div className="flex items-center justify-center gap-3 mb-5">
        {Array.from({ length: expectedPin.length }, (_, idx) => (
          <span
            key={idx}
            className={`w-3 h-3 rounded-full border transition-all ${
              idx < pin.length
                ? 'bg-pink-400 border-pink-300 scale-110 shadow-[0_0_10px_rgba(244,114,182,0.8)]'
                : 'border-white/35 bg-transparent'
            }`}
          />
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2.5 max-w-[210px] mx-auto">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => handleDigit(d)}
            className="w-14 h-12 rounded-2xl bg-white/10 hover:bg-white/20 active:scale-95 text-base font-semibold text-white transition"
          >
            {d}
          </button>
        ))}
        <div />
        <button
          type="button"
          onClick={() => handleDigit('0')}
          className="w-14 h-12 rounded-2xl bg-white/10 hover:bg-white/20 active:scale-95 text-base font-semibold text-white transition"
        >
          0
        </button>
        <button
          type="button"
          onClick={() => setPin((p) => p.slice(0, -1))}
          className="w-14 h-12 rounded-2xl bg-white/5 hover:bg-white/15 flex items-center justify-center text-white/80 transition"
          aria-label="Delete digit"
        >
          <Delete className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

interface VelvetCurtainsWidgetProps {
  buttonLabel?: string
  onOpenStart?: () => void
  onOpened: () => void
}

/**
 * Reusable theatrical red velvet parting curtains with spotlight reveal.
 */
export const VelvetCurtainsWidget: React.FC<VelvetCurtainsWidgetProps> = ({
  buttonLabel = '💌 Open',
  onOpenStart,
  onOpened,
}) => {
  const [open, setOpen] = useState(false)

  return (
    <div className="fixed inset-0 z-30 overflow-hidden flex items-center justify-center">
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-1000 ${
          open ? 'opacity-100' : 'opacity-20'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(251,191,36,0.28) 0%, rgba(236,72,153,0.12) 45%, transparent 75%)',
        }}
      />
      <div
        className="absolute top-0 bottom-0 left-0 w-1/2 transition-transform duration-1000 ease-in-out"
        style={{
          transform: open ? 'translateX(-100%)' : 'translateX(0)',
          background:
            'repeating-linear-gradient(90deg, #5e0808 0px, #991b1b 24px, #450505 46px)',
          boxShadow: 'inset -20px 0 40px rgba(0,0,0,0.6)',
        }}
      />
      <div
        className="absolute top-0 bottom-0 right-0 w-1/2 transition-transform duration-1000 ease-in-out"
        style={{
          transform: open ? 'translateX(100%)' : 'translateX(0)',
          background:
            'repeating-linear-gradient(90deg, #450505 0px, #991b1b 24px, #5e0808 46px)',
          boxShadow: 'inset 20px 0 40px rgba(0,0,0,0.6)',
        }}
      />
      <div className="pointer-events-none fixed top-0 left-0 right-0 h-5 bg-gradient-to-b from-amber-500/45 to-transparent border-b border-amber-300/35" />

      {!open && (
        <button
          type="button"
          onClick={() => {
            setOpen(true)
            soundEngine.playUnlockChime()
            onOpenStart?.()
            window.setTimeout(onOpened, 980)
          }}
          className="relative z-10 rounded-full bg-black/75 hover:bg-black/90 border border-rose-300/45 px-7 py-3 text-sm font-semibold text-white shadow-[0_0_32px_rgba(225,29,72,0.5)] transition hover:scale-105 animate-pulse"
        >
          {buttonLabel}
        </button>
      )}
    </div>
  )
}

interface SlidingPuzzleWidgetProps {
  title?: string
  subtitle?: string
  imageUrl: string
  continueLabel: string
  theme?: 'birthday' | 'cosmic'
  onSolved?: () => void
  onContinue: () => void
}

/**
 * Reusable interactive 3x3 sliding photo puzzle with shuffle, auto-solve, and celebration callback.
 */
export const SlidingPuzzleWidget: React.FC<SlidingPuzzleWidgetProps> = ({
  title = 'Memory Puzzle 🧩',
  subtitle = 'Slide the tiles to complete the picture',
  imageUrl,
  continueLabel,
  theme = 'cosmic',
  onSolved,
  onContinue,
}) => {
  const [board, setBoard] = useState<number[]>(() => createSolvablePuzzle())
  const [moves, setMoves] = useState(0)
  const complete = useMemo(() => isPuzzleSolved(board), [board])

  const handleTileClick = (idx: number) => {
    if (complete) return
    const emptyIdx = board.indexOf(8)
    const r1 = Math.floor(idx / 3)
    const c1 = idx % 3
    const r2 = Math.floor(emptyIdx / 3)
    const c2 = emptyIdx % 3
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return

    const next = [...board]
    next[emptyIdx] = next[idx]
    next[idx] = 8
    setBoard(next)
    setMoves((m) => m + 1)

    const solved = isPuzzleSolved(next)
    soundEngine.playTick(solved)
    if (solved) {
      soundEngine.playCelebration()
      onSolved?.()
    }
  }

  const isBirthday = theme === 'birthday'

  return (
    <div
      className={`relative z-10 max-w-md w-full animate-card-3d space-y-4 ${
        isBirthday
          ? ''
          : 'glass-card-rose rounded-3xl px-6 py-7 sm:px-9 sm:py-8'
      }`}
    >
      <div>
        <h2
          className={`text-2xl sm:text-3xl font-bold ${
            isBirthday ? 'text-amber-100' : 'text-white neon-text-pink'
          }`}
        >
          {title}
        </h2>
        <p
          className={`text-xs mt-1 ${
            isBirthday ? 'text-amber-200/75' : 'text-pink-100/80'
          }`}
        >
          {subtitle}
        </p>
      </div>

      <div
        className={`flex items-center justify-center gap-4 text-xs ${
          isBirthday ? 'text-amber-100/80' : 'text-pink-100/85'
        }`}
      >
        <span>
          Moves: <strong>{moves}</strong>
        </span>
        <img
          src={imageUrl}
          alt="Reference"
          className={`w-11 h-11 rounded-xl object-cover border ${
            isBirthday ? 'border-amber-200/40' : 'border-pink-300/50'
          }`}
        />
      </div>

      <div
        className={`mx-auto w-64 h-64 sm:w-72 sm:h-72 grid grid-cols-3 gap-1.5 rounded-2xl p-2 transition-shadow duration-500 ${
          complete
            ? 'bg-emerald-950/50 border-2 border-emerald-400/70 shadow-[0_0_32px_rgba(52,211,153,0.45)]'
            : isBirthday
              ? 'bg-black/50 border border-amber-200/25'
              : 'bg-black/45 border border-pink-300/35'
        }`}
      >
        {board.map((tileVal, idx) => {
          if (tileVal === 8 && !complete) {
            return (
              <div
                key={idx}
                className="rounded-lg bg-white/5 border border-dashed border-white/15"
              />
            )
          }
          const row = Math.floor(tileVal / 3)
          const col = tileVal % 3
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleTileClick(idx)}
              style={{
                backgroundImage: `url(${imageUrl})`,
                backgroundSize: '300% 300%',
                backgroundPosition: `${col * 50}% ${row * 50}%`,
              }}
              className="rounded-lg border border-white/20 hover:brightness-110 active:scale-95 transition-all duration-150 cursor-pointer"
            />
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        {!complete ? (
          <>
            <button
              type="button"
              onClick={() => {
                setBoard(createSolvablePuzzle())
                setMoves(0)
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2 text-xs font-medium text-white transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Shuffle Again</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setBoard([0, 1, 2, 3, 4, 5, 6, 7, 8])
                soundEngine.playCelebration()
                onSolved?.()
              }}
              className={`rounded-full px-4 py-2 text-xs font-medium transition ${
                isBirthday
                  ? 'bg-amber-500/25 hover:bg-amber-500/40 border border-amber-200/35 text-amber-100'
                  : 'bg-pink-500/25 hover:bg-pink-500/40 border border-pink-300/40 text-pink-100'
              }`}
            >
              Auto-Solve ✨
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center gap-3 animate-card-3d">
            <p className="text-sm font-semibold text-emerald-300 inline-flex items-center gap-1.5">
              <Check className="w-4 h-4" /> Puzzle completed! ✨
            </p>
            <button
              type="button"
              onClick={onContinue}
              className="btn-pink-glow rounded-full px-7 py-2.5 text-sm font-semibold text-white"
            >
              {continueLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

interface ScratchCardWidgetProps {
  title?: string
  subtitle?: string
  headline: string
  secretMessage: string
  continueLabel: string
  theme?: 'birthday' | 'cosmic'
  onRevealed?: () => void
  onContinue: () => void
}

/**
 * Reusable interactive scratch-off surprise card backed by an HTML5 eraser canvas.
 */
export const ScratchCardWidget: React.FC<ScratchCardWidgetProps> = ({
  title = 'One Last Surprise ✨',
  subtitle = 'Scratch the card below to reveal it',
  headline,
  secretMessage,
  continueLabel,
  theme = 'cosmic',
  onRevealed,
  onContinue,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const isScratchingRef = useRef(false)
  const [scratchedPercent, setScratchedPercent] = useState(0)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    setScratchedPercent(0)
    setRevealed(false)
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const w = canvas.width
    const h = canvas.height
    ctx.globalCompositeOperation = 'source-over'
    const grad = ctx.createLinearGradient(0, 0, w, h)
    grad.addColorStop(0, '#ec4899')
    grad.addColorStop(0.5, '#a855f7')
    grad.addColorStop(1, '#3b82f6')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)

    // Subtle diagonal foil sheen stripes
    ctx.fillStyle = 'rgba(255,255,255,0.08)'
    for (let x = -h; x < w + h; x += 36) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x + 14, 0)
      ctx.lineTo(x - 24, h)
      ctx.lineTo(x - 38, h)
      ctx.closePath()
      ctx.fill()
    }

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 20px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('Scratch here ✨', w / 2, h / 2 - 6)
    ctx.font = '12px system-ui, sans-serif'
    ctx.fillStyle = 'rgba(255,255,255,0.88)'
    ctx.fillText('Rub across to reveal your surprise', w / 2, h / 2 + 20)
  }, [headline, secretMessage])

  const scratchAtPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas || revealed) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const rect = canvas.getBoundingClientRect()
    const x = ((clientX - rect.left) / rect.width) * canvas.width
    const y = ((clientY - rect.top) / rect.height) * canvas.height

    ctx.globalCompositeOperation = 'destination-out'
    ctx.beginPath()
    ctx.arc(x, y, 26, 0, Math.PI * 2)
    ctx.fill()

    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
    let cleared = 0
    for (let i = 3; i < pixels.length; i += 32) {
      if (pixels[i] === 0) cleared++
    }
    const pct = Math.min(
      100,
      Math.round((cleared / (pixels.length / 32)) * 100)
    )
    setScratchedPercent(pct)
    if (pct >= 42) {
      setRevealed(true)
      soundEngine.playCelebration()
      onRevealed?.()
    }
  }

  const isBirthday = theme === 'birthday'

  return (
    <div
      className={`relative z-10 max-w-md w-full animate-card-3d space-y-5 ${
        isBirthday
          ? ''
          : 'glass-card-rose rounded-3xl px-6 py-8 sm:px-9 sm:py-9'
      }`}
    >
      <div>
        <h2
          className={`text-2xl sm:text-3xl font-bold ${
            isBirthday ? 'text-amber-100' : 'text-white neon-text-pink'
          }`}
        >
          {title}
        </h2>
        <p
          className={`text-xs mt-1 ${
            isBirthday ? 'text-amber-200/75' : 'text-pink-100/80'
          }`}
        >
          {subtitle}
        </p>
      </div>

      <div
        className={`relative mx-auto w-72 h-44 sm:w-80 sm:h-48 rounded-2xl overflow-hidden border shadow-[0_18px_45px_rgba(0,0,0,0.65)] bg-gradient-to-br from-[#2d1236] to-[#13081a] flex flex-col items-center justify-center px-5 ${
          revealed
            ? 'border-pink-300/70 shadow-[0_0_32px_rgba(244,114,182,0.5)]'
            : 'border-amber-200/35'
        }`}
      >
        <h3 className="font-script text-4xl text-shimmer-gold mb-1">
          {headline}
        </h3>
        <p className="text-xs text-pink-100/90 leading-relaxed">
          {secretMessage}
        </p>

        {!revealed && (
          <canvas
            ref={canvasRef}
            width={320}
            height={192}
            onPointerDown={(e) => {
              isScratchingRef.current = true
              scratchAtPointer(e.clientX, e.clientY)
            }}
            onPointerMove={(e) => {
              if (isScratchingRef.current) {
                scratchAtPointer(e.clientX, e.clientY)
              }
            }}
            onPointerUp={() => {
              isScratchingRef.current = false
            }}
            onPointerLeave={() => {
              isScratchingRef.current = false
            }}
            className="absolute inset-0 w-full h-full cursor-crosshair touch-none"
          />
        )}
      </div>

      {!revealed ? (
        <div className="flex flex-col items-center gap-2">
          <p
            className={`text-[11px] ${
              isBirthday ? 'text-amber-200/70' : 'text-pink-200/80'
            }`}
          >
            Scratched: {scratchedPercent}%
          </p>
          <button
            type="button"
            onClick={() => {
              setRevealed(true)
              soundEngine.playCelebration()
              onRevealed?.()
            }}
            className="text-xs text-pink-300 hover:text-pink-200 underline underline-offset-4"
          >
            Tap to reveal immediately ✨
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onContinue}
          className="btn-pink-glow rounded-full px-7 py-2.5 text-sm font-semibold text-white animate-card-3d"
        >
          {continueLabel}
        </button>
      )}
    </div>
  )
}
