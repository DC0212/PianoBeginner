import { Icon } from '../components/Icon'
import { dateKey } from '../lib/storage'
import type { PageId, PracticeData } from '../types'

interface Props {
  data: PracticeData
  onNavigate: (page: PageId) => void
}

function currentStreak(dates: string[]) {
  const available = new Set(dates)
  let streak = 0
  const cursor = new Date()
  if (!available.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1)
  while (available.has(dateKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export function HomePage({ data, onNavigate }: Props) {
  const today = dateKey()
  const todayMetronome = data.metronomeSessions.filter((session) => session.completedAt.startsWith(today))
  const todayTrainer = data.trainerSessions.filter((session) => session.completedAt.startsWith(today))
  const metronomeSeconds = todayMetronome.reduce((sum, session) => sum + session.durationSeconds, 0)
  const noteQuestions = todayTrainer.reduce((sum, session) => sum + session.questions, 0)
  const totalAttempts = Object.values(data.notePerformance).reduce((sum, record) => sum + record.attempts, 0)
  const totalCorrect = Object.values(data.notePerformance).reduce((sum, record) => sum + record.correct, 0)
  const streak = currentStreak(data.streakDates)

  return (
    <main className="page home-page">
      <header className="home-heading">
        <div><span className="eyebrow">今日练习</span><h1>慢一点，也是在向前。</h1><p>每天十分钟，把节拍和音符慢慢变成本能。</p></div>
        <div className="date-chip">今天 · {new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date())}</div>
      </header>

      <section className="hero-practice">
        <div className="hero-copy">
          <span className="hero-kicker"><Icon name="spark"/>推荐练习</span>
          <h2>先用 60 BPM<br/>找回稳定的四拍</h2>
          <p>跟拍 3 分钟，然后完成 10 道中央区域认音。</p>
          <div className="hero-actions"><button className="hero-button" onClick={() => onNavigate('metronome')}><Icon name="play"/>开始节拍热身</button><button className="hero-secondary" onClick={() => onNavigate('trainer')}>直接认音</button></div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="orbit orbit-one"/><div className="orbit orbit-two"/>
          <div className="hero-metronome"><div className="metronome-arm"/><div className="metronome-scale"><i/><i/><i/><i/><i/></div><span>60</span><small>BPM</small></div>
          <div className="floating-note one">♪</div><div className="floating-note two">♩</div>
        </div>
      </section>

      <section className="dashboard-grid">
        <div className="panel daily-plan">
          <div className="section-title"><div><span className="eyebrow">循序渐进</span><h2>今日练习清单</h2></div><span className="completion-ring">{Number(metronomeSeconds >= 180) + Number(noteQuestions >= 10)}/2</span></div>
          <button className={`practice-row ${metronomeSeconds >= 180 ? 'done' : ''}`} onClick={() => onNavigate('metronome')}>
            <span className="task-icon tempo"><Icon name="tempo"/></span>
            <span><strong>稳定拍感</strong><small>60 BPM · 4/4 拍 · 3 分钟</small></span>
            <span className="task-status">{metronomeSeconds >= 180 ? '已完成 ✓' : `${Math.floor(metronomeSeconds / 60)}/3 分钟`}</span>
          </button>
          <button className={`practice-row ${noteQuestions >= 10 ? 'done' : ''}`} onClick={() => onNavigate('trainer')}>
            <span className="task-icon note"><Icon name="note"/></span>
            <span><strong>中央区域认音</strong><small>高音谱表 · 10 道</small></span>
            <span className="task-status">{noteQuestions >= 10 ? '已完成 ✓' : `${noteQuestions}/10 道`}</span>
          </button>
        </div>

        <div className="panel snapshot-card">
          <div className="section-title"><div><span className="eyebrow">练习快照</span><h2>正在积累</h2></div></div>
          <div className="snapshot-grid">
            <div><Icon name="clock"/><strong>{Math.round(data.metronomeSessions.reduce((sum, item) => sum + item.durationSeconds, 0) / 60)}</strong><span>节拍分钟</span></div>
            <div><Icon name="target"/><strong>{totalAttempts ? `${Math.round(totalCorrect / totalAttempts * 100)}%` : '—'}</strong><span>认音正确率</span></div>
            <div><Icon name="spark"/><strong>{streak}</strong><span>连续练习天</span></div>
          </div>
          <button className="text-link" onClick={() => onNavigate('progress')}>查看练习进展 <span>→</span></button>
        </div>
      </section>

      <section className="quick-tools">
        <button onClick={() => onNavigate('metronome')}><span className="quick-icon"><Icon name="tempo"/></span><div><strong>自由节拍器</strong><small>快速设置速度与拍号</small></div><span>→</span></button>
        <button onClick={() => onNavigate('trainer')}><span className="quick-icon amber"><Icon name="note"/></span><div><strong>认音练习</strong><small>谱表与琴键建立联系</small></div><span>→</span></button>
      </section>
    </main>
  )
}
