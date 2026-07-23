import { useEffect, useState } from 'react'
import type { PracticeData } from '../types'

const STORAGE_KEY = 'piano-beginner-practice-data-v1'

export const defaultPracticeData: PracticeData = {
  settings: {
    volume: 0.72,
    countIn: true,
    noteNaming: 'letter',
    reduceMotion: false,
  },
  metronomeSessions: [],
  trainerSessions: [],
  notePerformance: {},
  streakDates: [],
}

const mergeData = (stored: Partial<PracticeData>): PracticeData => ({
  ...defaultPracticeData,
  ...stored,
  settings: { ...defaultPracticeData.settings, ...(stored.settings ?? {}) },
  metronomeSessions: stored.metronomeSessions ?? [],
  trainerSessions: stored.trainerSessions ?? [],
  notePerformance: stored.notePerformance ?? {},
  streakDates: stored.streakDates ?? [],
})

export function usePracticeData() {
  const [data, setData] = useState<PracticeData>(() => {
    try {
      const value = localStorage.getItem(STORAGE_KEY)
      return value ? mergeData(JSON.parse(value) as Partial<PracticeData>) : defaultPracticeData
    } catch {
      return defaultPracticeData
    }
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }, [data])

  return [data, setData] as const
}

export function dateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addPracticeDate(dates: string[], date = dateKey()) {
  return dates.includes(date) ? dates : [...dates, date].slice(-365)
}
