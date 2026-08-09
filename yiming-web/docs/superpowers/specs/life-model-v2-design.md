# 用户人生模型 v2 设计

状态：研发完成，待 Z1 整体验证  
版本：2026-08-05

## 目标与边界

人生模型把单条咨询记忆扩展为五类用户对象：人生事件、关键决策、目标、结果、复盘。对象只有在 `userConfirmed=true` 且用户单独开启 `allowContext` 时才可进入顾问上下文；敏感标记不等于授权，AI 生成内容不得自动成为用户已确认事实。

本期不做自动人物关系图、心理诊断或从聊天全文批量推断人生事实。

## 数据协议

- 身份：`id / owner_id`；同 ID 写入为拥有者范围内的幂等 upsert。
- 内容：`kind / category / title / detail / source / source_ref`。
- 治理：`status / sensitivity / user_confirmed / allow_context`。
- 时间：`occurred_at / valid_from / valid_until / created_at / updated_at`。
- 可引用条件：已确认、已授权、未归档、当前处于有效期、议题相同或通用；排序先议题相关，再按发生/更新时间，单次最多三条。

## 用户能力

- 新增、修正、撤回/重新确认、关闭引用、归档/恢复、永久删除。
- 选择两条对象合并：内容并入目标条目，来源条目可恢复地归档且关闭引用。
- 独立 JSON 导出；账号全量导出和账号删除也包含 `life_objects`。
- 报告列出实际使用的历史上下文、使用原因，以及关闭/撤回/删除路径。
- 登录后采用更新时间合并本机与云端对象；离线时保留本机可用。

## 主要实现

- 数据迁移：`backend/db/migrations/003_life_model.sql`
- 服务端：`backend/modules/lifeObjects.js`、`backend/modules/trustedData.js`
- 客户端与选择器：`src/memory/lifeModel.ts`、`src/core/trustedDataApi.ts`
- 管理界面：`src/profile/LifeModelSection.tsx`
- 顾问接入：`src/consultation/service.ts`、`src/consultation/ReportPage.tsx`

## 迁移与回滚

迁移尚未在本轮执行。上线时先备份，再执行 `003_life_model.sql`，核对表、索引、拥有者外键和账号导出。应用回滚时保留该向后兼容表，避免删除用户数据；只有确认表为空或已完成可恢复备份时，才可执行 `DROP TABLE life_objects`。任何局部云写失败都不得自动删除本机副本。

## Z1 验收

覆盖对象校验、拥有者隔离、幂等 upsert、合并/撤回/归档/删除、有效期、三条上限、跨议题排除、敏感内容非自动授权、离线合并、账号导出删除和 UI 可访问性。
