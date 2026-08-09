import { useEffect, useMemo, useState } from 'react'
import { BookOpenCheck, LockKeyhole } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchKnowledgeCatalog, fetchKnowledgeOcrBatches, fetchKnowledgePassages, fetchKnowledgeTopicDetail, fetchRetrievalStatus, previewRetrieval } from './api'
import type { KnowledgeCatalogResponse, KnowledgeOcrItem, KnowledgePassage, KnowledgeTopicDetail, RetrievalPreview, RetrievalStatus } from './types'

const KnowledgeReviewPage = () => {
  const [catalog, setCatalog] = useState<KnowledgeCatalogResponse | null>(null)
  const [detail, setDetail] = useState<KnowledgeTopicDetail | null>(null)
  const [domain, setDomain] = useState('all')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [retrievalStatus, setRetrievalStatus] = useState<RetrievalStatus | null>(null)
  const [retrievalQuery, setRetrievalQuery] = useState('当前阶段应该先观察什么')
  const [retrievalMethod, setRetrievalMethod] = useState('bazi')
  const [retrievalEdition, setRetrievalEdition] = useState('all')
  const [retrievalLayer, setRetrievalLayer] = useState('all')
  const [retrievalPreview, setRetrievalPreview] = useState<RetrievalPreview | null>(null)
  const [passages, setPassages] = useState<KnowledgePassage[]>([])
  const [ocrItems,setOcrItems]=useState<KnowledgeOcrItem[]>([])

  useEffect(() => {
    void fetchKnowledgeCatalog().then(setCatalog).catch((cause) => setError(cause instanceof Error ? cause.message : '知识目录读取失败')).finally(() => setLoading(false))
    void fetchRetrievalStatus().then(setRetrievalStatus).catch(() => undefined)
    void fetchKnowledgePassages().then((result)=>setPassages(result.passages)).catch(() => undefined)
    void fetchKnowledgeOcrBatches().then((result)=>setOcrItems(result.items)).catch(()=>undefined)
  }, [])
  const topics = useMemo(() => catalog?.topics.filter((topic) => domain === 'all' || topic.domain === domain) ?? [], [catalog, domain])
  const openTopic = async (topicId: string) => {
    setError('')
    try { setDetail(await fetchKnowledgeTopicDetail(topicId)) } catch (cause) { setError(cause instanceof Error ? cause.message : '主题读取失败') }
  }
  const runPreview = async () => {
    setError('')
    try { setRetrievalPreview(await previewRetrieval(retrievalQuery, retrievalMethod, { editionIds: retrievalEdition === 'all' ? [] : [retrievalEdition], contentLayers: retrievalLayer === 'all' ? [] : [retrievalLayer], reviewStatuses: ['reviewed'] })) } catch (cause) { setError(cause instanceof Error ? cause.message : '检索预览失败') }
  }

  return (
    <main className="min-h-screen bg-[#f6f0e4] py-10 text-[#17171B]">
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="rounded-2xl border border-black/10 bg-[#17171B] p-8 text-[#f7f0dd]">
          <BookOpenCheck size={32} className="text-[#cfb66d]" />
          <p className="mt-5 text-xs font-black tracking-[0.25em] text-[#cfb66d]">DESTINY KNOWLEDGE V2</p>
          <h1 className="mt-3 text-4xl font-black">知识目录只读审阅</h1>
          <p className="mt-4 max-w-3xl leading-7 text-[#ccc]">这里区分书目引用、具体版本、项目现代解释和未来原文篇章。发布必须通过仓库构建与评审，页面不能直接修改或发布知识。</p>
          <div className="mt-5 flex gap-5"><Link to="/admin/knowledge/text-imports" className="inline-flex text-sm text-[#cfb66d] underline">上传文字书籍与 AI 校订</Link><Link to="/admin/knowledge/graph" className="inline-flex text-sm text-[#cfb66d] underline">打开关系图谱审阅</Link></div>
        </section>

        {loading ? <p>正在读取知识目录…</p> : null}
        {error ? <p className="rounded-xl bg-red-50 p-4 text-red-800"><LockKeyhole className="mr-2 inline" size={16} />{error}</p> : null}
        {catalog ? (
          <>
            <section className="grid gap-4 md:grid-cols-4">
              {[
                ['书目', catalog.books.length], ['已摄入段落', catalog.manifest.counts.ingestedBookPassages || 0], ['主题', catalog.topics.length], ['构建', catalog.manifest.buildId || '待执行'],
              ].map(([label, value]) => <div key={String(label)} className="rounded-xl border border-black/10 bg-white/60 p-5"><p className="text-xs font-black text-[#777]">{label}</p><p className="mt-2 text-2xl font-black">{value}</p></div>)}
            </section>
            <section className="rounded-2xl border border-amber-300/50 bg-amber-50 p-6">
              <h2 className="font-black">发布与向量化门禁</h2>
              <p className="mt-2 text-sm text-amber-900">{catalog.buildPending ? 'C1 新目录尚未执行知识构建。' : '目录构建产物已生成。'} 向量化：{catalog.manifest.vectorizationEligible ? '允许进入评测' : '禁止'}。</p>
              <div className="mt-3 flex flex-wrap gap-2">{catalog.manifest.vectorizationBlockers.map((item) => <span key={item} className="rounded-full bg-white px-3 py-1 text-xs text-amber-900">{item}</span>)}</div>
            </section>
            <section className="rounded-2xl border border-black/10 bg-[#fffdf8] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-xl font-black">C2 检索候选与评测</h2><p className="mt-2 text-sm text-[#777]">当前模式：{retrievalStatus?.rollout.activeMode || '读取中'}；候选切换：{retrievalStatus?.rollout.candidateEnabled ? '已开启' : '关闭'}。</p></div><p className="max-w-xl text-xs leading-6 text-[#888]">{retrievalStatus?.rollout.reason}</p></div>
              <div className="mt-5 grid gap-3 md:grid-cols-[150px_1fr_190px_180px_auto]"><select value={retrievalMethod} onChange={(event) => setRetrievalMethod(event.target.value)} className="rounded-lg border border-black/15 px-3 py-2">{['bazi', 'liuyao', 'qimen', 'zhougong', 'palmistry','ziwei','astrology','human-design'].map((item) => <option key={item}>{item}</option>)}</select><input value={retrievalQuery} onChange={(event) => setRetrievalQuery(event.target.value)} maxLength={500} className="rounded-lg border border-black/15 px-3 py-2" /><select aria-label="检索版本" value={retrievalEdition} onChange={(event)=>setRetrievalEdition(event.target.value)} className="rounded-lg border border-black/15 px-3 py-2"><option value="all">全部版本</option>{catalog.editions.filter((item)=>item.ingestAllowed).map((item)=><option key={item.id} value={item.id}>{item.label}</option>)}</select><select aria-label="内容层" value={retrievalLayer} onChange={(event)=>setRetrievalLayer(event.target.value)} className="rounded-lg border border-black/15 px-3 py-2"><option value="all">全部内容层</option><option value="original">原文</option><option value="translation">译文</option><option value="modern-explanation">现代解释</option></select><button type="button" onClick={() => void runPreview()} className="rounded-lg bg-[#17171B] px-5 py-2 font-bold text-white">只读预览</button></div>
              {retrievalStatus?.lastEvaluation ? <p className="mt-4 text-xs text-[#777]">最近评测：Recall@3 {retrievalStatus.lastEvaluation.metrics.recallAt3?.toFixed(3)} · MRR {retrievalStatus.lastEvaluation.metrics.mrr?.toFixed(3)} · 禁召回命中率 {retrievalStatus.lastEvaluation.metrics.forbiddenHitRate?.toFixed(3)}</p> : <p className="mt-4 text-xs text-amber-800">尚未执行 C2 离线评测，禁止开启报告候选。</p>}
              {retrievalPreview ? <div className="mt-5 grid gap-3 md:grid-cols-2">{retrievalPreview.results.map((item) => <article key={item.chunkId} className="rounded-xl border border-black/10 p-4"><p className="font-black">{item.title} · {item.section}</p><p className="mt-1 text-xs text-[#8a4a2a]">{item.score} · {item.contentLayer} · {item.reasons.join('；')}</p><p className="mt-3 max-h-28 overflow-y-auto text-xs leading-6 text-[#666]">{item.excerpt}</p><p className="mt-2 text-[10px] text-[#999]">{item.chunkId}@{item.version}{item.sourceCatalogRefs[0]?.editionId ? ` · ${item.sourceCatalogRefs[0].editionId}` : ''}</p></article>)}</div> : null}
            </section>
            {passages.length ? <section className="rounded-2xl border border-black/10 bg-[#fffdf8] p-6"><h2 className="text-xl font-black">书籍段落审阅</h2><p className="mt-2 text-sm text-[#777]">原文、校订文、译文和现代解释保持分层；这里只读展示已通过版本与许可门的内容。</p><div className="mt-5 space-y-3">{passages.map((item)=><article key={item.passageId} className="rounded-xl border border-black/10 p-4"><div className="flex flex-wrap justify-between gap-2"><p className="font-black">{item.bookId} · {item.domain}</p><p className="text-xs text-[#8a4a2a]">{item.reviewStatus} · {item.licenseStatus}</p></div><p className="mt-2 text-xs text-[#888]">{Object.entries(item.locator).map(([key,value])=>`${key}: ${value}`).join(' · ')}</p><p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#555]">{item.normalizedText}</p>{item.modernExplanation?<p className="mt-3 border-l-2 border-[#cfb66d] pl-3 text-sm leading-7 text-[#777]">现代解释：{item.modernExplanation}</p>:null}<p className="mt-2 text-[10px] text-[#999]">{item.passageId} · {item.contentHash}</p></article>)}</div></section>:null}
            {ocrItems.length?<section className="rounded-2xl border border-black/10 bg-[#fffdf8] p-6"><h2 className="text-xl font-black">OCR 原稿与校订差异</h2><p className="mt-2 text-sm text-[#777]">OCR 条目只有人工决议完成后才能由 CLI 生成 reviewed passages；此处保留原稿、校订稿、图像引用和审阅轨迹。</p><div className="mt-5 space-y-3">{ocrItems.map(item=><article key={item.passageId} className="rounded-xl border border-black/10 p-4"><div className="flex justify-between gap-3"><b>{item.passageId}</b><span className="text-xs text-[#8a4a2a]">{item.decision} · OCR {Math.round(item.ocrConfidence*100)}%</span></div><div className="mt-3 grid gap-3 md:grid-cols-2"><div className="rounded-lg bg-[#f5efe3] p-3"><p className="text-xs font-black">OCR 原稿</p><p className="mt-2 text-sm leading-7">{item.ocrText}</p></div><div className="rounded-lg bg-[#eef4ec] p-3"><p className="text-xs font-black">人工校订</p><p className="mt-2 text-sm leading-7">{item.correctedText}</p></div></div><p className="mt-3 text-[10px] text-[#999]">{item.imageRef} · {item.reviewer||'待审'} · {item.reviewedAt||'未决'}</p></article>)}</div></section>:null}
            <section className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
              <div className="rounded-2xl border border-black/10 bg-[#fffdf8] p-6">
                <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-black">主题</h2><select value={domain} onChange={(event) => setDomain(event.target.value)} className="rounded-lg border border-black/15 px-3 py-2"><option value="all">全部域</option>{['bazi', 'liuyao', 'qimen', 'zhougong', 'palmistry','ziwei','astrology','human-design'].map((item) => <option key={item}>{item}</option>)}</select></div>
                <div className="mt-4 max-h-[620px] space-y-2 overflow-y-auto">{topics.map((topic) => <button type="button" key={topic.topicId} onClick={() => void openTopic(topic.topicId)} className="block w-full rounded-xl border border-black/10 p-4 text-left hover:bg-[#efe7d8]"><p className="font-black">{topic.title}</p><p className="mt-1 text-xs text-[#777]">{topic.domain} · {topic.contentLayer} · {topic.reviewStatus}</p><p className="mt-2 text-xs text-[#999]">书目：{topic.sourceRefs.join('、')}</p></button>)}</div>
              </div>
              <div className="rounded-2xl border border-black/10 bg-[#fffdf8] p-6">
                {detail ? <><h2 className="text-2xl font-black">{detail.topic.title}</h2><p className="mt-2 text-sm text-[#777]">{detail.topic.topicId} · {detail.topic.version}</p><p className="mt-4 leading-7 text-[#5B5960]">{detail.topic.summary || '当前生成产物尚未包含摘要；执行 C1 构建后补齐。'}</p><div className="mt-5 space-y-4">{detail.chunks.map((chunk) => <article key={chunk.id} className="rounded-xl border border-black/10 p-4"><p className="text-xs font-black text-[#8a4a2a]">{chunk.section} · {chunk.contentLayer}</p><p className="mt-3 max-h-44 overflow-y-auto whitespace-pre-wrap text-sm leading-7 text-[#5B5960]">{chunk.content}</p><p className="mt-3 text-[11px] text-[#999]">{chunk.reviewStatus} · {chunk.licenseStatus}{chunk.contentHash ? ` · ${chunk.contentHash}` : ''}</p></article>)}</div></> : <p className="text-[#777]">选择左侧主题查看分层内容。本页面不提供编辑和发布按钮。</p>}
              </div>
            </section>
          </>
        ) : null}
      </div>
    </main>
  )
}

export default KnowledgeReviewPage
