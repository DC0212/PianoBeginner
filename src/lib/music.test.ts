import { describe, expect, it } from 'vitest'
import { chooseNextNote, getNoteLabel, getNotePool, ledgerLineYs, midiToNote, staffY } from './music'

describe('music note model', () => {
  it('converts MIDI values to natural note names and octaves', () => {
    expect(midiToNote(60, 'treble')).toMatchObject({ name: 'C', octave: 4, clef: 'treble' })
    expect(midiToNote(57, 'bass')).toMatchObject({ name: 'A', octave: 3, clef: 'bass' })
  })

  it('supports letter names and fixed-do labels', () => {
    expect(getNoteLabel('C', 'letter')).toBe('C')
    expect(getNoteLabel('C', 'solfege')).toBe('Do')
    expect(getNoteLabel('B', 'solfege')).toBe('Si')
  })

  it('places standard staff notes on the correct lines', () => {
    expect(staffY(midiToNote(64, 'treble'))).toBe(112) // treble E4, bottom line
    expect(staffY(midiToNote(77, 'treble'))).toBe(48) // treble F5, top line
    expect(staffY(midiToNote(43, 'bass'))).toBe(112) // bass G2, bottom line
    expect(staffY(midiToNote(57, 'bass'))).toBe(48) // bass A3, top line
  })

  it('adds ledger lines for middle C in both clefs', () => {
    expect(ledgerLineYs(midiToNote(60, 'treble'))).toEqual([128])
    expect(ledgerLineYs(midiToNote(60, 'bass'))).toEqual([32])
  })
})

describe('training pools', () => {
  it('keeps beginner pools natural and within the requested clef', () => {
    const pool = getNotePool('treble', 'central')
    expect(pool.map((note) => `${note.name}${note.octave}`)).toEqual(['C4', 'D4', 'E4', 'F4', 'G4'])
    expect(pool.every((note) => note.clef === 'treble')).toBe(true)
  })

  it('combines both clefs in mixed mode', () => {
    const pool = getNotePool('mixed', 'staff')
    expect(pool.some((note) => note.clef === 'treble')).toBe(true)
    expect(pool.some((note) => note.clef === 'bass')).toBe(true)
  })

  it('does not immediately repeat a note when alternatives exist', () => {
    const pool = getNotePool('treble', 'central')
    const next = chooseNextNote(pool, {}, pool[0].midi, () => 0)
    expect(next.midi).not.toBe(pool[0].midi)
  })
})
