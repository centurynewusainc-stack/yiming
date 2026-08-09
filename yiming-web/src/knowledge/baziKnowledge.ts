import fs from 'node:fs'
import path from 'node:path'

import { createBaziKnowledgeReader } from './baziKnowledgeReader'
import { createBaziKnowledgeValidator } from './baziKnowledgeValidator'
import type {
  BaziKnowledgeSource,
  KnowledgeDomain,
  KnowledgeTopic,
  KnowledgeTopicSummary,
  KnowledgeValidationResult,
} from './baziKnowledgeTypes'

const themeRoot = path.resolve(import.meta.dirname, '../../knowledge/bazi/themes')

const defaultSource: BaziKnowledgeSource = {
  listTopicFiles: () => fs.readdirSync(themeRoot).filter((entry) => entry.endsWith('.md')).sort(),
  readTopicFile: (topicFile) => fs.readFileSync(path.join(themeRoot, topicFile), 'utf8'),
}

const getDefaultReader = () => createBaziKnowledgeReader(defaultSource)

export const listKnowledgeTopics = (domain: KnowledgeDomain): KnowledgeTopicSummary[] => {
  if (domain !== 'bazi') {
    return []
  }

  return getDefaultReader().listKnowledgeTopics()
}

export const getKnowledgeTopic = (id: string): KnowledgeTopic | null => getDefaultReader().getKnowledgeTopic(id)

export const validateKnowledgeTopics = (method?: KnowledgeDomain): KnowledgeValidationResult => {
  if (method && method !== 'bazi') {
    return {
      domain: 'bazi',
      valid: false,
      topicCount: 0,
      issues: [],
      inputError: {
        input: 'method',
        expected: 'bazi',
        actual: method,
      },
    }
  }

  return createBaziKnowledgeValidator(defaultSource).validateKnowledgeTopics()
}
