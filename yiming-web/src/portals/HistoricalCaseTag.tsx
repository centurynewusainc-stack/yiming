import { ExternalLink, UserRound } from "lucide-react";
import { historicalFigureDemo } from "../core/historicalFigureDemo";

export const HistoricalCaseTag = ({ detail = false }: { detail?: boolean }) => (
  <aside
    className={`historical-case-tag${detail ? " historical-case-tag--detail" : ""}`}
    aria-label="历史人物演示案例"
  >
    <UserRound aria-hidden="true" />
    <div>
      <span>名人命盘参照 · 独立于你的档案</span>
      <strong>{historicalFigureDemo.name}</strong>
      {detail ? (
        <small>
          {historicalFigureDemo.birthDate} ·{" "}
          {historicalFigureDemo.birthTimeShort} ·{" "}
          {historicalFigureDemo.birthPlaceShort}
        </small>
      ) : null}
    </div>
    <a
      href={historicalFigureDemo.sources[0].href}
      target="_blank"
      rel="noreferrer"
      aria-label="查看爱因斯坦出生资料来源"
    >
      <ExternalLink />
    </a>
  </aside>
);
