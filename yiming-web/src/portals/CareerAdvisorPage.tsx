import { ArrowRight, BookOpen, Crown, Search, Sparkles, Target, TrendingUp, UsersRound } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAnonymousBirthProfile } from '../core/anonymousProfile'
import { EINSTEIN_CASE_SUBJECT } from '../core/historicalCase'
import { careerFamilies, matchCareerFamilies } from '../core/careerDestinyCatalog'
import { buildPortalDestinyExperience } from '../core/portalDestinyExperience'
import { CareerAbilityRadar } from './PortalDataVisuals'
import { DestinyWorkspace } from './DestinyWorkspace'
import { useHistoricalCaseInsight } from './useHistoricalCaseInsight'

const stageIcons = [BookOpen, TrendingUp, UsersRound, Crown]

const CareerAdvisorPage = () => {
  const experience = useMemo(() => buildPortalDestinyExperience(getAnonymousBirthProfile()), [])
  const matches = useMemo(() => matchCareerFamilies(experience.abilities), [experience.abilities])
  const [selectedId, setSelectedId] = useState(matches[0]?.id || careerFamilies[0].id)
  const [query, setQuery] = useState('')
  const { insight: careerInsight } = useHistoricalCaseInsight('career')
  const activeCareerInsight = experience.reading.isDemo || experience.reading.birthDate === EINSTEIN_CASE_SUBJECT.birthDate
    ? careerInsight
    : null
  const selected = matches.find((item) => item.id === selectedId) || matches[0]
  const visibleFamilies = matches.filter((item) => `${item.name}${item.roles.join('')}`.includes(query.trim()))

  return <DestinyWorkspace tone="cyan">
    <section className="portal-career-page">
      <div className="portal-career-page__top">
        <section className="portal-career-page__radar">
          <header><div><h1 className="celestial-gold-title"><Sparkles />职业天赋星图</h1><p>{experience.reading.subjectName} · 由八字职业十神、星盘六宫与十宫结构共同映射</p></div><span>命理倾向 · 非能力测评</span></header>
          {experience.abilities.length ? <CareerAbilityRadar abilities={experience.abilities} /> : <div className="portal-career-page__missing">完善出生时刻与地点后，开启职业天赋星图</div>}
          <small>图中数值是确定性命理规则形成的倾向指数；职业选择仍要结合经历、技能与现实机会验证。</small>
        </section>
        <section className="portal-career-page__matches">
          <header><div><h2 className="celestial-gold-title"><Sparkles />优先探索方向</h2><p>不是只给三个岗位，而是先指出最值得验证的职业家族</p></div><a href="#career-atlas">查看职业全谱 <ArrowRight /></a></header>
          {activeCareerInsight ? <article className="portal-career-page__ai-verdict" data-testid="career-primary-deepseek-result">
            <span><Sparkles />爱因斯坦档案 · DeepSeek 事业实算</span>
            <h3>{activeCareerInsight.title}</h3>
            <p>{activeCareerInsight.conclusion}</p>
            <footer>{activeCareerInsight.basisSignals.slice(0, 4).map((signal) => <b key={signal}>{signal}</b>)}</footer>
          </article> : null}
          <div>{matches.slice(0, 3).map((family) => <article key={family.id} className={selected?.id === family.id ? 'is-selected' : undefined}>
            <div className="portal-career-page__ring"><strong>{family.score}</strong><small>命理契合</small></div>
            <div><header><h3>{family.name}</h3><em>{family.level}</em></header><p>{family.description}</p><span><b>{family.omen}</b>{family.roles.slice(0, 3).map((role) => <b key={role}>{role}</b>)}</span></div>
            <button type="button" onClick={() => { setSelectedId(family.id); document.querySelector('#career-path')?.scrollIntoView({ behavior: 'smooth' }) }}>查看路径</button>
          </article>)}</div>
        </section>
      </div>

      <section className="portal-career-atlas" id="career-atlas">
        <header><div><h2 className="celestial-gold-title"><Sparkles />职业全谱</h2><p>覆盖 15 个职业家族与 {careerFamilies.reduce((sum, item) => sum + item.roles.length, 0)} 个代表岗位；选择任一方向查看升迁路径</p></div><label><Search /><span className="sr-only">搜索职业</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索岗位或职业家族" /></label></header>
        <div className="portal-career-atlas__families">{visibleFamilies.map((family) => <button key={family.id} type="button" className={selected?.id === family.id ? 'is-selected' : undefined} aria-pressed={selected?.id === family.id} onClick={() => setSelectedId(family.id)}><span><strong>{family.name}</strong><em>{family.score} · {family.level}</em></span><small>{family.roles.join(' · ')}</small></button>)}</div>
      </section>

      {selected ? <section className="portal-career-page__path" id="career-path">
        <header><div><h2 className="celestial-gold-title"><Sparkles />{selected.name}升迁路径</h2><p>{selected.omen} · {selected.description}</p></div><span>可探索岗位<strong>{selected.roles.join(' · ')}</strong></span></header>
        <ol><li className="portal-career-page__start"><Target /><span>职业起点</span><strong>选一个真实岗位做小步验证</strong></li>{selected.path.map((stage, index) => { const Icon = stageIcons[index]; return <li key={stage.stage}><span className="portal-career-page__node"><Icon /></span><div><small>{stage.stage}</small><h3>{stage.title}</h3><b>{stage.period}</b><ul>{stage.actions.map((action) => <li key={action}>{action}</li>)}</ul></div></li> })}</ol>
        <Link className="portal-career-page__consult" to={`/consultation/new?category=career&question=${encodeURIComponent(`请结合我的八字、星盘和现实经历，分析${selected.name}方向，并帮我选择一个可验证岗位。`)}`}>让 AI 结合经历制定下一步 <ArrowRight /></Link>
      </section> : null}
      <p className="portal-career-page__maxim">星命只示其势，事业终成于一日日的选择与磨砺</p>
    </section>
  </DestinyWorkspace>
}

export default CareerAdvisorPage
