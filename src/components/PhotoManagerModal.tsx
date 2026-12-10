import React, { useState } from 'react'
import { Camera, Check, ImagePlus, Share2, Trash2, Upload, X } from 'lucide-react'
import { PhotoMemory } from '../types'

interface PhotoManagerModalProps {
  open: boolean
  photos: PhotoMemory[]
  onClose: () => void
  onAddPhotos: (files: FileList) => Promise<void>
  onUpdatePhoto: (photo: PhotoMemory) => Promise<void>
  onDeletePhoto: (id: string) => Promise<void>
  onViewPhoto: (index: number) => void
  onShareWish?: () => Promise<boolean>
}

export const PhotoManagerModal: React.FC<PhotoManagerModalProps> = ({
  open,
  photos,
  onClose,
  onAddPhotos,
  onUpdatePhoto,
  onDeletePhoto,
  onViewPhoto,
  onShareWish,
}) => {
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [sharedCopied, setSharedCopied] = useState(false)

  if (!open) return null

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setUploading(true)
    try {
      await onAddPhotos(files)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="glass-card-cosmic rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 animate-card-3d relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close photo manager"
          className="absolute top-5 right-5 rounded-full bg-white/10 hover:bg-white/20 p-2 text-purple-100 transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 mb-1">
          <Camera className="w-5 h-5 text-pink-300" />
          <h2 className="font-script text-3xl sm:text-4xl text-white neon-text-pink">
            Your Photo Memories
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-purple-100/80 mb-5">
          Photos you add here automatically orbit inside the 3D Spiral Galaxy
          and appear in your Memory Garden &amp; Wish Card.
        </p>

        {/* Dropzone */}
        <label
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            handleFiles(e.dataTransfer.files)
          }}
          className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center cursor-pointer transition-all mb-6 ${
            dragging
              ? 'border-pink-400 bg-pink-500/20'
              : 'border-purple-300/40 bg-white/5 hover:bg-white/10'
          }`}
        >
          <div className="w-12 h-12 rounded-full bg-pink-500/25 flex items-center justify-center mb-3">
            {uploading ? (
              <Upload className="w-6 h-6 text-pink-300 animate-bounce" />
            ) : (
              <ImagePlus className="w-6 h-6 text-pink-300" />
            )}
          </div>
          <p className="text-sm font-semibold text-white">
            {uploading
              ? 'Adding your photos to the galaxy...'
              : 'Click to upload photos or drag & drop'}
          </p>
          <p className="text-xs text-purple-200/70 mt-1">
            Select one or multiple photos (JPG, PNG, WebP)
          </p>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => handleFiles(e.target.files)}
            className="hidden"
          />
        </label>

        {/* Uniform Symmetrical Photo Grid (Zero zig-zag) */}
        {photos.length === 0 ? (
          <p className="text-center text-xs text-purple-200/65 py-4">
            No photos added yet — upload your favorite memories above!
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {photos.map((photo, idx) => (
              <div
                key={photo.id}
                className="rounded-2xl bg-white/10 border border-white/15 p-3 flex gap-3 items-center"
              >
                <button
                  type="button"
                  onClick={() => onViewPhoto(idx)}
                  className="flex-shrink-0 w-20 h-20 rounded-xl overflow-hidden border border-pink-300/40 hover:scale-105 transition"
                >
                  <img
                    src={photo.dataUrl}
                    alt={photo.caption || `Photo ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
                <div className="flex-1 min-w-0 space-y-2">
                  <input
                    type="text"
                    value={photo.caption}
                    onChange={(e) =>
                      onUpdatePhoto({ ...photo, caption: e.target.value })
                    }
                    placeholder="Add a caption..."
                    className="w-full rounded-lg bg-black/35 border border-white/15 px-2.5 py-1.5 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-pink-400"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={photo.dateLabel}
                      onChange={(e) =>
                        onUpdatePhoto({ ...photo, dateLabel: e.target.value })
                      }
                      placeholder="Memory name (e.g., First Spark)"
                      className="flex-1 min-w-0 rounded-lg bg-black/35 border border-white/15 px-2.5 py-1 text-[11px] text-purple-100 placeholder:text-white/40 focus:outline-none focus:border-pink-400"
                    />
                    <button
                      type="button"
                      onClick={() => onDeletePhoto(photo.id)}
                      className="rounded-lg bg-red-500/20 hover:bg-red-500/40 p-1.5 text-red-200 transition"
                      title="Delete photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-purple-200/80">
            Photos are saved automatically &amp; included when you share your wish ✨
          </p>
          <div className="flex items-center gap-2.5">
            {onShareWish && (
              <button
                type="button"
                onClick={async () => {
                  const ok = await onShareWish()
                  if (ok) {
                    setSharedCopied(true)
                    setTimeout(() => setSharedCopied(false), 2600)
                  }
                }}
                className="btn-pink-glow inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white"
              >
                {sharedCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-200" />
                    <span>Link Copied with Photos!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Save &amp; Share Wish ({photos.length})</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2 text-xs font-semibold text-white transition"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
