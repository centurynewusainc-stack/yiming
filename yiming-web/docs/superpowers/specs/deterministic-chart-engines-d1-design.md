# D1 新确定性命盘引擎基础层设计

状态：研发完成、候选关闭，待 Z1 精度/版权验证  
范围：D1.1 紫微、D1.2 西方占星、D1.3 人类图

## 共同原则

三个新方法都采用“程序计算—候选隔离—交叉核对—再发布”。页面只展示已发布字段或明确标为候选关闭的中间结果；不调用 LLM 算盘，不进入咨询方法枚举、荐法、报告 Prompt、知识检索或 C4。

所有引擎接受结构化时间，固定 `Asia/Shanghai`，输出方法与政策版本、输入、确定性数据和阅读边界。记录使用现有本机历史协议，不新增个人数据表。

## D1.1 紫微斗数

详见 `ziwei-core-v1-design.md`。已发布命身宫、十二宫、宫干、命宫纳音和五行局；十四主星只在 `candidateMainStars`，公开 `mainStars=[]`。闰月和真太阳时首版拒绝。

## D1.2 西方占星

`astrology-core-v1` 冻结热带黄道、WGS84 用户坐标、Asia/Shanghai、整宫制和 1900–2100 范围。已实现：

- 本地民用时间转 UTC 儒略日；
- Meeus 低精度太阳视黄经；
- GMST/LST、平均黄赤交角、ASC 与 MC；
- 从上升星座生成整宫制十二宫。

太阳标记为 published calculation；ASC、MC 和整宫位标记 candidate，待 Z1 与高精度星历交叉核对。月亮、行星、相位、逆行不发布。

## D1.3 人类图

`human-design-core-v1` 复用 D1.2 太阳黄经，数值求解太阳回退 88° 的设计日，并按 5.625°/闸门、6 线生成太阳与地球四个闸门候选。

所有闸门为 `candidate-closed`；公开的 type、strategy、authority、profile、definition 均为 null，gates 为空。未实现月亮/行星激活、通道、中心和 BodyGraph，AI 不得补全。

## 版权与品牌

三个 `knowledge/*/sources.json` 只登记来源。紫微传统书目、占星参考书与 Human Design 官方材料未完成版本/许可审核前均为 reference-only，不摄入原文。Human Design 名称、图形和教学材料需单独完成版权与商标评审；当前页面不复刻受保护 BodyGraph。

## 发布与回滚

Z1 前所有新方法仅是开发候选。若任一计算未达门槛，保留页面的明确边界或从游戏注册移除；既有五法咨询完全不受影响。只有对应 fixture 通过双来源/高精度交叉核对，且版权评审完成后，才能逐方法进入知识、荐法和 C4。

本阶段未运行测试、构建、lint 或类型检查。
