# Public Preview Runtime Design

## 1. 目标

为 AI Destiny OS 增加一个可独立构建和托管的 `v0.1 技术预览版`。访客无需注册、无需填写出生资料、无需提供 DeepSeek Key，即可用阿尔伯特·爱因斯坦的公开出生资料依次体验首页、命盘、2026 流年、职业、情感和预生成 AI 解读。

本阶段服务于总纲中的“方法质量”和“知识依据可追溯”：公开体验必须展示同一出生档案如何驱动确定性计算与可审核解读，不能扩展新的术法、账号体系、支付、社区或多 Agent。

## 2. 已批准的方案

采用“同一套页面、单独的静态预览构建模式”。构建时设置：

```text
VITE_PUBLIC_PREVIEW=true
```

普通本地/完整构建保持现有行为；预览构建复用现有页面、计算引擎、SVG 命盘和视觉资产，但在最外层统一切换：

- 当前档案固定为版本化的爱因斯坦公开案例；
- 历史案例解读固定读取本地审核快照；
- 顶部导航只显示六个公开入口；
- 所有写入、账户、后台、支付、分享和实时 AI 入口关闭；
- 任意非公开路由安全返回首页，并说明完整功能可在本地部署中使用；
- 不启动或访问 Express、PostgreSQL、DeepSeek 和大师列表 API。

不建立第二套 `/demo/*` 页面。这样能保证公开预览与真实产品持续共享确定性计算和视觉组件，避免 Demo 与产品长期漂移。

## 3. 公开体验路径

公开构建只允许以下六个路由：

| 路由 | 页面任务 | 访客可操作内容 |
| --- | --- | --- |
| `/` | 理解产品定位并进入案例 | 查看今日历法、进入五个案例页面、打开源码 |
| `/destiny` | 查看同一出生时空对应的本命结构 | 浏览出生资料、星盘、六宫摘要和计算依据 |
| `/forecast` | 查看该档案在 2026 年的流年 | 切换年度分项和查看程序信号 |
| `/advisor/career` | 查看职业倾向和成长路径 | 浏览能力雷达、职业族群、升迁路径和依据 |
| `/advisor/relationship` | 查看情感趋势与双人星座匹配 | 调整两方太阳星座并查看匹配说明 |
| `/advisor/conversations` | 查看审核过的 AI 解读快照 | 切换主题、查看模型与 Prompt 版本、提交 Issue |

所有页面必须在三次点击内从首页到达。公开导航在桌面端与移动端使用相同的入口集合和顺序。

## 4. 预览模式边界

新增 `src/core/publicPreview.ts`，作为唯一运行模式判断入口：

```ts
export type PublicPreviewConfig = {
  enabled: boolean
  caseId: 'albert-einstein-v1'
  publicRoutes: readonly string[]
  repositoryUrl: string
  issueUrl: string
}

export const publicPreview: PublicPreviewConfig
export const isPublicPreviewRoute: (pathname: string) => boolean
```

任何组件不得直接重复判断 `import.meta.env.VITE_PUBLIC_PREVIEW`。路由、导航、数据源和交互都依赖 `publicPreview`，避免不同页面出现不一致的只读状态。

预览模式中明确禁止：

- `fetch`、Axios 或 EventSource 请求产品 API；
- localStorage、sessionStorage、IndexedDB 或 Cookie 中写入出生资料和咨询文本；
- 跳转到新建咨询、档案编辑、记录、分享、设置、管理、支付、社区和企业页面；
- 加载或保存用户已有的本地咨询记录；
- 实时调用 DeepSeek 或让访客输入任何密钥；
- 显示“正在实时分析”“已经保存”或暗示真实用户数据的文案。

## 5. 案例档案与确定性计算

新增 `src/core/publicPreviewCase.ts`，导出只读案例：

```ts
export type PublicPreviewCase = {
  id: 'albert-einstein-v1'
  displayName: '阿尔伯特·爱因斯坦'
  birthDate: '1879-03-14'
  birthTime: '11:30'
  timeStandard: 'LMT'
  birthPlace: '乌尔姆，德国'
  latitude: 48.4011
  longitude: 9.9876
  timezoneId: 'Europe/Berlin'
  sourceRefs: readonly PublicSourceRef[]
  capturedAt: string
  calculationVersion: string
}
```

页面展示 LMT 原始事实，但计算入口继续使用项目现有精确出生时间策略，明确记录地方平太阳时、经纬度、时区和计算版本。四柱、当前大运、2026 流年和西洋星盘必须由现有确定性引擎实时从该只读档案计算，不能把 UI 数字写死，也不能根据爱因斯坦后来的成就反推结果。

普通构建仍通过 `getAnonymousBirthProfile()` 使用用户档案；预览构建通过新的 `getActiveBirthProfile()` 读取只读案例。现有页面逐步改用后者，避免改变普通用户存储行为。

## 6. 审核解读快照

新增 `src/core/publicPreviewInsights.ts`，提供六类本地快照：

```ts
export type PublicCaseInsight = {
  topic: 'natal' | 'career' | 'wealth' | 'relationship' | 'family' | 'fortune'
  title: string
  conclusion: string
  basisSignals: readonly string[]
  explanation: string
  timing?: string
  warnings: readonly string[]
  calculationVersion: string
  promptVersion: string
  modelId: string
  generatedAt: string
  reviewedAt: string
  sourceRefs: readonly PublicSourceRef[]
}
```

快照必须满足：

- 六类主题使用同一案例 ID、计算版本和出生事实；
- `basisSignals` 只能引用程序可复现信号；
- 解释必须标记为“预生成 AI 解读”，并展示 `modelId`、`promptVersion`、生成和审核时间；
- 快照缺失时显示“该主题尚未进入公开预览”，不得请求后端或生成假数字；
- `fetchEinsteinCaseInsight()` 在预览模式直接返回本地快照，普通模式保留现有可信记录 API 行为。

## 7. 页面与交互调整

### 7.1 全局壳层

`Layout` 在预览模式不初始化服务器地址、不请求大师列表、不显示后端跑马灯或账户设置。页面顶部增加低干扰的状态标识：

```text
历史人物案例 · 只读技术预览
```

标识链接到案例来源与使用边界，不增加新的弹窗体系。

### 7.2 路由

`MainContent` 根据 `publicPreview.enabled` 使用公开路由表。公开模式的未知路由和已关闭路由统一渲染 `PublicPreviewUnavailablePage`，提供“返回案例首页”和“查看本地部署说明”两个动作。

### 7.3 首页

首页命盘区域显示案例姓名、出生日期、时间标准和地点；原“完善档案”“系统设置”“开始咨询”动作改为公开案例入口。今日历法仍由程序按访客当前日期计算，并明确它是通用历法；个人流年入口指向 `/forecast`。

### 7.4 五个二级页面

命盘、流年、职业与情感页面继续使用现有高密度星空设计和图表，不自由改版。统一增加 `HistoricalCaseTag` 与计算依据。命运咨询页在预览模式始终渲染六类快照，不读取本地咨询，不展示输入框或“开始新咨询”，底部改为 GitHub 反馈入口。

## 8. 错误与降级

- 静态快照解析失败：该主题显示不可用卡片，并提供 Issue 链接；其他页面继续工作。
- 确定性计算失败：显示出生输入与计算版本，明确指出失败环节，不回退到 AI 猜测。
- 动画不可用或用户启用减少动态效果：保留静态星盘、全部文字和键盘交互。
- 页面异常：错误边界不输出堆栈、环境变量或请求地址，只提供返回首页与报告问题。
- 静态托管刷新子路由：托管平台必须回退到 `index.html`。

## 9. 构建与部署

新增脚本：

```json
{
  "build:preview": "tsc -b && VITE_PUBLIC_PREVIEW=true vite build",
  "preview:public": "vite preview --host 0.0.0.0"
}
```

第一轮部署优先使用根域名静态托管，避免项目子路径破坏现有绝对资源路径。仓库不保存平台 Token。若目标平台需要登录或授权，只在构建与本地验收通过后执行，并把部署作为独立外部动作记录。

静态响应至少配置：

- `Content-Security-Policy`：仅允许同源脚本、样式、图片和字体；
- `X-Content-Type-Options: nosniff`；
- `Referrer-Policy: strict-origin-when-cross-origin`；
- 不为管理路由、分享路由或不存在页面建立搜索索引。

## 10. 验收

### 自动化

- 预览配置只允许六个路径；
- 预览模式的活动档案恒为只读案例；
- 六个解读快照通过结构、版本和来源校验；
- 公开导航不出现写入或后台入口；
- 命运咨询页不读取真实咨询、不显示输入框；
- 预览构建产物不包含 DeepSeek Key、数据库 URL、管理入口或实时 AI 请求代码路径；
- 普通构建原有测试全部继续通过。

### 浏览器

逐一检查 `1440×900`、`1280×720`、`390×844`、`360×800`：

- 六个页面可从首页三次点击内到达；
- 命盘不遮挡出生资料，卡片不横向溢出；
- 键盘可访问导航、分项切换和反馈入口；
- 焦点状态清晰，动画遵守 `prefers-reduced-motion`；
- 断开网络后重新加载静态资源缓存范围内的页面，不出现无限加载；
- 浏览器网络面板没有产品 API、DeepSeek、数据库或写请求。

### 发布门

完成 `npm run lint`、`npm run build:preview`、`npm test`、密钥扫描、依赖/许可证复核和四视口截图检查后，才允许发布在线 URL。公开状态固定为 `v0.1 技术预览版`，不能宣称正式上线或预测准确率。

## 11. 非目标

本规格不实现账号、跨设备同步、在线实时 AI、数据库写入、知识后台、支付、社区、企业版、新术法、多 Agent 或完整公开 Beta。它们继续受产品总纲和 `docs/PUBLIC_DEMO.md` 中的 Beta 门槛约束。
