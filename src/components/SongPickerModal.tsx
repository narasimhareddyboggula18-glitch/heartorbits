import React, { useState } from 'react'
import { Check, Music, Play, Trash2, Upload, Volume2, X } from 'lucide-react'
import { BUILT_IN_SONGS, BuiltInSongId } from '../utils/soundEngine'

interface SongPickerModalProps {
  open: boolean
  activeSongId: BuiltInSongId
  customSongName: string | null
  musicPlaying: boolean
  onClose: () => void
  onSelectBuiltIn: (id: BuiltInSongId) => void
  onUploadSong: (file: File) => Promise<void>
  onClearCustomSong: () => Promise<void>
  onTogglePlay: () => void
}

export const SongPickerModal: React.FC<SongPickerModalProps> = ({
  open,
  activeSongId,
  customSongName,
  musicPlaying,
  onClose,
  onSelectBuiltIn,
  onUploadSong,
  onClearCustomSong,
  onTogglePlay,
}) => {
  const [uploading, setUploading] = useState(false)

  if (!open) return null

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      await onUploadSong(file)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="glass-card-rose rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 sm:p-7 animate-card-3d relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close song picker"
          className="absolute top-5 right-5 rounded-full bg-white/10 hover:bg-white/20 p-2 text-pink-100 transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 mb-1">
          <Music className="w-5 h-5 text-pink-300" />
          <h2 className="font-script text-3xl sm:text-4xl text-white neon-text-pink">
            Choose Any Song
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-pink-100/80 mb-5">
          Pick a built-in cosmic melody or upload any song (MP3, WAV, M4A) from
          your device.
        </p>

        {/* Custom Song Upload Card */}
        <div className="mb-5 rounded-2xl bg-white/10 border border-pink-300/35 p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-pink-200">
              Your Custom Song
            </span>
            {customSongName && (
              <button
                type="button"
                onClick={onClearCustomSong}
                className="inline-flex items-center gap-1 text-[11px] text-red-200 hover:text-red-100"
              >
                <Trash2 className="w-3 h-3" /> Remove
              </button>
            )}
          </div>

          {customSongName ? (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-pink-500/25 border border-pink-300/50 px-3.5 py-2.5 mb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Volume2 className="w-4 h-4 text-pink-200 flex-shrink-0 animate-pulse" />
                <span className="text-xs sm:text-sm font-medium text-white truncate">
                  {customSongName}
                </span>
              </div>
              <Check className="w-4 h-4 text-emerald-300 flex-shrink-0" />
            </div>
          ) : null}

          <label className="btn-pink-glow flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold text-white cursor-pointer w-full">
            <Upload className="w-4 h-4" />
            <span>
              {uploading
                ? 'Loading song...'
                : customSongName
                  ? 'Choose Different Song'
                  : 'Upload Song from Device (.mp3 / .m4a / .wav)'}
            </span>
            <input
              type="file"
              accept="audio/*"
              onChange={handleFile}
              className="hidden"
            />
          </label>
        </div>

        {/* Built-in Melodies */}
        <div className="space-y-2.5">
          <span className="block text-xs font-semibold uppercase tracking-wider text-pink-200/80">
            Built-in Cosmic Melodies
          </span>
          {BUILT_IN_SONGS.map((song) => {
            const isSelected = !customSongName && activeSongId === song.id
            return (
              <button
                key={song.id}
                type="button"
                onClick={() => onSelectBuiltIn(song.id)}
                className={`w-full flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-all border ${
                  isSelected
                    ? 'bg-pink-500/30 border-pink-300/70 shadow-[0_0_18px_rgba(236,72,153,0.35)]'
                    : 'bg-white/5 hover:bg-white/15 border-white/15'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xl flex-shrink-0">{song.emoji}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {song.title}
                    </p>
                    <p className="text-[11px] text-pink-100/70 truncate">
                      {song.subtitle}
                    </p>
                  </div>
                </div>
                {isSelected ? (
                  <Check className="w-4 h-4 text-pink-200 flex-shrink-0" />
                ) : (
                  <Play className="w-4 h-4 text-white/50 flex-shrink-0" />
                )}
              </button>
            )
          })}
        </div>

        {/* Play / Pause Toggle */}
        <div className="mt-5 pt-4 border-t border-white/15 flex items-center justify-between">
          <button
            type="button"
            onClick={onTogglePlay}
            className="rounded-full bg-white/15 hover:bg-white/25 px-4 py-2 text-xs font-semibold text-white transition"
          >
            {musicPlaying ? '⏸ Pause Music' : '▶ Play Music'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-4 py-2 text-xs font-medium text-pink-200 hover:text-white transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
