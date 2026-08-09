import { useEffect, useState } from 'react'
import { categoryLabel } from '../consultation/reportTemplate'
import type { ConsultationCategory } from '../consultation/types'
import {
  deleteCloudLifeObject,
  fetchCloudLifeObjects,
  isCloudProfileAvailable,
  saveCloudLifeObject,
} from '../core/trustedDataApi'
import {
  deleteLifeObject,
  lifeObjectKindLabel,
  listLifeObjects,
  mergeLifeObjects,
  upsertLifeObject,
  type LifeObject,
  type LifeObjectKind,
} from '../memory/lifeModel'

const KINDS: LifeObjectKind[] = ['event', 'decision', 'goal', 'outcome', 'reflection']
const CATEGORIES: ConsultationCategory[] = ['relationship', 'career', 'wealth', 'family', 'fortune', 'dream']
const toDateInput = (value?: number): string => value ? new Date(value).toISOString().slice(0, 10) : ''
const fromDateInput = (value: string): number | undefined => value ? new Date(`${value}T12:00:00`).getTime() : undefined

const LifeModelSection = () => {
  const [items, setItems] = useState<LifeObject[]>(() => listLifeObjects())
  const [kind, setKind] = useState<LifeObjectKind>('event')
  const [category, setCategory] = useState<ConsultationCategory | ''>('')
  const [title, setTitle] = useState('')
  const [detail, setDetail] = useState('')
  const [occurredDate, setOccurredDate] = useState('')
  const [validFromDate, setValidFromDate] = useState('')
  const [validUntilDate, setValidUntilDate] = useState('')
  const [allowContext, setAllowContext] = useState(false)
  const [sensitive, setSensitive] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [mergeFromId, setMergeFromId] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!isCloudProfileAvailable()) return
    const localItems = listLifeObjects()
    void fetchCloudLifeObjects()
      .then(async (cloudItems) => {
        const cloudById = new Map(cloudItems.map((item) => [item.id, item]))
        const pending = localItems.filter((item) => !cloudById.has(item.id) || item.updatedAt > (cloudById.get(item.id)?.updatedAt ?? 0))
        const saved = await Promise.all(pending.map(saveCloudLifeObject))
        setItems(mergeLifeObjects([...cloudItems, ...saved]))
      })
      .catch(() => setMessage('云端人生档案暂时不可用，当前显示本机内容。'))
  }, [])

  const persist = async (item: LifeObject) => {
    setItems(listLifeObjects())
    if (isCloudProfileAvailable()) {
      const saved = await saveCloudLifeObject(item)
      setItems(mergeLifeObjects([saved]))
    }
  }

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')
    try {
      if (validFromDate && validUntilDate && validUntilDate < validFromDate) {
        throw new Error('停止生效日期不能早于开始生效日期')
      }
      const current = editingId ? items.find((item) => item.id === editingId) : undefined
      const item = upsertLifeObject({
        ...current,
        kind,
        category: category || undefined,
        title,
        detail,
        occurredAt: fromDateInput(occurredDate),
        validFrom: fromDateInput(validFromDate),
        validUntil: fromDateInput(validUntilDate),
        allowContext,
        sensitivity: sensitive ? 'sensitive' : 'standard',
        userConfirmed: current?.userConfirmed ?? true,
      })
      await persist(item)
      resetForm()
      setMessage(isCloudProfileAvailable() ? '已保存到本机与云端人生档案。' : '已保存到本机；登录后可同步到云端。')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '保存失败')
    }
  }

  const resetForm = () => {
    setEditingId(null); setKind('event'); setCategory(''); setTitle(''); setDetail('')
    setOccurredDate(''); setValidFromDate(''); setValidUntilDate('')
    setAllowContext(false); setSensitive(false)
  }

  const editItem = (item: LifeObject) => {
    setEditingId(item.id); setKind(item.kind); setCategory(item.category ?? '')
    setTitle(item.title); setDetail(item.detail); setOccurredDate(toDateInput(item.occurredAt))
    setValidFromDate(toDateInput(item.validFrom)); setValidUntilDate(toDateInput(item.validUntil))
    setAllowContext(item.allowContext); setSensitive(item.sensitivity === 'sensitive')
    setMessage('正在修正该对象；保存后会保留原 ID 与创建时间。')
  }

  const patchItem = async (item: LifeObject, patch: Partial<LifeObject>) => {
    setMessage('')
    try { await persist(upsertLifeObject({ ...item, ...patch })) } catch (error) { setMessage(error instanceof Error ? error.message : '更新失败') }
  }

  const removeItem = async (item: LifeObject) => {
    try {
      if (isCloudProfileAvailable()) await deleteCloudLifeObject(item.id)
      deleteLifeObject(item.id)
      setItems(listLifeObjects())
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '删除失败，内容仍保留在本机。')
    }
  }

  const mergeInto = async (target: LifeObject) => {
    const source = items.find((item) => item.id === mergeFromId)
    if (!source || source.id === target.id) return
    setMessage('')
    try {
      const combinedDetail = [target.detail, `${lifeObjectKindLabel(source.kind)}：${source.title}`, source.detail]
        .filter(Boolean)
        .join('\n')
      await persist(upsertLifeObject({ ...target, detail: combinedDetail }))
      await persist(upsertLifeObject({ ...source, status: 'archived', allowContext: false }))
      setMergeFromId(null)
      setMessage('已合并内容；来源条目已归档并关闭顾问引用，可随时恢复。')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '合并失败')
    }
  }

  const exportItems = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: Date.now(), lifeObjects: items }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url; link.download = `yiming-life-model-${new Date().toISOString().slice(0, 10)}.json`; link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="rounded-[2rem] border border-[#333333] bg-[#0B0B0B] p-8 text-white">
      <div className="mb-6">
        <p className="text-sm font-semibold tracking-[0.25em] text-[#C49A45]">人生模型 v2</p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold">事件、决策、目标与复盘</h2>
          <button type="button" onClick={exportItems} className="rounded-lg border border-[#66522a] px-3 py-2 text-xs text-[#FFD699]">导出人生模型</button>
        </div>
        <p className="mt-2 text-sm leading-7 text-[#999999]">只有你确认并单独授权的内容，才允许进入后续顾问上下文；敏感内容不会因为保存而自动被引用。</p>
      </div>

      <form onSubmit={handleCreate} className="grid gap-3 rounded-2xl border border-[#2d2d2d] bg-[#141414] p-4 md:grid-cols-2">
        <select value={kind} onChange={(event) => setKind(event.target.value as LifeObjectKind)} className="rounded-xl border border-[#333] bg-black px-4 py-3">
          {KINDS.map((value) => <option key={value} value={value}>{lifeObjectKindLabel(value)}</option>)}
        </select>
        <select value={category} onChange={(event) => setCategory(event.target.value as ConsultationCategory | '')} className="rounded-xl border border-[#333] bg-black px-4 py-3">
          <option value="">通用议题</option>
          {CATEGORIES.map((value) => <option key={value} value={value}>{categoryLabel(value)}</option>)}
        </select>
        <input required value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} placeholder="标题，例如：计划年底转岗" className="rounded-xl border border-[#333] bg-black px-4 py-3 md:col-span-2" />
        <textarea value={detail} onChange={(event) => setDetail(event.target.value)} maxLength={4000} placeholder="补充事实、目标或回顾，不要写入不希望长期保存的信息" className="min-h-24 rounded-xl border border-[#333] bg-black px-4 py-3 md:col-span-2" />
        <label className="text-sm text-[#aaa]">发生/目标日期<input type="date" value={occurredDate} onChange={(event) => setOccurredDate(event.target.value)} className="mt-2 block w-full rounded-xl border border-[#333] bg-black px-4 py-3 text-white" /></label>
        <div className="space-y-2 rounded-xl border border-[#333] p-3 text-sm text-[#ccc]">
          <label className="flex items-center gap-2"><input type="checkbox" checked={allowContext} onChange={(event) => setAllowContext(event.target.checked)} />允许同议题咨询引用</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={sensitive} onChange={(event) => setSensitive(event.target.checked)} />标记为敏感内容</label>
        </div>
        <label className="text-sm text-[#aaa]">开始生效<input type="date" value={validFromDate} onChange={(event) => setValidFromDate(event.target.value)} className="mt-2 block w-full rounded-xl border border-[#333] bg-black px-4 py-3 text-white" /></label>
        <label className="text-sm text-[#aaa]">停止生效<input type="date" value={validUntilDate} min={validFromDate || undefined} onChange={(event) => setValidUntilDate(event.target.value)} className="mt-2 block w-full rounded-xl border border-[#333] bg-black px-4 py-3 text-white" /></label>
        <div className="flex gap-3 md:col-span-2">
          <button className="flex-1 rounded-xl bg-[#C49A45] px-5 py-3 font-bold text-black">{editingId ? '保存修正' : '添加人生对象'}</button>
          {editingId ? <button type="button" onClick={resetForm} className="rounded-xl border border-[#444] px-5 py-3 text-[#ccc]">取消</button> : null}
        </div>
      </form>

      {message ? <p className="mt-4 text-sm text-[#FFD699]">{message}</p> : null}
      <div className="mt-6 space-y-3">
        {items.length === 0 ? <p className="text-sm text-[#888]">还没有人生对象。先记录一件真实发生的事或一个目标。</p> : items.map((item) => (
          <article key={item.id} className={`rounded-xl border p-4 ${item.status === 'archived' ? 'border-[#292929] opacity-60' : 'border-[#333]'}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-[#FFD699]">{lifeObjectKindLabel(item.kind)} · {item.title}</p>
                <p className="mt-1 text-xs text-[#888]">{item.category ? categoryLabel(item.category) : '通用议题'} · {item.sensitivity === 'sensitive' ? '敏感' : '一般'} · {item.userConfirmed ? '用户已确认' : '已撤回确认'} · {item.status === 'archived' ? '已归档' : item.status === 'completed' ? '已完成' : '进行中'}</p>
              </div>
              {item.occurredAt ? <time className="text-xs text-[#888]">{new Date(item.occurredAt).toLocaleDateString()}</time> : null}
            </div>
            {item.detail ? <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#bbb]">{item.detail}</p> : null}
            {item.validFrom || item.validUntil ? <p className="mt-2 text-xs text-[#777]">上下文有效期：{item.validFrom ? new Date(item.validFrom).toLocaleDateString() : '不限'} — {item.validUntil ? new Date(item.validUntil).toLocaleDateString() : '不限'}</p> : null}
            <div className="mt-3 flex flex-wrap gap-4 text-xs">
              <button type="button" onClick={() => editItem(item)} className="text-[#FFD699] hover:underline">修正</button>
              <button type="button" disabled={!item.userConfirmed} onClick={() => void patchItem(item, { allowContext: !item.allowContext })} className="text-[#FFD699] hover:underline disabled:text-[#555]">{item.allowContext ? '关闭顾问引用' : '允许顾问引用'}</button>
              <button type="button" onClick={() => void patchItem(item, { userConfirmed: !item.userConfirmed, allowContext: item.userConfirmed ? false : item.allowContext })} className="text-[#aaa] hover:underline">{item.userConfirmed ? '撤回确认' : '重新确认'}</button>
              {mergeFromId && mergeFromId !== item.id
                ? <button type="button" onClick={() => void mergeInto(item)} className="text-[#FFD699] hover:underline">合并到此条</button>
                : <button type="button" onClick={() => setMergeFromId(mergeFromId === item.id ? null : item.id)} className="text-[#aaa] hover:underline">{mergeFromId === item.id ? '取消合并' : '选择合并'}</button>}
              <button type="button" onClick={() => void patchItem(item, { status: item.status === 'archived' ? 'active' : 'archived', allowContext: item.status === 'archived' ? item.allowContext : false })} className="text-[#aaa] hover:underline">{item.status === 'archived' ? '恢复' : '归档'}</button>
              <button type="button" onClick={() => void removeItem(item)} className="text-red-300 hover:underline">永久删除</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

export default LifeModelSection
