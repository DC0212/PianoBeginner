import type { Dispatch, SetStateAction } from 'react'
import { Icon } from '../components/Icon'
import type { PracticeData } from '../types'

interface Props {
  data: PracticeData
  setData: Dispatch<SetStateAction<PracticeData>>
}

export function SettingsPage({ data, setData }: Props) {
  const updateSetting = <K extends keyof PracticeData['settings']>(key: K, value: PracticeData['settings'][K]) => {
    setData((current) => ({ ...current, settings: { ...current.settings, [key]: value } }))
  }

  return (
    <main className="page settings-page">
      <header className="page-header"><div><span className="eyebrow">按你的习惯</span><h1>设置</h1><p>所有设置和练习数据都只保存在这台电脑上。</p></div></header>
      <section className="settings-stack">
        <div className="panel settings-section">
          <div className="settings-section-heading"><span><Icon name="tempo"/></span><div><h2>声音与节拍</h2><p>调整节拍器和认音示范音量。</p></div></div>
          <div className="settings-row"><div><strong>主音量</strong><small>修改后会在下一次发声时生效</small></div><div className="volume-control"><input type="range" min="0" max="1" step="0.01" value={data.settings.volume} onChange={(event) => updateSetting('volume', Number(event.target.value))}/><span>{Math.round(data.settings.volume * 100)}%</span></div></div>
          <div className="settings-row"><div><strong>开始前预备一小节</strong><small>帮助你在第一拍进入稳定状态</small></div><button className={`switch ${data.settings.countIn ? 'on' : ''}`} onClick={() => updateSetting('countIn', !data.settings.countIn)} aria-pressed={data.settings.countIn}><i/></button></div>
        </div>
        <div className="panel settings-section">
          <div className="settings-section-heading"><span className="amber"><Icon name="note"/></span><div><h2>认音偏好</h2><p>选择你正在使用的音名体系。</p></div></div>
          <div className="settings-row"><div><strong>音名显示</strong><small>答题按钮会同时保留另一种名称作为辅助</small></div><div className="segmented compact"><button className={data.settings.noteNaming === 'letter' ? 'active' : ''} onClick={() => updateSetting('noteNaming', 'letter')}>C D E</button><button className={data.settings.noteNaming === 'solfege' ? 'active' : ''} onClick={() => updateSetting('noteNaming', 'solfege')}>Do Re Mi</button></div></div>
        </div>
        <div className="panel settings-section">
          <div className="settings-section-heading"><span className="green"><Icon name="sun"/></span><div><h2>使用体验</h2><p>让练习界面更舒适。</p></div></div>
          <div className="settings-row"><div><strong>减少动态效果</strong><small>关闭节拍跳动等装饰动画</small></div><button className={`switch ${data.settings.reduceMotion ? 'on' : ''}`} onClick={() => updateSetting('reduceMotion', !data.settings.reduceMotion)} aria-pressed={data.settings.reduceMotion}><i/></button></div>
        </div>
        <div className="local-data-note"><Icon name="settings"/><div><strong>离线且私密</strong><p>琴阶起步不需要账号，也不会把练习记录上传到网络。</p></div></div>
      </section>
    </main>
  )
}
