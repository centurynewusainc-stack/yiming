import { useEffect, useState } from 'react'
import { Flag, LockKeyhole, RotateCcw, Send, ShieldCheck, Trash2, UserRoundX, UsersRound } from 'lucide-react'
import {
  blockCommunityAuthor,
  createCommunityTopic,
  decideCommunityTopic,
  deleteCommunityTopic,
  fetchCommunityBlocks,
  fetchCommunityStatus,
  fetchCommunityTopics,
  fetchModerationQueue,
  reportCommunityTopic,
  submitCommunityTopic,
  unblockCommunityAuthor,
} from './api'
import type { CommunityBlock, CommunityCategory, CommunityContentRating, CommunityStatus, CommunityTopic, CommunityTopicInput } from './types'

const CATEGORY_LABEL: Record<CommunityCategory, string> = { relationships: '关系', career: '事业', wealth: '财富', family: '家庭', wellbeing: '身心', general: '综合' }
const STATUS_LABEL: Record<CommunityTopic['status'], string> = { draft: '草稿', pending_review: '审核中', published: '已公开', rejected: '需修改', removed: '已下架' }
const EMPTY_FORM: CommunityTopicInput = { title: '', body: '', category: 'general', contentRating: 'general' }

const CommunityPage = () => {
  const [status, setStatus] = useState<CommunityStatus | null>(null)
  const [mine, setMine] = useState<CommunityTopic[]>([])
  const [feed, setFeed] = useState<CommunityTopic[]>([])
  const [queue, setQueue] = useState<CommunityTopic[]>([])
  const [blocks, setBlocks] = useState<CommunityBlock[]>([])
  const [form, setForm] = useState<CommunityTopicInput>(EMPTY_FORM)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [pendingDeleteId, setPendingDeleteId] = useState('')

  const load = async () => {
    try {
      const nextStatus = await fetchCommunityStatus()
      const [nextMine, nextFeed, nextBlocks, nextQueue] = await Promise.all([
        fetchCommunityTopics('mine'),
        nextStatus.publicEnabled ? fetchCommunityTopics('public') : Promise.resolve([]),
        fetchCommunityBlocks(),
        nextStatus.canModerate ? fetchModerationQueue() : Promise.resolve([]),
      ])
      setStatus(nextStatus)
      setMine(nextMine)
      setFeed(nextFeed)
      setBlocks(nextBlocks)
      setQueue(nextQueue)
      setNotice('')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : '主题交流服务暂不可用')
    }
  }

  useEffect(() => { void load() }, [])

  const saveDraft = async () => {
    if (busy) return
    setBusy(true)
    try {
      await createCommunityTopic(form)
      setForm(EMPTY_FORM)
      setNotice('草稿已保存。需要公开时，再提交审核。')
      await load()
    } catch (error) { setNotice(error instanceof Error ? error.message : '草稿保存失败') } finally { setBusy(false) }
  }

  const submit = async (topicId: string) => {
    try { await submitCommunityTopic(topicId); setNotice('已提交审核，审核通过前不会公开。'); await load() }
    catch (error) { setNotice(error instanceof Error ? error.message : '提交失败') }
  }

  const remove = async (topicId: string) => {
    if (pendingDeleteId !== topicId) { setPendingDeleteId(topicId); return }
    try { await deleteCommunityTopic(topicId); setPendingDeleteId(''); setNotice('主题已永久删除。'); await load() }
    catch (error) { setNotice(error instanceof Error ? error.message : '删除失败') }
  }

  const blockAuthor = async (authorAlias: string) => {
    try { await blockCommunityAuthor(authorAlias); setNotice(`已屏蔽 ${authorAlias}，可在“屏蔽管理”中恢复。`); await load() }
    catch (error) { setNotice(error instanceof Error ? error.message : '屏蔽失败') }
  }

  const unblockAuthor = async (authorAlias: string) => {
    try { await unblockCommunityAuthor(authorAlias); setNotice(`已解除对 ${authorAlias} 的屏蔽。`); await load() }
    catch (error) { setNotice(error instanceof Error ? error.message : '解除屏蔽失败') }
  }

  return (
    <main className="platform-page">
      <div className="platform-shell">
        <header className="platform-hero">
          <div className="platform-hero__mark"><UsersRound aria-hidden="true" /></div>
          <div><p className="platform-kicker">星友之间，只交换可复用的经历</p><h1>主题交流</h1><p>分享经过脱敏的观察与行动经验。出生资料、咨询全文和联系方式始终留在你的私人档案中。</p></div>
          <span className={`platform-gate ${status?.publicEnabled ? 'is-open' : ''}`}>{status?.publicEnabled ? '公开交流已开放' : '公开交流尚未开放'}</span>
        </header>

        {!status?.publicEnabled ? <section className="platform-notice"><LockKeyhole aria-hidden="true" /><div><h2>目前只保存个人草稿</h2><p>你仍可写作并提交治理审核；正式开放前，内容不会进入公开信息流。</p></div></section> : null}
        {notice ? <p className="platform-feedback" role="status">{notice}</p> : null}

        <section className="platform-grid platform-grid--editor">
          <div className="platform-panel">
            <div className="platform-section-head"><div><h2>写一个匿名主题</h2><p>公开时只显示稳定化名，真实账号仅用于管理自己的内容。</p></div></div>
            <label className="platform-field"><span>主题</span><input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} maxLength={100} placeholder="例如：我怎样度过一次职业转折" /></label>
            <label className="platform-field"><span>正文</span><textarea value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} maxLength={4000} rows={7} placeholder="写下背景、你的观察，以及真正尝试过的行动。发布前请移除可识别个人的信息。" /></label>
            <div className="platform-grid platform-grid--fields">
              <label className="platform-field"><span>主题分类</span><select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value as CommunityCategory })}>{Object.entries(CATEGORY_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
              <label className="platform-field"><span>阅读提示</span><select value={form.contentRating} onChange={(event) => setForm({ ...form, contentRating: event.target.value as CommunityContentRating })}><option value="general">普通内容</option><option value="sensitive">包含敏感经历</option></select></label>
            </div>
            <button type="button" onClick={() => void saveDraft()} disabled={busy || form.title.trim().length < 4 || form.body.trim().length < 10} className="platform-button platform-button--primary">{busy ? '正在保存…' : '保存个人草稿'}</button>
          </div>

          <aside className="platform-panel platform-panel--inset">
            <div className="platform-section-head"><div><h2><ShieldCheck aria-hidden="true" />交流边界</h2><p>让内容可以帮助别人，同时不暴露任何个人。</p></div></div>
            <ul className="platform-rule-list"><li>移除联系方式、证件号与完整出生日期</li><li>不使用恐吓式断语、医疗诊断与投资承诺</li><li>公开内容先审后发，可举报、屏蔽和下架</li><li>社区内容不会进入个人记忆或命理知识库</li></ul>
          </aside>
        </section>

        <section className="platform-panel">
          <div className="platform-section-head"><div><h2>我的主题</h2><p>从草稿到审核、公开与删除，状态都在这里留痕。</p></div><span>{mine.length} 项</span></div>
          <div className="platform-card-list">
            {!mine.length ? <p className="platform-empty">还没有草稿。写下第一段真正想与星友分享的经历吧。</p> : mine.map((topic) => (
              <article key={topic.id} className="platform-card">
                <div className="platform-card__head"><div><span>{CATEGORY_LABEL[topic.category]} · {STATUS_LABEL[topic.status]}</span><h3>{topic.title}</h3></div><small>{topic.authorAlias}</small></div>
                <p>{topic.body}</p>
                <div className="platform-actions">{topic.status === 'draft' || topic.status === 'rejected' ? <button onClick={() => void submit(topic.id)}><Send aria-hidden="true" />提交审核</button> : null}<button className="is-danger" onClick={() => void remove(topic.id)}><Trash2 aria-hidden="true" />{pendingDeleteId === topic.id ? '再次点击，永久删除' : '永久删除'}</button>{pendingDeleteId === topic.id ? <button onClick={() => setPendingDeleteId('')}>取消</button> : null}</div>
              </article>
            ))}
          </div>
        </section>

        {status?.publicEnabled ? <section className="platform-panel"><div className="platform-section-head"><div><h2>公开主题</h2><p>只展示通过治理审核的匿名经验。</p></div><span>{feed.length} 项</span></div><div className="platform-card-list">{!feed.length ? <p className="platform-empty">暂时没有公开主题。</p> : feed.map((topic) => <article key={topic.id} className="platform-card"><div className="platform-card__head"><div><span>{topic.authorAlias} · {CATEGORY_LABEL[topic.category]}</span><h3>{topic.title}</h3></div></div><p>{topic.body}</p><div className="platform-actions"><button onClick={() => void reportCommunityTopic(topic.id, 'other').then(load)}><Flag aria-hidden="true" />举报内容</button><button onClick={() => void blockAuthor(topic.authorAlias)}><UserRoundX aria-hidden="true" />屏蔽作者</button></div></article>)}</div></section> : null}

        <section className="platform-panel">
          <div className="platform-section-head"><div><h2>屏蔽管理</h2><p>解除后，该作者通过审核的公开主题会重新出现在你的信息流中。</p></div><span>{blocks.length} 人</span></div>
          <div className="platform-compact-list">{!blocks.length ? <p className="platform-empty">目前没有屏蔽任何作者。</p> : blocks.map((item) => <article key={item.authorAlias}><div><strong>{item.authorAlias}</strong><small>{new Date(item.blockedAt).toLocaleDateString('zh-CN')} 屏蔽</small></div><button className="platform-button" onClick={() => void unblockAuthor(item.authorAlias)}><RotateCcw aria-hidden="true" />解除屏蔽</button></article>)}</div>
        </section>

        {status?.canModerate ? <section className="platform-panel"><div className="platform-section-head"><div><h2>审核队列</h2><p>审核决定只处理社区内容，不改变用户的私人档案。</p></div><span>{queue.length} 项</span></div><div className="platform-card-list">{!queue.length ? <p className="platform-empty">目前没有待处理内容。</p> : queue.map((topic) => <article key={topic.id} className="platform-card"><div className="platform-card__head"><div><span>举报 {topic.reportCount || 0} · {topic.authorAlias}</span><h3>{topic.title}</h3></div></div><p>{topic.body}</p><div className="platform-actions"><button disabled={!status.publicEnabled} onClick={() => void decideCommunityTopic(topic.id, 'publish').then(load)}>通过并公开</button><button onClick={() => void decideCommunityTopic(topic.id, 'reject', '请修改后重新提交').then(load)}>退回修改</button><button className="is-danger" onClick={() => void decideCommunityTopic(topic.id, 'remove', '治理下架').then(load)}>下架</button></div></article>)}</div></section> : null}
      </div>
    </main>
  )
}

export default CommunityPage
