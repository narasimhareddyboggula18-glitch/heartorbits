import React, { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Disc3,
  Heart,
  KeyRound,
  Share2,
  Sparkles,
} from 'lucide-react'
import { OCCASION_TEMPLATES, OccasionPreset, WishConfig } from '../types'

interface SetupDetailsPageProps {
  config: WishConfig
  photoCount: number
  songLabel: string
  onBack: () => void
  onChangeRecipientName: (name: string) => void
  onChangeSenderName: (name: string) => void
  onSelectOccasion: (occasion: OccasionPreset) => void
  onChangeBirthdayYear: (year: number | null) => void
  onChangeSpecialYear: (year: string) => void
  onChangeSecretPin: (pin: string) => void
  onChangePasswordHint: (hint: string) => void
  onOpenPhotos: () => void
  onOpenSongs: () => void
  onShareWish: () => Promise<boolean>
  onStartExperience: () => void
}

export const SetupDetailsPage: React.FC<SetupDetailsPageProps> = ({
  config,
  photoCount,
  songLabel,
  onBack,
  onChangeRecipientName,
  onChangeSenderName,
  onSelectOccasion,
  onChangeBirthdayYear,
  onChangeSpecialYear,
  onChangeSecretPin,
  onChangePasswordHint,
  onOpenPhotos,
  onOpenSongs,
  onShareWish,
  onStartExperience,
}) => {
  const [shareCopied, setShareCopied] = useState(false)
  const currentYear = new Date().getFullYear()
  const activeBirthYear = config.birthdayYear ?? null
  const activeAge =
    activeBirthYear !== null ? Math.max(1, currentYear - activeBirthYear) : null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onStartExperience()
  }

  return (
    <div
      className="fixed inset-0 z-20 overflow-y-auto px-4 sm:px-8 pt-20 pb-12 flex flex-col items-center justify-center"
      style={{
        background:
          'radial-gradient(circle at 50% 30%, #2d0d50 0%, #16052a 55%, #070210 100%)',
      }}
    >
      {/* Subtle Full-Page Ambient Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[520px] rounded-full bg-purple-600/20 blur-3xl" />
        <div className="absolute -bottom-32 left-1/2 -translate-x-1/2 w-[560px] h-[560px] rounded-full bg-pink-600/15 blur-3xl" />
      </div>

      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-3xl text-center animate-card-3d my-auto"
      >
        {/* Top Back Button Row */}
        <div className="flex items-center justify-between mb-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2 text-xs sm:text-sm font-medium text-white transition"
          >
            <ArrowLeft className="w-4 h-4 text-pink-300" />
            <span>Back</span>
          </button>

          <div className="inline-flex items-center gap-2 rounded-full bg-purple-500/25 border border-purple-300/35 px-4 py-1.5 text-[11px] font-semibold tracking-wider uppercase text-purple-100">
            <Sparkles className="w-3.5 h-3.5 text-pink-300" />
            <span>Personalize Your Wish</span>
          </div>
        </div>

        <h1 className="font-script text-5xl sm:text-6xl text-shimmer-gold leading-tight mb-2">
          Craft a Cosmic Surprise
        </h1>
        <p className="text-xs sm:text-sm text-purple-100/80 max-w-lg mx-auto mb-8">
          Enter both names, choose the wish theme, and optionally add your
          favorite photos &amp; song before entering the 3D universe.
        </p>

        {/* Full-Width High-Contrast Inputs for Both Names */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left mb-6">
          <div className="rounded-2xl bg-[#0b0316]/90 border border-pink-300/40 focus-within:border-pink-400 px-5 py-3.5 transition-colors">
            <label
              htmlFor="wishing-to-input"
              className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-pink-300 mb-1.5"
            >
              Wishing To (Name)
            </label>
            <input
              id="wishing-to-input"
              type="text"
              value={config.recipientName}
              onChange={(e) => onChangeRecipientName(e.target.value)}
              placeholder="Enter person's name..."
              className="w-full bg-transparent text-base font-semibold text-white placeholder:text-white/40 focus:outline-none"
            />
          </div>

          <div className="rounded-2xl bg-[#0b0316]/90 border border-purple-300/40 focus-within:border-purple-400 px-5 py-3.5 transition-colors">
            <label
              htmlFor="wishes-from-input"
              className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-purple-200 mb-1.5"
            >
              Wishes From (Your Name)
            </label>
            <input
              id="wishes-from-input"
              type="text"
              value={config.senderName}
              onChange={(e) => onChangeSenderName(e.target.value)}
              placeholder="Enter your name..."
              className="w-full bg-transparent text-base font-semibold text-white placeholder:text-white/40 focus:outline-none"
            />
          </div>
        </div>

        {/* Occasion / Wish Theme Selector */}
        <div className="mb-7">
          <span className="block text-[11px] uppercase tracking-[0.22em] text-purple-200/75 mb-2.5">
            Choose Wish Type
          </span>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {(Object.keys(OCCASION_TEMPLATES) as OccasionPreset[]).map((key) => {
              const item = OCCASION_TEMPLATES[key]
              const active = config.occasion === key
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSelectOccasion(key)}
                  className={`rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-all border ${
                    active
                      ? 'bg-pink-500/40 border-pink-300 text-white shadow-[0_0_20px_rgba(236,72,153,0.45)]'
                      : 'bg-white/10 hover:bg-white/20 border-white/15 text-purple-100/85'
                  }`}
                >
                  {item.emoji} {item.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Optional Year & Birthday Year Picker (visible only when Birthday is selected) */}
        {config.occasion === 'birthday' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left mb-5 animate-card-3d">
            <div className="rounded-2xl bg-[#0b0316]/90 border border-purple-300/35 focus-within:border-pink-400 px-5 py-3 transition-colors">
              <label
                htmlFor="special-year-input"
                className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-purple-200 mb-1.5"
              >
                Year <span className="text-white/45">(Optional)</span>
              </label>
              <input
                id="special-year-input"
                type="text"
                maxLength={12}
                value={config.specialYear || ''}
                onChange={(e) => onChangeSpecialYear(e.target.value)}
                placeholder={`e.g. ${currentYear}`}
                className="w-full bg-transparent text-base font-semibold text-white placeholder:text-white/35 focus:outline-none"
              />
            </div>

            <div className="rounded-2xl bg-[#0b0316]/90 border border-amber-300/35 px-5 py-3">
              <label
                htmlFor="birthday-year-select"
                className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-200 mb-1.5"
              >
                Birthday Year <span className="text-white/45">(Optional)</span>
                {activeAge !== null && (
                  <span className="ml-2 text-pink-300">• {activeAge} Yrs</span>
                )}
              </label>
              <select
                id="birthday-year-select"
                value={activeBirthYear ?? ''}
                onChange={(e) =>
                  onChangeBirthdayYear(
                    e.target.value ? Number(e.target.value) : null
                  )
                }
                className="w-full bg-transparent text-base font-semibold text-white focus:outline-none cursor-pointer"
              >
                <option value="" className="bg-[#16052a] text-white/75">
                  Optional (Not set)
                </option>
                {Array.from({ length: 90 }, (_, i) => currentYear - 1 - i).map(
                  (yr) => (
                    <option
                      key={yr}
                      value={yr}
                      className="bg-[#16052a] text-white"
                    >
                      {yr} (Age {currentYear - yr})
                    </option>
                  )
                )}
              </select>
            </div>
          </div>
        )}

        {/* Modifiable Secret Password & Clue Hint */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left mb-7">
          <div className="rounded-2xl bg-[#0b0316]/90 border border-pink-300/35 focus-within:border-pink-400 px-5 py-3 transition-colors">
            <label
              htmlFor="secret-pin-input"
              className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-pink-300 mb-1.5"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Secret Password (4–6 digits)</span>
            </label>
            <input
              id="secret-pin-input"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={config.secretPin || ''}
              onChange={(e) =>
                onChangeSecretPin(e.target.value.replace(/\D/g, '').slice(0, 6))
              }
              placeholder="Default: 1234 (or custom PIN)"
              className="w-full bg-transparent text-base font-semibold tracking-widest text-white placeholder:tracking-normal placeholder:font-normal placeholder:text-white/35 focus:outline-none"
            />
          </div>

          <div className="rounded-2xl bg-[#0b0316]/90 border border-purple-300/35 focus-within:border-purple-400 px-5 py-3 transition-colors">
            <label
              htmlFor="password-hint-input"
              className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-purple-200 mb-1.5"
            >
              Password Hint <span className="text-white/45">(Clue Only)</span>
            </label>
            <input
              id="password-hint-input"
              type="text"
              maxLength={64}
              value={config.passwordHint || ''}
              onChange={(e) => onChangePasswordHint(e.target.value)}
              placeholder="e.g. Important date / First meeting"
              className="w-full bg-transparent text-base font-semibold text-white placeholder:font-normal placeholder:text-white/35 focus:outline-none"
            />
          </div>
        </div>

        {/* Photos, Song & Save+Share Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-8">
          <button
            type="button"
            onClick={onOpenPhotos}
            className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2 text-xs sm:text-sm font-medium text-white transition"
          >
            <Camera className="w-4 h-4 text-pink-300" />
            <span>
              {photoCount > 0 ? `Save / Edit Photos (${photoCount})` : 'Add & Save Photos'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSongs}
            className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2 text-xs sm:text-sm font-medium text-white transition"
          >
            <Disc3 className="w-4 h-4 text-pink-300" />
            <span className="max-w-[160px] truncate">Song: {songLabel}</span>
          </button>

          <button
            type="button"
            onClick={async () => {
              const ok = await onShareWish()
              if (ok) {
                setShareCopied(true)
                setTimeout(() => setShareCopied(false), 2600)
              }
            }}
            className="inline-flex items-center gap-2 rounded-full bg-pink-500/25 hover:bg-pink-500/40 border border-pink-300/45 px-4 py-2 text-xs sm:text-sm font-semibold text-pink-100 transition"
          >
            {shareCopied ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span>Share Link Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-pink-200" />
                <span>
                  Share Wish {photoCount > 0 ? `+ ${photoCount} Photos` : ''}
                </span>
              </>
            )}
          </button>
        </div>

        {/* Primary Launch CTA */}
        <button
          type="submit"
          className="btn-pink-glow inline-flex items-center justify-center gap-2.5 rounded-full px-9 py-3.5 text-sm sm:text-base font-bold text-white w-full sm:w-auto"
        >
          <Heart className="w-4 h-4 fill-current" />
          <span>Begin Surprise ✨</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>
    </div>
  )
}
