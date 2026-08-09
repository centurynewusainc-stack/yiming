import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  Download,
  Heart,
  HeartPulse,
  Sparkles,
  WalletCards,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getAnonymousBirthProfile } from "../core/anonymousProfile";
import { EINSTEIN_CASE_SUBJECT } from "../core/historicalCase";
import {
  buildPortalDestinyExperience,
  type FortuneDomain,
} from "../core/portalDestinyExperience";
import { DestinyWorkspace } from "./DestinyWorkspace";
import { FortuneTrendCurve } from "./PortalDataVisuals";
import { ProductSectionTabs } from "./ProductSectionTabs";
import { useHistoricalCaseInsight } from "./useHistoricalCaseInsight";

const scoreIcons: Record<FortuneDomain, typeof Sparkles> = {
  overall: Sparkles,
  career: BriefcaseBusiness,
  wealth: WalletCards,
  relationship: Heart,
  health: HeartPulse,
};

const AnnualForecastPage = () => {
  const experience = useMemo(
    () => buildPortalDestinyExperience(getAnonymousBirthProfile()),
    [],
  );
  const currentYear = experience.reading.current.year;
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const { insight: fortuneInsight } = useHistoricalCaseInsight("fortune");
  const activeFortuneInsight =
    experience.reading.isDemo ||
    experience.reading.birthDate === EINSTEIN_CASE_SUBJECT.birthDate
      ? fortuneInsight
      : null;
  const selected =
    experience.annual.find((item) => item.year === selectedYear) ||
    experience.annual[3];

  return (
    <DestinyWorkspace tone="violet">
      <ProductSectionTabs kind="forecast" />
      <section className="portal-annual-page">
        <aside className="portal-annual-page__years">
          <header>
            <h1 className="celestial-gold-title">年份选择</h1>
            <p>{experience.reading.subjectName} · 看见岁运如何在时间里展开</p>
          </header>
          <div>
            {experience.annual
              .slice()
              .reverse()
              .map((item) => (
                <button
                  key={item.year}
                  type="button"
                  className={item.year === selected.year ? "is-active" : ""}
                  onClick={() => setSelectedYear(item.year)}
                >
                  <span>
                    <strong>{item.year}</strong>
                    <small>{item.ganZhi}年</small>
                  </span>
                  <i />
                </button>
              ))}
          </div>
          <Link to="/forecast/timeline">
            <CalendarDays />
            更多年份 <ArrowRight />
          </Link>
        </aside>

        <section className="portal-annual-page__curve">
          <header>
            <div>
              <h2 className="celestial-gold-title">流年运势曲线</h2>
              <p>以你的出生四柱为起点，观察每一年的岁运起伏</p>
            </div>
            <span>
              <i />
              综合节奏 <i />
              年度走势
            </span>
          </header>
          <FortuneTrendCurve
            readings={experience.annual}
            selectedYear={selected.year}
          />
          <div className="portal-annual-page__curve-footer">
            {selected.scores.slice(1).map((item) => (
              <span key={item.domain}>
                {item.label}
                <b>{item.score}</b>
              </span>
            ))}
          </div>
          <p>
            曲线呈现流年节奏的强弱变化，适合用来安排关注重点；真正的选择，仍要回到当下的处境与行动。
          </p>
        </section>

        <aside className="portal-annual-page__report">
          <header>
            <div>
              <strong>{selected.year}</strong>
              <span>{selected.ganZhi}年</span>
            </div>
            <em>{selected.year === currentYear ? "当前流年" : "选择年份"}</em>
          </header>
          <p>
            {experience.reading.current.daYun.ganZhi}大运下的{selected.ganZhi}
            流年；天干角色为{selected.tenGod}。
          </p>
          <section className="portal-annual-page__overall">
            <div>
              <span>综合运势</span>
              <strong>
                {selected.overall}
                <small>/100</small>
              </strong>
            </div>
            <div>
              <h2>{selected.year === currentYear && activeFortuneInsight ? "DeepSeek 实算判断" : "整体运势评价"}</h2>
              <p>{selected.year === currentYear && activeFortuneInsight ? activeFortuneInsight.conclusion : selected.scores[0].summary}</p>
              <b>{selected.year === currentYear && activeFortuneInsight ? "程序排盘 + AI 解读" : selected.scores[0].level}</b>
            </div>
          </section>
          <div className="portal-annual-page__scores">
            {selected.scores.slice(1).map((item) => {
              const Icon = scoreIcons[item.domain];
              return (
                <article key={item.domain}>
                  <span>
                    <Icon />
                  </span>
                  <div>
                    <header>
                      <h3>{item.label}</h3>
                      <strong>
                        {item.score}
                        <small>/100</small>
                      </strong>
                      <em>{item.level}</em>
                    </header>
                    <progress max="100" value={item.score} />
                    <p>{item.summary}</p>
                  </div>
                </article>
              );
            })}
          </div>
          <details>
            <summary>查看流年脉络</summary>
            <p>
              流年十神：{selected.tenGod}；本命地支作用：
              {selected.relations.length
                ? selected.relations
                    .map(
                      (item) =>
                        `${item.natalPillar}${item.natalBranch}${item.kind}`,
                    )
                    .join("、")
                : "这一年未见明显冲合刑害半合"}
              。
            </p>
          </details>
          {selected.year === currentYear && activeFortuneInsight ? (
            <div className="portal-annual-page__evidence" data-testid="annual-primary-deepseek-result">
              <span>本年实算依据</span>
              {activeFortuneInsight.basisSignals.slice(0, 4).map((signal) => <b key={signal}>{signal}</b>)}
            </div>
          ) : null}
        </aside>
      </section>
      <div className="portal-annual-page__action">
        <Link
          to={`/consultation/new?category=fortune&question=${encodeURIComponent(`请生成${selected.year}年流年报告`)}`}
        >
          <Download />
          生成 {selected.year} 流年报告
        </Link>
      </div>
    </DestinyWorkspace>
  );
};

export default AnnualForecastPage;
