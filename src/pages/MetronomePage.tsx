import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { Icon } from '../components/Icon'
import { MetronomeEngine, type BeatEvent } from '../lib/metronome-engine'
import { addPracticeDate } from '../lib/storage'
import type { PracticeData, Subdivision, TimeSignature } from '../types'

interface Props {
  data: PracticeData
  setData: Dispatch<SetStateAction<PracticeData>>
}

type PracticeMode = 'free' | 'timer' | 'accelerate'

const signatures: TimeSignature[] = ['2/4', '3/4', '4/4', '6/8']
const subdivisionLabels: { value: Subdivision; label: string; hint: string }[] = [
  { value: 1, label: '♩', hint: '每拍一次' },
  { value: 2, label: '♫', hint: '八分音符' },
  { value: 3, label: '3', hint: '三连音' },
  { value: 4, label: '♬', hint: '十六分音符' },
]

function clampBpm(value: number) {
  return Math.min(240, Math.max(30, Math.round(value)))
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

export function MetronomePage({ data, setData }: Props) {
  const [bpm, setBpm] = useState(60)
  const [timeSignature, setTimeSignature] = useState<TimeSignature>('4/4')
  const [subdivision, setSubdivision] = useState<Subdivision>(1)
  const [isPlaying, setIsPlaying] = useState(false)
  const [activeBeat, setActiveBeat] = useState(-1)
  const [activeSubdivision, setActiveSubdivision] = useState(-1)
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('free')
  const [durationMinutes, setDurationMinutes] = useState(3)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [targetBpm, setTargetBpm] = useState(80)
  const [stepBpm, setStepBpm] = useState(2)
  const [barsPerStep, setBarsPerStep] = useState(4)
  const [tapOffsets, setTapOffsets] = useState<number[]>([])
  const [lastOffset, setLastOffset] = useState<number | null>(null)
  const [countInBeat, setCountInBeat] = useState(0)
  const [miniMode, setMiniMode] = useState(false)

  const startedAtRef = useRef(0)
  const tapTimesRef = useRef<number[]>([])
  const barCounterRef = useRef(0)
  const countInRemainingRef = useRef(0)
  const firstBarRef = useRef(true)
  const stateRef = useRef({ practiceMode, targetBpm, stepBpm, barsPerStep, bpm })
  stateRef.current = { practiceMode, targetBpm, stepBpm, barsPerStep, bpm }

  const beatHandlerRef = useRef<(event: BeatEvent) => void>(() => undefined)
  const engineRef = useRef<MetronomeEngine | null>(null)
  if (!engineRef.current) {
    engineRef.current = new MetronomeEngine(
      { bpm, timeSignature, subdivision, volume: data.settings.volume },
      (event) => beatHandlerRef.current(event),
    )
  }

  beatHandlerRef.current = (event) => {
    setActiveBeat(event.beatIndex)
    setActiveSubdivision(event.subdivisionIndex)
    if (event.subdivisionIndex !== 0) return

    if (countInRemainingRef.current > 0) {
      countInRemainingRef.current -= 1
      setCountInBeat(countInRemainingRef.current)
      return
    }

    if (event.beatIndex === 0) {
      if (firstBarRef.current) {
        firstBarRef.current = false
        return
      }
      if (stateRef.current.practiceMode === 'accelerate') {
        barCounterRef.current += 1
        if (barCounterRef.current >= stateRef.current.barsPerStep) {
          barCounterRef.current = 0
          setBpm((current) => Math.min(stateRef.current.targetBpm, current + stateRef.current.stepBpm))
        }
      }
    }
  }

  useEffect(() => {
    engineRef.current?.updateConfig({ bpm, timeSignature, subdivision, volume: data.settings.volume })
  }, [bpm, timeSignature, subdivision, data.settings.volume])

  const finishSession = () => {
    if (!isPlaying) return
    engineRef.current?.stop()
    const durationSeconds = Math.max(0, Math.round((Date.now() - startedAtRef.current) / 1000))
    setIsPlaying(false)
    setActiveBeat(-1)
    setActiveSubdivision(-1)
    setCountInBeat(0)
    countInRemainingRef.current = 0
    if (durationSeconds < 5) return

    const averageAbsoluteOffsetMs = tapOffsets.length
      ? Math.round(tapOffsets.reduce((sum, offset) => sum + Math.abs(offset), 0) / tapOffsets.length)
      : null
    setData((current) => ({
      ...current,
      metronomeSessions: [...current.metronomeSessions, {
        id: crypto.randomUUID(),
        completedAt: new Date().toISOString(),
        bpm,
        timeSignature,
        durationSeconds,
        taps: tapOffsets.length,
        averageAbsoluteOffsetMs,
      }].slice(-200),
      streakDates: addPracticeDate(current.streakDates),
    }))
  }

  const startSession = async () => {
    setTapOffsets([])
    setLastOffset(null)
    setElapsedSeconds(0)
    startedAtRef.current = Date.now()
    barCounterRef.current = 0
    firstBarRef.current = true
    const beats = Number(timeSignature.split('/')[0])
    countInRemainingRef.current = data.settings.countIn ? beats : 0
    setCountInBeat(countInRemainingRef.current)
    await engineRef.current?.start()
    setIsPlaying(true)
  }

  const recordTap = () => {
    const offset = engineRef.current?.getTapOffsetMs()
    if (offset === null || offset === undefined || !Number.isFinite(offset)) return
    const rounded = Math.round(offset)
    setLastOffset(rounded)
    setTapOffsets((current) => [...current, rounded].slice(-64))
  }

  const handleTapButton = () => {
    if (isPlaying) {
      recordTap()
      return
    }
    const now = performance.now()
    const recent = tapTimesRef.current.filter((time) => now - time < 2200)
    recent.push(now)
    tapTimesRef.current = recent.slice(-7)
    if (tapTimesRef.current.length >= 2) {
      const intervals = tapTimesRef.current.slice(1).map((time, index) => time - tapTimesRef.current[index])
      const average = intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length
      setBpm(clampBpm(60000 / average))
    }
  }

  useEffect(() => {
    if (!isPlaying) return
    const interval = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAtRef.current) / 1000)
      setElapsedSeconds(elapsed)
      if (practiceMode === 'timer' && elapsed >= durationMinutes * 60) finishSession()
      if (practiceMode === 'accelerate' && bpm >= targetBpm && barCounterRef.current === 0 && !firstBarRef.current) {
        // 到达目标后继续保持目标速度，交给用户决定何时结束。
      }
    }, 250)
    return () => window.clearInterval(interval)
  }, [isPlaying, practiceMode, durationMinutes, bpm, targetBpm])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(target.tagName)) return
      if (event.code === 'Space') {
        event.preventDefault()
        if (isPlaying) recordTap()
        else void startSession()
      }
      if (event.code === 'Escape' && isPlaying) finishSession()
      if (!isPlaying && event.code === 'ArrowUp') setBpm((current) => clampBpm(current + 1))
      if (!isPlaying && event.code === 'ArrowDown') setBpm((current) => clampBpm(current - 1))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  useEffect(() => () => {
    engineRef.current?.stop()
    document.documentElement.removeAttribute('data-mini')
    window.desktop?.setMiniMode(false)
  }, [])

  const toggleMiniMode = () => {
    const next = !miniMode
    setMiniMode(next)
    if (next) document.documentElement.setAttribute('data-mini', 'true')
    else document.documentElement.removeAttribute('data-mini')
    window.desktop?.setMiniMode(next)
  }

  const beats = Number(timeSignature.split('/')[0])
  const averageOffset = tapOffsets.length
    ? Math.round(tapOffsets.reduce((sum, value) => sum + Math.abs(value), 0) / tapOffsets.length)
    : null
  const timerDisplay = practiceMode === 'timer'
    ? Math.max(0, durationMinutes * 60 - elapsedSeconds)
    : elapsedSeconds

  return (
    <main className={`page metronome-page ${miniMode ? 'mini-mode' : ''}`}>
      <header className="page-header">
        <div><span className="eyebrow">稳定拍感</span><h1>节拍器</h1><p>先跟稳每一拍，再慢慢增加速度。</p></div>
        <div className="header-actions"><button className="mini-toggle" onClick={toggleMiniMode}><Icon name="tempo"/>{miniMode ? '返回完整窗口' : '迷你窗口'}</button><div className="shortcut-hint"><kbd>Space</kbd><span>{isPlaying ? '跟拍' : '开始'}</span></div></div>
      </header>

      <section className="metronome-layout">
        <div className={`tempo-card panel ${isPlaying ? 'playing' : ''}`}>
          {countInBeat > 0 && <div className="count-in-banner">预备 · {countInBeat}</div>}
          <div className="tempo-caption">每分钟拍数</div>
          <div className="tempo-control">
            <button className="round-step" onClick={() => setBpm((value) => clampBpm(value - 1))} disabled={isPlaying} aria-label="速度减一">−</button>
            <label className="bpm-value">
              <input value={bpm} onChange={(event) => setBpm(clampBpm(Number(event.target.value) || 30))} disabled={isPlaying} aria-label="BPM" />
              <span>BPM</span>
            </label>
            <button className="round-step" onClick={() => setBpm((value) => clampBpm(value + 1))} disabled={isPlaying} aria-label="速度加一">＋</button>
          </div>
          <input className="tempo-slider" type="range" min="30" max="200" value={bpm} disabled={isPlaying} onChange={(event) => setBpm(Number(event.target.value))} />
          <div className="tempo-presets">
            {[50, 60, 72, 80, 100, 120].map((value) => <button key={value} className={bpm === value ? 'active' : ''} disabled={isPlaying} onClick={() => setBpm(value)}>{value}</button>)}
          </div>

          <div className="beat-visual" aria-label={`当前第 ${activeBeat + 1} 拍`}>
            {Array.from({ length: beats }, (_, index) => (
              <div key={index} className={`beat-dot ${index === 0 ? 'accent' : ''} ${activeBeat === index && activeSubdivision === 0 ? 'active' : ''}`}><span>{index + 1}</span></div>
            ))}
          </div>

          <button className={`primary-play ${isPlaying ? 'stop' : ''}`} onClick={() => isPlaying ? finishSession() : void startSession()}>
            <Icon name={isPlaying ? 'pause' : 'play'} />
            {isPlaying ? '结束练习' : '开始练习'}
          </button>
          <button className="tap-button" onClick={handleTapButton}>{isPlaying ? '点击跟拍' : '连续点击测速度'}</button>
        </div>

        <aside className="metronome-settings">
          <section className="panel setting-card">
            <h2>节拍设置</h2>
            <label className="field-label">拍号</label>
            <div className="segmented four">
              {signatures.map((signature) => <button key={signature} className={timeSignature === signature ? 'active' : ''} disabled={isPlaying} onClick={() => setTimeSignature(signature)}>{signature}</button>)}
            </div>
            <label className="field-label">细分</label>
            <div className="subdivision-grid">
              {subdivisionLabels.map((item) => <button key={item.value} className={subdivision === item.value ? 'active' : ''} disabled={isPlaying} onClick={() => setSubdivision(item.value)}><strong>{item.label}</strong><span>{item.hint}</span></button>)}
            </div>
          </section>

          <section className="panel setting-card practice-card">
            <h2>练习方式</h2>
            <div className="segmented">
              <button className={practiceMode === 'free' ? 'active' : ''} disabled={isPlaying} onClick={() => setPracticeMode('free')}>自由</button>
              <button className={practiceMode === 'timer' ? 'active' : ''} disabled={isPlaying} onClick={() => setPracticeMode('timer')}>定时</button>
              <button className={practiceMode === 'accelerate' ? 'active' : ''} disabled={isPlaying} onClick={() => setPracticeMode('accelerate')}>加速</button>
            </div>
            {practiceMode === 'timer' && <div className="inline-fields"><label>练习时长<select value={durationMinutes} disabled={isPlaying} onChange={(event) => setDurationMinutes(Number(event.target.value))}><option value="1">1 分钟</option><option value="3">3 分钟</option><option value="5">5 分钟</option><option value="10">10 分钟</option></select></label></div>}
            {practiceMode === 'accelerate' && <div className="inline-fields triple"><label>目标<input type="number" min={bpm} max="240" value={targetBpm} disabled={isPlaying} onChange={(event) => setTargetBpm(clampBpm(Number(event.target.value)))} /></label><label>每次增加<select value={stepBpm} disabled={isPlaying} onChange={(event) => setStepBpm(Number(event.target.value))}><option value="1">1 BPM</option><option value="2">2 BPM</option><option value="5">5 BPM</option></select></label><label>间隔<select value={barsPerStep} disabled={isPlaying} onChange={(event) => setBarsPerStep(Number(event.target.value))}><option value="2">2 小节</option><option value="4">4 小节</option><option value="8">8 小节</option></select></label></div>}
            <div className="session-readout"><Icon name="clock"/><div><span>{practiceMode === 'timer' ? '剩余时间' : '本次练习'}</span><strong>{formatDuration(timerDisplay)}</strong></div></div>
          </section>

          <section className="panel timing-feedback">
            <div><span className="eyebrow">跟拍反馈</span><h2>{lastOffset === null ? '等待第一次跟拍' : lastOffset > 0 ? `慢了 ${lastOffset} ms` : lastOffset < 0 ? `快了 ${Math.abs(lastOffset)} ms` : '正好踩在拍上'}</h2><p>{averageOffset === null ? '播放后按空格键，观察自己是偏早还是偏晚。' : `最近 ${tapOffsets.length} 次平均偏差 ${averageOffset} ms`}</p></div>
            <div className={`stability-badge ${averageOffset !== null && averageOffset < 45 ? 'good' : ''}`}>{averageOffset === null ? '—' : averageOffset < 35 ? '优秀' : averageOffset < 70 ? '稳定' : '继续练习'}</div>
          </section>
        </aside>
      </section>
    </main>
  )
}
