# AI Destiny OS · 易命

中文 | [English](./yiming-web/README.en.md)

> **v0.1 技术预览版** · 传统文化研究、确定性计算与 AI 解读的开源实验

<p align="center">
  <strong>程序负责排盘，知识库负责依据，DeepSeek 负责解释。</strong><br />
  同一份出生档案，贯穿命盘、流年、职业、关系与持续咨询。
</p>

<p align="center">
  <a href="./yiming-web/docs/PUBLIC_DEMO.md">在线 Demo 方案</a> ·
  <a href="#本地运行">本地运行</a> ·
  <a href="./yiming-web/docs/superpowers/plans/2026-08-05-ai-destiny-os-master-program-roadmap.md">产品路线图</a> ·
  <a href="https://github.com/centurynewusainc-stack/yiming/issues">参与校验</a>
</p>

![AI Destiny OS 产品巡览](./yiming-web/docs/assets/readme/product-tour.gif)

| 确定性计算 | 可追溯知识 | AI 解读 |
| --- | --- | --- |
| 四柱、大运、流年及时间信号由程序计算 | 知识片段保留来源、版本与引用位置 | DeepSeek 解释结构化结果，不编造盘面 |

AI Destiny OS 不把大语言模型当作排盘器。当前公开仓库已经包含主要产品页面、确定性引擎、知识维护和可信记录基础；在线体验仍按技术预览收口，候选术法、实时匿名 AI、支付、社区和企业能力不对外承诺。

> [!NOTE]
> 首个公开 Demo 将以爱因斯坦公开出生资料贯穿命盘、2026 流年、职业与情感页面。DeepSeek 文字采用已审核的预生成案例，避免暴露密钥和产生匿名滥用。详细边界见[在线 Demo 方案](./yiming-web/docs/PUBLIC_DEMO.md)。

> [!IMPORTANT]
> 本项目提供传统文化研究、娱乐与自我观察工具，不构成医疗、法律、金融、心理诊断或人生决定。高风险结论必须由用户结合现实信息独立判断。

## 界面预览

以下图片为压缩后的 1280×720 产品设计预览，原始设计稿不作为运行时依赖。

### 首页

![AI Destiny OS 首页](./yiming-web/docs/assets/screenshots/home.png)

### 命盘解读

![命盘解读](./yiming-web/docs/assets/screenshots/destiny-chart.png)

### 流年分析

![流年分析](./yiming-web/docs/assets/screenshots/annual-forecast.png)

### 职业顾问

![职业顾问](./yiming-web/docs/assets/screenshots/career-advisor.png)

### 情感咨询

![情感咨询](./yiming-web/docs/assets/screenshots/relationship-advisor.png)

### AI 命运咨询

![AI 命运咨询](./yiming-web/docs/assets/screenshots/ai-consultation.png)

## 核心能力

- **确定性命理引擎**：八字、六爻、奇门遁甲，以及大运、流年和人生时间轴等程序化计算。
- **AI 命理解读**：通过 DeepSeek 解释程序盘面，支持报告、追问与长期咨询；AI 不负责计算命盘。
- **人生顾问门户**：命盘解读、流年分析、职业顾问、情感咨询、命运咨询与咨询档案。
- **可信记录**：匿名档案、账号、咨询记录、分享快照、出生档案与确认记忆。
- **知识系统**：结构化 Markdown、知识片段、来源与版本、检索引用、文字书籍导入和人工校正。
- **时间与陪伴**：今日阶段、老黄历信息、阶段信号、人生 K 线、回顾与提醒偏好。
- **响应式 Web**：桌面端、H5/移动端导航与 PWA 安装提示。

部分候选能力已经存在代码，但默认关闭，包括紫微基础盘、西洋占星候选、人类图候选、向量 RAG、AI Orchestrator、真实支付、公开社区和企业版。详见[产品路线图](./yiming-web/docs/superpowers/plans/2026-08-05-ai-destiny-os-master-program-roadmap.md)。

## 系统架构

```text
React / H5 / PWA
        │
        ▼
用户档案 ── 咨询与顾问 ── 报告 / 记录 / 分享
        │
        ▼
确定性命理引擎 ── 知识检索 / RAG ── 用户授权记忆
        │
        ▼
DeepSeek 文本解释与结构化生成
        │
        ▼
Express API ── PostgreSQL / 本地开发存储
```

## 技术栈

- React 19、TypeScript、Vite
- Tailwind CSS、Framer Motion、Recharts
- Zustand、React Router
- Express、PostgreSQL
- `lunar-javascript`、`astronomy-engine`
- DeepSeek OpenAI-compatible API
- Vitest、ESLint

## 本地运行

### 1. 环境要求

- Node.js 20 或更高版本
- npm
- 可选：PostgreSQL（可信账号、跨设备记录和正式数据模式需要）
- 可选：DeepSeek API Key（没有密钥时仍可浏览页面和运行确定性计算）

### 2. 启动前端

```bash
cd yiming-web
npm install
cp .env.example .env
npm run dev
```

默认访问：`http://127.0.0.1:5173`

### 3. 启动后端

```bash
cd yiming-web/backend
npm install
cp env.example .env
```

在 `yiming-web/backend/.env` 中填写：

```dotenv
DEEPSEEK_API_KEY=your_deepseek_api_key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-v4-flash
```

然后启动：

```bash
npm run dev
```

默认 API 地址：`http://127.0.0.1:3001`

> [!WARNING]
> API Key 只能放在 `yiming-web/backend/.env` 或安全的部署环境变量中。不要写入前端源码、浏览器配置、README、Issue、截图或提交记录。

### 4. 可选：启用 PostgreSQL

在 `yiming-web/backend/.env` 中配置：

```dotenv
DATA_STORE=postgres
DATABASE_URL=postgres://user:password@127.0.0.1:5432/yiming
DATABASE_SSL=disable
```

执行迁移：

```bash
cd yiming-web/backend
npm run db:migrate
```

## 开发与验证

```bash
cd yiming-web
npm run lint
npm test
npm run build
```

知识资产相关命令：

```bash
npm run knowledge:build
npm run knowledge:evaluate-retrieval
npm run knowledge:build-graph
```

## 项目结构

```text
yiming-web/
├── src/                    React 前端与确定性命理引擎
├── backend/                Express API、账号、记录、知识与数据服务
├── knowledge/              可维护的结构化命理知识
├── prompts/                系统与场景 Prompt
├── public/                 运行时静态资源
├── docs/                   产品规格、研发计划、验证记录和 README 图片
└── scripts/                知识构建与维护脚本
```

更多说明见 [PROJECT_STRUCTURE.md](./yiming-web/PROJECT_STRUCTURE.md)。产品与研发的最高依据是 [AI Destiny OS 产品期望总纲](./yiming-web/docs/superpowers/specs/2026-07-16-ai-destiny-os-product-expectation-v2.md)。

## 数据、隐私与安全

- 不要提交 `.env`、API Key、数据库凭据、运行日志或真实用户数据。
- 公开分享前必须移除出生地点、精确时间、记忆和私人咨询上下文。
- AI 推断不能未经确认写入用户长期记忆。
- 生产部署必须使用 HTTPS、精确 CORS 白名单、Cookie 会话和独立数据库备份。
- 手相图片能力需要独立视觉模型；当前 DeepSeek 文本模型不能直接分析图片。

配置说明见 [API_CONFIG.md](./yiming-web/API_CONFIG.md) 与 [SECURITY_GUIDE.md](./yiming-web/SECURITY_GUIDE.md)。视觉素材、字体和知识内容的授权边界见 [ASSETS.md](./ASSETS.md)。

## 贡献

欢迎提交 Issue、设计讨论、测试用例、知识校正和 Pull Request。开始前请注意：

1. 命盘计算必须由确定性代码完成，不能让 LLM 编造盘面。
2. 命理结论需要引用程序信号或知识依据，并明确不确定性。
3. 不提交受版权保护且无授权的书籍全文。
4. 新增功能需同时考虑测试、隐私、移动端和降级路径。

完整流程见 [CONTRIBUTING.md](./CONTRIBUTING.md)，参与社区时请遵守 [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)。

## 开源许可

本项目采用 [MIT License](./LICENSE)，但该许可仅覆盖项目所有者有权许可的独立实现，不用于覆盖来源不明的第三方内容。来源整改、旧数据兼容边界与自动门禁见[开源来源与独立实现说明](./yiming-web/docs/OPEN_SOURCE_PROVENANCE.md)。正式公开前仍应完成[开源发布检查](./yiming-web/OPEN_SOURCE_CHECKLIST.md)，尤其是密钥、测试数据、依赖缓存和隐私信息扫描。

## 致谢

感谢所有传统文化研究者、开源项目维护者、测试者和设计贡献者。欢迎以严谨、可验证、尊重隐私的方式共同完善 AI Destiny OS。
