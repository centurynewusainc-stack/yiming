import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw, ShieldCheck } from 'lucide-react'
import CelestialPageHero from '../components/ambient/CelestialPageHero'
import { getAnonymousBirthProfile, saveAnonymousBirthProfile } from '../core/anonymousProfile'
import { fetchCloudBirthProfile, fetchCloudLifeObjects, isCloudProfileAvailable } from '../core/trustedDataApi'
import { buildBaZiChartFromBirthInfo } from '../games/bazi/engine/baziEngineAdapter'
import { listLifeObjects, mergeLifeObjects } from '../memory/lifeModel'
import type { DestinyTimeSignal } from '../types/destinyTime'
import {
  dismissTimeSignal,
  fetchTimePreferences,
  fetchTimeSignals,
  reconcileTimeSignals,
  sendTimeSignalFeedback,
  updateTimePreferences,
} from './timeSignalApi'
import { buildTimeSignals } from './timeSignalEngine'
import { dismissLocalTimeSignal, readLocalTimeSignals, replaceLocalTimeSignals } from './timeSignalStore'
import {
  maybeShowDueTimeNotification,
  readTimePreferences,
  requestTimeNotificationPermission,
  saveTimePreferences,
  selectCadenceSignal,
  type TimeFrequency,
  type TimePreferences,
} from './timePreferences'
import { listAdvisorWorkspaces } from '../advisor/store'
import { buildDailyAlmanac } from './almanac'
import { ProductSectionTabs } from '../portals/ProductSectionTabs'

const TYPE_COPY: Record<DestinyTimeSignal['signalType'], { label: string; color: string }> = {
  opportunity: { label: '机会验证', color: 'text-emerald-700' },
  risk: { label: '风险观察', color: 'text-red-700' },
  observation: { label: '阶段观察', color: 'text-blue-700' },
  action: { label: '建议动作', color: 'text-[#8a4a2a]' },
}
const WINDOW_LABEL: Record<DestinyTimeSignal['window'], string> = {
  today: '今天', '7d': '未来 7 天', '30d': '未来 30 天', '90d': '未来 90 天', year: '年度',
}

const StagePage = () => {
  const [signals, setSignals] = useState<DestinyTimeSignal[]>(() => readLocalTimeSignals())
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [preferences, setPreferences] = useState<TimePreferences>(() => readTimePreferences())
  const almanac = useMemo(() => buildDailyAlmanac(), [])

  const recompute = useCallback(async () => {
    setLoading(true); setError(''); setMessage('')
    try {
      let profile = getAnonymousBirthProfile()
      let lifeObjects = listLifeObjects()
      if (isCloudProfileAvailable()) {
        const [cloudProfile, cloudLifeObjects] = await Promise.all([fetchCloudBirthProfile(), fetchCloudLifeObjects()])
        if (cloudProfile) { profile = cloudProfile; saveAnonymousBirthProfile(cloudProfile) }
        lifeObjects = mergeLifeObjects(cloudLifeObjects)
      }
      if (!profile?.birthDate || !profile.gender || profile.gender === 'other') {
        throw new Error('请先在“我的档案”补全公历出生日期、时间和性别，才能生成确定性阶段信号。')
      }
      const birthTime = profile.birthTime || '12:00'
      const birthDate = new Date(`${profile.birthDate}T${birthTime}:00`)
      if (Number.isNaN(birthDate.getTime())) throw new Error('出生日期或时间格式不正确，请先修正档案。')
      const chart = buildBaZiChartFromBirthInfo({
        name: '',
        gender: profile.gender === 'male' ? '男' : '女',
        birthDate,
        isLunar: false,
        birthTime: birthDate.getHours(),
      })
      if (!chart.currentTime) throw new Error('当前年份不在已生成的大运范围内，请重新核对出生信息。')
      const generated = buildTimeSignals(chart.currentTime, lifeObjects)
      setSignals(replaceLocalTimeSignals(generated))
      if (isCloudProfileAvailable()) {
        const cloud = await reconcileTimeSignals(generated)
        setSignals(replaceLocalTimeSignals(cloud))
        setMessage('阶段信号已按最新档案重算并同步到云端。')
      } else {
        setMessage('阶段信号已在本机重算；登录后可跨设备同步。')
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '阶段信号生成失败')
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { if (signals.length === 0) void recompute() }, [recompute, signals.length])

  useEffect(() => {
    if (!isCloudProfileAvailable()) return
    void Promise.all([fetchTimePreferences(), fetchTimeSignals()]).then(([cloudPreferences, cloudSignals]) => {
      setPreferences(saveTimePreferences(cloudPreferences))
      if (cloudSignals.length > 0) setSignals(replaceLocalTimeSignals(cloudSignals))
    }).catch(() => undefined)
  }, [])

  useEffect(() => {
    void maybeShowDueTimeNotification(signals, preferences).catch(() => undefined)
  }, [preferences, signals])

  const dismiss = async (signal: DestinyTimeSignal) => {
    setError('')
    try {
      if (isCloudProfileAvailable() && !signal.id.startsWith('local_')) await dismissTimeSignal(signal.id)
      setSignals(dismissLocalTimeSignal(signal.id))
    } catch (cause) { setError(cause instanceof Error ? cause.message : '忽略失败') }
  }

  const savePreferences = async () => {
    setError(''); setMessage('')
    try {
      let next = preferences
      if (next.notificationsEnabled) {
        const granted = await requestTimeNotificationPermission()
        if (!granted) next = { ...next, notificationsEnabled: false }
      }
      next = saveTimePreferences(next)
      if (isCloudProfileAvailable()) next = saveTimePreferences(await updateTimePreferences(next))
      setPreferences(next)
      setMessage(next.notificationsEnabled ? '提醒偏好已保存；到期后会在非免打扰时段提醒。' : '周期偏好已保存，系统不会发送通知。')
    } catch (cause) { setError(cause instanceof Error ? cause.message : '提醒偏好保存失败') }
  }

  const recordFeedback = async (signal: DestinyTimeSignal, action: 'snoozed' | 'completed' | 'helpful' | 'not_helpful') => {
    setError('')
    try {
      if (isCloudProfileAvailable()) await sendTimeSignalFeedback(action, signal.id.startsWith('local_') ? undefined : signal.id)
      if (action === 'completed') await dismiss(signal)
      setMessage(action === 'completed' ? '已记录完成，这张卡片已收起。' : action === 'snoozed' ? '已设为稍后再看，本周期不会重复弹出通知。' : '已记录你的反馈，后续用于调整提醒节奏。')
    } catch (cause) { setError(cause instanceof Error ? cause.message : '反馈保存失败') }
  }

  const cadenceSignal = selectCadenceSignal(signals, preferences.frequency)
  const dueReviews = listAdvisorWorkspaces().filter((item) => item.status === 'active' && item.reviewDueAt && item.reviewDueAt <= Date.now())

  useEffect(() => {
    if (!cadenceSignal || cadenceSignal.id.startsWith('local_') || !isCloudProfileAvailable()) return
    const key = `yiming-time-opened-${cadenceSignal.id}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    void sendTimeSignalFeedback('opened', cadenceSignal.id).catch(() => sessionStorage.removeItem(key))
  }, [cadenceSignal])

  return (
    <main className="destiny-secondary-page min-h-screen bg-[#f6f0e4] py-10 text-[#17171B]">
      <div className="mx-auto max-w-5xl space-y-6">
        <ProductSectionTabs kind="forecast" />
        <CelestialPageHero
          variant="time"
          icon="fortune"
          eyebrow="今日运势 · 历书与个人周期"
          title="看今日气象，也看长期节奏"
          description="以老黄历式的今日宜忌为入口，结合确定性大运流年与你授权的人生背景，给出可观察、可验证的行动建议。"
          visualLabel="日月节令星历仪"
          facts={[
            { label: '今日干支', value: almanac.ganZhiDay },
            { label: '农历', value: almanac.lunarLabel },
            { label: '时区', value: 'Asia/Shanghai' },
          ]}
          action={
            <button type="button" disabled={loading} onClick={() => void recompute()}>
              <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />{loading ? '正在重算' : '按最新档案重算'}
            </button>
          }
        >
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-1 shrink-0 text-[#8a7142]" size={18} />
            <p>证据层只读：八字时间事实来自 <code>bazi-time-v1</code>，人生对象必须由你确认并授权。你可以忽略任意信号，或到<Link to="/profile" className="mx-1 font-bold text-[#8a4a2a] underline">我的档案</Link>撤回上下文授权。</p>
          </div>
        </CelestialPageHero>

        <section aria-labelledby="daily-almanac-title" className="grid gap-4 rounded-2xl border border-black/10 bg-[#fffdf8] p-6 md:grid-cols-[1.05fr_1fr_1fr] md:p-8">
          <div className="border-b border-black/10 pb-5 md:border-b-0 md:border-r md:pb-0 md:pr-7">
            <p className="text-xs font-black tracking-[0.22em] text-[#8a7142]">老黄历 · 今日</p>
            <h2 id="daily-almanac-title" className="mt-3 text-2xl font-black">{almanac.ganZhiDay}</h2>
            <p className="mt-3 text-sm leading-7 text-[#5B5960]">{almanac.solarLabel}<br />{almanac.lunarLabel}</p>
            <p className="mt-4 text-xs text-[#8a7142]">冲 {almanac.clash} · 煞 {almanac.shaDirection}{almanac.jieQi ? ` · 节气 ${almanac.jieQi}` : ''}</p>
          </div>
          <div>
            <p className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-accent)] font-black text-[var(--color-accent-ink)]">宜</p>
            <div className="mt-4 flex flex-wrap gap-2">{almanac.suitable.map((item) => <span key={item} className="rounded-full border border-[#8a7142]/25 bg-[#f1ebdf] px-3 py-2 text-sm">{item}</span>)}</div>
          </div>
          <div>
            <p className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#8c5d68] bg-[#8c5d68]/40 font-black">忌</p>
            <div className="mt-4 flex flex-wrap gap-2">{almanac.avoid.map((item) => <span key={item} className="rounded-full border border-[#8c5d68]/40 bg-[#8c5d68]/10 px-3 py-2 text-sm">{item}</span>)}</div>
          </div>
        </section>

        {message ? <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{message}</p> : null}
        {error ? <p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p> : null}
        {dueReviews.length ? <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#C55220]/25 bg-[#fffdf8] p-5"><div><p className="text-xs font-black tracking-[0.2em] text-[#C55220]">本阶段待回顾</p><p className="mt-2 font-black">{dueReviews[0].title}{dueReviews.length > 1 ? `，另有 ${dueReviews.length - 1} 项` : ''}</p></div><Link to="/advisor/conversations/workspaces" className="rounded-lg bg-[#17171B] px-4 py-3 text-sm font-bold text-white">前往复盘</Link></section> : null}

        <section className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <div className="rounded-2xl bg-[#17171B] p-7 text-[#f7f0dd]">
            <p className="text-xs font-black tracking-[0.24em] text-[#cfb66d]">{preferences.frequency === 'daily' ? '今天只做这一步' : preferences.frequency === 'weekly' ? '本周卡片' : preferences.frequency === 'stage' ? '阶段回顾' : '周期卡片已关闭'}</p>
            {cadenceSignal ? (
              <>
                <h2 className="mt-4 text-2xl font-black">{cadenceSignal.title}</h2>
                <p className="mt-4 leading-7 text-[#d8d1c5]">{cadenceSignal.summary}</p>
                <div className="mt-5 flex flex-wrap gap-3 text-xs">
                  <button type="button" onClick={() => void recordFeedback(cadenceSignal, 'completed')} className="rounded-lg bg-[#f7f0dd] px-4 py-2 font-bold text-[#17171B]">我完成了</button>
                  <button type="button" onClick={() => void recordFeedback(cadenceSignal, 'snoozed')} className="rounded-lg border border-white/25 px-4 py-2">稍后再看</button>
                  <button type="button" onClick={() => void recordFeedback(cadenceSignal, 'helpful')} className="rounded-lg border border-white/25 px-4 py-2">有帮助</button>
                  <button type="button" onClick={() => void recordFeedback(cadenceSignal, 'not_helpful')} className="rounded-lg border border-white/25 px-4 py-2">不适合我</button>
                </div>
              </>
            ) : <p className="mt-4 leading-7 text-[#bbb]">你已关闭周期卡片。阶段信号仍可手动查看，不会主动提醒。</p>}
          </div>

          <div className="rounded-2xl border border-black/10 bg-[#fffdf8] p-6">
            <h2 className="text-lg font-black">提醒频率与免打扰</h2>
            <label className="mt-4 block text-sm font-bold text-[#5B5960]">频率
              <select value={preferences.frequency} onChange={(event) => setPreferences((current) => ({ ...current, frequency: event.target.value as TimeFrequency, notificationsEnabled: event.target.value === 'off' ? false : current.notificationsEnabled }))} className="mt-2 w-full rounded-lg border border-black/15 bg-white px-3 py-2">
                <option value="off">关闭周期卡片</option><option value="stage">仅阶段回顾</option><option value="weekly">每周一次（默认）</option><option value="daily">每日一次</option>
              </select>
            </label>
            <label className="mt-4 flex items-center gap-2 text-sm text-[#5B5960]"><input type="checkbox" disabled={preferences.frequency === 'off'} checked={preferences.notificationsEnabled} onChange={(event) => setPreferences((current) => ({ ...current, notificationsEnabled: event.target.checked }))} />允许 PWA/浏览器通知</label>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-[#5B5960]">
              <label>免打扰开始<select value={preferences.quietStart} onChange={(event) => setPreferences((current) => ({ ...current, quietStart: Number(event.target.value) }))} className="mt-2 w-full rounded-lg border border-black/15 bg-white px-2 py-2">{Array.from({ length: 24 }, (_, hour) => <option key={hour} value={hour}>{String(hour).padStart(2, '0')}:00</option>)}</select></label>
              <label>免打扰结束<select value={preferences.quietEnd} onChange={(event) => setPreferences((current) => ({ ...current, quietEnd: Number(event.target.value) }))} className="mt-2 w-full rounded-lg border border-black/15 bg-white px-2 py-2">{Array.from({ length: 24 }, (_, hour) => <option key={hour} value={hour}>{String(hour).padStart(2, '0')}:00</option>)}</select></label>
            </div>
            <button type="button" onClick={() => void savePreferences()} className="mt-5 w-full rounded-lg bg-[#8a4a2a] px-4 py-3 font-bold text-white">保存提醒设置</button>
            <p className="mt-3 text-xs leading-5 text-[#888]">当前固定使用 Asia/Shanghai。系统在你再次打开 PWA 时补偿错过提醒，不会在免打扰时段补发轰炸。</p>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          {signals.length === 0 && !loading ? (
            <div className="rounded-2xl border border-black/10 bg-white/60 p-8 md:col-span-2">
              <h2 className="text-xl font-black">尚无可用阶段信号</h2>
              <p className="mt-3 text-[#5B5960]">补全出生档案后再重算；没有确定性时间底座时，系统不会编造阶段判断。</p>
              <Link to="/profile" className="mt-5 inline-flex rounded-lg bg-[#8a4a2a] px-4 py-3 font-bold text-white">前往我的档案</Link>
            </div>
          ) : signals.map((signal) => {
            const style = TYPE_COPY[signal.signalType]
            return (
              <article key={signal.id} className="rounded-2xl border border-black/10 bg-[#fffdf8] p-6 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className={`text-xs font-black tracking-[0.2em] ${style.color}`}>{style.label} · {WINDOW_LABEL[signal.window]}</p>
                    <h2 className="mt-3 text-xl font-black">{signal.title}</h2>
                  </div>
                  <button type="button" onClick={() => void dismiss(signal)} className="shrink-0 text-xs text-[#777] underline">忽略</button>
                </div>
                <p className="mt-4 leading-7 text-[#5B5960]">{signal.summary}</p>
                <div className="mt-5 border-t border-black/10 pt-4">
                  <p className="text-xs font-black text-[#777]">依据</p>
                  {signal.evidence.map((item) => <p key={`${item.kind}:${item.ref}`} className="mt-2 text-xs text-[#777]">{item.label}{item.version ? ` · ${item.version}` : ''}</p>)}
                  <p className="mt-3 text-[11px] text-[#999]">有效至 {new Date(signal.endsAt).toLocaleString()} · {signal.policyVersion}</p>
                  <div className="mt-3 flex gap-3 text-xs"><button type="button" onClick={() => void recordFeedback(signal, 'completed')} className="font-bold text-[#8a4a2a] underline">标记完成</button><button type="button" onClick={() => void recordFeedback(signal, 'helpful')} className="text-[#777] underline">有帮助</button></div>
                </div>
              </article>
            )
          })}
        </section>
      </div>
    </main>
  )
}

export default StagePage
