import { ledgerLineYs, staffY } from '../lib/music'
import type { Note } from '../types'

interface StaffProps {
  note: Note
  revealLabel?: boolean
  compact?: boolean
}

export function Staff({ note, revealLabel = false, compact = false }: StaffProps) {
  const y = staffY(note)
  const ledgerLines = ledgerLineYs(note)
  const clef = note.clef === 'treble' ? '𝄞' : '𝄢'

  return (
    <div className={`staff-wrap ${compact ? 'compact' : ''}`}>
      <svg className="staff" viewBox="0 0 440 164" role="img" aria-label={`${note.clef === 'treble' ? '高音' : '低音'}谱表上的音符`}>
        {[48, 64, 80, 96, 112].map((lineY) => (
          <line key={lineY} x1="62" x2="398" y1={lineY} y2={lineY} className="staff-line" />
        ))}
        <text x="72" y={note.clef === 'treble' ? 111 : 103} className={`clef ${note.clef}`}>{clef}</text>
        {ledgerLines.map((lineY) => (
          <line key={lineY} x1="210" x2="270" y1={lineY} y2={lineY} className="ledger-line" />
        ))}
        <g className="staff-note">
          <ellipse cx="240" cy={y} rx="13" ry="8.5" transform={`rotate(-15 240 ${y})`} />
          <line x1="251.5" x2="251.5" y1={y - 1} y2={y - 49} />
        </g>
      </svg>
      {revealLabel && <div className="note-reveal">{note.name}{note.octave}</div>}
    </div>
  )
}
