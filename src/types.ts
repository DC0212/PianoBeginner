export type PageId = 'home' | 'metronome' | 'trainer' | 'progress' | 'settings'

export type TimeSignature = '2/4' | '3/4' | '4/4' | '6/8'
export type Subdivision = 1 | 2 | 3 | 4
export type Clef = 'treble' | 'bass'
export type ClefChoice = Clef | 'mixed'
export type TrainerLevel = 'central' | 'five-note' | 'staff'
export type AnswerMode = 'note-name' | 'keyboard'
export type TrainingMode = 'learn' | 'practice' | 'challenge'

export interface AppSettings {
  volume: number
  countIn: boolean
  noteNaming: 'letter' | 'solfege'
  reduceMotion: boolean
}

export interface MetronomeSession {
  id: string
  completedAt: string
  bpm: number
  timeSignature: TimeSignature
  durationSeconds: number
  taps: number
  averageAbsoluteOffsetMs: number | null
}

export interface NotePerformance {
  attempts: number
  correct: number
  totalResponseMs: number
}

export interface TrainerSession {
  id: string
  completedAt: string
  clefChoice: ClefChoice
  level: TrainerLevel
  questions: number
  correct: number
  averageResponseMs: number
}

export interface PracticeData {
  settings: AppSettings
  metronomeSessions: MetronomeSession[]
  trainerSessions: TrainerSession[]
  notePerformance: Record<string, NotePerformance>
  streakDates: string[]
}

export interface Note {
  midi: number
  name: string
  octave: number
  clef: Clef
}
