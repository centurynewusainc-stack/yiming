const isEnabled = (value: string | undefined) =>
  value?.trim().toLowerCase() === 'true'

export const PUBLIC_PREVIEW_ROUTES = Object.freeze([
  '/',
  '/destiny',
  '/forecast',
  '/advisor/career',
  '/advisor/relationship',
  '/advisor/conversations',
] as const)

export const publicPreview = Object.freeze({
  enabled: isEnabled(import.meta.env.VITE_PUBLIC_PREVIEW),
  caseId: 'albert-einstein-v1' as const,
  publicRoutes: PUBLIC_PREVIEW_ROUTES,
  repositoryUrl: 'https://github.com/centurynewusainc-stack/yiming',
  issueUrl: 'https://github.com/centurynewusainc-stack/yiming/issues/new/choose',
})

export const isPublicPreviewRoute = (pathname: string) => {
  const path = pathname.split(/[?#]/, 1)[0] || '/'
  return publicPreview.publicRoutes.some((route) => route === path)
}
