import {
  ArrowRight,
  BriefcaseBusiness,
  CircleUserRound,
  Coins,
  ExternalLink,
  FileText,
  Heart,
  Home,
  ShieldPlus,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getAnonymousBirthProfile } from "../core/anonymousProfile";
import { historicalFigureDemo } from "../core/historicalFigureDemo";
import { EINSTEIN_CASE_SUBJECT } from "../core/historicalCase";
import { buildPortalDestinyExperience } from "../core/portalDestinyExperience";
import { DestinyWorkspace } from "./DestinyWorkspace";
import { useHistoricalCaseInsights } from "./useHistoricalCaseInsight";
import { AstrologyNatalWheel } from "./PortalDataVisuals";
import "./DestinyOverviewPage.css";

const icons = {
  identity: CircleUserRound,
  wealth: Coins,
  career: BriefcaseBusiness,
  relationship: Heart,
  family: Home,
  health: ShieldPlus,
};
const links = {
  identity: "/astrology",
  wealth: "/consultation/new?category=wealth",
  career: "/advisor/career",
  relationship: "/advisor/relationship",
  family: "/consultation/new?category=family",
  health: "/forecast/today",
};
const historicalTopicByDomain = {
  identity: "natal",
  wealth: "wealth",
  career: "career",
  relationship: "relationship",
  family: "family",
} as const;

const concise = (value: string, limit = 118) =>
  value.length > limit ? `${value.slice(0, limit).trim()}…` : value;

const DestinyOverviewPage = () => {
  const experience = buildPortalDestinyExperience(getAnonymousBirthProfile());
  const { reading, astrology, domains } = experience;
  const { insights } = useHistoricalCaseInsights();
  const showsEinsteinCase =
    reading.isDemo || reading.birthDate === EINSTEIN_CASE_SUBJECT.birthDate;

  return (
    <DestinyWorkspace tone="gold" pageClassName="portal-page--natal">
      <section className="portal-natal-page natal-fidelity">
        <div className="portal-natal-page__chart">
          <header className="portal-natal-page__title">
            <span className="portal-natal-page__title-orbit" aria-hidden="true" />
            <h1 className="celestial-gold-title">命盘解读</h1>
            <p>解读星辰密码 · {reading.subjectName}的本命星图</p>
          </header>
          {astrology ? (
            <figure className="portal-natal-page__wheel">
              <AstrologyNatalWheel
                chart={astrology}
                name={reading.subjectName}
              />
              <figcaption>本命星图 · 十二宫位与星体轨迹</figcaption>
            </figure>
          ) : (
            <div className="portal-natal-page__missing">
              <h2>还差一个出生地点</h2>
              <p>完善出生时刻与地点后，便能看见上升点和十二宫位。</p>
              <Link to="/profile">完善我的出生档案</Link>
            </div>
          )}
          <aside className="portal-natal-page__birth">
            <header>
              <span>星盘信息</span>
              {reading.isDemo ? (
                <a
                  href={historicalFigureDemo.sources[0].href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="查看爱因斯坦出生资料来源"
                >
                  <ExternalLink />
                </a>
              ) : null}
            </header>
            <dl>
              <div>
                <dt>案例人物</dt>
                <dd>{reading.subjectName}</dd>
              </div>
              <div>
                <dt>出生日期</dt>
                <dd>{reading.birthDate}</dd>
              </div>
              <div>
                <dt>出生时间</dt>
                <dd>{reading.birthTime}</dd>
              </div>
              <div>
                <dt>出生地点</dt>
                <dd>{reading.birthPlace}</dd>
              </div>
            </dl>
          </aside>
          {astrology ? (
            <div className="portal-natal-page__legend">
              {astrology.planets.map((planet) => (
                <span key={planet.body}>
                  <i>
                    {
                      (
                        {
                          Sun: "☉",
                          Moon: "☽",
                          Mercury: "☿",
                          Venus: "♀",
                          Mars: "♂",
                          Jupiter: "♃",
                          Saturn: "♄",
                          Uranus: "♅",
                          Neptune: "♆",
                          Pluto: "♇",
                        } as Record<string, string>
                      )[planet.body]
                    }
                  </i>
                  {planet.label}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        <div className="portal-natal-page__reading">
          <p className="portal-natal-page__quote">
            <Sparkles />
            星辰不语 · 却为你指引方向
            <Sparkles />
          </p>
          <div className="portal-natal-page__domains">
            {domains.map((domain) => {
              const Icon = icons[domain.key];
              const topic = domain.key in historicalTopicByDomain
                ? historicalTopicByDomain[domain.key as keyof typeof historicalTopicByDomain]
                : null;
              const insight = showsEinsteinCase && topic
                ? insights.find((item) => item.topic === topic)
                : null;
              return (
                <Link
                  key={domain.key}
                  to={links[domain.key]}
                  data-tone={domain.tone}
                  data-testid={insight ? `destiny-primary-deepseek-${domain.key}` : undefined}
                >
                  <span className="portal-natal-page__domain-icon">
                    <Icon />
                  </span>
                  <div className="portal-natal-page__domain-copy">
                    <small className="portal-natal-page__domain-badge">
                      {insight ? `DeepSeek 实算 · ${domain.badge}` : domain.badge}
                    </small>
                    <h2>{domain.title}</h2>
                    <p>{insight ? concise(insight.conclusion) : domain.note}</p>
                    <b className="portal-natal-page__domain-meta">
                      <Sparkles aria-hidden="true" />
                      {insight
                        ? insight.basisSignals.slice(0, 2).join(" · ")
                        : domain.meta}
                    </b>
                  </div>
                  <span className="portal-natal-page__domain-detail">
                    查看详情
                    <ArrowRight />
                  </span>
                </Link>
              );
            })}
          </div>
          <Link to="/consultation/new" className="portal-natal-page__report">
            <i className="portal-natal-page__report-orbit" aria-hidden="true" />
            <FileText />
            <span>
              <strong>获取详细报告</strong>
              <small>深度解析 · 个性化建议 · 未来趋势</small>
            </span>
            <i className="portal-natal-page__report-arrow"><ArrowRight /></i>
          </Link>
          <p className="portal-natal-page__boundary">
            星图依据出生时空绘制，愿它成为你理解自己的另一束光。
          </p>
        </div>
      </section>
    </DestinyWorkspace>
  );
};

export default DestinyOverviewPage;
