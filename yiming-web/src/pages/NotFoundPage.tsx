import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import '../styles/releaseClosure.css'

const NotFoundPage = () => (
  <main className="release-not-found">
    <div className="release-not-found__code" aria-hidden="true">404</div>
    <h1>这条星路尚未开启</h1>
    <p>你访问的页面不存在，或入口已经调整。可以回到首页重新选择，也可以从咨询档案继续上一次记录。</p>
    <div className="release-not-found__actions">
      <Link to="/" className="release-button release-button--primary"><Compass />返回首页</Link>
      <Link to="/records" className="release-button release-button--secondary"><ArrowLeft />查看咨询档案</Link>
    </div>
  </main>
)

export default NotFoundPage
