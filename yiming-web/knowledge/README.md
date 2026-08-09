# Destiny Knowledge（知识底座）

总纲当前阶段「知识系统开始结构化」的落地根目录。面向系统消费（prompt / 追问选题 / 校验），不是终端用户页面。

## 方法域

| 目录 | 说明 |
| --- | --- |
| `bazi/` | 八字主题样板（读取器与校验最完整） |
| `liuyao/` | 六爻核心主题 |
| `qimen/` | 奇门核心主题 |
| `zhougong/` | 解梦核心主题 |
| `palmistry/` | 手相核心主题 |

每个域的 `themes/*.md` 使用统一 frontmatter + 固定英文 section 顺序（见 `src/knowledge/baziKnowledgeSchema.ts`）。

## 系统消费入口

- 前端选题 / prompt：`src/knowledge/*PromptContext.ts`
- 主题标题解析：`src/knowledge/knowledgeTopicLabel.ts`
- 后端列表/分享改写：`backend/modules/knowledgeTopicTitles.js`（须与 themes 的 id/title 保持同步；见 `src/knowledge/knowledgeTopicTitlesSync.test.ts`）

## v2 目录与治理

- `books/catalog.json` 登记书目、具体版本、授权和采集许可；版本未核时只允许作为书目引用，不得展示成原文引证。
- 主题 frontmatter 必须明确 `contentLayer / license / reviewStatus / applicability`；当前 16 主题均为项目现代解释，不是经典原文或译文。
- `npm run knowledge:build` 生成 v2 topics、chunks、catalog 与 build manifest，记录增删改和失效引用。
- `books/content/**/passages.jsonl` 可摄入已核版本的逐段内容；格式见 `books/passage.schema.json`，原文、校订文、译文和现代解释分别存储。
- `npm run knowledge:import-passages -- --input <文件> --output <目标.jsonl>` 默认只校验；增加 `--write` 才写入，已存在目标还需显式 `--overwrite`。
- `npm run knowledge:review-ocr -- --input <批次.jsonl> --report <报告.json> --emit-passages <段落.jsonl>` 默认只校验 OCR 批次和校订差异；增加 `--write` 才生成文件。存在 `pending` 时禁止输出 reviewed passages。
- OCR 原稿、人工校订、图像引用、置信度、审阅人和修订比例分别保存；OCR 结果不能直接进入知识构建。输出默认禁止覆盖，旧批次因此可直接回滚到上一构建版本。
- `/admin/knowledge` 是只读审阅页；生产环境仅允许 `KNOWLEDGE_ADMIN_EMAILS` 白名单账号访问。发布仍通过仓库评审和确定性构建完成。

RAG / embedding 与 Knowledge Graph 仍后置；manifest 的阻断项未清零前禁止向量化。
