import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import '../../styles/releaseClosure.css'

interface Props { children: ReactNode }
interface State { failed: boolean }

export class RouteErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('页面载入失败', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="release-not-found" role="alert">
        <div className="release-not-found__code" aria-hidden="true">!</div>
        <h1>星图暂时未能展开</h1>
        <p>页面资源或数据载入失败。你的本机档案没有被删除，可以刷新重试，或先返回首页。</p>
        <div className="release-not-found__actions">
          <button type="button" className="release-button release-button--primary" onClick={() => window.location.reload()}><RefreshCw />重新载入</button>
          <Link to="/" className="release-button release-button--secondary">返回首页</Link>
        </div>
      </main>
    )
  }
}
