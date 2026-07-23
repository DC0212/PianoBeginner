import { useEffect, useState } from 'react'
import { Icon } from './components/Icon'
import { usePracticeData } from './lib/storage'
import { HomePage } from './pages/HomePage'
import { MetronomePage } from './pages/MetronomePage'
import { ProgressPage } from './pages/ProgressPage'
import { SettingsPage } from './pages/SettingsPage'
import { TrainerPage } from './pages/TrainerPage'
import type { PageId } from './types'

const navigation: { id: PageId; label: string; icon: 'home' | 'tempo' | 'note' | 'chart' | 'settings' }[] = [
  { id: 'home', label: '今日练习', icon: 'home' },
  { id: 'metronome', label: '节拍器', icon: 'tempo' },
  { id: 'trainer', label: '五线谱认音', icon: 'note' },
  { id: 'progress', label: '练习进展', icon: 'chart' },
  { id: 'settings', label: '设置', icon: 'settings' },
]

export default function App() {
  const requestedPage = new URLSearchParams(window.location.search).get('page')
  const initialPage = navigation.some((item) => item.id === requestedPage) ? requestedPage as PageId : 'home'
  const [page, setPage] = useState<PageId>(initialPage)
  const [data, setData] = usePracticeData()

  useEffect(() => {
    document.querySelector('.app-content')?.scrollTo({ top: 0 })
  }, [page])

  return (
    <div className={data.settings.reduceMotion ? 'app reduce-motion' : 'app'}>
      <aside className="sidebar">
        <button className="brand" onClick={() => setPage('home')}>
          <span className="brand-mark"><i/><i/><i/><i/><i/></span>
          <span><strong>琴阶起步</strong><small>Piano Beginning</small></span>
        </button>
        <nav aria-label="主要导航">
          {navigation.slice(0, 4).map((item) => <button key={item.id} className={page === item.id ? 'active' : ''} onClick={() => setPage(item.id)}><Icon name={item.icon}/><span>{item.label}</span></button>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="daily-whisper"><Icon name="spark"/><div><strong>今天也只练一点点</strong><small>准确，比快速更重要。</small></div></div>
          <button className={page === 'settings' ? 'nav-settings active' : 'nav-settings'} onClick={() => setPage('settings')}><Icon name="settings"/><span>设置</span></button>
        </div>
      </aside>
      <div className="app-content">
        {page === 'home' && <HomePage data={data} onNavigate={setPage}/>} 
        {page === 'metronome' && <MetronomePage data={data} setData={setData}/>} 
        {page === 'trainer' && <TrainerPage data={data} setData={setData}/>} 
        {page === 'progress' && <ProgressPage data={data}/>} 
        {page === 'settings' && <SettingsPage data={data} setData={setData}/>} 
      </div>
    </div>
  )
}
