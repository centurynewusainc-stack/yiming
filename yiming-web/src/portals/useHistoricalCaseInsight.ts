import { useEffect, useState } from 'react'
import {
  fetchEinsteinCaseInsight,
  fetchEinsteinCaseInsights,
  type EinsteinCaseTopic,
  type HistoricalCaseInsight,
} from '../core/historicalCase'

export const useHistoricalCaseInsight = (topic: EinsteinCaseTopic) => {
  const [insight, setInsight] = useState<HistoricalCaseInsight | null>(null)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    let active = true
    setInsight(null)
    setUnavailable(false)
    fetchEinsteinCaseInsight(topic)
      .then((result) => { if (active) setInsight(result) })
      .catch(() => { if (active) setUnavailable(true) })
    return () => { active = false }
  }, [topic])

  return { insight, unavailable }
}

export const useHistoricalCaseInsights = () => {
  const [insights, setInsights] = useState<HistoricalCaseInsight[]>([])
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    let active = true
    fetchEinsteinCaseInsights()
      .then((result) => { if (active) setInsights(result) })
      .catch(() => { if (active) setUnavailable(true) })
    return () => { active = false }
  }, [])

  return { insights, unavailable }
}
