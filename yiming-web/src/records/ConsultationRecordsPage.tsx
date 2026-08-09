import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Archive,
  ArrowRight,
  BookOpenCheck,
  Clock,
  Database,
  ExternalLink,
  MapPin,
  MessageCircle,
  Plus,
  UserRound,
} from "lucide-react";
import { getConsultationPreferences } from "../core/consultationPreferences";
import { CategoryActionHint } from "../consultation/CategoryActionHint";
import {
  preferredStyleLabel,
  asPreferredStyle,
} from "../consultation/preferredStyle";
import {
  categoryLabel,
  categoryLabelOrNull,
  displayMethodLabel,
  methodLabel,
} from "../consultation/reportTemplate";
import type { PreferredStyle } from "../consultation/types";
import {
  buildRecordListSummary,
  ensureSummaryCategoryAction,
  ensureSummaryProgramHint,
} from "../consultation/recordSummary";
import { sanitizeDisplayProse } from "../consultation/programSignals";
import {
  DestinyWorkspace,
  PortalEmpty,
  PortalPageTitle,
} from "../portals/DestinyWorkspace";
import {
  loadConsultationRecords,
  type ConsultationRecordsState,
} from "./recordsPageHelpers";
import { historicalDemo } from "./historicalDemo";
import { ShareArchiveSection } from "./ShareArchiveSection";

const UPDATED_AT_FORMATTER = new Intl.DateTimeFormat("zh-CN", {
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

const SOURCE_MESSAGE_BY_MODE = {
  local_backend_error: "云端记录暂时不可用，当前显示的是本机记录",
  local_backend_empty_with_local: "当前仅发现本机记录，云端暂无可读记录",
  local_no_owner: "当前显示的是本机记录",
} as const;

interface RecordCardViewModel {
  id: string;
  methodLabel: string;
  categoryLabel: string | null;
  preferredStyle: PreferredStyle | null;
  isUnlocked: boolean;
  title: string;
  summary: string | null;
  secondaryChip: string;
  updatedAt: number;
}

const formatUpdatedAt = (updatedAt: number) =>
  UPDATED_AT_FORMATTER.format(new Date(updatedAt));

const getSourceMessage = (mode: ConsultationRecordsState["mode"]) => {
  switch (mode) {
    case "loading":
    case "backend_ready":
    case "local_only_empty":
      return null;
    case "local_backend_error":
      return SOURCE_MESSAGE_BY_MODE[mode];
    case "local_backend_empty_with_local":
      return SOURCE_MESSAGE_BY_MODE[mode];
    case "local_no_owner":
      return SOURCE_MESSAGE_BY_MODE[mode];
  }
};

const getRecordCards = (
  recordsState: ConsultationRecordsState,
): RecordCardViewModel[] => {
  switch (recordsState.mode) {
    case "loading":
      return [];

    case "backend_ready":
      // 云端模式单一叙事：只展示云端列表，不混入本机 thread 卡片
      return recordsState.backendRecords.map((record) => ({
        id: record.threadId,
        methodLabel: displayMethodLabel(record.method),
        categoryLabel: categoryLabelOrNull(record.category),
        preferredStyle: asPreferredStyle(record.preferredStyle),
        isUnlocked: record.isUnlocked,
        title: sanitizeDisplayProse(record.title) || "未命名咨询",
        summary: ensureSummaryProgramHint(
          ensureSummaryCategoryAction(record.summary, record.category),
          record.basisSignals,
        ),
        secondaryChip: "云端记录",
        updatedAt: record.updatedAt,
      }));

    case "local_backend_error":
    case "local_backend_empty_with_local":
    case "local_no_owner":
    case "local_only_empty":
      return recordsState.localThreads.map((thread) => ({
        id: thread.id,
        methodLabel: thread.recommendation.label,
        categoryLabel: categoryLabel(thread.intake.category),
        preferredStyle: asPreferredStyle(thread.intake.preferredStyle),
        isUnlocked: thread.isUnlocked,
        title:
          sanitizeDisplayProse(
            (thread.isUnlocked ? thread.fullReport : thread.freeReport).summary
              .title,
          ) ||
          sanitizeDisplayProse(thread.intake.question) ||
          "未命名咨询",
        summary: buildRecordListSummary(thread),
        secondaryChip: "本机记录",
        updatedAt: thread.updatedAt,
      }));
  }
};

const DEFAULT_RECORDS_STATE: ConsultationRecordsState = {
  mode: "loading",
  backendRecords: [],
  localThreads: [],
};

const ConsultationRecordsPage = () => {
  const location = useLocation();
  const [recordsState, setRecordsState] = useState<ConsultationRecordsState>(
    DEFAULT_RECORDS_STATE,
  );
  const prefs = getConsultationPreferences();
  const habitMethodLabel = prefs.lastMethod
    ? methodLabel(prefs.lastMethod)
    : null;
  const habitCategory = prefs.lastCategory;
  const habitCategoryLabel = habitCategory
    ? categoryLabel(habitCategory)
    : null;
  const preferredStyleText = preferredStyleLabel(prefs.preferredStyle);

  useEffect(() => {
    let cancelled = false;

    setRecordsState(DEFAULT_RECORDS_STATE);

    void loadConsultationRecords().then((nextState) => {
      if (!cancelled) {
        setRecordsState(nextState);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [location.key]);

  const items = getRecordCards(recordsState);
  const sourceMessage = getSourceMessage(recordsState.mode);

  return (
    <DestinyWorkspace tone="violet">
      <section className="destiny-records-page">
        <header className="destiny-records-intro">
          <PortalPageTitle
            title="咨询档案"
            note="把每一次问题、判断依据、行动建议与后续追问，整理成可以回看的个人决策时间线。"
            icon={<Archive />}
          />
          <Link to="/consultation/new" className="destiny-records-primary">
            <Plus size={18} />
            问一件新事
          </Link>
        </header>

        <section className="destiny-records-ledger" aria-label="档案概况">
          <div>
            <Database />
            <span>
              记录来源<strong>{sourceMessage ? "本机档案" : "云端优先"}</strong>
            </span>
          </div>
          <div>
            <MessageCircle />
            <span>
              你的表达偏好<strong>{preferredStyleText}</strong>
            </span>
          </div>
          <div>
            <BookOpenCheck />
            <span>
              档案数量<strong>{items.length} 条</strong>
            </span>
          </div>
          <div className="destiny-records-ledger__habits">
            {habitMethodLabel ? (
              <span>
                习惯方法：<strong>{habitMethodLabel}</strong>
              </span>
            ) : null}
            {habitCategoryLabel ? (
              <span>
                习惯议题：<strong>{habitCategoryLabel}</strong>
              </span>
            ) : null}
          </div>
        </section>

        <div className="destiny-records-context">
          {habitCategory ? (
            <CategoryActionHint
              category={habitCategory}
              className="destiny-records-context__hint"
            />
          ) : null}
          {sourceMessage ? (
            <p data-testid="records-source-message">{sourceMessage}</p>
          ) : null}
        </div>

        <ShareArchiveSection />

        {recordsState.mode === "loading" ? (
          <section
            data-testid="records-loading"
            className="destiny-records-loading"
          >
            <PortalEmpty
              title="正在读取咨询档案"
              body="先确认来源，再展示云端或本机列表。"
            />
          </section>
        ) : items.length === 0 ? (
          <>
            <section className="destiny-records-empty">
              <div>
                <h2 data-testid="records-empty-title">暂无咨询档案</h2>
                <p data-testid="records-empty-description">
                  从一个此刻最想弄清的问题开始，让合适的术数方法陪你看见线索，并把每一次追问留在这里。
                </p>
              </div>
              <Link to="/consultation/new">
                开始第一次咨询
                <ArrowRight size={17} />
              </Link>
            </section>
            <HistoricalDemo />
          </>
        ) : (
          <section
            className="destiny-records-timeline"
            aria-label="咨询记录时间线"
          >
            {items.map((item, index) => (
              <Link
                key={item.id}
                to={`/records/${item.id}`}
                className="destiny-record-card"
              >
                <span className="destiny-record-card__index" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="destiny-record-card__body">
                  <div className="destiny-record-card__chips">
                    <span>{item.methodLabel}</span>
                    {item.categoryLabel ? (
                      <span>{item.categoryLabel}</span>
                    ) : null}
                    {item.preferredStyle ? (
                      <span>{preferredStyleLabel(item.preferredStyle)}</span>
                    ) : null}
                    <span>
                      {item.isUnlocked ? "已解锁完整报告" : "免费报告"}
                    </span>
                  </div>
                  <h2>{item.title}</h2>
                  {item.summary ? <p>{item.summary}</p> : null}
                </div>
                <div className="destiny-record-card__meta">
                  <span>
                    <MessageCircle size={16} />
                    {item.secondaryChip}
                  </span>
                  <time>
                    <Clock size={16} />
                    {formatUpdatedAt(item.updatedAt)}
                  </time>
                  <ArrowRight aria-hidden="true" />
                </div>
              </Link>
            ))}
          </section>
        )}
      </section>
    </DestinyWorkspace>
  );
};

const HistoricalDemo = () => {
  const pillarEntries = [
    ["年柱", historicalDemo.pillars.year],
    ["月柱", historicalDemo.pillars.month],
    ["日柱", historicalDemo.pillars.day],
    ["时柱", historicalDemo.pillars.hour],
  ] as const;

  return (
    <section
      className="destiny-history-demo"
      aria-labelledby="historical-demo-title"
    >
      <header>
        <div>
          <span>名人命盘参照 · 独立于你的个人档案</span>
          <h2 id="historical-demo-title">{historicalDemo.name}</h2>
          <p>{historicalDemo.identity}</p>
        </div>
        <UserRound aria-hidden="true" />
      </header>
      <div className="destiny-history-demo__grid">
        <dl className="destiny-history-demo__facts">
          <div>
            <dt>出生日期</dt>
            <dd>{historicalDemo.birthDate}</dd>
          </div>
          <div>
            <dt>出生时间</dt>
            <dd>{historicalDemo.birthTime}</dd>
          </div>
          <div>
            <dt>出生地点</dt>
            <dd>
              <MapPin size={16} />
              {historicalDemo.birthPlace}
            </dd>
          </div>
          <div>
            <dt>经纬度</dt>
            <dd>{historicalDemo.coordinates}</dd>
          </div>
        </dl>
        <section
          className="destiny-history-demo__chart"
          aria-label="八字计算结果"
        >
          <span>命理基准 · 八字四柱</span>
          <div>
            {pillarEntries.map(([label, value]) => (
              <p key={label}>
                <small>{label}</small>
                <strong>{value}</strong>
              </p>
            ))}
          </div>
          <p>
            日主为「{historicalDemo.pillars.day.charAt(0)}
            」。本示例按资料记载的当地平太阳时 11:30
            直接输入；若采用不同历法、真太阳时或边界规则，结果可能变化。
          </p>
        </section>
        <aside className="destiny-history-demo__reading">
          <span>示例解读边界</span>
          <h3>先展示可复核事实，再给解释</h3>
          <p>
            以公开出生资料为起点，呈现同一时刻对应的四柱与解读口径；人生从来不是一行注定的答案，命盘更适合用来照见倾向与选择。
          </p>
          <div>
            {historicalDemo.sources.map((source) => (
              <a
                key={source.href}
                href={source.href}
                target="_blank"
                rel="noreferrer"
              >
                {source.label}
                <ExternalLink size={14} />
              </a>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
};

export default ConsultationRecordsPage;
