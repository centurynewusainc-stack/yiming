import { useLocation } from 'react-router-dom'
import PublicPreviewMainContent from './PublicPreviewMainContent'

const PublicPreviewLayout = () => {
  const location = useLocation()
  const isHome = location.pathname === '/'
  return (
    <div className={isHome ? 'destiny-app destiny-app--home min-h-screen' : 'destiny-app destiny-app--workspace min-h-screen'}>
      <PublicPreviewMainContent />
    </div>
  )
}

export default PublicPreviewLayout
