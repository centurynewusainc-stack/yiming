import type { MemoryEvent } from './memoryTimeline'

export const buildStageReview = (events: MemoryEvent[], now = Date.now()) => {
  const recent = events.filter((event) => now - event.createdAt <= 30 * 24 * 60 * 60 * 1000)
  const categories = [...new Set(recent.map((event) => event.category))]
  return { eventCount: recent.length, categories, summary: recent.length ? `近30天记录了 ${recent.length} 次咨询，涉及 ${categories.length} 类议题。` : '近30天还没有咨询记录。' }
}

export const MANUAL_REVIEW_REMINDER_KEY = 'yiming-manual-review-reminder'
export const scheduleManualReview = (days = 7): number => {
  const remindAt = Date.now() + days * 24 * 60 * 60 * 1000
  localStorage.setItem(MANUAL_REVIEW_REMINDER_KEY, String(remindAt))
  return remindAt
}
export const readManualReviewReminder = (): number | null => {
  const value = Number(localStorage.getItem(MANUAL_REVIEW_REMINDER_KEY))
  return Number.isFinite(value) && value > 0 ? value : null
}
