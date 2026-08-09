# E1 订阅、权益与支付 v1 设计

状态：研发完成、真实支付关闭，待主体/供应商/合规配置与 Z1  
数据迁移：`011_billing.sql`

## 核心原则

付费状态与咨询内容分离，前端不能授予权益。订单只有收到有效签名、幂等处理的服务端 Webhook 后才能进入 paid/active 并生成 entitlement grant；报告解锁必须原子消费服务端权益。

## 商品与权益

- 免费体验：简版咨询说明，不生成付费 grant；
- 单次深度报告：CNY 19.90，支付后授予 1 次 `deep_report`；
- 月度会员：CNY 39.00/周期，授予 20 次深度报告及不限次顾问工作台/周期卡片权益。

目录当前为代码冻结配置。正式定价、营销文案、税费与额度变化需版本化，不能直接改历史订单金额。

## 状态与数据

迁移包含 order、subscription、grant、usage、refund、webhook event。订单、订阅与退款在账号删除后 owner 置空，保留法定最小财务记录；权益和用量随账号级联删除。账号导出包含用户仍可识别的全部商业数据。

权益消费按 grant 加锁，检查剩余额度后写 usage；`owner + feature + usageKey` 唯一。报告使用 `deep_report:<threadId>`，重复点击/重试返回 replay，不重复扣次。

## 支付适配与 Webhook

首版提供 `signed_redirect` 适配协议：服务端把 order/product/amount/currency/15 分钟过期时间/固定回跳地址签名后跳转到配置网关。回跳地址只来自环境变量，客户端不能制造开放重定向。

Webhook 使用独立 HMAC，支持 order.paid、subscription.active、subscription.cancelled、refund.succeeded。事件以 provider+eventId 幂等；失败事件保存 error code，允许同事件重放；已处理事件直接 replay。

## 前端行为

定价页读取服务端目录与权益。未登录提示登录；支付配置不完整时付费按钮禁用。报告页已移除“模拟解锁”，必须消费可用权益后才在本机解锁并进入既有云同步。

## 合规与停止条件

真实支付默认关闭。启用前必须确定经营主体、目标市场、供应商合同、支付牌照边界、价格含税口径、发票、退款、未成年人、自动续费显著提示和取消路径。不得用线下人工改数据库绕过 Webhook 授权。

退款全额成功后撤销未使用的订单权益；已使用权益与部分退款的最终商业规则须在上线前由法务和客服政策确认。

## 回滚

先关闭 `BILLING_PROVIDER` 或任一适配密钥，即刻停止新订单；保留权益查询/已付用户访问。财务表不能在存在真实交易后直接 DROP，必须按法定保留与迁移方案处理。研发环境无真实交易时才可按 migration 注释逆序删除。

本阶段未运行 migration、测试、构建、lint 或类型检查。
