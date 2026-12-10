import { useCallback, useEffect, useRef, useState } from 'react'
import { BirthdayExperience } from './components/BirthdayExperience'
import { BirthdayShowcase } from './components/BirthdayShowcase'
import { BouquetShowcase } from './components/BouquetShowcase'
import { CosmicCanvas3D } from './components/CosmicCanvas3D'
import { Phase1Universe } from './components/Phase1Universe'
import { Phase2Celebration } from './components/Phase2Celebration'
import { PhotoLightboxModal } from './components/PhotoLightboxModal'
import { PhotoManagerModal } from './components/PhotoManagerModal'
import { RoseEntryPage } from './components/RoseEntryPage'
import { SetupDetailsPage } from './components/SetupDetailsPage'
import { SongPickerModal } from './components/SongPickerModal'
import { StardustCursorOverlay } from './components/StardustCursorOverlay'
import { TopBar } from './components/TopBar'
import { ExperienceStage, OccasionPreset, PhotoMemory, WishConfig } from './types'
import {
  BUILT_IN_SONGS,
  BuiltInSongId,
  soundEngine,
} from './utils/soundEngine'
import {
  buildFullShareUrl,
  clearCustomSong,
  compressImageFile,
  deletePhoto,
  loadCustomSong,
  loadPhotos,
  loadWishConfig,
  parseSharedWishFromUrl,
  saveCustomSong,
  savePhoto,
  saveWishConfig,
} from './utils/storage'

export function App() {
  const [stage, setStage] = useState<ExperienceStage>(() => {
    try {
      const shared = parseSharedWishFromUrl()
      if (shared?.config) {
        return shared.config.occasion === 'birthday'
          ? 'birthday-experience'
          : 'universe-intro'
      }
      const params = new URLSearchParams(window.location.search)
      if (params.has('to')) {
        return params.get('occasion') === 'birthday'
          ? 'birthday-experience'
          : 'universe-intro'
      }
    } catch {
      // ignore
    }
    return 'rose-entry'
  })
  const [config, setConfig] = useState<WishConfig>(() => {
    const shared = parseSharedWishFromUrl()
    if (shared?.config) {
      saveWishConfig(shared.config)
      return shared.config
    }
    return loadWishConfig()
  })
  const [photos, setPhotos] = useState<PhotoMemory[]>([])
  const [chargeProgress, setChargeProgress] = useState(0)
  const [burstTrigger, setBurstTrigger] = useState(0)
  const [musicPlaying, setMusicPlaying] = useState(false)

  const [activeSongId, setActiveSongId] = useState<BuiltInSongId>('starlight')
  const [customSongName, setCustomSongName] = useState<string | null>(null)

  const [photoManagerOpen, setPhotoManagerOpen] = useState(false)
  const [songPickerOpen, setSongPickerOpen] = useState(false)
  const [activePhotoIndex, setActivePhotoIndex] = useState<number | null>(null)

  const userStoppedMusicRef = useRef(false)
  const hasAutoStartedRef = useRef(false)
  const galaxyNodeRefs = useRef<(HTMLButtonElement | null)[]>([])

  useEffect(() => {
    const shared = parseSharedWishFromUrl()
    if (shared?.photos && shared.photos.length > 0) {
      Promise.all(shared.photos.map((p) => savePhoto(p)))
        .then(() => loadPhotos())
        .then(setPhotos)
        .catch(() => setPhotos(shared.photos!))
    } else {
      loadPhotos().then(setPhotos).catch(() => {})
    }
    loadCustomSong()
      .then((stored) => {
        if (stored) {
          soundEngine.setCustomAudioBlob(stored.blob, stored.name, false)
          setCustomSongName(stored.name)
        }
      })
      .catch(() => {})
  }, [])

  const handleChangeRecipientName = useCallback((name: string) => {
    setConfig((prev) => {
      const updated: WishConfig = {
        ...prev,
        recipientName: name,
      }
      saveWishConfig(updated)
      return updated
    })
  }, [])

  const handleChangeSenderName = useCallback((name: string) => {
    setConfig((prev) => {
      const updated: WishConfig = {
        ...prev,
        senderName: name,
      }
      saveWishConfig(updated)
      return updated
    })
  }, [])

  const handleSelectOccasion = useCallback((occasion: OccasionPreset) => {
    setConfig((prev) => {
      const updated: WishConfig = {
        ...prev,
        occasion,
      }
      saveWishConfig(updated)
      return updated
    })
  }, [])

  const handleChangeBirthdayYear = useCallback(
    (birthdayYear: number | null) => {
      setConfig((prev) => {
        const updated: WishConfig = {
          ...prev,
          birthdayYear,
        }
        saveWishConfig(updated)
        return updated
      })
    },
    []
  )

  const handleChangeSpecialYear = useCallback((specialYear: string) => {
    setConfig((prev) => {
      const updated: WishConfig = { ...prev, specialYear }
      saveWishConfig(updated)
      return updated
    })
  }, [])

  const handleChangeSecretPin = useCallback((secretPin: string) => {
    setConfig((prev) => {
      const updated: WishConfig = { ...prev, secretPin }
      saveWishConfig(updated)
      return updated
    })
  }, [])

  const handleChangePasswordHint = useCallback((passwordHint: string) => {
    setConfig((prev) => {
      const updated: WishConfig = { ...prev, passwordHint }
      saveWishConfig(updated)
      return updated
    })
  }, [])

  const handleShareWish = useCallback(async (): Promise<boolean> => {
    try {
      const shareUrl = await buildFullShareUrl(config, photos)
      if (navigator.share) {
        try {
          await navigator.share({
            title: `Wish for ${config.recipientName || 'Someone Special'}`,
            url: shareUrl,
          })
          return true
        } catch {
          // fall back to clipboard copy if user dismissed native share dialog
        }
      }
      await navigator.clipboard.writeText(shareUrl)
      return true
    } catch {
      return false
    }
  }, [config, photos])

  const handleAdvanceStage = useCallback((next: ExperienceStage) => {
    if (
      !hasAutoStartedRef.current &&
      !userStoppedMusicRef.current &&
      !soundEngine.isPlaying() &&
      next !== 'rose-entry' &&
      next !== 'setup'
    ) {
      hasAutoStartedRef.current = true
      soundEngine.startMusic()
      setMusicPlaying(true)
    }
    setStage(next)
    if (next === 'universe-galaxy' || next === 'universe-heart') {
      setBurstTrigger((b) => b + 1)
    }
  }, [])

  const handleToggleMusic = useCallback(() => {
    const playing = soundEngine.toggleMusic()
    userStoppedMusicRef.current = !playing
    setMusicPlaying(playing)
  }, [])

  const handleSelectBuiltInSong = useCallback(async (id: BuiltInSongId) => {
    await clearCustomSong()
    setCustomSongName(null)
    setActiveSongId(id)
    userStoppedMusicRef.current = false
    soundEngine.selectBuiltInSong(id, true)
    setMusicPlaying(true)
  }, [])

  const handleUploadSong = useCallback(async (file: File) => {
    await saveCustomSong(file)
    userStoppedMusicRef.current = false
    soundEngine.setCustomAudioBlob(file, file.name, true)
    setCustomSongName(file.name)
    setMusicPlaying(true)
  }, [])

  const handleClearCustomSong = useCallback(async () => {
    await clearCustomSong()
    setCustomSongName(null)
    soundEngine.clearCustomAudio(true)
  }, [])

  const handleTriggerBurst = useCallback(() => {
    setBurstTrigger((b) => b + 1)
  }, [])

  const handleAddPhotos = useCallback(async (files: FileList) => {
    const newItems: PhotoMemory[] = []
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      if (!file.type.startsWith('image/')) continue
      try {
        const dataUrl = await compressImageFile(file)
        const item: PhotoMemory = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          dataUrl,
          caption: '',
          dateLabel: 'Starlit Memory ✨',
          createdAt: Date.now() + i,
        }
        await savePhoto(item)
        newItems.push(item)
      } catch {
        // skip invalid image
      }
    }
    if (newItems.length > 0) {
      setPhotos((prev) => [...prev, ...newItems])
    }
  }, [])

  const handleUpdatePhoto = useCallback(async (updated: PhotoMemory) => {
    await savePhoto(updated)
    setPhotos((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    )
  }, [])

  const handleDeletePhoto = useCallback(async (id: string) => {
    await deletePhoto(id)
    setPhotos((prev) => prev.filter((p) => p.id !== id))
  }, [])

  const isPhase1 = stage.startsWith('universe')
  const isBirthday = config.occasion === 'birthday'
  const songLabel =
    customSongName ||
    BUILT_IN_SONGS.find((s) => s.id === activeSongId)?.title ||
    'Song'

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden select-none">
      {/* Continuous 60fps Three.js 3D Particle Universe & Photo Orbs */}
      <CosmicCanvas3D
        stage={stage}
        chargeProgress={chargeProgress}
        burstTrigger={burstTrigger}
        photos={photos}
        galaxyNodeRefs={galaxyNodeRefs}
        onSelectPhoto={(idx) => setActivePhotoIndex(idx)}
      />

      {/* Sleek Floating Top Controls (hidden on pure white Rose Entry screen) */}
      {stage !== 'rose-entry' && (
        <TopBar
          stage={stage}
          isBirthday={isBirthday}
          photoCount={photos.length}
          musicPlaying={musicPlaying}
          songLabel={songLabel}
          onOpenPhotos={() => setPhotoManagerOpen(true)}
          onOpenSongs={() => setSongPickerOpen(true)}
          onShareWish={handleShareWish}
          onJumpToUniverse={() => {
            setChargeProgress(0)
            handleAdvanceStage('setup')
          }}
          onToggleMusic={handleToggleMusic}
        />
      )}

      {/* Rose Entry -> Setup -> (Birthday: direct 3-2-1 Birthday Video | Special/Love: Universe Video + Bouquet) */}
      <main className="relative z-10">
        {stage === 'rose-entry' ? (
          <RoseEntryPage
            onUnlockDetails={() => handleAdvanceStage('setup')}
          />
        ) : stage === 'setup' ? (
          <SetupDetailsPage
            config={config}
            photoCount={photos.length}
            songLabel={songLabel}
            onBack={() => handleAdvanceStage('rose-entry')}
            onChangeRecipientName={handleChangeRecipientName}
            onChangeSenderName={handleChangeSenderName}
            onSelectOccasion={handleSelectOccasion}
            onChangeBirthdayYear={handleChangeBirthdayYear}
            onChangeSpecialYear={handleChangeSpecialYear}
            onChangeSecretPin={handleChangeSecretPin}
            onChangePasswordHint={handleChangePasswordHint}
            onOpenPhotos={() => setPhotoManagerOpen(true)}
            onOpenSongs={() => setSongPickerOpen(true)}
            onShareWish={handleShareWish}
            onStartExperience={() => {
              setChargeProgress(0)
              handleAdvanceStage(
                isBirthday ? 'birthday-experience' : 'universe-intro'
              )
            }}
          />
        ) : stage === 'birthday-experience' ? (
          <BirthdayExperience
            config={config}
            photos={photos}
            onChangeBirthdayYear={handleChangeBirthdayYear}
            onBackToSetup={() => handleAdvanceStage('setup')}
            onOpenPhotos={() => setPhotoManagerOpen(true)}
          />
        ) : stage === 'bouquet-reveal' ? (
          config.occasion === 'birthday' || config.occasion === 'custom' ? (
            <BirthdayShowcase
              config={config}
              mode={config.occasion === 'birthday' ? 'birthday' : 'special'}
              onContinue={() => handleAdvanceStage('intro-note')}
              onTriggerBurst={handleTriggerBurst}
            />
          ) : (
            <BouquetShowcase
              config={config}
              onContinue={() => handleAdvanceStage('intro-note')}
              onTriggerBurst={handleTriggerBurst}
            />
          )
        ) : isPhase1 ? (
          <Phase1Universe
            stage={stage}
            config={config}
            photos={photos}
            chargeProgress={chargeProgress}
            galaxyNodeRefs={galaxyNodeRefs}
            onChargeChange={setChargeProgress}
            onAdvanceStage={handleAdvanceStage}
            onTriggerBurst={handleTriggerBurst}
            onOpenSetup={() => handleAdvanceStage('setup')}
            onOpenPhotos={() => setPhotoManagerOpen(true)}
            onSelectPhoto={(idx) => setActivePhotoIndex(idx)}
          />
        ) : (
          <Phase2Celebration
            stage={stage}
            config={config}
            photos={photos}
            onAdvanceStage={handleAdvanceStage}
            onTriggerBurst={handleTriggerBurst}
            onOpenPhotos={() => setPhotoManagerOpen(true)}
            onSelectPhoto={(idx) => setActivePhotoIndex(idx)}
          />
        )}
      </main>

      {/* Modals */}
      <PhotoManagerModal
        open={photoManagerOpen}
        photos={photos}
        onClose={() => setPhotoManagerOpen(false)}
        onAddPhotos={handleAddPhotos}
        onUpdatePhoto={handleUpdatePhoto}
        onDeletePhoto={handleDeletePhoto}
        onViewPhoto={(idx) => setActivePhotoIndex(idx)}
        onShareWish={handleShareWish}
      />

      <SongPickerModal
        open={songPickerOpen}
        activeSongId={activeSongId}
        customSongName={customSongName}
        musicPlaying={musicPlaying}
        onClose={() => setSongPickerOpen(false)}
        onSelectBuiltIn={handleSelectBuiltInSong}
        onUploadSong={handleUploadSong}
        onClearCustomSong={handleClearCustomSong}
        onTogglePlay={handleToggleMusic}
      />

      <PhotoLightboxModal
        photos={photos}
        activeIndex={activePhotoIndex}
        onClose={() => setActivePhotoIndex(null)}
        onChangeIndex={(idx) => setActivePhotoIndex(idx)}
      />

      {/* Interactive Cursor Stardust Trail (disabled on floral, photo reveal & birthday scenes) */}
      {stage !== 'rose-entry' &&
        stage !== 'bouquet-reveal' &&
        stage !== 'photo-portrait' &&
        stage !== 'birthday-experience' && <StardustCursorOverlay />}
    </div>
  )
}

export default App
