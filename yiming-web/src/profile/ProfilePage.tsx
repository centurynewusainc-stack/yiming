import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import CelestialPageHero from '../components/ambient/CelestialPageHero'
import { getAnonymousBirthProfile, saveAnonymousBirthProfile } from '../core/anonymousProfile'
import { getAnonymousUserId } from '../core/anonymousUser'
import {
  getConsultationPreferences,
  saveConsultationPreferences,
} from '../core/consultationPreferences'
import { deleteMemoryEvent, listMemoryEvents, mergeMemoryEvents, setMemoryEventConfirmation } from '../core/memoryTimeline'
import { fetchCloudBirthProfile, fetchCloudMemoryEvents, deleteCloudMemoryEvent, isCloudProfileAvailable, saveCloudBirthProfile } from '../core/trustedDataApi'
import { isMemoryContextEnabled, setMemoryContextEnabled } from '../core/memoryConsent'
import { buildStageReview, readManualReviewReminder, scheduleManualReview } from '../core/stageReview'
import AccountSection from '../account/AccountSection'
import { CategoryActionHint } from '../consultation/CategoryActionHint'
import { formatMemoryProgramHintLine } from '../consultation/programSignals'
import { categoryLabel, methodLabel } from '../consultation/reportTemplate'
import { readSubstantialChartString } from '../games/shared/chartString'
import type { ConsultationBirthInfo, PreferredStyle } from '../consultation/types'
import { resolvePreciseBirthMoment, type BirthTimePrecision } from '../time/preciseBirthMoment'
import LifeModelSection from './LifeModelSection'
import { BirthTimePolicyPreview } from './BirthTimePolicyPreview'
import { BirthTimeSensitivityExplorer } from './BirthTimeSensitivityExplorer'
import { DestinyWorkspace } from '../portals/DestinyWorkspace'

const styleOptions: Array<{ value: PreferredStyle; label: string }> = [
  { value: 'professional', label: '专业清晰' },
  { value: 'gentle', label: '温和安抚' },
  { value: 'deep', label: '深入分析' },
]

const readProfileFormState = () => {
  const profile = getAnonymousBirthProfile()
  const prefs = getConsultationPreferences()
  return {
    gender: profile?.gender,
    birthDate: profile?.birthDate ?? '',
    birthTime: profile?.birthTime ?? '12:00',
    birthPlace: profile?.birthPlace ?? '',
    timezoneId: profile?.preciseBirth?.timezoneId ?? 'Asia/Shanghai',
    latitude: profile?.preciseBirth?.location?.latitude?.toString() ?? '',
    longitude: profile?.preciseBirth?.location?.longitude?.toString() ?? '',
    altitudeMeters: profile?.preciseBirth?.location?.altitudeMeters?.toString() ?? '',
    timePrecision: profile?.preciseBirth?.timePrecision ?? 'exact' as BirthTimePrecision,
    uncertaintyMinutes: profile?.preciseBirth?.uncertaintyMinutes?.toString() ?? '',
    preferredStyle: prefs.preferredStyle,
    habitMethod: prefs.lastMethod,
    habitCategory: prefs.lastCategory,
    memoryEvents: listMemoryEvents().slice(0, 12),
  }
}

const ProfilePage = () => {
  const location = useLocation()
  const initial = readProfileFormState()
  const [gender, setGender] = useState<ConsultationBirthInfo['gender']>(initial.gender)
  const [birthDate, setBirthDate] = useState(initial.birthDate)
  const [birthTime, setBirthTime] = useState(initial.birthTime)
  const [birthPlace, setBirthPlace] = useState(initial.birthPlace)
  const [timezoneId, setTimezoneId] = useState(initial.timezoneId)
  const [latitude, setLatitude] = useState(initial.latitude)
  const [longitude, setLongitude] = useState(initial.longitude)
  const [altitudeMeters, setAltitudeMeters] = useState(initial.altitudeMeters)
  const [timePrecision, setTimePrecision] = useState<BirthTimePrecision>(initial.timePrecision)
  const [uncertaintyMinutes, setUncertaintyMinutes] = useState(initial.uncertaintyMinutes)
  const [ambiguousTime, setAmbiguousTime] = useState<'reject' | 'earlier' | 'later'>('reject')
  const [preferredStyle, setPreferredStyle] = useState<PreferredStyle>(initial.preferredStyle)
  const [habitMethod, setHabitMethod] = useState(initial.habitMethod)
  const [habitCategory, setHabitCategory] = useState(initial.habitCategory)
  const [memoryEvents, setMemoryEvents] = useState(initial.memoryEvents)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [memoryConsent, setMemoryConsent] = useState(isMemoryContextEnabled())
  const [reviewReminder, setReviewReminder] = useState(readManualReviewReminder())

  useEffect(() => {
    // 从咨询/记录页返回时重读本机档案与时间线，避免 history 复用实例仍显示离开前快照
    const next = readProfileFormState()
    setGender(next.gender)
    setBirthDate(next.birthDate)
    setBirthTime(next.birthTime)
    setBirthPlace(next.birthPlace)
    setTimezoneId(next.timezoneId); setLatitude(next.latitude); setLongitude(next.longitude); setAltitudeMeters(next.altitudeMeters); setTimePrecision(next.timePrecision); setUncertaintyMinutes(next.uncertaintyMinutes)
    setPreferredStyle(next.preferredStyle)
    setHabitMethod(next.habitMethod)
    setHabitCategory(next.habitCategory)
    setMemoryEvents(next.memoryEvents)
    if (isCloudProfileAvailable()) void Promise.all([fetchCloudBirthProfile(), fetchCloudMemoryEvents()]).then(([cloudProfile, cloudEvents]) => {
      if (cloudProfile) {
        saveAnonymousBirthProfile(cloudProfile)
        setGender(cloudProfile.gender); setBirthDate(cloudProfile.birthDate ?? ''); setBirthTime(cloudProfile.birthTime ?? '12:00'); setBirthPlace(cloudProfile.birthPlace ?? '')
        setTimezoneId(cloudProfile.preciseBirth?.timezoneId ?? 'Asia/Shanghai'); setLatitude(cloudProfile.preciseBirth?.location?.latitude?.toString() ?? ''); setLongitude(cloudProfile.preciseBirth?.location?.longitude?.toString() ?? ''); setAltitudeMeters(cloudProfile.preciseBirth?.location?.altitudeMeters?.toString() ?? ''); setTimePrecision(cloudProfile.preciseBirth?.timePrecision ?? 'exact'); setUncertaintyMinutes(cloudProfile.preciseBirth?.uncertaintyMinutes?.toString() ?? '')
      }
      setMemoryEvents(mergeMemoryEvents(cloudEvents).slice(0, 12))
    }).catch(() => undefined)
  }, [location.key])

  const removeMemory = async (id: string) => {
    deleteMemoryEvent(id)
    setMemoryEvents(listMemoryEvents().slice(0, 12))
    if (isCloudProfileAvailable()) await deleteCloudMemoryEvent(id)
  }

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')
    setError('')

    try {
      saveConsultationPreferences({
        ...getConsultationPreferences(),
        preferredStyle,
      })

      if (birthDate || gender) {
        if (!birthDate || !gender) {
          throw new Error('请至少填写性别与公历出生日期')
        }

        const substantialBirthPlace = readSubstantialChartString(birthPlace)
        if ((latitude && !longitude) || (!latitude && longitude)) throw new Error('经纬度必须同时填写')
        const hasCoordinates = Boolean(latitude && longitude)
        const preciseBirth = resolvePreciseBirthMoment({
          localDate: birthDate,
          localTime: birthTime || '12:00',
          timezoneId,
          timePrecision,
          ...(uncertaintyMinutes ? { uncertaintyMinutes: Number(uncertaintyMinutes) } : {}),
          ...(hasCoordinates ? { location: {
            ...(substantialBirthPlace ? { name: substantialBirthPlace } : {}),
            latitude: Number(latitude), longitude: Number(longitude),
            ...(altitudeMeters ? { altitudeMeters: Number(altitudeMeters) } : {}),
            source: 'user' as const, precision: 'city' as const,
          } } : {}),
          ambiguousTime,
        })
        const nextProfile = {
          gender,
          birthDate,
          birthTime: birthTime || '12:00',
          ...(substantialBirthPlace ? { birthPlace: substantialBirthPlace } : {}),
          preciseBirth,
        }
        saveAnonymousBirthProfile(nextProfile)
        if (isCloudProfileAvailable()) await saveCloudBirthProfile(nextProfile)
        setMessage(isCloudProfileAvailable() ? '已保存本机与云端档案，后续咨询会自动预填。' : '已保存本机档案与表达风格，后续咨询会自动预填。')
      } else {
        setMessage('已保存本机表达风格。')
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : '保存失败')
    }
  }

  return (
    <DestinyWorkspace tone="gold">
      <div className="min-h-screen bg-transparent py-6 text-white">
      <div className="mx-auto max-w-5xl space-y-6">
        <CelestialPageHero
          variant="archive"
          icon="profile"
          eyebrow="我的命理档案 · 可信时间底座"
          title="先把出生信息沉淀下来"
          description="出生时间、地点、时区与坐标共同构成排盘底座；档案同时连接咨询记录、人生事件与后续阶段复盘。"
          visualLabel="星图记忆档案核心"
          facts={[
            { label: '档案状态', value: gender && birthDate ? '基础信息已填' : '等待补全' },
            { label: '表达风格', value: styleOptions.find((item) => item.value === preferredStyle)?.label ?? preferredStyle },
            { label: '同步方式', value: isCloudProfileAvailable() ? '本机与云端' : '本机匿名' },
          ]}
        >
          <p className="mt-3 text-sm text-[#7a7368]">
            匿名 ID：{getAnonymousUserId() ?? '尚未生成（保存档案时自动创建）'}
          </p>
          {habitMethod || habitCategory ? (
            <p className="mt-3 text-sm text-[#5B5960]">
              本机咨询习惯：
              {habitMethod ? (
                <span className="ml-2 rounded-full border border-[#a84b2a]/25 px-2 py-0.5 text-[#8a4a2a]">
                  {methodLabel(habitMethod)}
                </span>
              ) : null}
              {habitCategory ? (
                <span className="ml-2 rounded-full border border-[#a84b2a]/25 px-2 py-0.5 text-[#8a4a2a]">
                  {categoryLabel(habitCategory)}
                </span>
              ) : null}
            </p>
          ) : null}
          {habitCategory ? (
            <CategoryActionHint category={habitCategory} className="mt-3 text-sm leading-7 text-[#AAAAAA]" />
          ) : null}
          <p className="mt-3 text-sm text-[#5B5960]">
            本机表达风格：
            <span className="ml-2 rounded-full border border-[#a84b2a]/25 px-2 py-0.5 text-[#8a4a2a]">
              {styleOptions.find((item) => item.value === preferredStyle)?.label ?? preferredStyle}
            </span>
          </p>
        </CelestialPageHero>

        <AccountSection />

        <form onSubmit={handleSave} className="rounded-[2rem] border border-[#333333] bg-[#0B0B0B] p-8">
          <h2 className="mb-6 text-2xl font-bold">出生信息</h2>
          <div className="mb-6">
            <p className="mb-3 text-sm text-[#AAAAAA]">表达风格</p>
            <div className="flex flex-wrap gap-3">
              {styleOptions.map((option) => {
                const selected = preferredStyle === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setPreferredStyle(option.value)}
                    className={`rounded-full border px-4 py-2 text-sm transition ${
                      selected
                        ? 'border-[#FF9900] bg-[#FF9900] text-black'
                        : 'border-[#333333] bg-[#151515] text-[#CCCCCC] hover:border-[#FF9900] hover:text-white'
                    }`}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm text-[#AAAAAA]">性别</span>
              <select
                value={gender ?? ''}
                onChange={(event) => setGender((event.target.value || undefined) as ConsultationBirthInfo['gender'])}
                className="w-full rounded-xl border border-[#333333] bg-black px-4 py-3 outline-none focus:border-[#FF9900]"
              >
                <option value="">未填写</option>
                <option value="female">女</option>
                <option value="male">男</option>
                <option value="other">其他</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-[#AAAAAA]">出生日期（公历）</span>
              <input
                type="date"
                value={birthDate}
                onChange={(event) => setBirthDate(event.target.value)}
                className="w-full rounded-xl border border-[#333333] bg-black px-4 py-3 outline-none focus:border-[#FF9900]"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-[#AAAAAA]">出生时间</span>
              <input
                type="time"
                value={birthTime}
                onChange={(event) => setBirthTime(event.target.value)}
                className="w-full rounded-xl border border-[#333333] bg-black px-4 py-3 outline-none focus:border-[#FF9900]"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-[#AAAAAA]">出生地</span>
              <input
                value={birthPlace}
                onChange={(event) => setBirthPlace(event.target.value)}
                placeholder="例如：上海"
                className="w-full rounded-xl border border-[#333333] bg-black px-4 py-3 outline-none focus:border-[#FF9900]"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-[#AAAAAA]">IANA 时区</span>
              <input value={timezoneId} onChange={(event) => setTimezoneId(event.target.value)} placeholder="Asia/Shanghai" className="w-full rounded-xl border border-[#333333] bg-black px-4 py-3 outline-none focus:border-[#FF9900]" />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-[#AAAAAA]">出生时间精度</span>
              <select value={timePrecision} onChange={(event) => setTimePrecision(event.target.value as BirthTimePrecision)} className="w-full rounded-xl border border-[#333333] bg-black px-4 py-3 outline-none focus:border-[#FF9900]">
                <option value="exact">准确到分钟</option><option value="approximate">大约时间</option><option value="range">时间范围</option><option value="unknown">时间未知</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-[#AAAAAA]">时间误差（分钟，可选）</span>
              <input type="number" min="0" max="1440" step="1" value={uncertaintyMinutes} onChange={(event) => setUncertaintyMinutes(event.target.value)} className="w-full rounded-xl border border-[#333333] bg-black px-4 py-3 outline-none focus:border-[#FF9900]" />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-[#AAAAAA]">夏令时重复时刻</span>
              <select value={ambiguousTime} onChange={(event) => setAmbiguousTime(event.target.value as typeof ambiguousTime)} className="w-full rounded-xl border border-[#333333] bg-black px-4 py-3 outline-none focus:border-[#FF9900]">
                <option value="reject">发现重复时要求确认</option><option value="earlier">选择较早时刻</option><option value="later">选择较晚时刻</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-[#AAAAAA]">纬度（北纬为正）</span>
              <input type="number" min="-90" max="90" step="0.000001" value={latitude} onChange={(event) => setLatitude(event.target.value)} className="w-full rounded-xl border border-[#333333] bg-black px-4 py-3 outline-none focus:border-[#FF9900]" />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-[#AAAAAA]">经度（东经为正）</span>
              <input type="number" min="-180" max="180" step="0.000001" value={longitude} onChange={(event) => setLongitude(event.target.value)} className="w-full rounded-xl border border-[#333333] bg-black px-4 py-3 outline-none focus:border-[#FF9900]" />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-[#AAAAAA]">海拔米数（可选）</span>
              <input type="number" min="-500" max="10000" step="1" value={altitudeMeters} onChange={(event) => setAltitudeMeters(event.target.value)} className="w-full rounded-xl border border-[#333333] bg-black px-4 py-3 outline-none focus:border-[#FF9900]" />
            </label>
          </div>

          <p className="mt-4 text-xs leading-6 text-[#888888]">出生时间与坐标属于敏感资料。系统保留原始民用时间并记录 UTC 换算轨迹；不会根据模糊地名静默猜坐标，也不会自动启用真太阳时。</p>
          <BirthTimePolicyPreview moment={getAnonymousBirthProfile()?.preciseBirth} />
          <BirthTimeSensitivityExplorer moment={getAnonymousBirthProfile()?.preciseBirth} gender={gender === 'male' || gender === 'female' ? gender : undefined} />

          {error ? (
            <p role="alert" className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
              {error}
            </p>
          ) : null}
          {message ? (
            <p className="mt-4 rounded-xl border border-[#FF9900]/30 bg-[#FF9900]/10 p-3 text-sm text-[#FFD699]">{message}</p>
          ) : null}

          <div className="mt-8 flex flex-wrap gap-3">
            <button type="submit" className="rounded-xl bg-[#FF9900] px-5 py-3 font-bold text-black transition hover:bg-[#E68A00]">
              保存本机档案与风格
            </button>
            <Link
              to="/consultation/new"
              className="inline-flex rounded-xl border border-[#FF9900]/50 px-5 py-3 font-bold text-[#FF9900] transition hover:bg-[#FF9900]/10"
            >
              去问一件事
            </Link>
          </div>
        </form>

        <LifeModelSection />

        <section className="rounded-[2rem] border border-[#333333] bg-[#0B0B0B] p-8">
          <h2 className="mb-2 text-2xl font-bold">咨询时间线</h2>
          <p className="mb-3 text-sm text-[#999999]">{buildStageReview(memoryEvents).summary}</p>
          <label className="mb-6 flex items-center gap-3 text-sm text-[#CCCCCC]">
            <input type="checkbox" checked={memoryConsent} onChange={(event) => { setMemoryConsent(event.target.checked); setMemoryContextEnabled(event.target.checked) }} />
            允许新咨询引用已确认的同类历史记忆（可随时关闭）
          </label>
          <div className="mb-6 flex items-center gap-3 text-sm text-[#999999]">
            <button type="button" onClick={() => setReviewReminder(scheduleManualReview(7))} className="rounded-lg border border-[#FF9900]/40 px-3 py-2 text-[#FF9900]">7 天后提醒我回顾</button>
            {reviewReminder ? <span>回顾时间：{new Date(reviewReminder).toLocaleString()}</span> : null}
          </div>
          {memoryEvents.length === 0 ? (
            <p className="text-[#888888]">还没有咨询事件。去问一件事后会出现在这里。</p>
          ) : (
            <ul className="space-y-3">
              {memoryEvents.map((event) => {
                const programHintLine = formatMemoryProgramHintLine(event.programHint)
                return (
                <li key={event.id} className="rounded-xl border border-[#333333] bg-[#151515] px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {event.threadId.startsWith('game_') ? (
                      <span className="font-semibold text-[#FFD699]">{event.title}</span>
                    ) : (
                      <Link to={`/records/${event.threadId}`} className="font-semibold text-[#FF9900] hover:underline">
                        {event.title}
                      </Link>
                    )}
                    <span className="text-xs text-[#888888]">{new Date(event.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="mt-1 text-sm text-[#AAAAAA]">
                    {methodLabel(event.method)} · {categoryLabel(event.category)}
                    {event.threadId.startsWith('game_') ? ' · 游戏解盘' : ''}
                  </p>
                  {programHintLine ? (
                    <p className="mt-2 text-sm text-[#FF9900]">{programHintLine}</p>
                  ) : null}
                  <CategoryActionHint
                    category={event.category}
                    className="mt-2 text-sm leading-7 text-[#888888]"
                  />
                  <button type="button" onClick={() => void removeMemory(event.id)} className="mt-2 text-xs text-red-300 hover:underline">删除这条记忆</button>
                  <button type="button" onClick={() => { setMemoryEventConfirmation(event.id, event.userConfirmed === false); setMemoryEvents(listMemoryEvents().slice(0, 12)) }} className="ml-4 mt-2 text-xs text-[#FFD699] hover:underline">{event.userConfirmed === false ? '允许咨询引用' : '不允许咨询引用'}</button>
                </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
      </div>
    </DestinyWorkspace>
  )
}

export default ProfilePage
