import {
  BookOpenCheck,
  CalendarDays,
  Clock3,
  Database,
  MapPin,
  Sparkles,
} from 'lucide-react'
import {
  EINSTEIN_CASE_SUBJECT,
  type EinsteinCaseTopic,
  type HistoricalCaseInsight as HistoricalCaseInsightData,
} from '../core/historicalCase'
import { useHistoricalCaseInsight, useHistoricalCaseInsights } from './useHistoricalCaseInsight'
import './HistoricalCaseInsight.css'

const topicMeta: Record<EinsteinCaseTopic, { label: string; eyebrow: string; tone: string }> = {
  natal: { label: '本命格局', eyebrow: '命盘实算', tone: 'violet' },
  career: { label: '事业结构', eyebrow: '职业实算', tone: 'cyan' },
  wealth: { label: '财富结构', eyebrow: '财富实算', tone: 'gold' },
  relationship: { label: '情感模式', eyebrow: '关系实算', tone: 'rose' },
  family: { label: '家庭关系', eyebrow: '家庭实算', tone: 'green' },
  fortune: { label: '2026 流年', eyebrow: '岁运实算', tone: 'violet' },
  lifekline: { label: '百年岁运', eyebrow: '年谱实算', tone: 'gold' },
}

const readableDate = (timestamp: number) => {
  if (!timestamp) return '已写入案例档案'
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(timestamp))
}

const shorten = (value: string, limit = 270) =>
  value.length > limit ? `${value.slice(0, limit).trim()}…` : value

const CaseBirthFacts = () => (
  <div className="historical-case__facts" aria-label="案例出生资料">
    <span><CalendarDays />{EINSTEIN_CASE_SUBJECT.birthDate}</span>
    <span><Clock3 />{EINSTEIN_CASE_SUBJECT.birthTime}</span>
    <span><MapPin />{EINSTEIN_CASE_SUBJECT.birthPlace}</span>
  </div>
)

const FourPillars = () => (
  <div className="historical-case__pillars" aria-label="确定性八字四柱">
    {EINSTEIN_CASE_SUBJECT.fourPillars.map((pillar, index) => (
      <span key={pillar}>
        <small>{['年柱', '月柱', '日柱', '时柱'][index]}</small>
        <strong>{pillar}</strong>
      </span>
    ))}
    <span className="historical-case__day-master">
      <small>日主</small>
      <strong>{EINSTEIN_CASE_SUBJECT.dayMaster}</strong>
    </span>
  </div>
)

const CaseHeader = ({ topic }: { topic: EinsteinCaseTopic }) => {
  const meta = topicMeta[topic]
  return (
    <header className="historical-case__header">
      <span className="historical-case__seal" aria-hidden="true"><Sparkles /></span>
      <div>
        <small>{meta.eyebrow}</small>
        <h2>{EINSTEIN_CASE_SUBJECT.name} · {meta.label}</h2>
      </div>
      <strong><Database />真实实算案例 · DeepSeek</strong>
    </header>
  )
}

const CaseLoading = ({ topic }: { topic: EinsteinCaseTopic }) => (
  <section className="historical-case historical-case--loading" data-tone={topicMeta[topic].tone}>
    <CaseHeader topic={topic} />
    <div className="historical-case__loading-line"><i /><i /><i /></div>
  </section>
)

const CaseUnavailable = ({ topic }: { topic: EinsteinCaseTopic }) => (
  <section className="historical-case historical-case--unavailable" data-tone={topicMeta[topic].tone}>
    <CaseHeader topic={topic} />
    <p>这份历史案例尚未同步到公开案例档案。运行本地“爱因斯坦实算生成器”后，本页会直接读取已存储结果。</p>
  </section>
)

const CaseBody = ({ insight, compact = false }: { insight: HistoricalCaseInsightData; compact?: boolean }) => (
  <>
    {!compact ? <CaseBirthFacts /> : null}
    <FourPillars />
    <div className="historical-case__reading">
      <div>
        <small>DeepSeek 解读</small>
        <h3>{insight.title}</h3>
        <p>{shorten(insight.conclusion, compact ? 150 : 320)}</p>
      </div>
      <aside>
        <span><BookOpenCheck />程序依据</span>
        <div>{insight.basisSignals.slice(0, 4).map((signal) => <b key={signal}>{signal}</b>)}</div>
        {!compact && insight.timing ? <p>{insight.timing}</p> : null}
      </aside>
    </div>
    {!compact && (insight.explanation || insight.warnings[0]) ? (
      <details className="historical-case__details">
        <summary>查看完整计算说明</summary>
        {insight.explanation ? <p>{insight.explanation}</p> : null}
        {insight.warnings[0] ? <small>{insight.warnings[0]}</small> : null}
      </details>
    ) : null}
    {!compact && insight.modelId && insight.promptVersion && insight.calculationVersion ? (
      <div className="historical-case__provenance" aria-label="预生成解读版本">
        <span>模型 <strong>{insight.modelId}</strong></span>
        <span>Prompt <strong>{insight.promptVersion}</strong></span>
        <span>计算 <strong>{insight.calculationVersion}</strong></span>
        <span>审核 <strong>{insight.reviewedAt ? readableDate(Date.parse(insight.reviewedAt)) : readableDate(insight.updatedAt)}</strong></span>
      </div>
    ) : null}
    <footer className="historical-case__footer">
      <span>确定性排盘 → 结构化依据 → DeepSeek 解读</span>
      <small>{insight.modelId ? '本地审核快照' : 'PostgreSQL 案例档案'} · {readableDate(insight.updatedAt)}</small>
    </footer>
  </>
)

export const HistoricalCaseInsight = ({ topic }: { topic: EinsteinCaseTopic }) => {
  const { insight, unavailable } = useHistoricalCaseInsight(topic)

  if (unavailable) return <CaseUnavailable topic={topic} />
  if (!insight) return <CaseLoading topic={topic} />

  return (
    <section
      className="historical-case"
      data-tone={topicMeta[topic].tone}
      data-testid={`historical-case-${topic}`}
    >
      <CaseHeader topic={topic} />
      <CaseBody insight={insight} />
    </section>
  )
}

export const HistoricalCaseLibrary = () => {
  const { insights, unavailable } = useHistoricalCaseInsights()

  if (unavailable) return <CaseUnavailable topic="natal" />
  if (!insights.length) return <CaseLoading topic="natal" />

  return (
    <section className="historical-case-library" data-testid="historical-case-library">
      <header>
        <div><Sparkles /><span><small>同一出生资料 · 六类真实运算</small><h2>爱因斯坦实算案例档案</h2></span></div>
        <CaseBirthFacts />
      </header>
      <div className="historical-case-library__grid">
        {insights.map((insight) => (
          <article key={insight.topic} data-tone={topicMeta[insight.topic].tone}>
            <span>{topicMeta[insight.topic].eyebrow}</span>
            <CaseBody insight={insight} compact />
          </article>
        ))}
      </div>
      <p>所有卡片来自同一出生档案的确定性八字计算与已存储 DeepSeek 报告，不以人物后来成就反推结论。</p>
    </section>
  )
}
