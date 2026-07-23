import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { Icon } from '../components/Icon'
import { PianoKeyboard } from '../components/PianoKeyboard'
import { Staff } from '../components/Staff'
import { playPianoTone } from '../lib/audio'
import { chooseNextNote, diatonicIndex, getNoteLabel, getNotePool, noteKey } from '../lib/music'
import { addPracticeDate } from '../lib/storage'
import type { AnswerMode, ClefChoice, Note, PracticeData, TrainerLevel, TrainingMode } from '../types'

interface Props {
  data: PracticeData
  setData: Dispatch<SetStateAction<PracticeData>>
}

const noteNames = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const levelLabels: Record<TrainerLevel, string> = {
  central: '中央区域',
  'five-note': '五指音域',
  staff: '完整谱表',
}

interface SessionAccumulator {
  attempts: number
  correct: number
  totalResponseMs: number
}

export function TrainerPage({ data, setData }: Props) {
  const [clefChoice, setClefChoice] = useState<ClefChoice>('treble')
  const [level, setLevel] = useState<TrainerLevel>('central')
  const [answerMode, setAnswerMode] = useState<AnswerMode>('note-name')
  const [trainingMode, setTrainingMode] = useState<TrainingMode>('learn')
  const pool = useMemo(() => getNotePool(clefChoice, level), [clefChoice, level])
  const [currentNote, setCurrentNote] = useState<Note>(() => pool[0])
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null)
  const [selectedName, setSelectedName] = useState<string | null>(null)
  const [selectedMidi, setSelectedMidi] = useState<number | null>(null)
  const [hintLevel, setHintLevel] = useState(0)
  const [score, setScore] = useState({ correct: 0, total: 0 })
  const [challengeRemaining, setChallengeRemaining] = useState(60)
  const [challengeActive, setChallengeActive] = useState(false)
  const [challengeFinished, setChallengeFinished] = useState(false)
  const questionStartedAtRef = useRef(performance.now())
  const nextTimerRef = useRef<number | null>(null)
  const sessionRef = useRef<SessionAccumulator>({ attempts: 0, correct: 0, totalResponseMs: 0 })

  const nextQuestion = () => {
    const next = chooseNextNote(pool, data.notePerformance, currentNote.midi)
    setCurrentNote(next)
    setFeedback(null)
    setSelectedName(null)
    setSelectedMidi(null)
    setHintLevel(trainingMode === 'learn' ? 1 : 0)
    questionStartedAtRef.current = performance.now()
  }

  useEffect(() => {
    const next = chooseNextNote(pool, data.notePerformance)
    setCurrentNote(next)
    setFeedback(null)
    setSelectedName(null)
    setSelectedMidi(null)
    setHintLevel(trainingMode === 'learn' ? 1 : 0)
    questionStartedAtRef.current = performance.now()
  }, [pool, trainingMode])

  useEffect(() => {
    if (!challengeActive) return
    const timer = window.setInterval(() => {
      setChallengeRemaining((current) => {
        if (current <= 1) {
          window.clearInterval(timer)
          setChallengeActive(false)
          setChallengeFinished(true)
          return 0
        }
        return current - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [challengeActive])

  useEffect(() => () => {
    if (nextTimerRef.current !== null) window.clearTimeout(nextTimerRef.current)
  }, [])

  const recordAnswer = (correct: boolean) => {
    const responseMs = Math.max(100, Math.round(performance.now() - questionStartedAtRef.current))
    const key = noteKey(currentNote)
    const updatedSession = {
      attempts: sessionRef.current.attempts + 1,
      correct: sessionRef.current.correct + (correct ? 1 : 0),
      totalResponseMs: sessionRef.current.totalResponseMs + responseMs,
    }
    sessionRef.current = updatedSession

    setData((current) => {
      const previous = current.notePerformance[key] ?? { attempts: 0, correct: 0, totalResponseMs: 0 }
      const shouldSaveBlock = updatedSession.attempts >= 10
      const trainerSessions = shouldSaveBlock ? [...current.trainerSessions, {
        id: crypto.randomUUID(),
        completedAt: new Date().toISOString(),
        clefChoice,
        level,
        questions: updatedSession.attempts,
        correct: updatedSession.correct,
        averageResponseMs: Math.round(updatedSession.totalResponseMs / updatedSession.attempts),
      }].slice(-200) : current.trainerSessions
      if (shouldSaveBlock) sessionRef.current = { attempts: 0, correct: 0, totalResponseMs: 0 }
      return {
        ...current,
        notePerformance: {
          ...current.notePerformance,
          [key]: {
            attempts: previous.attempts + 1,
            correct: previous.correct + (correct ? 1 : 0),
            totalResponseMs: previous.totalResponseMs + responseMs,
          },
        },
        trainerSessions,
        streakDates: addPracticeDate(current.streakDates),
      }
    })
    setScore((current) => ({ correct: current.correct + (correct ? 1 : 0), total: current.total + 1 }))
  }

  const submitAnswer = (isCorrect: boolean) => {
    if (feedback || (trainingMode === 'challenge' && !challengeActive)) return
    setFeedback(isCorrect ? 'correct' : 'wrong')
    recordAnswer(isCorrect)
    if (isCorrect) void playPianoTone(currentNote.midi, data.settings.volume)
    nextTimerRef.current = window.setTimeout(nextQuestion, isCorrect ? 620 : 1250)
  }

  const answerName = (name: string) => {
    setSelectedName(name)
    submitAnswer(name === currentNote.name)
  }

  const answerKey = (midi: number) => {
    setSelectedMidi(midi)
    void playPianoTone(midi, data.settings.volume)
    submitAnswer(midi === currentNote.midi)
  }

  const startChallenge = () => {
    setScore({ correct: 0, total: 0 })
    setChallengeRemaining(60)
    setChallengeFinished(false)
    setChallengeActive(true)
    setFeedback(null)
    questionStartedAtRef.current = performance.now()
  }

  const centralDistance = diatonicIndex(currentNote) - 28
  const hintText = centralDistance === 0
    ? '它就是中央 C。'
    : `从中央 C 向${centralDistance > 0 ? '上' : '下'}数 ${Math.abs(centralDistance)} 个相邻音。`
  const disabled = feedback !== null || (trainingMode === 'challenge' && !challengeActive)
  const accuracy = score.total ? Math.round(score.correct / score.total * 100) : 0

  return (
    <main className="page trainer-page">
      <header className="page-header">
        <div><span className="eyebrow">读谱反应</span><h1>五线谱认音</h1><p>看到音符，先判断位置，再找到对应的琴键。</p></div>
        <div className="score-pill"><span>本轮正确率</span><strong>{score.total ? `${accuracy}%` : '—'}</strong><small>{score.correct} / {score.total}</small></div>
      </header>

      <section className="trainer-layout">
        <div className="panel question-card">
          <div className="question-toolbar">
            <span className="mode-badge">{trainingMode === 'learn' ? '学习模式' : trainingMode === 'practice' ? '练习模式' : `挑战 ${challengeRemaining}s`}</span>
            <span>{currentNote.clef === 'treble' ? '高音谱表' : '低音谱表'} · {levelLabels[level]}</span>
          </div>
          <div className={`staff-stage ${feedback ?? ''}`}>
            <Staff note={currentNote} revealLabel={hintLevel >= 3 || feedback === 'wrong'} />
            {trainingMode === 'challenge' && !challengeActive && (
              <div className="challenge-overlay">
                <Icon name={challengeFinished ? 'target' : 'clock'} />
                <h2>{challengeFinished ? '本轮挑战完成' : '准备好了吗？'}</h2>
                <p>{challengeFinished ? `答对 ${score.correct} 题，正确率 ${accuracy}%` : '你有 60 秒，正确优先于速度。'}</p>
                <button className="primary-button" onClick={startChallenge}>{challengeFinished ? '再挑战一次' : '开始挑战'}</button>
              </div>
            )}
          </div>

          {feedback && <div className={`answer-feedback ${feedback}`}><strong>{feedback === 'correct' ? '认对了！' : `正确答案是 ${getNoteLabel(currentNote.name, data.settings.noteNaming)}${answerMode === 'keyboard' ? currentNote.octave : ''}`}</strong><span>{feedback === 'correct' ? '保持这个判断顺序。' : '看清参照位置，稍后它会再次出现。'}</span></div>}

          {answerMode === 'note-name' ? (
            <div className="note-answer-grid">
              {noteNames.map((name) => {
                const isSelected = selectedName === name
                const isCorrect = feedback !== null && currentNote.name === name
                return <button key={name} disabled={disabled} className={`${isSelected ? 'selected' : ''} ${isCorrect ? 'correct' : ''}`} onClick={() => answerName(name)}><strong>{getNoteLabel(name, data.settings.noteNaming)}</strong><span>{data.settings.noteNaming === 'letter' ? getNoteLabel(name, 'solfege') : name}</span></button>
              })}
            </div>
          ) : (
            <PianoKeyboard onSelect={answerKey} selectedMidi={selectedMidi} correctMidi={feedback === 'wrong' ? currentNote.midi : null} showLabels={hintLevel >= 3} disabled={disabled} />
          )}

          <div className="hint-row">
            <button className="text-button" disabled={hintLevel >= 3 || trainingMode === 'challenge'} onClick={() => setHintLevel((value) => Math.min(3, value + 1))}><Icon name="spark" />{hintLevel === 0 ? '给我一点提示' : hintLevel < 3 ? '再提示一点' : '已显示答案提示'}</button>
            <div className="hint-copy">{hintLevel >= 1 && <span>{currentNote.clef === 'treble' ? '这是高音谱表。' : '这是低音谱表。'}</span>}{hintLevel >= 2 && <span>{hintText}</span>}</div>
          </div>
        </div>

        <aside className="trainer-settings">
          <section className="panel setting-card">
            <h2>训练设置</h2>
            <label className="field-label">训练模式</label>
            <div className="segmented">
              <button className={trainingMode === 'learn' ? 'active' : ''} onClick={() => setTrainingMode('learn')}>学习</button>
              <button className={trainingMode === 'practice' ? 'active' : ''} onClick={() => setTrainingMode('practice')}>练习</button>
              <button className={trainingMode === 'challenge' ? 'active' : ''} onClick={() => setTrainingMode('challenge')}>挑战</button>
            </div>
            <label className="field-label">谱表</label>
            <div className="segmented">
              <button className={clefChoice === 'treble' ? 'active' : ''} onClick={() => setClefChoice('treble')}>高音</button>
              <button className={clefChoice === 'bass' ? 'active' : ''} onClick={() => setClefChoice('bass')}>低音</button>
              <button className={clefChoice === 'mixed' ? 'active' : ''} onClick={() => setClefChoice('mixed')}>混合</button>
            </div>
            <label className="field-label">练习范围</label>
            <div className="level-list">
              {(Object.keys(levelLabels) as TrainerLevel[]).map((item, index) => <button key={item} className={level === item ? 'active' : ''} onClick={() => setLevel(item)}><span>{index + 1}</span><div><strong>{levelLabels[item]}</strong><small>{item === 'central' ? '从中央 C 附近开始' : item === 'five-note' ? '扩展到常用五指位置' : '谱表内所有自然音'}</small></div></button>)}
            </div>
          </section>

          <section className="panel setting-card">
            <h2>作答方式</h2>
            <div className="answer-mode-cards">
              <button className={answerMode === 'note-name' ? 'active' : ''} onClick={() => setAnswerMode('note-name')}><Icon name="book"/><span><strong>选择音名</strong><small>先熟悉 C、D、E</small></span></button>
              <button className={answerMode === 'keyboard' ? 'active' : ''} onClick={() => setAnswerMode('keyboard')}><Icon name="note"/><span><strong>寻找琴键</strong><small>训练音符到键位</small></span></button>
            </div>
          </section>

          <section className="trainer-tip">
            <Icon name="spark" />
            <div><strong>今天的小建议</strong><p>不要逐条数线。先认出中央 C 等参照音，再判断相邻距离。</p></div>
          </section>
        </aside>
      </section>
    </main>
  )
}
