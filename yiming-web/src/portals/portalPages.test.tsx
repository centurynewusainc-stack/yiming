// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import DestinyOverviewPage from "./DestinyOverviewPage";
import AnnualForecastPage from "./AnnualForecastPage";
import CareerAdvisorPage from "./CareerAdvisorPage";
import RelationshipAdvisorPage from "./RelationshipAdvisorPage";
import AdvisorConversationHubPage from "./AdvisorConversationHubPage";

const renderPage = (page: React.ReactNode, route: string) =>
  render(<MemoryRouter initialEntries={[route]}>{page}</MemoryRouter>);

describe("secondary page portals", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      const threadId = decodeURIComponent(url.split("/consultations/")[1]?.split("?")[0] || "historical-albert-einstein-natal-v1");
      const topic = threadId.replace("historical-albert-einstein-", "").replace("-v1", "");
      return {
        ok: true,
        json: async () => ({
          threadId,
          ownerId: "historical_case_albert_einstein_v1",
          method: "bazi",
          category: topic === "career" ? "career" : topic === "relationship" ? "relationship" : "fortune",
          title: `${topic} 实算`,
          summary: "已保存的 DeepSeek 历史案例摘要",
          basisSignals: ["日主：丙"],
          isUnlocked: true,
          updatedAt: 123,
          createdAt: 100,
          detail: {
            verdict: { title: `${topic} 实算`, conclusion: "这是数据库中的 DeepSeek 结构化结论。" },
            resultCard: null,
            whyThisMatters: null,
            evidence: { items: ["日主：丙", "十神：月劫财"], explanation: "程序排盘依据。" },
            translation: {},
            actionLinks: [],
            timing: { summary: "阶段观察窗口" },
            warnings: ["仅作文化体验。"],
          },
        }),
      } as Response;
    }));
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it("uses the shared navigation and renders the default profile as a calculated western natal chart", async () => {
    const { container } = renderPage(<DestinyOverviewPage />, "/destiny");
    expect(
      screen.getByRole("navigation", { name: "产品功能导航" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("img", { name: /阿尔伯特·爱因斯坦的西洋占星本命盘/ }),
    ).toBeTruthy();
    expect(screen.getByText("阿尔伯特·爱因斯坦")).toBeTruthy();
    expect(screen.getByText("1879-03-14")).toBeTruthy();
    expect(screen.getByText("11:30 LMT")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "事业宫" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "感情宫" })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "查看爱因斯坦出生资料来源" }),
    ).toBeTruthy();
    expect(await screen.findByTestId("destiny-primary-deepseek-identity")).toHaveTextContent("DeepSeek 实算");

    const planets = [...container.querySelectorAll(".portal-natal__planet circle")].map(
      (node) => ({
        x: Number(node.getAttribute("cx")),
        y: Number(node.getAttribute("cy")),
      }),
    );
    const aspects = [...container.querySelectorAll(".portal-natal__aspect")];
    expect(planets).toHaveLength(10);
    expect(aspects.length).toBeGreaterThan(0);
    expect(container.querySelectorAll(".portal-natal__axis-line")).toHaveLength(4);
    aspects.forEach((line) => {
      const endpoints = [
        { x: Number(line.getAttribute("x1")), y: Number(line.getAttribute("y1")) },
        { x: Number(line.getAttribute("x2")), y: Number(line.getAttribute("y2")) },
      ];
      endpoints.forEach((endpoint) => {
        expect(
          planets.some(
            (planet) =>
              Math.hypot(planet.x - endpoint.x, planet.y - endpoint.y) < 0.001,
          ),
        ).toBe(true);
      });
    });
  });

  it("shows the current calculated annual cycle instead of historical biography milestones", async () => {
    renderPage(<AnnualForecastPage />, "/forecast");
    expect(screen.getByRole("heading", { name: "流年运势曲线" })).toBeTruthy();
    expect(screen.getByText(/当前流年/)).toBeTruthy();
    expect(screen.getAllByText(/大运/).length).toBeGreaterThan(0);
    expect(
      screen.getByRole("img", { name: /流年综合规则指数曲线/ }),
    ).toBeTruthy();
    expect(
      screen.getByText(/真正的选择，仍要回到当下的处境与行动/),
    ).toBeTruthy();
    expect(screen.queryByText(/1905 奇迹年/)).toBeNull();
    expect(screen.queryByText(/诺贝尔/)).toBeNull();
    expect(await screen.findByTestId("annual-primary-deepseek-result")).toHaveTextContent("日主：丙");
  });

  it("derives career and relationship content from the same natal and transit result", async () => {
    renderPage(<CareerAdvisorPage />, "/advisor/career");
    expect(screen.getByRole("heading", { name: "职业天赋星图" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "职业能力雷达图" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "优先探索方向" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "职业全谱" })).toBeTruthy();
    expect(screen.getAllByText(/命理契合/).length).toBeGreaterThan(0);
    expect(await screen.findByTestId("career-primary-deepseek-result")).toHaveTextContent("数据库中的 DeepSeek");
    cleanup();
    renderPage(<RelationshipAdvisorPage />, "/advisor/relationship");
    expect(screen.getByRole("heading", { name: "情感运势" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "星座配对" })).toBeTruthy();
    expect(
      (
        screen.getByRole("combobox", {
          name: "选择你的星座",
        }) as HTMLSelectElement
      ).value,
    ).toBe("双鱼");
    expect(
      (
        screen.getByRole("combobox", {
          name: "选择对方星座",
        }) as HTMLSelectElement
      ).value,
    ).toBe("双子");
    expect(screen.getByText("配对指数")).toBeTruthy();
    expect(screen.getByText(/真正的默契仍来自理解、表达与回应/)).toBeTruthy();
    expect(await screen.findByTestId("relationship-primary-deepseek-result")).toHaveTextContent("数据库中的 DeepSeek");
  });

  it("grounds the default advisor answer in calculated chart and current transit", async () => {
    renderPage(<AdvisorConversationHubPage />, "/advisor/conversations");
    expect(screen.getByRole("heading", { name: "命运咨询" })).toBeTruthy();
    expect(screen.getByText("本命星盘是什么？")).toBeTruthy();
    expect(screen.getByText("当前处于什么流年？")).toBeTruthy();
    expect(
      screen.getByText("这个出生档案的本命星盘与当前流年是什么？"),
    ).toBeTruthy();
    expect(screen.getByText(/太阳位于双鱼/)).toBeTruthy();
    expect(
      screen.getByRole("img", { name: /阿尔伯特·爱因斯坦的西洋占星本命盘/ }),
    ).toBeTruthy();
    expect(screen.queryByText(/1905 奇迹年/)).toBeNull();
    expect(screen.getByRole("button", { name: /开始咨询/ })).toBeTruthy();
    expect(await screen.findByTestId("historical-case-library")).toBeTruthy();
  });

  it("renders the advisor as a read-only reviewed snapshot in public preview", async () => {
    renderPage(<AdvisorConversationHubPage previewEnabled />, "/advisor/conversations");

    expect(screen.getAllByText(/预生成 AI 解读/).length).toBeGreaterThan(0);
    expect(screen.getByText(/deepseek-chat · Prompt public-case-interpretation-v1.0.0/)).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: /开始咨询/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /开始新的咨询/ })).toBeNull();
    expect(screen.getByRole("link", { name: /反馈案例问题/ })).toHaveAttribute("target", "_blank");
  });
});
