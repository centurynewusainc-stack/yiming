import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getAnonymousBirthProfile, saveAnonymousBirthProfile } from '../core/anonymousProfile'
import { getConsultationPreferences, saveConsultationPreferences } from '../core/consultationPreferences'
import { hasSubstantialChartText, readSubstantialChartString } from '../games/shared/chartString'
import CelestialPageHero from '../components/ambient/CelestialPageHero'
import { CategoryActionHint } from './CategoryActionHint'
import ConsultationStepper from './ConsultationStepper'
import { posterHookForCategory } from './categoryActionPlan'
import { categoryLabel } from './reportTemplate'
import { createConsultationThread } from './service'
import type { ConsultationBirthInfo, ConsultationCategory, PreferredStyle } from './types'
import { HistoricalCaseInsight } from '../portals/HistoricalCaseInsight'
import type { EinsteinCaseTopic } from '../core/historicalCase'

const categories: Array<{ value: ConsultationCategory; label: string; description: string }> = [
  {
    value: 'relationship',
    label: categoryLabel('relationship'),
    description: `关系走向、复合可能、沟通策略 · ${posterHookForCategory('relationship')}`,
  },
  {
    value: 'career',
    label: categoryLabel('career'),
    description: `岗位机会、合作判断、方向取舍 · ${posterHookForCategory('career')}`,
  },
  {
    value: 'wealth',
    label: categoryLabel('wealth'),
    description: `收益窗口、风险边界、资源配置 · ${posterHookForCategory('wealth')}`,
  },
  {
    value: 'family',
    label: categoryLabel('family'),
    description: `家人沟通、居住安排、责任边界 · ${posterHookForCategory('family')}`,
  },
  { value: 'fortune', label: categoryLabel('fortune'), description: `近期整体节奏、优先观察点 · ${posterHookForCategory('fortune')}` },
  {
    value: 'dream',
    label: categoryLabel('dream'),
    description: `梦境象征与当下心念梳理 · ${posterHookForCategory('dream')}`,
  },
]

const styleOptions: Array<{ value: PreferredStyle; label: string }> = [
  { value: 'professional', label: '专业清晰' },
  { value: 'gentle', label: '温和安抚' },
  { value: 'deep', label: '深入分析' },
]

const focusOptions = ['结果判断', '对方态度', '行动建议', '时间节点', '风险提醒']

const ConsultationStartPage = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const incoming = new URLSearchParams(location.search)
  const savedProfile = getAnonymousBirthProfile()
  const savedPrefs = getConsultationPreferences()
  const incomingCategory = incoming.get('category')
  const [category, setCategory] = useState<ConsultationCategory>(
    categories.some((item) => item.value === incomingCategory)
      ? incomingCategory as ConsultationCategory
      : savedPrefs.lastCategory ?? 'relationship',
  )
  const [question, setQuestion] = useState(() => (incoming.get('question') || '').trim().slice(0, 1000))
  const [background, setBackground] = useState('')
  const [focusAreas, setFocusAreas] = useState<string[]>(
    savedPrefs.focusAreas.length > 0 ? savedPrefs.focusAreas : ['行动建议'],
  )
  const [preferredStyle, setPreferredStyle] = useState<PreferredStyle>(savedPrefs.preferredStyle)
  const [gender, setGender] = useState<ConsultationBirthInfo['gender']>(savedProfile?.gender)
  const [birthDate, setBirthDate] = useState(savedProfile?.birthDate ?? '')
  const [birthTime, setBirthTime] = useState(savedProfile?.birthTime ?? '12:00')
  const [birthPlace, setBirthPlace] = useState(savedProfile?.birthPlace ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    // 从档案页返回时重读本机出生信息，避免表单旧值覆盖刚补全的档案
    const profile = getAnonymousBirthProfile()
    setGender(profile?.gender)
    setBirthDate(profile?.birthDate ?? '')
    setBirthTime(profile?.birthTime ?? '12:00')
    setBirthPlace(profile?.birthPlace ?? '')
  }, [location.key])

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const nextCategory = params.get('category')
    const nextQuestion = (params.get('question') || '').trim().slice(0, 1000)
    if (categories.some((item) => item.value === nextCategory)) setCategory(nextCategory as ConsultationCategory)
    if (nextQuestion) setQuestion(nextQuestion)
  }, [location.search])

  const canSubmit =
    question.trim().length >= 6 && hasSubstantialChartText(question.trim()) && !submitting
  const historicalTopic = category === 'dream' ? null : category as EinsteinCaseTopic

  const toggleFocusArea = (focusArea: string) => {
    setFocusAreas((currentFocusAreas) =>
      currentFocusAreas.includes(focusArea)
        ? currentFocusAreas.filter((item) => item !== focusArea)
        : [...currentFocusAreas, focusArea],
    )
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!canSubmit) {
      return
    }

    setSubmitting(true)
    setSubmitError('')

    try {
      const substantialBirthPlace = readSubstantialChartString(birthPlace)
      const birthInfo: ConsultationBirthInfo | undefined =
        birthDate || gender || birthPlace
          ? {
              ...(gender ? { gender } : {}),
              ...(birthDate ? { birthDate } : {}),
              ...(birthTime ? { birthTime } : {}),
              ...(substantialBirthPlace ? { birthPlace: substantialBirthPlace } : {}),
            }
          : undefined

      if (birthInfo?.birthDate && birthInfo.gender) {
        saveAnonymousBirthProfile(birthInfo)
      }

      saveConsultationPreferences({
        preferredStyle,
        focusAreas,
        lastCategory: category,
        lastMethod: savedPrefs.lastMethod,
      })

      const thread = await createConsultationThread({
        category,
        question: question.trim(),
        background: readSubstantialChartString(background) ?? '',
        focusAreas,
        preferredStyle,
        birthInfo,
      })

      navigate(`/consultation/${thread.id}/method`)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : '保存咨询失败，请稍后重试')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-black pb-28 pt-6 text-white md:py-12">
      <div className="mx-auto max-w-5xl space-y-5 px-1 md:space-y-8 md:px-0">
        <ConsultationStepper current="intake" />
        <CelestialPageHero
          variant="oracle"
          icon="advisor"
          eyebrow="AI 人生顾问 · 先定问题，再选方法"
          title="把复杂处境整理成一次可执行的判断"
          description="请用具体问题描述现在最需要判断的事项。系统先理解问题，再选择合适方法，并把结论落到现实行动。"
          visualLabel="紫晶顾问轨道核心"
          facts={[
            { label: '第一步', value: '明确问题' },
            { label: '第二步', value: '推荐方法' },
            { label: '第三步', value: '生成报告' },
          ]}
        />

        {historicalTopic ? <HistoricalCaseInsight topic={historicalTopic} /> : null}

        <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <section className="rounded-xl border border-black/10 bg-[#fffdf8] p-6">
            <h2 className="mb-4 text-xl font-bold">选择咨询方向</h2>
            <div className="space-y-3">
              {categories.map((item) => {
                const selected = category === item.value

                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setCategory(item.value)}
                    className={`w-full rounded-xl border p-4 text-left transition duration-300 ${
                      selected
                        ? 'border-[#FF9900] bg-[#FF9900]/15 shadow-lg shadow-[#FF9900]/10'
                        : 'border-[#333333] bg-[#151515] hover:border-[#FF9900]/60'
                    }`}
                  >
                    <span className="block font-semibold text-white">{item.label}</span>
                    <span className="mt-1 block text-sm text-[#999999]">{item.description}</span>
                  </button>
                )
              })}
            </div>
            <CategoryActionHint category={category} className="mt-4 text-sm leading-7 text-[#AAAAAA]" />
          </section>

          <section className="space-y-5 rounded-xl border border-black/10 bg-[#fffdf8] p-6">
            <label className="block">
              <span className="mb-2 block font-semibold text-white">你的核心问题</span>
              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                rows={4}
                placeholder="例如：我是否应该接受这次新的合作机会？"
                className="w-full resize-none rounded-xl border border-[#333333] bg-black p-4 text-white outline-none transition focus:border-[#FF9900]"
              />
              <span className="mt-2 block text-sm text-[#999999]">至少输入 6 个字符，越具体越容易得到清晰判断。</span>
            </label>

            {category === 'dream' ? (
              <p role="status" className="rounded-xl border border-[#FF9900]/30 bg-[#FF9900]/10 p-3 text-sm leading-7 text-[#FFD699]">
                解梦会抓核心意象与醒后情绪底色，当作象征提醒与可执行动作，不是预言吉凶。
              </p>
            ) : null}

            <label className="block">
              <span className="mb-2 block font-semibold text-white">补充背景</span>
              <textarea
                value={background}
                onChange={(event) => setBackground(event.target.value)}
                rows={3}
                placeholder="可以补充时间压力、相关人物、已有进展或你担心的风险。"
                className="w-full resize-none rounded-xl border border-[#333333] bg-black p-4 text-white outline-none transition focus:border-[#FF9900]"
              />
            </label>

            <div className="rounded-xl border border-[#333333] bg-[#151515] p-4">
              <p className="mb-3 font-semibold text-white">出生信息（八字相关，可选）</p>
              {(category === 'fortune' || category === 'career' || category === 'family') &&
              !(gender && birthDate) ? (
                <p role="status" className="mb-3 rounded-xl border border-[#FF9900]/30 bg-[#FF9900]/10 p-3 text-sm text-[#FFD699]">
                  综合运势、长期事业或家庭角色议题更常落到八字；未填性别与出生日期时，排盘会被跳过。
                </p>
              ) : null}
              <div className="grid gap-3 md:grid-cols-2">
                <label className="block text-sm">
                  <span className="mb-1 block text-[#AAAAAA]">性别</span>
                  <select
                    value={gender ?? ''}
                    onChange={(event) =>
                      setGender((event.target.value || undefined) as ConsultationBirthInfo['gender'])
                    }
                    className="w-full rounded-lg border border-[#333333] bg-black px-3 py-2 text-white outline-none focus:border-[#FF9900]"
                  >
                    <option value="">未填写</option>
                    <option value="female">女</option>
                    <option value="male">男</option>
                    <option value="other">其他</option>
                  </select>
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block text-[#AAAAAA]">出生日期（公历）</span>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(event) => setBirthDate(event.target.value)}
                    className="w-full rounded-lg border border-[#333333] bg-black px-3 py-2 text-white outline-none focus:border-[#FF9900]"
                  />
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block text-[#AAAAAA]">出生时间</span>
                  <input
                    type="time"
                    value={birthTime}
                    onChange={(event) => setBirthTime(event.target.value)}
                    className="w-full rounded-lg border border-[#333333] bg-black px-3 py-2 text-white outline-none focus:border-[#FF9900]"
                  />
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block text-[#AAAAAA]">出生地（存档，本版不校正真太阳时）</span>
                  <input
                    value={birthPlace}
                    onChange={(event) => setBirthPlace(event.target.value)}
                    placeholder="例如：上海"
                    className="w-full rounded-lg border border-[#333333] bg-black px-3 py-2 text-white outline-none focus:border-[#FF9900]"
                  />
                </label>
              </div>
            </div>

            <div>
              <p className="mb-3 font-semibold text-white">表达风格</p>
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

            <div>
              <p className="mb-3 font-semibold text-white">重点关注</p>
              <div className="flex flex-wrap gap-3">
                {focusOptions.map((focusArea) => {
                  const selected = focusAreas.includes(focusArea)

                  return (
                    <button
                      key={focusArea}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleFocusArea(focusArea)}
                      className={`rounded-full border px-4 py-2 text-sm transition ${
                        selected
                          ? 'border-[#FF9900] bg-[#FF9900] text-black'
                          : 'border-[#333333] bg-[#151515] text-[#CCCCCC] hover:border-[#FF9900] hover:text-white'
                      }`}
                    >
                      {focusArea}
                    </button>
                  )
                })}
              </div>
            </div>

            {submitError ? (
              <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
                {submitError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={!canSubmit}
              className="hidden w-full rounded-xl bg-gradient-to-r from-[#FF9900] to-[#E68A00] px-6 py-4 font-bold text-black shadow-lg shadow-[#FF9900]/20 transition hover:from-[#E68A00] hover:to-[#CC7700] disabled:cursor-not-allowed disabled:opacity-50 md:block"
            >
              {submitting ? '正在建立咨询...' : '生成方法推荐'}
            </button>

            <div className="page-action-bar-mobile fixed inset-x-0 bottom-0 z-30 border-t border-black/10 bg-[#f6f0e4]/92 px-4 py-3 backdrop-blur md:hidden">
              <button
                type="submit"
                disabled={!canSubmit}
                className="mx-auto block w-full max-w-lg rounded-2xl bg-gradient-to-r from-[#FF9900] to-[#E68A00] px-6 py-4 font-black text-black shadow-lg shadow-[#FF9900]/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? '正在建立咨询...' : '生成方法推荐'}
              </button>
            </div>
          </section>
        </form>
      </div>
    </main>
  )
}

export default ConsultationStartPage
