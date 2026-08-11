import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Archive, ArrowRight, Send, Settings } from "lucide-react";
import DestinyIcon from "../components/ambient/DestinyIcon";
import { SettingsModal } from "../components/common/SettingsModal";
import { getActiveBirthProfile } from "../core/activeBirthProfile";
import { publicPreview } from "../core/publicPreview";
import { publicPreviewCase } from "../core/publicPreviewCase";
import {
  fetchCloudBirthProfile,
  isCloudProfileAvailable,
} from "../core/trustedDataApi";
import { buildDailyAlmanac } from "../time/almanac";
import { ProductHeader } from "@runtime-product-header";
import "./homeDestiny.css";

const questions = [
  "我的事业下一步怎么走？",
  "最近适合推进什么？",
  "这段关系该如何理解？",
  "如何安排接下来的节奏？",
] as const;

const entries = [
  {
    variant: "destiny",
    to: "/destiny",
    title: "命盘解读",
    note: "汇合出生信息、命理结构与可追溯的解读依据",
    action: "进入命盘",
    image: "/home/emblem-destiny-v2.avif",
  },
  {
    variant: "cycle",
    to: "/forecast",
    title: "流年分析",
    note: "结合人生 K 线与阶段信号识别时间窗口",
    action: "查看流年",
    image: "/home/emblem-cycle-v2.avif",
  },
  {
    variant: "career",
    to: "/advisor/career",
    title: "职业顾问",
    note: "把选择拆成选项、风险、实验与复盘",
    action: "进入职业顾问",
    image: "/home/emblem-career-v2.avif",
  },
  {
    variant: "relationship",
    to: "/advisor/relationship",
    title: "情感咨询",
    note: "梳理关系线索、沟通行动与现实边界",
    action: "进入情感顾问",
    image: "/home/emblem-relationship.avif",
  },
] as const;

const chartTabs = ["八字", "紫微斗数", "占星", "人类图"] as const;

export default function HomePage({ previewEnabled = publicPreview.enabled }: { previewEnabled?: boolean }) {
  const navigate = useNavigate();
  const [question, setQuestion] = useState("");
  const [activeTab, setActiveTab] =
    useState<(typeof chartTabs)[number]>("八字");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [hasProfile, setHasProfile] = useState(() =>
    Boolean(getActiveBirthProfile()),
  );
  const almanac = useMemo(() => buildDailyAlmanac(), []);

  useEffect(() => {
    if (previewEnabled) return;
    if (!isCloudProfileAvailable()) return;
    let current = true;
    void fetchCloudBirthProfile()
      .then((profile) => {
        if (!current) return;
        if (profile) setHasProfile(true);
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [previewEnabled]);

  const ask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = question.trim();
    navigate(
      value
        ? `/consultation/new?question=${encodeURIComponent(value)}`
        : "/consultation/new",
    );
  };

  return (
    <main className="destiny-home">
      <ProductHeader />

      <section className="destiny-masthead" aria-labelledby="destiny-title">
        <h1 id="destiny-title">AI Destiny OS</h1>
        <div className="destiny-subtitle">
          <span />
          你的AI人生顾问系统
          <span />
        </div>
      </section>

      <div className="destiny-dashboard">
        <section
          className="destiny-panel destiny-chart-panel"
          aria-labelledby="chart-title"
        >
          <div className="destiny-panel-head">
            <h2 id="chart-title">
              <DestinyIcon variant="chart" className="destiny-heading-icon" />
              你的命盘
            </h2>
            {previewEnabled ? (
              <span className="destiny-quiet-link">历史人物案例</span>
            ) : (
              <Link to="/profile" className="destiny-quiet-link">
                完善档案 <ArrowRight size={14} />
              </Link>
            )}
          </div>
          <div className="destiny-tabs" role="tablist" aria-label="命盘类型">
            {chartTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeTab === tab}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="destiny-chart-body">
            <div className="destiny-chart-meta">
              <span>正在呈现</span>
              <strong>{activeTab}</strong>
              {previewEnabled ? (
                <>
                  <p>{publicPreviewCase.displayName}</p>
                  <p>{publicPreviewCase.birthDate} · {publicPreviewCase.birthTime} {publicPreviewCase.timeStandard} · {publicPreviewCase.birthPlace}</p>
                  <Link to="/destiny">查看案例命盘 <ArrowRight size={14} /></Link>
                </>
              ) : (
                <>
                  <p>写下你的出生时刻与地点，让这张命盘真正属于你。</p>
                  <Link to="/profile">完善我的出生档案 <ArrowRight size={14} /></Link>
                </>
              )}
            </div>
            <div className="destiny-wheel-wrap" aria-hidden="true">
              <div className="destiny-wheel-orbit" />
              <img
                className="destiny-emblem destiny-emblem-chart"
                src="/home/emblem-destiny-v2.avif"
                alt=""
                fetchPriority="high"
              />
            </div>
          </div>
          <div className="destiny-chart-foot">
            <span>
              <small>时空依据</small>历法 · 真太阳时
            </span>
            <span>
              <small>出生坐标</small>经纬度 · 时区
            </span>
            <span>
              <small>你的档案</small>
              {previewEnabled ? "爱因斯坦案例" : hasProfile ? "已经连接" : "尚未完善"}
            </span>
          </div>
        </section>

        <section
          className="destiny-panel destiny-advisor-panel"
          aria-labelledby="advisor-title"
        >
          <div className="destiny-panel-head">
            <h2 id="advisor-title">
              <span className="destiny-orb" aria-hidden="true">
                <DestinyIcon variant="advisor" />
              </span>
              AI 人生顾问
            </h2>
          </div>
          <div className="destiny-advisor-stage">
            <div className="destiny-orbits" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <h2>今天有什么想聊的？</h2>
            <p>
              从真实问题出发，结合命盘、阶段与知识依据，整理成可以行动的一步。
            </p>
          </div>
          {previewEnabled ? (
            <div className="destiny-question-grid">
              <Link to="/advisor/conversations">查看预生成解读 <ArrowRight size={14} /></Link>
              <a href={publicPreview.repositoryUrl} target="_blank" rel="noreferrer">在 GitHub 查看源码 <ArrowRight size={14} /></a>
            </div>
          ) : (
            <>
              <div className="destiny-question-grid">
                {questions.map((item) => (
                  <button type="button" key={item} onClick={() => setQuestion(item)}>{item}</button>
                ))}
              </div>
              <form className="destiny-ask-form" onSubmit={ask}>
                <label htmlFor="home-question" className="sr-only">输入想咨询的问题</label>
                <input id="home-question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="输入你想问的问题…" />
                <button type="submit" aria-label="开始咨询"><Send size={20} /></button>
              </form>
            </>
          )}
          <p className="destiny-disclaimer">
            AI 内容用于辅助理解与决策，不替代医疗、法律或财务专业意见。
          </p>
        </section>

        <section
          className="destiny-panel destiny-signal-panel"
          aria-labelledby="signal-title"
        >
          <div className="destiny-panel-head destiny-date-head">
            <div>
              <h2 id="signal-title">
                <DestinyIcon
                  variant="fortune"
                  className="destiny-heading-icon"
                />
                今日运势
              </h2>
              <p>{almanac.solarLabel}</p>
            </div>
            <div className="destiny-status">
              <span>{almanac.ganZhiDay}</span>
              <small>{almanac.lunarLabel}</small>
            </div>
          </div>
          <div className="destiny-signal-section destiny-almanac-row">
            <h3>
              <span className="destiny-almanac-badge is-suitable">宜</span>
              今日所宜
            </h3>
            <div className="destiny-almanac-tags">
              {almanac.suitable.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
          </div>
          <div className="destiny-signal-section destiny-almanac-row">
            <h3>
              <span className="destiny-almanac-badge is-avoid">忌</span>今日所忌
            </h3>
            <div className="destiny-almanac-tags">
              {almanac.avoid.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
          </div>
          <div className="destiny-signal-section destiny-daily-note">
            <h3>冲煞与节令</h3>
            <p>
              冲 {almanac.clash} · 煞 {almanac.shaDirection}
              {almanac.jieQi ? ` · 节气 ${almanac.jieQi}` : ""}
            </p>
            <small>
              以上为通用历法信息；个人流年需结合出生时间、地点和时区计算。
            </small>
          </div>
          <Link to="/forecast" className="destiny-signal-cta">
            查看个人流年
            <ArrowRight size={15} />
          </Link>
        </section>
      </div>

      <section className="destiny-entry-grid" aria-label="核心功能入口">
        {entries.map((entry) => (
          <Link
            key={entry.to}
            to={entry.to}
            className={`destiny-entry-card destiny-entry-${entry.variant}`}
          >
            <img
              className="destiny-emblem"
              src={entry.image}
              alt=""
              loading="lazy"
              width="512"
              height="512"
            />
            <div>
              <h2>{entry.title}</h2>
              <p>{entry.note}</p>
              <span>
                {entry.action}
                <ArrowRight size={15} />
              </span>
            </div>
          </Link>
        ))}
      </section>

      <footer className="destiny-footer">
        <p>念念相续，难觅世间良药；寻命求缘，不外但求心安</p>
        <div>
          <span>AI Destiny OS · 易明</span>
          {previewEnabled ? (
            <a href={publicPreview.issueUrl} target="_blank" rel="noreferrer">反馈预览问题</a>
          ) : (
            <>
              <Link to="/records"><Archive size={14} />咨询档案</Link>
              <button type="button" onClick={() => setSettingsOpen(true)}><Settings size={14} />系统设置</button>
            </>
          )}
        </div>
      </footer>
      {!previewEnabled ? <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} /> : null}
    </main>
  );
}
