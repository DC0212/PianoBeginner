import type { Note } from '../types'

interface PianoKeyboardProps {
  onSelect: (midi: number) => void
  selectedMidi?: number | null
  correctMidi?: number | null
  showLabels?: boolean
  disabled?: boolean
}

const START_MIDI = 36
const END_MIDI = 84
const WHITE_PITCHES = new Set([0, 2, 4, 5, 7, 9, 11])
const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const whiteNotes = Array.from({ length: END_MIDI - START_MIDI + 1 }, (_, index) => START_MIDI + index)
  .filter((midi) => WHITE_PITCHES.has(midi % 12))
const blackNotes = Array.from({ length: END_MIDI - START_MIDI + 1 }, (_, index) => START_MIDI + index)
  .filter((midi) => !WHITE_PITCHES.has(midi % 12))
const WHITE_WIDTH = 28
const whiteX = new Map(whiteNotes.map((midi, index) => [midi, index * WHITE_WIDTH]))

function labelFor(midi: number) {
  return `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`
}

function classFor(midi: number, base: string, selectedMidi?: number | null, correctMidi?: number | null) {
  return [base, selectedMidi === midi ? 'selected' : '', correctMidi === midi ? 'correct' : ''].filter(Boolean).join(' ')
}

export function PianoKeyboard({ onSelect, selectedMidi, correctMidi, showLabels = false, disabled = false }: PianoKeyboardProps) {
  const width = whiteNotes.length * WHITE_WIDTH

  return (
    <div className="keyboard-scroll">
      <svg className="piano-keyboard" viewBox={`0 0 ${width} 174`} role="group" aria-label="虚拟钢琴键盘">
        {whiteNotes.map((midi) => (
          <g key={midi} className={disabled ? 'key-disabled' : ''} onClick={() => !disabled && onSelect(midi)} role="button" aria-label={labelFor(midi)}>
            <rect className={classFor(midi, 'white-key', selectedMidi, correctMidi)} x={whiteX.get(midi)} y="0" width={WHITE_WIDTH} height="166" rx="0" />
            {(showLabels || midi % 12 === 0) && <text className="key-label" x={(whiteX.get(midi) ?? 0) + WHITE_WIDTH / 2} y="151">{labelFor(midi)}</text>}
          </g>
        ))}
        {blackNotes.map((midi) => {
          const previousWhite = [...whiteNotes].reverse().find((white) => white < midi)
          if (previousWhite === undefined) return null
          const x = (whiteX.get(previousWhite) ?? 0) + WHITE_WIDTH - 9
          return (
            <g key={midi} className={disabled ? 'key-disabled' : ''} onClick={() => !disabled && onSelect(midi)} role="button" aria-label={labelFor(midi)}>
              <rect className={classFor(midi, 'black-key', selectedMidi, correctMidi)} x={x} y="0" width="18" height="101" rx="0 0 4 4" />
            </g>
          )
        })}
      </svg>
    </div>
  )
}
