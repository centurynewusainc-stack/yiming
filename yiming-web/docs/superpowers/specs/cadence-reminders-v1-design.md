# 周期卡片与提醒 v1 设计

状态：研发完成，待 Z1 整体验证

## 目标与默认值

在 B3 阶段信号上提供阶段、每周、每日三种查看频率。默认 `weekly` 且通知关闭；用户可选择 `stage / daily / off`。每日卡片只是从已有可执行信号中选出“一步”，不会重新生成每日吉凶。

## 用户控制

- 通知必须通过浏览器 `Notification` 权限且用户在页面明确勾选；拒绝权限后偏好自动回落为不通知。
- 免打扰按 Asia/Shanghai 小时设置，默认 22:00–08:00；开始与结束相同表示不启用免打扰。
- 频率关闭时自动关闭通知，但阶段页仍可由用户主动访问。
- 每张周期卡可记录完成、稍后、有帮助、不适合；忽略阶段信号仍由 B3 生命周期处理。

## 实现

- 数据：`backend/db/migrations/005_reminders.sql`
- API：`backend/modules/reminders.js`
  - `GET/PUT /api/time-preferences`
  - `POST /api/time-signal-feedback`
- 客户端：`src/time/timePreferences.ts`、`src/time/timeSignalApi.ts`、`src/time/StagePage.tsx`
- PWA：`public/sw.js` 处理通知点击并回到 `/time`。

通知不包含出生信息、问题正文或私密人生对象详情，只显示所选阶段信号标题。反馈只保存信号 ID、动作和时间；本机未同步信号可只保存无信号 ID 的动作。

## 调度与补偿

v1 不引入后台 Push 供应商。应用/PWA 打开时按 daily/weekly/30-day bucket 检查是否漏发；同一 bucket 最多一次，免打扰时不发送。真正的离线后台 Web Push、订阅端点和密钥治理后置到有明确运营需求与隐私评审时。

## 迁移与回滚

本轮未执行 `005_reminders.sql`。上线前先完成 003/004，再执行 005。应用回滚时保留偏好和反馈表；若必须删除，先关闭相关 API 与通知入口并完成可恢复备份。禁止回滚后把 `frequency=off` 或已拒绝通知的用户重新设为开启。
