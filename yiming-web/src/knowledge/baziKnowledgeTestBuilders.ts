export const buildFrontmatter = (lines: string[]) => `---\n${lines.join('\n')}\n---`

export const buildBody = (sections: Array<{ heading: string; content: string }>) =>
  sections
    .map((section) => `# ${section.heading}\n\n${section.content}`)
    .join('\n\n')

export const buildTopic = (frontmatterLines: string[], sections: Array<{ heading: string; content: string }>) =>
  `${buildFrontmatter(frontmatterLines)}\n\n${buildBody(sections)}`

export const buildStandardKnowledgeSections = (prefix: string) => [
  { heading: 'What It Is', content: `${prefix} intro` },
  { heading: 'Why It Matters', content: `${prefix} importance` },
  { heading: 'Signals', content: `- ${prefix} signal` },
  { heading: 'Interpretation Rules', content: `${prefix} rules` },
  { heading: 'Common Misreadings', content: `${prefix} mistakes` },
  { heading: 'Output Guidance', content: `${prefix} output` },
]
