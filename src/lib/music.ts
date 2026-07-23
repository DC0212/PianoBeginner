import type { Clef, ClefChoice, Note, NotePerformance, TrainerLevel } from '../types'

const NATURAL_PITCHES = new Set([0, 2, 4, 5, 7, 9, 11])
const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const SOLFEGE: Record<string, string> = {
  C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si',
}

export function midiToNote(midi: number, clef: Clef): Note {
  return {
    midi,
    name: NOTE_NAMES[midi % 12],
    octave: Math.floor(midi / 12) - 1,
    clef,
  }
}

export function getNoteLabel(name: string, naming: 'letter' | 'solfege') {
  return naming === 'letter' ? name : (SOLFEGE[name] ?? name)
}

function naturalRange(start: number, end: number, clef: Clef) {
  const notes: Note[] = []
  for (let midi = start; midi <= end; midi += 1) {
    if (NATURAL_PITCHES.has(midi % 12)) notes.push(midiToNote(midi, clef))
  }
  return notes
}

export function getNotePool(clefChoice: ClefChoice, level: TrainerLevel): Note[] {
  const trebleRanges: Record<TrainerLevel, [number, number]> = {
    central: [60, 67],
    'five-note': [60, 69],
    staff: [64, 77],
  }
  const bassRanges: Record<TrainerLevel, [number, number]> = {
    central: [53, 60],
    'five-note': [50, 60],
    staff: [43, 57],
  }

  if (clefChoice === 'treble') return naturalRange(...trebleRanges[level], 'treble')
  if (clefChoice === 'bass') return naturalRange(...bassRanges[level], 'bass')
  return [
    ...naturalRange(...trebleRanges[level], 'treble'),
    ...naturalRange(...bassRanges[level], 'bass'),
  ]
}

export function noteKey(note: Note) {
  return `${note.clef}-${note.midi}`
}

export function chooseNextNote(
  pool: Note[],
  performance: Record<string, NotePerformance>,
  previousMidi?: number,
  random = Math.random,
) {
  const candidates = pool.length > 1 ? pool.filter((note) => note.midi !== previousMidi) : pool
  const weighted = candidates.map((note) => {
    const record = performance[noteKey(note)]
    const accuracy = record?.attempts ? record.correct / record.attempts : 0.5
    const unseenBonus = record ? 0 : 1.4
    return { note, weight: 1 + (1 - accuracy) * 2.4 + unseenBonus }
  })
  const total = weighted.reduce((sum, item) => sum + item.weight, 0)
  let cursor = random() * total
  for (const item of weighted) {
    cursor -= item.weight
    if (cursor <= 0) return item.note
  }
  return weighted.at(-1)?.note ?? pool[0]
}

const DIATONIC_OFFSETS: Record<string, number> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 }

export function diatonicIndex(note: Pick<Note, 'name' | 'octave'>) {
  return note.octave * 7 + DIATONIC_OFFSETS[note.name[0]]
}

export function staffY(note: Note) {
  const bottomLineIndex = note.clef === 'treble' ? 4 * 7 + 2 : 2 * 7 + 4
  return 112 - (diatonicIndex(note) - bottomLineIndex) * 8
}

export function ledgerLineYs(note: Note) {
  const y = staffY(note)
  const lines: number[] = []
  if (y >= 128) {
    for (let lineY = 128; lineY <= y; lineY += 16) lines.push(lineY)
  }
  if (y <= 32) {
    for (let lineY = 32; lineY >= y; lineY -= 16) lines.push(lineY)
  }
  return lines
}
