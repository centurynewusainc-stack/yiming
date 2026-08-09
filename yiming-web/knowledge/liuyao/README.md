# 六爻知识主题

本目录为结构化知识（非 RAG）。主题通过 `src/knowledge/liuyaoPromptContext.ts` 按盘面信号注入咨询 prompt / 追问选题。

## Structure

- `themes/world-response-use-god.md`：世应与用神
- `themes/six-relations-spirits.md`：六亲六神读法
- `themes/moving-day-relations.md`：动变与日月生克
- `themes/yingqi-window.md`：应期观察窗口

## Content Rules

- frontmatter + 固定 section 顺序，与八字知识契约同源
- 程序冲合刑害半合/空亡等仅作节奏线索，禁止恐吓式断语
- 当前阶段不做 RAG
