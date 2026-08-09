const isEnabled = (value: string | boolean | undefined): boolean =>
  value === true || value === 'true' || value === '1'

/** 首发公开入口。路由继续保留，未启用能力不在用户导航中承诺。 */
export const releaseCapabilities = {
  billing: isEnabled(import.meta.env.VITE_ENABLE_BILLING_UI),
  community: isEnabled(import.meta.env.VITE_ENABLE_COMMUNITY_UI),
  enterprise: isEnabled(import.meta.env.VITE_ENABLE_ENTERPRISE_UI),
  candidateCharts: isEnabled(import.meta.env.VITE_ENABLE_CANDIDATE_CHARTS_UI),
  adminTools: isEnabled(import.meta.env.VITE_ENABLE_ADMIN_UI),
} as const
