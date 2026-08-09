# 易明二级页面架构

本架构以现有计算引擎、咨询流程、顾问工作台、时间信号和出生档案为边界。二级页面负责组织任务，不复制专业计算，也不以静态演示数据伪装后端结果。

## 统一顶部产品模块

五张参考图各自给出了不同的顶部分类，但正式产品不能随页面切换而改变信息架构。桌面、H5 与 PWA 统一使用以下顺序：

| 顶部模块 | 路由 | 纳入的功能边界 |
| --- | --- | --- |
| 首页 | `/` | 总览、今日运势摘要、常用入口 |
| 命盘解读 | `/destiny` | 出生档案核对、命盘体系选择、人生领域入口 |
| 流年分析 | `/forecast` | 年度阶段、时间信号、今日历法与人生 K 线入口 |
| 职业顾问 | `/advisor/career` | 职业选项、风险、行动实验和复盘 |
| 情感咨询 | `/advisor/relationship` | 关系议题、阶段观察、咨询与持续复盘 |
| 命运咨询 | `/advisor/conversations` | 新咨询、历史对话、依据和追问 |
| 咨询档案 | `/records` | 报告、证据、计算结果与历史记录 |
| 我的档案 | `/profile` | 出生时间、地点、经纬度、时区和个人设置（移动与 Pad 壳保留） |

专业方法不再与产品任务争夺顶部位置：八字、紫微、西占、人类图位于命盘解读内；六爻、奇门、手相、解梦由命运咨询按问题择法；今日运势归入流年分析。知识库作为报告证据层而不是普通用户一级入口。

“合盘分析”暂不作为已完成顶部模块：当前后端没有双人档案和确定性合盘计算契约。待补齐双方授权、双档案、计算结果与隐私策略后，再进入产品导航，避免用静态匹配百分比伪装能力。

## 页面层级

| 层级 | 页面 | 路由 | 主要任务 | 数据来源 |
| --- | --- | --- | --- | --- |
| 一级 | 人生导航首页 | `/` | 汇总命盘、今日运势、咨询入口和核心专题 | 出生档案、历法、咨询记录 |
| 二级 | 命盘解读 | `/destiny` | 核对出生时间地点，选择命盘体系并进入人生领域 | birth profile、计算方法注册表、consultations |
| 二级 | 流年分析 | `/forecast` | 查看本年阶段信号、历法入口和人生 K 线 | time signals、almanac、birth profile |
| 二级 | 职业顾问 | `/advisor/career` | 把职业问题组织为选项、风险、行动、实验和复盘 | advisor workspaces、consultations、time signals |
| 二级 | 情感咨询 | `/advisor/relationship` | 汇总关系咨询、持续议题、行动与边界 | advisor workspaces、consultations、time signals |
| 二级 | 命运咨询 | `/advisor/conversations` | 统一进入问事、历史对话、追问与专题顾问 | consultations、orchestrator、knowledge evidence |

## 三级与流程页面

- 命盘体系：`/bazi` 为已开放专业页；`/ziwei`、`/astrology`、`/human-design` 继续受候选命盘发布门控制。生成式配图不能替代真实盘面。
- 术数工具：`/liuyao`、`/qimen`、`/palmistry`、`/zhougong`。它们是按方法进入的计算工具，不再与命盘总览争夺同一导航层级。
- 时间页面：`/forecast/timeline` 承担完整年份轨迹，`/forecast/today` 承担今日运势、时间信号、提醒与反馈；旧地址仅做兼容跳转。
- 咨询流程：`/consultation/new` → 择法与计算 → 报告 → 追问 → 分享；`/records` 和详情页承担归档与证据复查。
- 持续顾问：`/advisor/conversations/workspaces` 管理全部职业、情感、财富、家庭、运势与梦境议题；专题二级页只呈现对应类别。
- 个人与系统：`/profile` 维护出生档案、经纬度、时区和时间政策；知识库、计费、社区、企业和后台保留独立路由，但默认受发布门关闭。

## 前后端边界

| 前端能力 | 已有后端或本地能力 | 页面处理原则 |
| --- | --- | --- |
| 出生档案 | `GET/PUT /api/birth-profile` | 未填写时展示缺失项，不生成个人结论 |
| 阶段信号 | `GET /api/time-signals`、reconcile、dismiss、feedback | `/forecast/today` 只表达节奏，信号保留有效期与政策版本 |
| 持续议题 | advisor workspaces CRUD 与 reviews | 雷达仅统计真实记录，不生成虚构能力分 |
| 咨询记录 | consultations sync/list/detail | 匿名状态先读本地，登录后沿用同步能力 |
| AI 报告 | orchestrator consultation report | 必须建立在已选方法和计算结果上 |
| 今日历法 | 本地 almanac 计算 | 通用宜忌与个人时间信号分层展示 |

## 多端约束

桌面、H5 和安装版 PWA 使用同一组 React 路由、组件和 API，不维护独立 APP 页面。桌面展示完整顶部产品模块；窄屏顶部模块可横向浏览，并保留现有移动底部主入口。业务能力、空状态、可信边界和后端权限保持一致。
