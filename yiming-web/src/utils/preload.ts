const loaders = {
  liuyao: () => import('../games/liuyao/LiuYaoPage'),
  qimen: () => import('../games/qimen/QiMenPage'),
  bazi: () => import('../games/bazi/BaZiPage'),
  lifekline: () => import('../games/lifekline/LifeKlinePage'),
  palmistry: () => import('../games/palmistry/PalmistryPage'),
  zhougong: () => import('../games/zhougong/ZhouGongPage'),
} as const

export type PreloadComponentKey = keyof typeof loaders
const pending = new Map<PreloadComponentKey, Promise<unknown>>()

export const preloadComponent = (key: PreloadComponentKey) => {
  if (!pending.has(key)) pending.set(key, loaders[key]())
  return pending.get(key)
}

export const preloadComponents = (keys: PreloadComponentKey[]) => Promise.all(keys.map(preloadComponent))
export const preloadAllGames = () => preloadComponents(['liuyao', 'qimen', 'bazi', 'palmistry', 'zhougong'])

export const preloadComponentOnIdle = (key: PreloadComponentKey) => {
  const preload = () => { void preloadComponent(key) }
  if (typeof requestIdleCallback === 'function') return requestIdleCallback(preload)
  return window.setTimeout(preload, 1)
}

export const preloadOnHover = (element: HTMLElement, key: PreloadComponentKey) => {
  const preload = () => { void preloadComponent(key) }
  element.addEventListener('mouseenter', preload, { once: true })
  return () => element.removeEventListener('mouseenter', preload)
}
