export const fixtureFiles = ['alpha-topic.md', 'beta-topic.md'] as const
type FixtureFile = (typeof fixtureFiles)[number]

export const fixtureContentByFile: Record<FixtureFile, string> = {
  'alpha-topic.md': `---
title: Alpha Topic
slug: alpha-topic
domain: bazi
type: core-theme
status: active
---

# What It Is

Alpha intro

# Signals

- Alpha signal`,
  'beta-topic.md': `# What It Is

Beta intro`,
}
