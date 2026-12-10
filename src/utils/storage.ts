import {
  DEFAULT_SAVED_NAMES,
  OccasionPreset,
  PhotoMemory,
  WishConfig,
} from '../types'

const CONFIG_KEY = 'cosmic_wish_config_v1'
const DB_NAME = 'cosmic_wish_photos_db'
const STORE_NAME = 'photos'
const DB_VERSION = 1

export function getDefaultConfig(): WishConfig {
  return {
    recipientName: 'Ananya',
    senderName: '',
    occasion: 'birthday',
    birthdayYear: null,
    specialYear: '',
    secretPin: '',
    passwordHint: '',
    customWishTitle: '',
    customWishMessage: '',
    proposalQuestion: '',
    customLetter: '',
    savedNames: DEFAULT_SAVED_NAMES,
  }
}

export function loadWishConfig(): WishConfig {
  const base = getDefaultConfig()
  try {
    const raw = localStorage.getItem(CONFIG_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WishConfig>
      Object.assign(base, parsed)
      if (!Array.isArray(base.savedNames) || base.savedNames.length === 0) {
        base.savedNames = DEFAULT_SAVED_NAMES
      }
    }
  } catch {
    // ignore storage errors
  }

  // URL params override stored config when sharing a personalized link
  try {
    const params = new URLSearchParams(window.location.search)
    const to = params.get('to')?.trim()
    const from = params.get('from')?.trim()
    const occasion = params.get('occasion')?.trim() as OccasionPreset | undefined
    if (to) {
      base.recipientName = to
      if (!base.savedNames.includes(to)) {
        base.savedNames = [to, ...base.savedNames]
      }
    }
    if (from !== undefined && from !== null && params.has('from')) {
      base.senderName = from
    }
    if (
      occasion &&
      ['birthday', 'love', 'anniversary', 'friendship', 'custom'].includes(
        occasion
      )
    ) {
      base.occasion = occasion
    }
  } catch {
    // ignore URL errors
  }

  return base
}

export function saveWishConfig(config: WishConfig): void {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config))
  } catch {
    // ignore storage quota errors
  }
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(encoded: string): string {
  const pad = encoded.length % 4 ? '='.repeat(4 - (encoded.length % 4)) : ''
  const b64 = encoded.replace(/-/g, '+').replace(/_/g, '/') + pad
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new TextDecoder().decode(bytes)
}

async function compressPhotoForShare(
  dataUrl: string,
  maxSide = 560,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      let { width, height } = img
      if (width > maxSide || height > maxSide) {
        if (width >= height) {
          height = Math.round((height * maxSide) / width)
          width = maxSide
        } else {
          width = Math.round((width * maxSide) / height)
          height = maxSide
        }
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve(dataUrl)
        return
      }
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, 0, 0, width, height)
      resolve(canvas.toDataURL('image/jpeg', quality))
    }
    img.onerror = () => resolve(dataUrl)
    img.src = dataUrl
  })
}

export interface SharedWishPayload {
  c: Partial<WishConfig>
  p?: Array<{
    id: string
    d: string
    cap: string
    lbl: string
  }>
}

/**
 * Builds a complete shareable URL embedding personalized config, custom PIN/hint, and compressed photos inside #wish=.
 */
export async function buildFullShareUrl(
  config: WishConfig,
  photos: PhotoMemory[]
): Promise<string> {
  const url = new URL(window.location.href)
  url.search = ''
  url.hash = ''

  const shareSlice = photos.slice(0, 6)
  const shareSide = shareSlice.length <= 2 ? 720 : 480
  const shareQuality = shareSlice.length <= 2 ? 0.82 : 0.72
  const compactPhotos = await Promise.all(
    shareSlice.map(async (photo) => ({
      id: photo.id,
      d: await compressPhotoForShare(photo.dataUrl, shareSide, shareQuality),
      cap: photo.caption || '',
      lbl: photo.dateLabel || 'Starlit Memory ✨',
    }))
  )

  const payload: SharedWishPayload = {
    c: {
      recipientName: config.recipientName,
      senderName: config.senderName,
      occasion: config.occasion,
      birthdayYear: config.birthdayYear ?? null,
      specialYear: config.specialYear || '',
      secretPin: config.secretPin || '',
      passwordHint: config.passwordHint || '',
      customWishTitle: config.customWishTitle || '',
      customWishMessage: config.customWishMessage || '',
      proposalQuestion: config.proposalQuestion || '',
      customLetter: config.customLetter || '',
    },
    p: compactPhotos,
  }

  url.hash = `wish=${toBase64Url(JSON.stringify(payload))}`
  return url.toString()
}

/**
 * Extracts a shared wish configuration and photos from the URL hash if present.
 */
export function parseSharedWishFromUrl(): {
  config?: WishConfig
  photos?: PhotoMemory[]
} | null {
  try {
    const hash = window.location.hash || ''
    if (!hash.startsWith('#wish=')) return null
    const raw = hash.slice('#wish='.length)
    if (!raw) return null
    const parsed = JSON.parse(fromBase64Url(raw)) as SharedWishPayload
    const merged: WishConfig = {
      ...getDefaultConfig(),
      ...(parsed.c || {}),
    }
    const now = Date.now()
    const sharedPhotos: PhotoMemory[] | undefined = parsed.p?.map(
      (item, idx) => ({
        id: item.id || `shared-${now}-${idx}`,
        dataUrl: item.d,
        caption: item.cap || '',
        dateLabel: item.lbl || 'Starlit Memory ✨',
        createdAt: now + idx,
      })
    )
    return { config: merged, photos: sharedPhotos }
  } catch {
    return null
  }
}

function openPhotoDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function loadPhotos(): Promise<PhotoMemory[]> {
  try {
    const db = await openPhotoDB()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const store = tx.objectStore(STORE_NAME)
      const req = store.getAll()
      req.onsuccess = () => {
        const items = (req.result as PhotoMemory[]) || []
        items.sort((a, b) => a.createdAt - b.createdAt)
        resolve(items)
      }
      req.onerror = () => reject(req.error)
    })
  } catch {
    return []
  }
}

export async function savePhoto(photo: PhotoMemory): Promise<void> {
  const db = await openPhotoDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).put(photo)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function deletePhoto(id: string): Promise<void> {
  const db = await openPhotoDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const originalDataUrl = reader.result as string
      const img = new Image()
      img.onload = () => {
        // Keep up to full 4K (3840px) resolution untouched when reasonable size for razor-sharp quality
        const maxSide = 3840
        let { width, height } = img
        if (
          width <= maxSide &&
          height <= maxSide &&
          file.size <= 8 * 1024 * 1024
        ) {
          resolve(originalDataUrl)
          return
        }
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width)
            width = maxSide
          } else {
            width = Math.round((width * maxSide) / height)
            height = maxSide
          }
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(originalDataUrl)
          return
        }
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', 0.95))
      }
      img.onerror = () => reject(new Error('Could not decode image'))
      img.src = originalDataUrl
    }
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.readAsDataURL(file)
  })
}

const AUDIO_DB_NAME = 'cosmic_wish_audio_db'
const AUDIO_STORE_NAME = 'songs'

export interface StoredSong {
  id: 'active'
  name: string
  blob: Blob
}

function openAudioDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(AUDIO_DB_NAME, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(AUDIO_STORE_NAME)) {
        db.createObjectStore(AUDIO_STORE_NAME, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function saveCustomSong(file: File): Promise<void> {
  const db = await openAudioDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE_NAME, 'readwrite')
    tx.objectStore(AUDIO_STORE_NAME).put({
      id: 'active',
      name: file.name,
      blob: file,
    } satisfies StoredSong)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function loadCustomSong(): Promise<StoredSong | null> {
  try {
    const db = await openAudioDB()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(AUDIO_STORE_NAME, 'readonly')
      const req = tx.objectStore(AUDIO_STORE_NAME).get('active')
      req.onsuccess = () => resolve((req.result as StoredSong) || null)
      req.onerror = () => reject(req.error)
    })
  } catch {
    return null
  }
}

export async function clearCustomSong(): Promise<void> {
  try {
    const db = await openAudioDB()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(AUDIO_STORE_NAME, 'readwrite')
      tx.objectStore(AUDIO_STORE_NAME).delete('active')
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    // ignore
  }
}
