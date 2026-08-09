# 咨询记录同步 v1（列表 + 单条详情）设计说明

**目标**

在 `yiming/` 中让匿名用户的咨询记录可以跨设备查看，第一阶段先实现：

- `/records` 列表可跨设备读取
- `/records/:threadId` 单条详情可跨设备读取

但不做完整 thread、追问历史、图片或支付状态的同步。

**定位**

- 面向对象：匿名用户和后续正式账号用户。
- 单一任务：把“咨询记录可跨设备看”建立起来，而不把同步范围做重。
- 边界：不做追问历史同步，不做完整 thread 替换本地数据。

## 路线选择

### 路线 A：只同步列表

- 优点：最快。
- 缺点：详情页仍然断层。

### 路线 B：同步列表 + 单条详情

- 优点：用户价值最直接，范围还可控。
- 缺点：需要定义一个面向详情页的后端结构。

### 路线 C：完整 thread 同步

- 优点：最完整。
- 缺点：会把追问、图片、状态迁移一起卷进来，明显超阶段范围。

**推荐路线：B**

## 设计方案

### 1. 同步的数据层次

第一阶段后端保存两层：

#### 1.1 ConsultationRecordListItem

给 `/records` 列表页使用。

字段最小化：

```text
threadId
ownerId
method
category
title
summary
isUnlocked
updatedAt
```

#### 1.2 ConsultationRecordDetail

给 `/records/:threadId` 详情页使用。

字段建议：

```text
threadId
ownerId
method
category
title
summary
verdict
resultCard
whyThisMatters
evidence
translation
actionLinks
timing
warnings
isUnlocked
createdAt
updatedAt
```

### 2. 为什么存“骨架后的详情”

当前系统已经有：

- `SpecializedReportModel`

它正好适合作为同步详情层的主结构。

也就是说：

- 本地 thread 继续保留完整细节
- 后端不需要理解所有内部计算细节
- 只需要保存“用户真正需要读到的那层结构”

这样：

- 页面直接渲染稳定
- 方法扩展时后端结构也不容易失控

### 3. 后端接口

#### `POST /api/consultations/sync`

作用：

- upsert 一条最小镜像 + 一条详情骨架

请求体建议：

```json
{
  "ownerId": "anon_xxx",
  "thread": {
    "threadId": "thread_xxx",
    "method": "liuyao",
    "category": "relationship",
    "title": "一份感情关系咨询摘要",
    "summary": "当前仍有牵连，但不宜急推关系。",
    "detail": {
      "verdict": { ... },
      "resultCard": { ... },
      "whyThisMatters": { ... },
      "evidence": { ... },
      "translation": { ... },
      "actionLinks": [ ... ],
      "timing": { ... },
      "warnings": [ ... ]
    },
    "isUnlocked": true
  }
}
```

#### `GET /api/consultations?ownerId=anon_xxx`

作用：

- 返回该匿名用户的记录列表

必须要求 `ownerId`，不允许无条件拉全量。

#### `GET /api/consultations/:threadId?ownerId=anon_xxx`

作用：

- 返回该匿名用户的单条详情

必须校验 `ownerId` 匹配。

### 4. 前端行为变化

#### 4.1 同步时机

第一阶段只在关键点同步：

- 创建咨询成功后
- 解锁深度报告后

后续再补：

- 追问同步
- 其他状态变化同步

#### 4.2 记录页数据来源

前端策略：

- `/records` 列表优先后端
- `/records/:threadId` 详情优先后端
- 后端失败时回退本地 `localStorage`

### 5. fallback 策略

这是第一阶段最重要的体验策略：

- 后端成功时：跨设备记录可见
- 后端失败时：本机仍然可用

所以：

- 不能直接删本地记录系统
- 不能让后端失败导致本机记录不可见

### 6. 同步内容边界

第一阶段明确不存：

- 追问消息
- 手相原图
- 完整背景文本（如要更严可只保留精简标题和 summary）
- 原始完整问题明文
- 支付状态细节

这样范围才不会失控。

### 7. 匿名账号和后续正式账号的衔接

这一层继续保持：

- 所有同步记录挂在 `ownerId` 上
- 以后正式登录只做“认领匿名数据”即可

### 8. 测试策略

需要覆盖：

- `sync` upsert 成功
- 列表接口必须带 `ownerId`
- 单条详情必须校验 `ownerId`
- 前端记录页优先后端、失败回退本地
- 前端详情页优先后端、失败回退本地

### 9. 非目标

本阶段不做：

- 追问历史同步
- 完整 thread 替代本地结构
- 图片同步
- 正式登录
- 账号绑定 UI
- 冲突合并策略

## 风险与处理

### 风险 1：同步范围悄悄膨胀

处理：

- 第一阶段只允许最小镜像和详情骨架
- 不同步消息和图片

### 风险 2：详情结构和前端骨架不一致

处理：

- 后端 detail 层直接贴近 `SpecializedReportModel`

### 风险 3：后端失败导致用户以为记录丢了

处理：

- 前端 fallback 到本地
- 清楚提示“当前显示的是本机记录”

## 成功标准

- 同一匿名用户跨设备能看到咨询列表
- 同一匿名用户跨设备能打开单条详情
- 前端后端失败时仍可回退本地
- 不暴露多余隐私内容
- lint / build / test 全通过
