// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ConsultationRecordsPage from "./ConsultationRecordsPage";
import {
  loadConsultationRecords,
  type ConsultationRecordsState,
} from "./recordsPageHelpers";
import type { ConsultationThread } from "../consultation/types";
import { createMinimalReport } from "./testFactories";

vi.mock("./recordsPageHelpers", async () => {
  const actual = await vi.importActual<typeof import("./recordsPageHelpers")>(
    "./recordsPageHelpers",
  );

  return {
    ...actual,
    loadConsultationRecords: vi.fn(),
  };
});

vi.mock("../core/consultationPreferences", () => ({
  getConsultationPreferences: vi.fn(() => ({
    preferredStyle: "professional",
    focusAreas: [],
    lastCategory: "wealth",
    lastMethod: "qimen",
  })),
}));

const makeBackendRecord = () => ({
  threadId: "thread-remote",
  ownerId: "anon_demo",
  method: "liuyao",
  category: "relationship",
  preferredStyle: "gentle",
  title: "后端标题",
  summary: "后端结论",
  isUnlocked: true,
  updatedAt: 2,
});

const makeThread = (): ConsultationThread => ({
  id: "thread-local",
  intake: {
    category: "relationship",
    question: "本地问题",
    background: "",
    focusAreas: [],
    preferredStyle: "deep",
  },
  recommendation: {
    method: "liuyao",
    label: "六爻占问",
    reason: "",
    alternatives: [],
  },
  divinationData: null,
  freeReport: createMinimalReport("本地结论"),
  fullReport: createMinimalReport("本地结论"),
  isUnlocked: false,
  followUpsRemaining: 1,
  messages: [
    { id: "msg-user-1", role: "user", content: "第一次追问", createdAt: 1 },
    {
      id: "msg-assistant-1",
      role: "assistant",
      content: "第一次回复",
      createdAt: 2,
    },
  ],
  createdAt: 1,
  updatedAt: 2,
});

const createState = (
  overrides: Partial<ConsultationRecordsState>,
): ConsultationRecordsState => ({
  mode: "local_no_owner",
  backendRecords: [],
  localThreads: [],
  ...overrides,
});

const renderPage = (recordsState: ConsultationRecordsState) => {
  vi.mocked(loadConsultationRecords).mockResolvedValue(recordsState);

  render(
    <MemoryRouter>
      <ConsultationRecordsPage />
    </MemoryRouter>,
  );
};

const localModeCases: Array<{
  mode: ConsultationRecordsState["mode"];
  sourceMessage: string;
}> = [
  {
    mode: "local_backend_error",
    sourceMessage: "云端记录暂时不可用，当前显示的是本机记录",
  },
  {
    mode: "local_backend_empty_with_local",
    sourceMessage: "当前仅发现本机记录，云端暂无可读记录",
  },
  {
    mode: "local_no_owner",
    sourceMessage: "当前显示的是本机记录",
  },
];

describe("ConsultationRecordsPage", () => {
  beforeEach(() => {
    vi.mocked(loadConsultationRecords).mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows cloud source labeling in backend ready mode without local fallback messaging", async () => {
    renderPage(
      createState({
        mode: "backend_ready",
        backendRecords: [makeBackendRecord()],
        localThreads: [makeThread()],
      }),
    );

    expect(await screen.findByText(/后端结论/)).toBeInTheDocument();
    expect(screen.getByText("云端记录")).toBeInTheDocument();
    expect(screen.queryByText("仅本机")).not.toBeInTheDocument();
    expect(screen.queryByText("本地问题")).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("records-source-message"),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/你的表达偏好/)).toBeInTheDocument();
    expect(screen.getByText(/习惯方法/)).toBeInTheDocument();
    expect(screen.getByText("奇门决策")).toBeInTheDocument();
    expect(screen.getByText(/习惯议题/)).toBeInTheDocument();
    expect(screen.getByText("财富规划")).toBeInTheDocument();
    expect(screen.getByText("六爻占问")).toBeInTheDocument();
    expect(screen.getByText("温和安抚")).toBeInTheDocument();
    expect(screen.getAllByText(/议题行动/).length).toBeGreaterThanOrEqual(1);
  });

  it("backfills program hints on cloud list cards from basisSignals", async () => {
    renderPage(
      createState({
        mode: "backend_ready",
        backendRecords: [
          {
            ...makeBackendRecord(),
            summary: "后端结论",
            basisSignals: [
              "知识依据：liuyao.yingqi-window",
              "用神：应爻",
              "应期窗口：7天",
            ],
          },
        ],
      }),
    );

    expect(await screen.findByText(/程序线索：用神：应爻/)).toBeInTheDocument();
    expect(screen.queryByText(/知识依据：liuyao/)).not.toBeInTheDocument();
  });

  it("backfills knowledge framework on cloud list when only knowledge basis exists", async () => {
    renderPage(
      createState({
        mode: "backend_ready",
        backendRecords: [
          {
            ...makeBackendRecord(),
            summary: "仅有知识依据",
            basisSignals: ["知识依据：liuyao.yingqi-window"],
          },
        ],
      }),
    );

    expect(
      await screen.findByText(/知识框架：应期观察窗口/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/知识依据：liuyao/)).not.toBeInTheDocument();
  });

  it("accepts already rewritten knowledge framework from cloud list projection", async () => {
    renderPage(
      createState({
        mode: "backend_ready",
        backendRecords: [
          {
            ...makeBackendRecord(),
            summary: "云端已改写",
            basisSignals: ["知识框架：应期观察窗口"],
          },
        ],
      }),
    );

    expect(
      await screen.findByText(/知识框架：应期观察窗口/),
    ).toBeInTheDocument();
  });

  it.each(localModeCases)(
    "shows local-mode messaging for $mode with 本机记录 chip",
    async ({ mode, sourceMessage }) => {
      renderPage(
        createState({
          mode,
          localThreads: [makeThread()],
        }),
      );

      expect(
        await screen.findByTestId("records-source-message"),
      ).toHaveTextContent(sourceMessage);
      expect(screen.getByText("本机记录")).toBeInTheDocument();
      expect(screen.queryByText("1 条追问")).not.toBeInTheDocument();
      expect(screen.getByText("深入分析")).toBeInTheDocument();
      expect(screen.getAllByText(/议题行动/).length).toBeGreaterThanOrEqual(1);
    },
  );

  it("strips knowledge basis snippets from local card titles", async () => {
    const polluted = {
      ...makeThread(),
      intake: {
        ...makeThread().intake,
        question: "本地问题。知识依据：liuyao.yingqi-window",
      },
      freeReport: {
        ...makeThread().freeReport,
        summary: {
          ...makeThread().freeReport.summary,
          title: "本地标题。知识依据：liuyao.yingqi-window",
        },
      },
    };

    renderPage(
      createState({
        mode: "local_no_owner",
        localThreads: [polluted],
      }),
    );

    expect(await screen.findByText("本地标题。")).toBeInTheDocument();
    expect(screen.queryByText(/知识依据：/)).not.toBeInTheDocument();
    expect(screen.queryByText(/liuyao\.yingqi-window/)).not.toBeInTheDocument();
  });

  it("keeps the empty-state product meaning intact", async () => {
    renderPage(
      createState({
        mode: "local_only_empty",
      }),
    );

    expect(await screen.findByTestId("records-empty-title")).toHaveTextContent(
      "暂无咨询档案",
    );
    expect(
      screen.getByText(/从一个此刻最想弄清的问题开始/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "阿尔伯特·爱因斯坦" }),
    ).toBeInTheDocument();
    expect(screen.getByText("己卯")).toBeInTheDocument();
    expect(screen.getByText("丁卯")).toBeInTheDocument();
    expect(screen.getByText("丙申")).toBeInTheDocument();
    expect(screen.getByText("甲午")).toBeInTheDocument();
    expect(screen.getByText(/独立于你的个人档案/)).toBeInTheDocument();
    expect(
      screen.queryByTestId("records-source-message"),
    ).not.toBeInTheDocument();
  });

  it("shows loading state before list source is resolved", async () => {
    vi.mocked(loadConsultationRecords).mockImplementation(
      () =>
        new Promise(() => {
          /* pending */
        }),
    );

    render(
      <MemoryRouter>
        <ConsultationRecordsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByTestId("records-loading")).toHaveTextContent(
      "正在读取咨询档案",
    );
    expect(screen.queryByTestId("records-empty-title")).not.toBeInTheDocument();
  });

  it("shows category chip for local threads", async () => {
    renderPage(
      createState({
        mode: "local_no_owner",
        localThreads: [
          {
            ...makeThread(),
            intake: {
              category: "dream",
              question: "梦到考试迟到",
              background: "",
              focusAreas: [],
            },
            recommendation: {
              method: "zhougong",
              label: "周公解梦",
              reason: "梦境",
              alternatives: [],
            },
          },
        ],
      }),
    );

    expect(await screen.findByText("周公解梦")).toBeInTheDocument();
    expect(screen.getByText("梦境解析")).toBeInTheDocument();
  });
});
