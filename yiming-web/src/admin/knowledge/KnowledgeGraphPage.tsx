import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Share2 } from 'lucide-react'
import { fetchKnowledgeCatalog } from './api'

type GraphResponse = {
  policyVersion: string
  buildId: string | null
  buildPending: boolean
  depth: number
  entities: Array<{ id: string; entityType: string; label: string; domain?: string; reviewStatus: string }>
  relations: Array<{ id: string; subjectId: string; predicate: string; objectId: string; claimId: string; weight: number }>
  claims: Array<{ id: string; statement: string; sourceId: string; confidence: number; conflictGroup: string | null }>
  sources: Array<{ id: string; sourceType: string; sourceRef: string; version: string; weight: number }>
  constraints: { conclusionOutputAllowed: false; llmMayPublish: false }
}

const base = () => window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' ? `http://${window.location.hostname}:3001/api` : `${window.location.origin}/api`
const KnowledgeGraphPage = () => {
  const [authorized, setAuthorized] = useState(false)
  const [term, setTerm] = useState('当前大运')
  const [domain, setDomain] = useState('bazi')
  const [graph, setGraph] = useState<GraphResponse | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { void fetchKnowledgeCatalog().then(() => setAuthorized(true)).catch((cause) => setError(cause instanceof Error ? cause.message : '无审阅权限')) }, [])
  const query = async () => {
    setError('')
    try {
      const response = await fetch(`${base()}/knowledge/graph/query`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ terms: [term], domain, depth: 2, limit: 80 }) })
      if (!response.ok) throw new Error('图查询失败')
      setGraph(await response.json() as GraphResponse)
    } catch (cause) { setError(cause instanceof Error ? cause.message : '图查询失败') }
  }
  return (
    <main className="min-h-screen bg-[#f6f0e4] py-10 text-[#17171B]"><div className="mx-auto max-w-6xl space-y-6">
      <section className="rounded-2xl bg-[#17171B] p-8 text-[#f7f0dd]"><Share2 className="text-[#cfb66d]" size={32} /><p className="mt-5 text-xs font-black tracking-[0.25em] text-[#cfb66d]">KNOWLEDGE GRAPH V1</p><h1 className="mt-3 text-4xl font-black">关系证据只读审阅</h1><p className="mt-4 max-w-3xl leading-7 text-[#ccc]">图谱只返回已审核实体、关系、主张和来源，不输出用户结论；LLM 无发布权限。</p><Link to="/admin/knowledge" className="mt-5 inline-flex text-sm text-[#cfb66d] underline">返回知识目录</Link></section>
      {error ? <p className="rounded-xl bg-red-50 p-4 text-red-800">{error}</p> : null}
      {authorized ? <section className="rounded-2xl border border-black/10 bg-white/60 p-6"><div className="grid gap-3 md:grid-cols-[160px_1fr_auto]"><select value={domain} onChange={(event) => setDomain(event.target.value)} className="rounded-lg border border-black/15 px-3 py-2">{['bazi', 'liuyao', 'qimen', 'zhougong', 'palmistry'].map((item) => <option key={item}>{item}</option>)}</select><input value={term} onChange={(event) => setTerm(event.target.value)} maxLength={80} className="rounded-lg border border-black/15 px-3 py-2" /><button type="button" onClick={() => void query()} className="rounded-lg bg-[#8a4a2a] px-5 py-2 font-bold text-white">查询两跳关系</button></div></section> : null}
      {graph ? <><section className="grid gap-4 md:grid-cols-4">{[['实体', graph.entities.length], ['关系', graph.relations.length], ['主张', graph.claims.length], ['构建', graph.buildId || '待执行']].map(([label, value]) => <div key={String(label)} className="rounded-xl border border-black/10 bg-[#fffdf8] p-5"><p className="text-xs font-black text-[#777]">{label}</p><p className="mt-2 text-2xl font-black">{value}</p></div>)}</section><section className="grid gap-6 lg:grid-cols-2"><div className="rounded-2xl border border-black/10 bg-[#fffdf8] p-6"><h2 className="text-xl font-black">实体与关系</h2><div className="mt-4 space-y-3">{graph.relations.map((relation) => { const subject = graph.entities.find((item) => item.id === relation.subjectId); const object = graph.entities.find((item) => item.id === relation.objectId); return <div key={relation.id} className="rounded-xl border border-black/10 p-4"><p className="font-bold">{subject?.label || relation.subjectId}</p><p className="my-1 text-xs text-[#8a4a2a]">{relation.predicate} · weight {relation.weight}</p><p className="font-bold">{object?.label || relation.objectId}</p></div>})}</div></div><div className="rounded-2xl border border-black/10 bg-[#fffdf8] p-6"><h2 className="text-xl font-black">主张与来源</h2><div className="mt-4 space-y-3">{graph.claims.map((claim) => { const source = graph.sources.find((item) => item.id === claim.sourceId); return <article key={claim.id} className="rounded-xl border border-black/10 p-4"><p className="leading-7">{claim.statement}</p><p className="mt-2 text-xs text-[#777]">{source?.sourceRef} · source weight {source?.weight} · confidence {claim.confidence}{claim.conflictGroup ? ` · conflict ${claim.conflictGroup}` : ''}</p></article>})}</div></div></section><p className="text-xs text-[#777]">{graph.policyVersion} · buildPending={String(graph.buildPending)} · conclusionOutputAllowed=false · llmMayPublish=false</p></> : null}
    </div></main>
  )
}
export default KnowledgeGraphPage
