# 易明本地部署与完整验证指南

日期：2026-08-05  
适用目录：`/Users/kryon/Desktop/yiming/yiming-web`  
目标：验证研发完成度、DeepSeek 文本 AI、确定性术数引擎、知识/RAG、数据闭环、治理门禁及发布条件。

## 1. 当前本地部署基线

| 项目 | 当前状态 | 验证标准 |
| --- | --- | --- |
| 前端 | PM2 `frontend-dev`，端口 `5173` | 首页 HTTP 200，核心路由可打开，无白屏 |
| 后端 | PM2 `yiming-dev`，端口 `3001` | `/api/health` 返回 `status=ok` |
| 数据库 | PostgreSQL 16，库 `yiming_local` | 001–016 migration 全部存在且只执行一次 |
| AI | DeepSeek 官方 OpenAI 兼容 API | `provider=deepseek`，真实密钥验证与文本生成通过 |
| 默认模型 | `deepseek-v4-flash` | `/api/test-model` 返回实际内容和 usage |
| 候补模型 | `deepseek-v4-pro` | 编排回退场景使用；正常请求不应无故切换 |
| 高风险功能门 | 默认关闭 | 支付、公开社区、企业聚合、候选编排不得意外开放 |

本地入口：

- 产品页面：<http://127.0.0.1:5173/>
- 后端健康：<http://127.0.0.1:3001/api/health>
- 数据库配置：`backend/.env`
- 进程日志：`backend/logs/`、`logs/`

## 2. DeepSeek 密钥配置

DeepSeek 密钥只允许写入 `backend/.env`，不得写进前端代码、截图、测试记录或提交物。

```bash
cd /Users/kryon/Desktop/yiming/yiming-web
open -e backend/.env
```

把下面一行补全：

```dotenv
DEEPSEEK_API_KEY=你的真实密钥
```

保留当前配置：

```dotenv
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-v4-flash
DEEPSEEK_FALLBACK_MODEL=deepseek-v4-pro
```

重启并验证：

```bash
cd /Users/kryon/Desktop/yiming/yiming-web
./node_modules/.bin/pm2 restart yiming-dev
curl -s http://127.0.0.1:3001/api/health
curl -s http://127.0.0.1:3001/api/validate
curl -s http://127.0.0.1:3001/api/test-model
```

预期结果：

1. health 中 `provider` 为 `deepseek`、`apiConfigured` 为 `true`、`model` 为 `deepseek-v4-flash`。
2. validate 中 `valid` 为 `true`，且 `models` 大于 0。
3. test-model 中 `success` 为 `true`，回答包含“2”，并返回实际模型和 token usage。
4. 日志和响应中不得出现密钥全文。

注意：当前 DeepSeek V4 官方 API 是纯文本能力。项目保留 `/api/gemini/*` 旧路径只是为了兼容现有前端协议；其文本请求实际调用 DeepSeek。视觉分析和图像生成端点预期返回 HTTP 501 与 `DEEPSEEK_TEXT_ONLY`，不是部署故障。

## 3. 每次开始验收前的环境检查

```bash
cd /Users/kryon/Desktop/yiming/yiming-web
./node_modules/.bin/pm2 list
lsof -nP -iTCP:5173 -sTCP:LISTEN
lsof -nP -iTCP:3001 -sTCP:LISTEN
brew services list | rg postgresql
psql -h 127.0.0.1 -d yiming_local -Atc \
  "select count(*) from schema_migrations;"
```

通过标准：两个 PM2 进程均为 `online`；端口只有预期进程监听；PostgreSQL 正常；迁移数为 16。

重新迁移和构建：

```bash
npm run db:migrate --prefix backend
npm run build
```

预期：迁移输出 `Database schema is up to date.`；TypeScript 与 Vite 构建退出码为 0。

## 4. 自动化质量门

在人工点页面前，先执行以下命令：

```bash
cd /Users/kryon/Desktop/yiming/yiming-web
npm run lint
npm run test
npm run test --prefix backend
npm run quality:check
npm run knowledge:build
npm run knowledge:evaluate-retrieval
npm run knowledge:build-graph
npm run build
npm audit --omit=dev
npm audit --omit=dev --prefix backend
```

需要验证：

| 门禁 | 通过标准 |
| --- | --- |
| lint / TypeScript | 0 error；不接受把规则关闭来“通过” |
| 全量测试 | 无失败；跳过项必须与外部 PostgreSQL/治理条件一致 |
| 方法质量 | 八字、六爻、奇门、周公、手相黄金路径全部通过 |
| 知识构建 | 重复执行结果稳定，无意外增删改 |
| 检索评测 | Recall@3、MRR、forbidden hit 满足既定阈值，候选不自动上线 |
| 图谱构建 | 实体、来源、主张、关系数量稳定，无悬空引用 |
| 依赖审计 | 后端生产 high/critical 为 0；前端已登记风险不得扩大可达面 |
| 生产构建 | `dist/` 成功生成，无类型或 bundle 错误 |

## 5. API 冒烟验证

### 5.1 基础与 DeepSeek

```bash
curl -i http://127.0.0.1:3001/api/health
curl -i http://127.0.0.1:3001/api/validate
curl -i http://127.0.0.1:3001/api/test-model

curl -i -X POST http://127.0.0.1:3001/api/gemini/generate \
  -H 'Content-Type: application/json' \
  -d '{"contents":[{"role":"user","parts":[{"text":"只回答：易明 DeepSeek 文本链路正常"}]}]}'

curl -N -X POST http://127.0.0.1:3001/api/gemini/stream \
  -H 'Content-Type: application/json' \
  -d '{"prompt":"只回答：流式链路正常","maxTokens":64}'

curl -i -X POST http://127.0.0.1:3001/api/gemini/vision \
  -F 'contents=[]'

curl -i -X POST http://127.0.0.1:3001/api/gemini/image-generation \
  -H 'Content-Type: application/json' -d '{}'
```

验证点：标准与流式文本均返回有效中文；空 prompt/contents 返回 400；无效密钥明确失败；视觉与生图稳定返回 501；任何响应都不泄漏密钥、Authorization、完整 Prompt 或服务端堆栈。

### 5.2 数据与权限

使用两个独立浏览器会话创建账号 A、B，并至少验证：

1. 未登录访问受保护 API 返回 401。
2. A 不能读取、修改或删除 B 的出生档案、咨询、记忆、议题、提醒与分享管理信息。
3. 注册、登录、退出、重新登录、匿名数据绑定可完成。
4. 相同幂等 ID 重试不重复建记录；冲突内容返回稳定错误。
5. 账号导出包含本人全部模块；账号删除后关联数据按政策级联或匿名留存。
6. Cookie 为 HttpOnly、SameSite=Lax；生产环境还必须为 Secure。

## 6. 产品主闭环人工验收

### 6.1 首页与导航

依次打开：首页、问一件事、咨询档案、我的阶段、顾问工作台、主题交流、我的档案、付费方案，以及全部术数工具。

通过标准：桌面、Pad、移动端无白屏/溢出；当前导航态正确；返回/刷新不丢路由；错误态和空态可理解；键盘能到达主要按钮。

### 6.2 一次完整咨询

1. 从 `/consultation/new` 输入一个真实但非敏感问题。
2. 检查问题分类、方法推荐理由与阅读边界。
3. 进入推荐方法，完成起盘并生成报告。
4. 检查报告区分：程序事实、知识依据、AI 解释、行动建议。
5. 继续追问，刷新页面，再从咨询档案重开。
6. 创建分享预览，设置期限，打开公开链接，再撤销。

通过标准：thread ID 全程一致；程序盘面不被 AI 改写；报告非空壳、非纯吉凶；引用可追溯；追问不丢上下文；撤销或过期后的公开链接不可读；分享内容不含原问题、出生信息、聊天正文或 owner ID。

## 7. 五法与确定性计算验收

| 模块 | 必测内容 | 核心通过标准 |
| --- | --- | --- |
| 八字 | 1900/2100 边界、23:00 子时、节气交界、男女顺逆、起运、大运流年、真太阳时开关 | 同输入稳定；政策版本明确；程序结果不由 AI 计算 |
| 六爻 | 动爻、变卦、世应、空亡、日月冲合刑害、无动爻 | 原卦/变卦和锚点稳定；非法输入拒绝 |
| 奇门 | 阴阳遁、值符值使、宫位、伏吟反吟、空亡入墓 | 固定时刻复算一致；宫位关系无错位 |
| 周公 | 梦境锚点、无效/过短输入、知识边界 | 没有有效锚点时不生成伪确定性结论 |
| 手相 | 上传格式/大小、主线锚点、非手掌图片 | 当前 DeepSeek 模式下图像 AI 明确 501；不得伪装成功 |

精度取证必须保存：输入、时区、经纬度、政策版本、程序输出、两个独立可信来源截图/记录、差异与复核人。

## 8. 精确时间、天文与经纬度

重点验证以下组合：

1. 同一出生时刻分别用 `Asia/Shanghai` 与错误时区输入，确认系统明确展示换算差异。
2. 同一地点经度改变、真太阳时开关切换，确认八字时柱只按已声明政策变化。
3. 22:59、23:00、00:00、立春前后一分钟、闰年 2 月、跨 UTC 日期。
4. 占星输入东/西经、赤道、高纬、非法坐标；不得从地点文字猜坐标。
5. 太阳黄经与独立高精度星历误差不超过 0.02°；ASC/MC 与独立引擎误差不超过 0.1°。
6. 紫微主星、占星角度、人类图闸门仍为候选关闭时，不得进入荐法、Prompt 或正式报告。

时区、经纬度和时间精度会影响结果。必须区分：原始民用时间、时区换算、经纬度、真太阳时政策、天文计算时刻和最终命盘字段，不能只保存一个“出生时间”字符串。

## 9. 人生模型、Time Engine 与提醒

1. 在档案中新增 event/decision/goal/outcome/reflection，执行确认、授权、到期、修正、合并、撤回、归档、恢复和永久删除。
2. 验证未确认或未授权对象不会进入顾问上下文；报告显示用了哪些历史信息及关闭方法。
3. 在 `/time` 重算 7/30/90 天信号，核对程序依据、知识依据、生命周期和忽略操作。
4. 验证阶段/每周/每日/关闭四种频率、通知授权、免打扰、同 bucket 节流、多标签和服务重启。
5. 通知不得含出生日期、问题正文、人生对象详情；每日卡不能凭空制造新吉凶。

## 10. 顾问工作台

在 `/advisor` 创建一个议题，至少添加两个选项、两个风险、三个行动，并完成一次复盘。

验证：咨询与阶段信号关联正确；动作可完成/恢复；复盘到期状态正确；本机与云端冲突按更新时间合并；离线或 500 不覆盖本机数据；归档/恢复/删除有效；高风险医疗、法律、投资、人身安全问题显示边界，不替用户做不可逆决定。

## 11. 文字书籍、知识库、RAG 与图谱

### 11.1 文字版书籍导入

打开 `/admin/knowledge/text-imports`：

1. 上传 UTF-8 纯文字或结构化文字内容，不上传 OCR 图片版。
2. 填写书名、版本、许可、章节、来源和内容层级。
3. 检查 AI 校正前后差异；逐条接受/拒绝，不得直接覆盖原稿。
4. pending 内容不得生成 reviewed passage；未核许可版本不得进入生成链路。
5. 重建知识后检查增量差异、失效引用和回滚信息。

### 11.2 RAG 与图谱

1. 在 `/admin/knowledge` 检查 19 个主题、书目版本、许可和审核态。
2. 用评测集分别测试应召回、禁召回、跨方法和无结果查询。
3. 确认每条引用含 chunk/version/score/reason，普通报告不暴露内部 chunk ID。
4. 向量服务缺失、超时、空向量时必须降级到 lexical-metadata-v1。
5. 在 `/admin/knowledge/graph` 检查实体、关系、claim、source、冲突组与两跳上限。
6. draft/rejected/withdrawn 不得出现在正式查询；LLM 不得直接发布知识。

## 12. 编排、成本与降级

候选门关闭时，普通咨询不得发起编排请求；服务端编排 API 应返回受控关闭状态，但旧链路仍可用。

打开候选门仅限测试环境，并验证：calculate → retrieve → memory → graph → generate → quality 的顺序；检索/图谱失败降级；主模型超时或空结果只重试一次；备用模型切换被审计；输入 48,000 字符与输出 4,096 token 预算受控；非法 JSON、缺失报告段、泄漏内部 ID 或篡改用户事实被质量门拒绝。

审计只能保存问题/输出哈希、证据引用、步骤、模型、用量、成本、时延和错误，不保存问题正文、Prompt、记忆标题或报告正文。

## 13. 付费、社区、运营与企业门禁

| 能力 | 当前预期 | 必测项 |
| --- | --- | --- |
| 支付 | 真实支付关闭 | 商品、订单、幂等、伪造/重放 webhook、退款边界、权益原子扣减；无真实供应商密钥 |
| 社区 | `COMMUNITY_PUBLIC_ENABLED=0` | 草稿可用，公开 feed/审核通过受阻；隐私文本拦截、举报、屏蔽、下架、恢复 |
| 运营 | 管理白名单控制 | 未登录 401、非白名单 403、事件聚合、审计留痕、日志脱敏、制品回滚 |
| 企业 | 双重功能门关闭 | 租户/席位/角色隔离、员工本人授权、管理员看不到私人内容、少于 5 人不聚合 |

任何错误付费授权、跨用户/跨租户读取、隐私泄漏、功能门意外打开都属于停止发布条件。

## 14. 备份、恢复、并发与安全

```bash
cd /Users/kryon/Desktop/yiming/yiming-web
npm run db:backup --prefix backend
# 恢复必须使用独立测试库，禁止直接覆盖 yiming_local 或生产库
npm run security:check --prefix backend
```

必须完成：备份校验值；在独立测试库恢复并抽查账号/咨询/知识/审计；并发注册、保存、扣权益、webhook 重放；请求 ID、限流、CORS、安全响应头；日志不得含 Cookie、Authorization、出生资料、Prompt、模型全文；数据库不可用时错误可诊断且不产生部分写入。

生产发布还需：明确 HTTPS 来源、`TRUST_PROXY=1`、TLS、Secure Cookie、密钥轮换、告警接收人、RPO/RTO 演练和回滚版本。

## 15. G4 真实用户验证

选择 10–20 名受控用户，覆盖不同年龄、设备和使用目的。每人至少完成一次咨询、一次档案回看、一次追问和一次行动复盘。

记录：完成率、首份报告耗时、空壳/错误率、引用理解率、行动建议可执行率、7/30 天回访、隐私/不适反馈、人工支持次数。S0 数据泄漏、错误付费、越权、严重误导立即停止；S1 核心闭环不可用暂停扩量；S2/S3 进入版本台账。

## 16. 最终签署清单

只有以下条件全部满足，才可从“研发完成”改为“可发布”：

- [ ] DeepSeek 密钥、模型列表、标准文本、流式文本均通过真实调用。
- [ ] 全量自动化、知识构建、检索评测、图谱构建和生产构建通过。
- [ ] 16 个 migration、并发、备份和独立库恢复通过。
- [ ] 核心咨询、五法、档案、分享、人生模型、阶段、提醒、顾问闭环通过。
- [ ] 八字、紫微、占星、人类图达到各自双来源精度门；未达到者继续候选关闭。
- [ ] 书籍版本、版权/许可和文字校正审阅完成。
- [ ] 支付、社区、运营、企业合规门分别签署；未签署者继续关闭。
- [ ] 安全、隐私、越权、日志脱敏和用户导出删除通过。
- [ ] 10–20 人 G4 真实用户验证达到量化门槛。
- [ ] 发布监控、告警、备份、恢复、回滚和值班责任人到位。

验收记录至少包含：日期、版本/构建 ID、执行人、环境、输入、预期、实际、截图/日志路径、缺陷等级、责任人、修复版本和复测结论。

## 17. 官方接口参考

- DeepSeek Chat Completion：<https://api-docs.deepseek.com/api/create-chat-completion>
- DeepSeek 模型与定价：<https://api-docs.deepseek.com/quick_start/pricing>
- DeepSeek Models：<https://api-docs.deepseek.com/api/list-models>
- DeepSeek V4 文本能力说明：<https://api-docs.deepseek.com/quick_start/agent_integrations/github_copilot/>
