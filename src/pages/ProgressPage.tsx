import { Icon } from '../components/Icon'
import { dateKey } from '../lib/storage'
import type { PracticeData } from '../types'

function lastSevenDays() {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - index))
    return { key: dateKey(date), label: new Intl.DateTimeFormat('zh-CN', { weekday: 'short' }).format(date) }
  })
}

export function ProgressPage({ data }: { data: PracticeData }) {
  const days = lastSevenDays().map((day) => {
    const metronomeMinutes = data.metronomeSessions.filter((item) => item.completedAt.startsWith(day.key)).reduce((sum, item) => sum + item.durationSeconds / 60, 0)
    const trainerMinutes = data.trainerSessions.filter((item) => item.completedAt.startsWith(day.key)).reduce((sum, item) => sum + item.questions * 0.1, 0)
    return { ...day, minutes: Math.round(metronomeMinutes + trainerMinutes) }
  })
  const maxMinutes = Math.max(10, ...days.map((day) => day.minutes))
  const performance = Object.entries(data.notePerformance)
  const attempts = performance.reduce((sum, [, item]) => sum + item.attempts, 0)
  const correct = performance.reduce((sum, [, item]) => sum + item.correct, 0)
  const averageResponse = attempts ? Math.round(performance.reduce((sum, [, item]) => sum + item.totalResponseMs, 0) / attempts / 100) / 10 : 0
  const weakNotes = performance
    .filter(([, item]) => item.attempts >= 2)
    .map(([key, item]) => ({ key, accuracy: Math.round(item.correct / item.attempts * 100), attempts: item.attempts }))
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 5)
  const recent = [
    ...data.metronomeSessions.map((item) => ({ type: '节拍器', at: item.completedAt, detail: `${item.bpm} BPM · ${Math.round(item.durationSeconds / 60)} 分钟` })),
    ...data.trainerSessions.map((item) => ({ type: '认音训练', at: item.completedAt, detail: `${item.questions} 道 · ${Math.round(item.correct / item.questions * 100)}%` })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6)

  return (
    <main className="page progress-page">
      <header className="page-header"><div><span className="eyebrow">看见积累</span><h1>练习进展</h1><p>关注稳定的小进步，不用和别人比较。</p></div></header>
      <section className="metric-cards">
        <div className="panel metric"><span className="metric-icon"><Icon name="clock"/></span><div><small>累计节拍练习</small><strong>{Math.round(data.metronomeSessions.reduce((sum, item) => sum + item.durationSeconds, 0) / 60)}<em> 分钟</em></strong></div></div>
        <div className="panel metric"><span className="metric-icon amber"><Icon name="note"/></span><div><small>累计认音</small><strong>{attempts}<em> 道</em></strong></div></div>
        <div className="panel metric"><span className="metric-icon green"><Icon name="target"/></span><div><small>整体正确率</small><strong>{attempts ? Math.round(correct / attempts * 100) : 0}<em>%</em></strong></div></div>
        <div className="panel metric"><span className="metric-icon purple"><Icon name="spark"/></span><div><small>平均反应</small><strong>{averageResponse || '—'}<em>{averageResponse ? ' 秒' : ''}</em></strong></div></div>
      </section>

      <section className="progress-grid">
        <div className="panel week-chart">
          <div className="section-title"><div><span className="eyebrow">最近七天</span><h2>练习时间</h2></div><span className="chart-legend"><i/>分钟</span></div>
          <div className="bar-chart">
            {days.map((day) => <div className="bar-column" key={day.key}><span>{day.minutes || ''}</span><div className="bar-track"><i style={{ height: `${Math.max(day.minutes ? 8 : 0, day.minutes / maxMinutes * 100)}%` }}/></div><small>{day.label}</small></div>)}
          </div>
        </div>
        <div className="panel weak-notes">
          <div className="section-title"><div><span className="eyebrow">针对复习</span><h2>需要多看一眼</h2></div></div>
          {weakNotes.length ? weakNotes.map((item) => {
            const [clef, midiText] = item.key.split('-')
            const midi = Number(midiText)
            const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
            return <div className="weak-note-row" key={item.key}><span className="note-token">{names[midi % 12]}{Math.floor(midi / 12) - 1}</span><div><strong>{clef === 'treble' ? '高音谱表' : '低音谱表'}</strong><small>已练习 {item.attempts} 次</small></div><span className="accuracy">{item.accuracy}%</span></div>
          }) : <div className="empty-state"><Icon name="note"/><p>完成一些认音练习后，这里会整理你的薄弱音符。</p></div>}
        </div>
      </section>

      <section className="panel recent-practice">
        <div className="section-title"><div><span className="eyebrow">练习足迹</span><h2>最近记录</h2></div></div>
        {recent.length ? <div className="recent-list">{recent.map((item, index) => <div key={`${item.at}-${index}`}><span className={`activity-icon ${item.type === '认音训练' ? 'amber' : ''}`}><Icon name={item.type === '认音训练' ? 'note' : 'tempo'}/></span><div><strong>{item.type}</strong><small>{new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(item.at))}</small></div><span>{item.detail}</span></div>)}</div> : <div className="empty-state horizontal"><Icon name="chart"/><p>你的第一条练习记录会出现在这里。</p></div>}
      </section>
    </main>
  )
}
