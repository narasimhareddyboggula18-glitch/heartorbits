import React from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { PhotoMemory } from '../types'

interface PhotoLightboxModalProps {
  photos: PhotoMemory[]
  activeIndex: number | null
  onClose: () => void
  onChangeIndex: (index: number) => void
}

export const PhotoLightboxModal: React.FC<PhotoLightboxModalProps> = ({
  photos,
  activeIndex,
  onClose,
  onChangeIndex,
}) => {
  if (activeIndex === null || !photos[activeIndex]) return null

  const photo = photos[activeIndex]
  const hasPrev = photos.length > 1
  const prevIdx = (activeIndex - 1 + photos.length) % photos.length
  const nextIdx = (activeIndex + 1) % photos.length

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="glass-card-cosmic rounded-3xl max-w-md w-full p-5 relative animate-card-3d text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between text-xs text-purple-200/80 mb-3">
          <span>
            photo {activeIndex + 1} of {photos.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo viewer"
            className="rounded-full bg-white/10 hover:bg-white/20 p-1.5 text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative rounded-2xl overflow-hidden bg-black/40 border border-pink-300/30 aspect-[4/4] flex items-center justify-center">
          <img
            src={photo.dataUrl}
            alt={photo.caption || `Memory ${activeIndex + 1}`}
            className="w-full h-full object-cover"
          />

          {hasPrev && (
            <>
              <button
                type="button"
                onClick={() => onChangeIndex(prevIdx)}
                aria-label="Previous photo"
                className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/55 hover:bg-black/80 p-2 text-white transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onChangeIndex(nextIdx)}
                aria-label="Next photo"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/55 hover:bg-black/80 p-2 text-white transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        <div className="mt-4">
          {photo.dateLabel && (
            <span className="inline-block rounded-full bg-pink-500/25 border border-pink-300/30 px-3 py-0.5 text-[11px] text-pink-200 mb-1.5">
              {photo.dateLabel}
            </span>
          )}
          <p className="font-serifDisplay italic text-xl text-white">
            {photo.caption || 'Just my favorite view ✨'}
          </p>
        </div>
      </div>
    </div>
  )
}
