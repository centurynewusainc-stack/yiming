---
title: 占星历书与边界政策
slug: ephemeris-boundary
domain: astrology
method: astrology
type: core-theme
status: active
id: astrology.ephemeris-boundary
topic: ephemeris-boundary
summary: 约束占星矩阵必须使用版本化天文历书、明确坐标系与时区，并在边界附近表达不确定性。
priority: core
sourceType: synthesized
contentLayer: modern-explanation
license: proprietary-project-synthesis
reviewStatus: reviewed
applicability: program-facts-only
sourceRefs:
  - 易命方法质量手册
---

# What It Is

占星基础矩阵由版本化本地天文历书计算日月行星黄经、速度、逆行、相位、恒星时与宫位。出生民用时间先经 IANA 时区解析为 UTC，经纬度只参与明确需要地点的角度计算。

# Usage Boundary

星座、宫位和相位边界附近必须保留数值和误差，不把候选包装成唯一事实。AI 只能解释程序给出的矩阵，不参与补算行星或宫位。
