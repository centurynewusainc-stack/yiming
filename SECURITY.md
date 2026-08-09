# 安全政策 / Security Policy

## 支持范围

安全修复优先基于默认分支 `main` 的最新版本提供。尚未发布的候选功能、默认关闭的功能开关，以及使用者自行修改的部署环境，不承诺单独维护安全补丁。

## 私下报告漏洞

请使用仓库 **Security → Report a vulnerability** 提交私密漏洞报告。不要在公开 Issue、Discussion、Pull Request、截图或日志中披露以下内容：

- API Key、Cookie、会话令牌、数据库凭据或私钥；
- 可识别用户身份的出生档案、咨询记录、分享链接或记忆内容；
- 尚未修复漏洞的可直接利用步骤；
- 生产地址、内部网络信息或完整错误日志。

报告请尽量包含受影响版本、复现条件、影响范围、最小复现步骤和建议修复方式。维护者会先确认收到，再评估严重程度、修复路径和披露时间。

## 安全边界

- 命盘计算应由确定性代码完成，LLM 仅负责解释结构化结果。
- DeepSeek 等第三方密钥只能存在于后端环境变量或部署平台密钥管理中。
- 真实用户数据不得提交到仓库、测试夹具、Issue 或公开分享快照。
- AI 生成内容属于传统文化研究、娱乐与自我观察信息，不构成医疗、法律、金融或心理诊断。

详细的开发与部署要求见 [yiming-web/SECURITY_GUIDE.md](./yiming-web/SECURITY_GUIDE.md)。

---

Security fixes target the latest `main` branch. Please report vulnerabilities privately through **Security → Report a vulnerability** and never disclose secrets, personal consultation data, exploitable details, or production logs in public issues. See the linked security guide for development and deployment requirements.
