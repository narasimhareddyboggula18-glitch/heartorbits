export type BuiltInSongId = 'starlight' | 'serenade' | 'birthday' | 'garden'

export interface BuiltInSong {
  id: BuiltInSongId
  title: string
  subtitle: string
  emoji: string
  padFreqs: number[]
  melodyNotes: number[]
  tempoMs: number
}

export const BUILT_IN_SONGS: BuiltInSong[] = [
  {
    id: 'starlight',
    title: 'Midnight Starlight',
    subtitle: 'Dreamy cosmic pad & music box',
    emoji: '🌙',
    padFreqs: [174.61, 220.0, 261.63, 329.63],
    melodyNotes: [523.25, 659.25, 783.99, 987.77, 880.0, 659.25, 587.33, 523.25],
    tempoMs: 920,
  },
  {
    id: 'birthday',
    title: 'Birthday Music Box',
    subtitle: 'Sweet celestial birthday melody',
    emoji: '🎂',
    padFreqs: [196.0, 246.94, 293.66, 392.0],
    melodyNotes: [
      392.0, 392.0, 440.0, 392.0, 523.25, 493.88,
      392.0, 392.0, 440.0, 392.0, 587.33, 523.25,
      392.0, 392.0, 783.99, 659.25, 523.25, 493.88, 440.0,
      698.46, 698.46, 659.25, 523.25, 587.33, 523.25,
    ],
    tempoMs: 560,
  },
  {
    id: 'serenade',
    title: 'Romantic Serenade',
    subtitle: 'Warm rose-gold harp chords',
    emoji: '💗',
    padFreqs: [130.81, 196.0, 246.94, 329.63],
    melodyNotes: [659.25, 783.99, 987.77, 783.99, 659.25, 587.33, 523.25, 587.33],
    tempoMs: 820,
  },
  {
    id: 'garden',
    title: 'Enchanted Garden',
    subtitle: 'Soft shimmering chimes',
    emoji: '🦋',
    padFreqs: [146.83, 220.0, 293.66, 369.99],
    melodyNotes: [587.33, 739.99, 880.0, 1174.66, 880.0, 739.99, 659.25, 587.33],
    tempoMs: 880,
  },
]

class SoundEngine {
  private ctx: AudioContext | null = null
  private musicEnabled = false
  private padOscs: OscillatorNode[] = []
  private masterGain: GainNode | null = null
  private arpTimer: number | null = null
  private customAudio: HTMLAudioElement | null = null
  private customObjectUrl: string | null = null
  private customSongName: string | null = null
  private activeSongId: BuiltInSongId = 'starlight'

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = 0.25
      this.masterGain.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  public isPlaying(): boolean {
    return this.musicEnabled
  }

  public getActiveSongId(): BuiltInSongId {
    return this.activeSongId
  }

  public getCustomSongName(): string | null {
    return this.customSongName
  }

  public toggleMusic(): boolean {
    if (this.musicEnabled) {
      this.stopMusic()
    } else {
      this.startMusic()
    }
    return this.musicEnabled
  }

  public selectBuiltInSong(songId: BuiltInSongId, autoPlay = true): void {
    this.activeSongId = songId
    this.clearCustomAudio(false)
    if (autoPlay || this.musicEnabled) {
      this.stopMusic()
      this.startMusic()
    }
  }

  public setCustomAudioBlob(blob: Blob, fileName: string, autoPlay = true): void {
    const wasPlaying = this.musicEnabled
    this.stopMusic()
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl)
    }
    const url = URL.createObjectURL(blob)
    this.customObjectUrl = url
    this.customSongName = fileName
    this.customAudio = new Audio(url)
    this.customAudio.loop = true
    this.customAudio.volume = 0.65
    if (autoPlay || wasPlaying) {
      this.startMusic()
    }
  }

  public setCustomAudio(url: string, fileName = 'Custom Song'): void {
    const wasPlaying = this.musicEnabled
    this.stopMusic()
    this.customSongName = fileName
    this.customAudio = new Audio(url)
    this.customAudio.loop = true
    this.customAudio.volume = 0.65
    if (wasPlaying) {
      this.startMusic()
    }
  }

  public clearCustomAudio(restartBuiltIn = true): void {
    if (this.customAudio) {
      this.customAudio.pause()
      this.customAudio = null
    }
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl)
      this.customObjectUrl = null
    }
    this.customSongName = null
    if (restartBuiltIn && this.musicEnabled) {
      this.stopMusic()
      this.startMusic()
    }
  }

  public startMusic(): void {
    if (this.musicEnabled) return
    this.musicEnabled = true

    if (this.customAudio) {
      this.customAudio.play().catch(() => {})
      return
    }

    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return

    const song =
      BUILT_IN_SONGS.find((s) => s.id === this.activeSongId) ||
      BUILT_IN_SONGS[0]

    this.padOscs = song.padFreqs.map((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const filter = ctx.createBiquadFilter()

      osc.type = idx % 2 === 0 ? 'sine' : 'triangle'
      osc.frequency.value = freq

      filter.type = 'lowpass'
      filter.frequency.value = 620

      gain.gain.setValueAtTime(0.0001, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.03, ctx.currentTime + 1.8)

      osc.connect(filter)
      filter.connect(gain)
      gain.connect(this.masterGain!)
      osc.start()
      return osc
    })

    let step = 0
    this.arpTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx || !this.masterGain) return
      const freq = song.melodyNotes[step % song.melodyNotes.length]
      step++
      this.playSoftNote(freq, 0.038, 1.35)
    }, song.tempoMs)
  }

  public stopMusic(): void {
    this.musicEnabled = false
    if (this.customAudio) {
      this.customAudio.pause()
    }
    if (this.arpTimer !== null) {
      clearInterval(this.arpTimer)
      this.arpTimer = null
    }
    this.padOscs.forEach((osc) => {
      try {
        osc.stop()
        osc.disconnect()
      } catch {
        // ignore
      }
    })
    this.padOscs = []
  }

  private playSoftNote(freq: number, peakGain: number, duration: number): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.04)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + duration + 0.05)
  }

  public playTick(accent = false): void {
    this.playSoftNote(accent ? 880 : 660, accent ? 0.09 : 0.05, 0.25)
  }

  public playUnlockChime(): void {
    this.playSoftNote(659.25, 0.07, 0.5)
    setTimeout(() => this.playSoftNote(880, 0.07, 0.6), 90)
    setTimeout(() => this.playSoftNote(1174.66, 0.07, 0.8), 180)
  }

  public playCelebration(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51]
    chord.forEach((freq, idx) => {
      setTimeout(() => this.playSoftNote(freq, 0.075, 1.3), idx * 75)
    })
  }
}

export const soundEngine = new SoundEngine()
