# Bazi Knowledge Content Tree

本目录存放面向系统消费的八字主题知识，不是给终端用户直接阅读的页面文案。

## Structure

- `themes/day-master-strength.md`：日主强弱
- `themes/five-elements-balance.md`：五行旺衰与平衡
- `themes/hidden-stems-roots.md`：藏干与通根
- `themes/ten-gods-basics.md`：十神基础角色
- `themes/useful-god-direction.md`：用神与喜忌方向
- `themes/timing-phase-judgment.md`：阶段与时机判断

## Content Rules

- 使用 frontmatter 元数据（必填：title/slug/domain/type/status；并应包含 id、summary、sourceRefs）
- 固定英文 section 标题顺序，便于程序解析
- 正文以中文系统规则为主，强调信号、解释边界与输出约束
- 不写页面布局，不写恐吓式断言
- 当前阶段不做 RAG / embedding / 图谱

## Fixed Section Layout

Every theme file must keep the exact heading order defined in `src/knowledge/baziKnowledgeSchema.ts`.
