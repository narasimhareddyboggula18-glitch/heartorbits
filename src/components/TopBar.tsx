import React, { useState } from 'react'
import { Camera, Check, Disc3, Music, Share2, VolumeX } from 'lucide-react'
import { ExperienceStage } from '../types'

interface TopBarProps {
  stage: ExperienceStage
  isBirthday: boolean
  photoCount: number
  musicPlaying: boolean
  songLabel: string
  onOpenPhotos: () => void
  onOpenSongs: () => void
  onShareWish?: () => Promise<boolean>
  onJumpToUniverse: () => void
  onToggleMusic: () => void
}

export const TopBar: React.FC<TopBarProps> = ({
  stage,
  isBirthday,
  photoCount,
  musicPlaying,
  songLabel,
  onOpenPhotos,
  onOpenSongs,
  onShareWish,
  onJumpToUniverse,
  onToggleMusic,
}) => {
  const isPhase1 = stage.startsWith('universe')
  const [copied, setCopied] = useState(false)

  return (
    <header className="fixed top-0 left-0 right-0 z-30 flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6 pointer-events-none">
      {/* Website Brand */}
      <div
        className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs sm:text-sm font-semibold tracking-wide backdrop-blur-md transition-all ${
          stage === 'rose-entry'
            ? 'bg-white/75 border-rose-300/60 text-[#5c162b] shadow-sm'
            : 'bg-[#140524]/70 border-pink-300/30 text-pink-100'
        }`}
      >
        <span aria-hidden="true">💫</span>
        <span className="font-serifDisplay italic text-base sm:text-lg leading-none">
          HeartOrbits
        </span>
      </div>

      {/* Right Controls */}
      <div className="pointer-events-auto flex items-center gap-2">
        {/* Return to Setup */}
        {stage !== 'rose-entry' && stage !== 'setup' && (
          <button
            type="button"
            onClick={onJumpToUniverse}
            className="hidden md:inline-flex items-center rounded-full bg-purple-600/75 hover:bg-purple-500/85 border border-purple-300/40 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-md transition-all"
          >
            {isBirthday || isPhase1 ? '✏️ Setup Details' : '✏️ Setup Details'}
          </button>
        )}

        {/* Add / View Photos */}
        <button
          type="button"
          onClick={onOpenPhotos}
          className="flex items-center gap-1.5 rounded-full bg-[#140524]/70 hover:bg-[#140524]/85 border border-white/25 px-3.5 py-2 text-xs sm:text-sm font-medium text-white backdrop-blur-md transition-all"
          title="Add or manage photos"
        >
          <Camera className="w-4 h-4 text-pink-300" />
          <span>Photos</span>
          {photoCount > 0 && (
            <span className="rounded-full bg-pink-500/80 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
              {photoCount}
            </span>
          )}
        </button>

        {/* Choose Any Song */}
        <button
          type="button"
          onClick={onOpenSongs}
          className="flex items-center gap-1.5 rounded-full bg-[#140524]/70 hover:bg-[#140524]/85 border border-white/25 px-3 py-2 text-xs sm:text-sm font-medium text-white backdrop-blur-md transition-all"
          title="Choose any song or upload MP3"
        >
          <Disc3
            className={`w-4 h-4 text-pink-300 ${
              musicPlaying ? 'animate-spin-slow' : ''
            }`}
          />
          <span className="hidden sm:inline max-w-[100px] truncate">
            {songLabel}
          </span>
          <span className="sm:hidden">Song</span>
        </button>

        {/* Share Wish + Photos */}
        {onShareWish && (
          <button
            type="button"
            onClick={async () => {
              const ok = await onShareWish()
              if (ok) {
                setCopied(true)
                setTimeout(() => setCopied(false), 2400)
              }
            }}
            className="flex items-center gap-1.5 rounded-full bg-pink-600/65 hover:bg-pink-500/80 border border-pink-300/45 px-3 py-2 text-xs sm:text-sm font-medium text-white backdrop-blur-md transition-all"
            title="Share this wish & saved photos"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-200" />
                <span className="hidden sm:inline">Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-pink-100" />
                <span className="hidden sm:inline">Share</span>
              </>
            )}
          </button>
        )}

        {/* Music Toggle */}
        <button
          type="button"
          onClick={onToggleMusic}
          aria-label={musicPlaying ? 'Mute music' : 'Play music'}
          title={musicPlaying ? 'Pause ambient music' : 'Play ambient music'}
          className={`flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full border backdrop-blur-md transition-all ${
            musicPlaying
              ? 'bg-pink-600/75 border-pink-300/70 text-pink-50 shadow-[0_0_18px_rgba(236,72,153,0.45)]'
              : 'bg-[#140524]/70 border-white/25 text-white/85 hover:bg-[#140524]/85'
          }`}
        >
          {musicPlaying ? (
            <Music className="w-4 h-4 animate-pulse" />
          ) : (
            <VolumeX className="w-4 h-4" />
          )}
        </button>
      </div>
    </header>
  )
}
