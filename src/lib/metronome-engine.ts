import type { Subdivision, TimeSignature } from '../types'

export interface MetronomeConfig {
  bpm: number
  timeSignature: TimeSignature
  subdivision: Subdivision
  volume: number
}

export interface BeatEvent {
  beatIndex: number
  subdivisionIndex: number
  expectedAtMs: number
}

const beatsFor = (signature: TimeSignature) => Number(signature.split('/')[0])

export class MetronomeEngine {
  private context: AudioContext | null = null
  private timer: number | null = null
  private visualTimers = new Set<number>()
  private nextNoteTime = 0
  private beatIndex = 0
  private subdivisionIndex = 0
  private expectedMainBeats: number[] = []
  private config: MetronomeConfig
  private onBeat: (event: BeatEvent) => void

  constructor(config: MetronomeConfig, onBeat: (event: BeatEvent) => void) {
    this.config = config
    this.onBeat = onBeat
  }

  async start() {
    if (this.timer !== null) return
    this.context ??= new AudioContext()
    await this.context.resume()
    this.nextNoteTime = this.context.currentTime + 0.08
    this.beatIndex = 0
    this.subdivisionIndex = 0
    this.expectedMainBeats = []
    this.scheduler()
    this.timer = window.setInterval(() => this.scheduler(), 25)
  }

  stop() {
    if (this.timer !== null) window.clearInterval(this.timer)
    this.timer = null
    this.visualTimers.forEach((timer) => window.clearTimeout(timer))
    this.visualTimers.clear()
    this.expectedMainBeats = []
  }

  updateConfig(config: MetronomeConfig) {
    this.config = config
  }

  getTapOffsetMs(atMs = performance.now()) {
    this.expectedMainBeats = this.expectedMainBeats.filter((beat) => beat > atMs - 2500)
    if (!this.expectedMainBeats.length) return null
    return this.expectedMainBeats.reduce((closest, beat) => {
      const offset = atMs - beat
      return Math.abs(offset) < Math.abs(closest) ? offset : closest
    }, Number.POSITIVE_INFINITY)
  }

  private scheduler() {
    if (!this.context) return
    while (this.nextNoteTime < this.context.currentTime + 0.12) {
      this.scheduleClick(this.nextNoteTime)
      this.advance()
    }
  }

  private scheduleClick(audioTime: number) {
    if (!this.context) return
    const isMainBeat = this.subdivisionIndex === 0
    const isDownBeat = isMainBeat && this.beatIndex === 0
    const isSecondaryAccent = isMainBeat && this.config.timeSignature === '6/8' && this.beatIndex === 3
    const frequency = isDownBeat ? 1320 : isSecondaryAccent ? 1120 : isMainBeat ? 940 : 620
    const level = isDownBeat ? 1 : isSecondaryAccent ? 0.78 : isMainBeat ? 0.64 : 0.32

    const oscillator = this.context.createOscillator()
    const gain = this.context.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(frequency, audioTime)
    gain.gain.setValueAtTime(0.0001, audioTime)
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, this.config.volume * level), audioTime + 0.002)
    gain.gain.exponentialRampToValueAtTime(0.0001, audioTime + 0.045)
    oscillator.connect(gain).connect(this.context.destination)
    oscillator.start(audioTime)
    oscillator.stop(audioTime + 0.05)

    const expectedAtMs = performance.now() + (audioTime - this.context.currentTime) * 1000
    if (isMainBeat) {
      this.expectedMainBeats.push(expectedAtMs)
      this.expectedMainBeats = this.expectedMainBeats.slice(-16)
    }
    const event = { beatIndex: this.beatIndex, subdivisionIndex: this.subdivisionIndex, expectedAtMs }
    const delay = Math.max(0, expectedAtMs - performance.now())
    const timer = window.setTimeout(() => {
      this.visualTimers.delete(timer)
      this.onBeat(event)
    }, delay)
    this.visualTimers.add(timer)
  }

  private advance() {
    this.nextNoteTime += 60 / this.config.bpm / this.config.subdivision
    this.subdivisionIndex += 1
    if (this.subdivisionIndex >= this.config.subdivision) {
      this.subdivisionIndex = 0
      this.beatIndex = (this.beatIndex + 1) % beatsFor(this.config.timeSignature)
    }
  }
}
