import {
  ArrowRight,
  BookOpenCheck,
  Compass,
  MessageCircle,
  Search,
  Send,
  Sparkles,
  Star,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getConsultationThreads } from "../consultation/storage";
import { categoryLabel } from "../consultation/reportTemplate";
import { getActiveBirthProfile } from "../core/activeBirthProfile";
import { historicalFigureDemo } from "../core/historicalFigureDemo";
import { buildPortalDestinyExperience } from "../core/portalDestinyExperience";
import { publicPreview } from "../core/publicPreview";
import { PUBLIC_PREVIEW_INSIGHTS } from "../core/publicPreviewInsights";
import { DestinyWorkspace, PortalVisual } from "./DestinyWorkspace";
import { HistoricalCaseTag } from "./HistoricalCaseTag";
import { HistoricalCaseLibrary } from "./HistoricalCaseInsight";
import { AstrologyNatalWheel } from "./PortalDataVisuals";
import { ProductSectionTabs } from "./ProductSectionTabs";

const AdvisorConversationHubPage = ({ previewEnabled = publicPreview.enabled }: { previewEnabled?: boolean }) => {
  const navigate = useNavigate();
  const [question, setQuestion] = useState("");
  const [search, setSearch] = useState("");
  const threads = useMemo(
    () => previewEnabled ? [] : getConsultationThreads(),
    [previewEnabled],
  );
  const experience = useMemo(
    () => buildPortalDestinyExperience(getActiveBirthProfile()),
    [],
  );
  const reading = experience.reading;
  const currentFortune = experience.annual.find(
    (item) => item.year === reading.current.year,
  );
  const visibleThreads = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term
      ? threads.filter((thread) =>
          `${thread.intake.question} ${thread.freeReport.summary.title}`
            .toLowerCase()
            .includes(term),
        )
      : threads;
  }, [search, threads]);
  const latest = visibleThreads[0] || threads[0];
  const demoHistory = [
    {
      title: "出生资料怎样进入排盘？",
      meta: "出生资料 · 时间政策",
      note: `${reading.birthDate} · ${reading.birthTime} · ${reading.birthPlace}`,
      href: historicalFigureDemo.sources[0].href,
    },
    {
      title: "本命星盘是什么？",
      meta: "西洋星盘 · 天文计算",
      note: experience.astrology
        ? `太阳${experience.astrology.sun.sign} · 月亮${experience.astrology.moon.sign} · 上升${experience.astrology.ascendant.sign}`
        : "等待精确出生地点",
      href: "/destiny",
    },
    {
      title: "当前处于什么流年？",
      meta: "八字岁运 · 年度节奏",
      note: `${reading.current.daYun.ganZhi}大运 · ${reading.current.liuNian.ganZhi}流年 · ${currentFortune?.overall || "—"}`,
      href: "/forecast",
    },
    {
      title: "职业方向怎样展开？",
      meta: "天赋雷达 · 职业方向",
      note: experience.careerMatches[0]?.title || "等待你的出生档案",
      href: "/advisor/career",
    },
    {
      title: "两个人的星座合拍吗？",
      meta: "双人星座 · 相处倾向",
      note: "选择两个人的太阳星座，看看彼此如何靠近",
      href: "/advisor/relationship",
    },
  ];
  const previewHistory = PUBLIC_PREVIEW_INSIGHTS.map((insight) => ({
    title: insight.title,
    meta: `预生成 AI 解读 · ${insight.modelId}`,
    note: insight.conclusion,
    href: insight.topic === "natal"
      ? "/destiny"
      : insight.topic === "fortune"
        ? "/forecast"
        : insight.topic === "career"
          ? "/advisor/career"
          : insight.topic === "relationship"
            ? "/advisor/relationship"
            : "/advisor/conversations",
  }));
  const fallbackHistory = previewEnabled ? previewHistory : demoHistory;
  const ask = (event: FormEvent) => {
    event.preventDefault();
    const value = question.trim();
    navigate(
      value
        ? `/consultation/new?question=${encodeURIComponent(value)}`
        : "/consultation/new",
    );
  };

  return (
    <DestinyWorkspace tone="violet">
      <ProductSectionTabs kind="advisor" previewEnabled={previewEnabled} />
      <HistoricalCaseLibrary />
      <section className="destiny-advisor-console portal-advisor-page">
        <aside className="destiny-advisor-history">
          <header>
            <div>
              <span>可信咨询记录</span>
              <h2>历史对话</h2>
            </div>
            {!previewEnabled ? <Link to="/consultation/new" aria-label="开始新的咨询">＋</Link> : null}
          </header>
          {!previewEnabled ? (
            <label>
              <Search />
              <span>搜索历史咨询</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="输入问题关键词" />
            </label>
          ) : null}
          <div className="destiny-advisor-history__list">
            {visibleThreads.length
              ? visibleThreads.slice(0, 9).map((thread, index) => (
                  <Link
                    key={thread.id}
                    to={`/records/${thread.id}`}
                    className={index === 0 ? "is-active" : undefined}
                  >
                    <span>
                      <MessageCircle />
                    </span>
                    <div>
                      <strong>{thread.freeReport.summary.title}</strong>
                      <small>
                        {categoryLabel(thread.intake.category)} ·{" "}
                        {new Date(thread.updatedAt).toLocaleDateString()}
                      </small>
                      <p>{thread.intake.question}</p>
                    </div>
                    {index === 0 ? <Star /> : null}
                  </Link>
                ))
              : fallbackHistory.map((item, index) =>
                  item.href.startsWith("/") ? (
                    <Link
                      key={item.title}
                      to={item.href}
                      className={index === 0 ? "is-active" : undefined}
                    >
                      <span>
                        <MessageCircle />
                      </span>
                      <div>
                        <strong>{item.title}</strong>
                        <small>{item.meta}</small>
                        <p>{item.note}</p>
                      </div>
                      {index === 0 ? <Star /> : null}
                    </Link>
                  ) : (
                    <a
                      key={item.title}
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      className={index === 0 ? "is-active" : undefined}
                    >
                      <span>
                        <MessageCircle />
                      </span>
                      <div>
                        <strong>{item.title}</strong>
                        <small>{item.meta}</small>
                        <p>{item.note}</p>
                      </div>
                      {index === 0 ? <Star /> : null}
                    </a>
                  ),
                )}
          </div>
          {!previewEnabled ? <Link to="/consultation/new" className="destiny-advisor-new">＋ 开始新的咨询</Link> : null}
        </aside>

        <section className="destiny-advisor-dialogue">
          <h1 className="portal-sr-only">命运咨询</h1>
          <header>
            <span className="destiny-advisor-avatar">
              <PortalVisual
                src="/portals/advisor-portrait-v2.png"
                label="命运顾问肖像"
              />
            </span>
            <div>
              <h2 className="celestial-gold-title">
                命运顾问 <small>AI</small>
              </h2>
              <p>命盘、流年、职业和关系咨询的统一工作台</p>
            </div>
            {!previewEnabled ? <Link to="/records" aria-label="收藏的咨询"><Star /></Link> : null}
          </header>
          <div className="destiny-advisor-thread">
            <div className="destiny-advisor-opening">
              <span className="destiny-advisor-avatar">
                <PortalVisual
                  src="/portals/advisor-portrait-v2.png"
                  label="命运顾问肖像"
                />
              </span>
              <div>
                <p>
                  你好，{reading.subjectName}
                  。无论你想了解本命星盘、当前流年、职业方向，还是一段关系，都可以从真实困惑开始。
                </p>
                <small>我会先看你的出生星图，再听你正在经历的故事。</small>
              </div>
            </div>
            {latest ? (
              <>
                <div className="destiny-advisor-user-message">
                  {latest.intake.question}
                  <small>
                    {new Date(latest.updatedAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </small>
                </div>
                <div className="destiny-advisor-reading">
                  <span className="destiny-advisor-avatar">
                    <PortalVisual
                      src="/portals/advisor-portrait-v2.png"
                      label="命运顾问肖像"
                    />
                  </span>
                  <div>
                    <p>{latest.freeReport.summary.conclusion}</p>
                    <section>
                      <article>
                        <span>
                          {latest.recommendation.method.toUpperCase()} ·
                          计算方法
                        </span>
                        <h3>{latest.freeReport.summary.title}</h3>
                        <p>{latest.freeReport.divinationBasis.explanation}</p>
                        <Link to={`/records/${latest.id}`}>
                          查看完整依据 <ArrowRight />
                        </Link>
                      </article>
                      <article>
                        <span>当前流年</span>
                        <h3>
                          {reading.current.liuNian.ganZhi} ·{" "}
                          {currentFortune?.overall || "—"} 分
                        </h3>
                        <p>{currentFortune?.scores[0].summary}</p>
                        <Link to="/forecast">
                          进入流年分析 <ArrowRight />
                        </Link>
                      </article>
                    </section>
                  </div>
                </div>
              </>
            ) : (
              <div className="destiny-advisor-demo-thread">
                <HistoricalCaseTag detail />
                <div className="destiny-advisor-user-message">
                  这个出生档案的本命星盘与当前流年是什么？
                </div>
                <div className="destiny-advisor-reading">
                  <span className="destiny-advisor-avatar">
                    <PortalVisual
                      src="/portals/advisor-portrait-v2.png"
                      label="命运顾问肖像"
                    />
                  </span>
                  <div>
                    <p>
                      {experience.astrology
                        ? `${reading.subjectName}的太阳位于${experience.astrology.sun.sign}${experience.astrology.sun.degreeInSign.toFixed(1)}°，月亮位于${experience.astrology.moon.sign}${experience.astrology.moon.degreeInSign.toFixed(1)}°，上升为${experience.astrology.ascendant.sign}${experience.astrology.ascendant.degreeInSign.toFixed(1)}°。`
                        : "需要补全精确出生地点后才能计算宫位。"}
                      当前处于{reading.current.daYun.ganZhi}大运、
                      {reading.current.liuNian.ganZhi}流年。
                    </p>
                    <section>
                      {experience.astrology ? (
                        <article className="destiny-advisor-mini-chart">
                          <span>本命盘 · 核心结构</span>
                          <AstrologyNatalWheel
                            chart={experience.astrology}
                            name={reading.subjectName}
                          />
                          <Link to="/destiny">
                            查看完整星盘 <ArrowRight />
                          </Link>
                        </article>
                      ) : null}
                      <article>
                        <span>{reading.current.year} 流年</span>
                        <h3>年度节奏 {currentFortune?.overall || "—"}</h3>
                        <p>{currentFortune?.scores[0].summary}</p>
                        <Link to="/forecast">
                          查看当前流年 <ArrowRight />
                        </Link>
                      </article>
                    </section>
                  </div>
                </div>
              </div>
            )}
          </div>
          {previewEnabled ? (
            <div className="destiny-advisor-composer destiny-advisor-composer--preview">
              <strong>预生成 AI 解读</strong>
              <span>{PUBLIC_PREVIEW_INSIGHTS[0].modelId} · Prompt {PUBLIC_PREVIEW_INSIGHTS[0].promptVersion}</span>
              <small>在线预览不会发送问题或调用模型；你可以核对审核快照与程序依据。</small>
              <a href={publicPreview.issueUrl} target="_blank" rel="noreferrer">在 GitHub 反馈案例问题</a>
            </div>
          ) : (
            <form className="destiny-advisor-composer" onSubmit={ask}>
              <label htmlFor="advisor-question">输入新的咨询问题</label>
              <div>
                <input id="advisor-question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="例如：我未来一年的职业发展方向如何？" />
                <button type="submit"><Send />开始咨询</button>
              </div>
              <small>命理与星座内容用于文化娱乐和自我观察；重要决定请结合现实信息。</small>
            </form>
          )}
        </section>

        <aside className="destiny-advisor-profile">
          <h2>你的命运顾问</h2>
          <PortalVisual
            src="/portals/advisor-portrait-v2.png"
            label="AI 命运顾问肖像"
          />
          <h3>
            命运顾问 <small>AI</small>
          </h3>
          <strong>先看星盘，再听故事</strong>
          <p>同一份出生档案会贯穿每一次解读，让新的问题能接着过去继续聊。</p>
          <section>
            <h4>擅长领域</h4>
            <div>
              <Link to="/destiny">星盘解读</Link>
              <Link to="/forecast">流年预测</Link>
              <Link to="/advisor/career">职业发展</Link>
              <Link to="/advisor/relationship">情感分析</Link>
              {!previewEnabled ? <Link to="/consultation/new?category=wealth">财富规划</Link> : null}
              {!previewEnabled ? <Link to="/records">咨询档案</Link> : null}
            </div>
          </section>
          <section>
            <h4>
              <BookOpenCheck />
              解读原则
            </h4>
            <p>
              星体与干支依照出生时空排定；解读帮助你观察倾向，不替你决定人生。
            </p>
          </section>
          <section className="destiny-advisor-guidance">
            <div>
              <h4>
                <Compass />
                今日指引
              </h4>
              <p>先把问题写具体，再核对计算依据和现实反馈。</p>
            </div>
            <PortalVisual
              src="/portals/advisor-oracle.jpg"
              label="命运顾问星象仪"
            />
            <span>
              <Sparkles />
              星象会流转，你也始终拥有选择。
            </span>
          </section>
        </aside>
      </section>
    </DestinyWorkspace>
  );
};

export default AdvisorConversationHubPage;
