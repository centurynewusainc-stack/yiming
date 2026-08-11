import { ArrowLeft, BookOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { publicPreview } from '../core/publicPreview'
import '../styles/releaseClosure.css'

const PublicPreviewUnavailablePage = () => (
  <main className="release-not-found">
    <div className="release-not-found__code" aria-hidden="true">只读</div>
    <h1>此功能未开放在线预览</h1>
    <p>技术预览只展示同一历史人物案例的命盘、流年、职业、情感与审核后 AI 解读；个人档案、实时模型和管理能力请在本地部署后使用。</p>
    <div className="release-not-found__actions">
      <Link to="/" className="release-button release-button--primary"><ArrowLeft />返回案例首页</Link>
      <a
        href={`${publicPreview.repositoryUrl}#本地运行`}
        className="release-button release-button--secondary"
        target="_blank"
        rel="noreferrer"
      ><BookOpen />查看本地部署说明</a>
    </div>
  </main>
)

export default PublicPreviewUnavailablePage
