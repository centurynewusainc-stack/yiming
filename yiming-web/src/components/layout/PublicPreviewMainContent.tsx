import { Suspense } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import HomePage from '../../pages/HomePage'
import PublicPreviewUnavailablePage from '../../pages/PublicPreviewUnavailablePage'
import AdvisorConversationHubPage from '../../portals/AdvisorConversationHubPage'
import AnnualForecastPage from '../../portals/AnnualForecastPage'
import CareerAdvisorPage from '../../portals/CareerAdvisorPage'
import DestinyOverviewPage from '../../portals/DestinyOverviewPage'
import RelationshipAdvisorPage from '../../portals/RelationshipAdvisorPage'
import { RouteErrorBoundary } from './RouteErrorBoundary'

const PreviewLoading = () => (
  <div className="flex min-h-screen items-center justify-center text-sm text-white">星图展开中…</div>
)

const PublicPreviewMainContent = () => {
  const location = useLocation()
  const isHome = location.pathname === '/'

  return (
    <div className={`flex-1 min-h-screen ${isHome ? 'bg-[#090b17]' : 'bg-transparent'}`}>
      <RouteErrorBoundary key={location.pathname}>
        <Suspense fallback={<PreviewLoading />}>
          <Routes location={location}>
            <Route path="/" element={<HomePage />} />
            <Route path="/destiny" element={<DestinyOverviewPage />} />
            <Route path="/forecast" element={<AnnualForecastPage />} />
            <Route path="/advisor/career" element={<CareerAdvisorPage />} />
            <Route path="/advisor/relationship" element={<RelationshipAdvisorPage />} />
            <Route path="/advisor/conversations" element={<AdvisorConversationHubPage />} />
            <Route path="*" element={<PublicPreviewUnavailablePage />} />
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
    </div>
  )
}

export default PublicPreviewMainContent
