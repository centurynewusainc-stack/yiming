# AI Divination Consultation MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convert the existing feature-list divination app into an MVP consultation product where users ask one question, receive a structured AI Eastern-consulting report, unlock deeper sections, follow up, and save the thread locally.

**Architecture:** Add a product layer on top of the existing games instead of rewriting them. The first implementation is a local-first Web/H5 MVP using localStorage for consultation threads and mocked payment unlocks, while keeping the current backend AI proxy for generation; later phases replace local persistence and mock payment with server APIs, accounts, orders, and quotas.

**Tech Stack:** React 19, TypeScript, Vite, React Router, Zustand/localStorage, existing AI service in `src/masters/service.ts`, existing game logic in `src/games/*/logic.ts`, existing Express backend in `backend/server.js` for future server APIs.

---

## Scope Boundary

Build Phase 1 as a working local-first MVP:

- New consultation flow: start question, method recommendation, report generation, report display, mock unlock, follow-up, records list/detail.
- Reuse existing AI analysis path and game logic where practical.
- Do not implement real login, database, SMS, WeChat login, payment callbacks, subscription billing, or native APP in this phase.

Phase 2 is included as a separate backend/productization plan section, but should not block the Phase 1 MVP.

## File Structure

Create these focused frontend modules:

- `src/consultation/types.ts` - consultation domain types shared by pages and storage.
- `src/consultation/methodRecommendation.ts` - deterministic rules that map user questions to `liuyao`, `qimen`, or `bazi`.
- `src/consultation/reportTemplate.ts` - report schema helpers, paywall section definitions, fallback report builders.
- `src/consultation/storage.ts` - localStorage CRUD for consultation threads.
- `src/consultation/service.ts` - orchestration for creating threads, generating divination data, generating reports, unlocking, and adding follow-ups.
- `src/consultation/ConsultationStartPage.tsx` - question intake page.
- `src/consultation/MethodRecommendationPage.tsx` - shows recommended method and lets the user continue.
- `src/consultation/ReportPage.tsx` - renders free/locked/full report and mock unlock CTA.
- `src/consultation/FollowUpChatPage.tsx` - scoped follow-up experience for one thread.
- `src/records/ConsultationRecordsPage.tsx` - thread list.
- `src/records/ConsultationRecordDetailPage.tsx` - report and follow-up archive for one thread.
- `src/profile/ProfilePage.tsx` - lightweight birth/profile form for later context.
- `src/monetization/PricingPage.tsx` - static pricing page and explanation of unlock tiers.

Modify these existing files:

- `src/components/layout/MainContent.tsx` - add new routes.
- `src/components/layout/Sidebar.tsx` - replace game-first nav with product-first nav and keep existing games under secondary links.
- `src/pages/HomePage.tsx` - turn homepage into consultation landing page.
- `src/masters/service.ts` - expose a text-analysis helper if none exists in the public API already.
- `src/types/index.ts` - optionally re-export consultation types only if cross-module imports require it.

Recommended future backend files for Phase 2:

- `backend/modules/consultations.js` - consultation endpoints and in-memory dev store first.
- `backend/modules/products.js` - pricing/product endpoints.
- `backend/modules/auth.js` - auth placeholders or real login.
- `backend/db/schema.sql` - database schema once persistence is introduced.

## Verification Baseline

The repo currently has no app-level test runner. For each task, verify with:

- `npm run build` from `zhouwenwang-divination/`.
- Manual browser flow through `npm run dev` if UI behavior is changed.
- Add unit tests only after adding a test runner in Task 1.

---

### Task 1: Add Frontend Test Harness

**Files:**
- Modify: `package.json`
- Create: `src/consultation/methodRecommendation.test.ts`

- [ ] **Step 1: Add Vitest dependencies and scripts**

Modify `package.json` scripts and devDependencies:

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "devDependencies": {
    "vitest": "^2.1.9"
  }
}
```

Keep all existing scripts and dependencies. Only add the two scripts if absent.

- [ ] **Step 2: Install dependencies**

Run:

```bash
npm install
```

Expected: `package-lock.json` updates and no install failure.

- [ ] **Step 3: Create an initial failing test for recommendation rules**

Create `src/consultation/methodRecommendation.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { recommendMethod } from './methodRecommendation';

describe('recommendMethod', () => {
  it('recommends liuyao for relationship recovery questions', () => {
    const result = recommendMethod({
      category: 'relationship',
      question: '我和前任还有机会复合吗？',
      background: '分开两个月，目前偶尔联系。',
      focusAreas: ['对方态度', '行动建议']
    });

    expect(result.method).toBe('liuyao');
    expect(result.reason).toContain('具体关系');
  });
});
```

- [ ] **Step 4: Run test to verify it fails**

Run:

```bash
npm run test -- src/consultation/methodRecommendation.test.ts
```

Expected: FAIL because `src/consultation/methodRecommendation.ts` does not exist.

- [ ] **Step 5: Commit**

Commit only after Task 2 makes this test pass.

---

### Task 2: Define Consultation Types and Recommendation Rules

**Files:**
- Create: `src/consultation/types.ts`
- Create: `src/consultation/methodRecommendation.ts`
- Modify: `src/consultation/methodRecommendation.test.ts`

- [ ] **Step 1: Create consultation domain types**

Create `src/consultation/types.ts`:

```ts
export type ConsultationCategory = 'relationship' | 'career' | 'wealth' | 'family' | 'fortune' | 'dream';

export type ConsultationMethod = 'liuyao' | 'qimen' | 'bazi' | 'zhougong' | 'palmistry';

export type PreferredStyle = 'professional' | 'gentle' | 'deep';

export interface ConsultationBirthInfo {
  gender?: 'male' | 'female' | 'other';
  birthDate?: string;
  birthTime?: string;
  birthPlace?: string;
}

export interface ConsultationIntake {
  category: ConsultationCategory;
  question: string;
  background: string;
  focusAreas: string[];
  urgency?: 'low' | 'medium' | 'high';
  birthInfo?: ConsultationBirthInfo;
  preferredStyle?: PreferredStyle;
}

export interface MethodRecommendation {
  method: ConsultationMethod;
  label: string;
  reason: string;
  alternatives: Array<{
    method: ConsultationMethod;
    label: string;
    reason: string;
  }>;
}

export interface ConsultationReport {
  summary: {
    title: string;
    conclusion: string;
    confidence: '偏强' | '中等' | '需观察';
  };
  divinationBasis: {
    method: ConsultationMethod;
    methodLabel: string;
    coreSignals: string[];
    explanation: string;
  };
  situation: {
    currentState: string;
    hiddenFactors: string[];
    opportunity: string;
    obstacle: string;
  };
  riskWarnings: string[];
  actionPlan: {
    immediate: string[];
    shortTerm: string[];
    avoid: string[];
  };
  timeline: {
    sevenDays: string;
    thirtyDays: string;
    ninetyDays?: string;
  };
  followUpSuggestions: string[];
}

export interface ConsultationMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
}

export interface ConsultationThread {
  id: string;
  intake: ConsultationIntake;
  recommendation: MethodRecommendation;
  divinationData: unknown;
  freeReport: ConsultationReport;
  fullReport: ConsultationReport;
  isUnlocked: boolean;
  followUpsRemaining: number;
  messages: ConsultationMessage[];
  createdAt: number;
  updatedAt: number;
}
```

- [ ] **Step 2: Implement deterministic recommendation rules**

Create `src/consultation/methodRecommendation.ts`:

```ts
import type { ConsultationIntake, MethodRecommendation } from './types';

const METHOD_LABELS = {
  liuyao: '六爻占问',
  qimen: '奇门决策',
  bazi: '八字命盘',
  zhougong: '周公解梦',
  palmistry: '手相分析'
} as const;

function includesAny(text: string, keywords: string[]): boolean {
  return keywords.some(keyword => text.includes(keyword));
}

export function recommendMethod(intake: ConsultationIntake): MethodRecommendation {
  const text = `${intake.question} ${intake.background}`;

  if (intake.category === 'dream') {
    return {
      method: 'zhougong',
      label: METHOD_LABELS.zhougong,
      reason: '你的输入以梦境内容为核心，适合用周公解梦分析象征含义与近期心理状态。',
      alternatives: [
        { method: 'liuyao', label: METHOD_LABELS.liuyao, reason: '如果你想问梦境对应的具体事情走向，也可以改用六爻。' }
      ]
    };
  }

  if (intake.birthInfo?.birthDate && includesAny(text, ['长期', '人生', '适合', '性格', '命盘', '未来几年'])) {
    return {
      method: 'bazi',
      label: METHOD_LABELS.bazi,
      reason: '你提供了出生信息，且问题偏长期趋势，适合用八字看底层倾向与阶段变化。',
      alternatives: [
        { method: 'liuyao', label: METHOD_LABELS.liuyao, reason: '如果你只想判断眼前这件事的短期结果，可切换为六爻。' }
      ]
    };
  }

  if (intake.category === 'career' && includesAny(text, ['跳槽', '合作', '创业', '选择', '决策', '项目', '时机'])) {
    return {
      method: 'qimen',
      label: METHOD_LABELS.qimen,
      reason: '你的问题涉及事业选择和行动时机，适合用奇门分析局势、机会和风险。',
      alternatives: [
        { method: 'liuyao', label: METHOD_LABELS.liuyao, reason: '如果你只想问某个具体选择是否可行，也可以用六爻。' },
        { method: 'bazi', label: METHOD_LABELS.bazi, reason: '如果你想看长期职业方向，可补充出生信息后用八字。' }
      ]
    };
  }

  if (intake.category === 'relationship' || includesAny(text, ['复合', '对方', '联系', '关系', '喜欢', '分手'])) {
    return {
      method: 'liuyao',
      label: METHOD_LABELS.liuyao,
      reason: '你的问题属于具体关系走向，适合用六爻判断当前局势与短期变化。',
      alternatives: [
        { method: 'qimen', label: METHOD_LABELS.qimen, reason: '如果重点是何时行动、如何推进，可切换为奇门。' },
        { method: 'bazi', label: METHOD_LABELS.bazi, reason: '如果想看长期相处模式，可补充出生信息后用八字。' }
      ]
    };
  }

  return {
    method: 'liuyao',
    label: METHOD_LABELS.liuyao,
    reason: '你的问题是具体事项判断，适合先用六爻给出当前局势与近期行动建议。',
    alternatives: [
      { method: 'qimen', label: METHOD_LABELS.qimen, reason: '如果问题更偏选择和策略，可以切换为奇门。' },
      { method: 'bazi', label: METHOD_LABELS.bazi, reason: '如果问题更偏长期人生方向，可以补充出生信息后用八字。' }
    ]
  };
}
```

- [ ] **Step 3: Add tests for career and birth-info cases**

Extend `src/consultation/methodRecommendation.test.ts`:

```ts
it('recommends qimen for career decision questions', () => {
  const result = recommendMethod({
    category: 'career',
    question: '我现在适合跳槽还是继续等机会？',
    background: '目前有一个新项目邀请，但风险不确定。',
    focusAreas: ['行动时机', '风险提醒']
  });

  expect(result.method).toBe('qimen');
  expect(result.reason).toContain('事业选择');
});

it('recommends bazi for long-term questions with birth info', () => {
  const result = recommendMethod({
    category: 'career',
    question: '我长期适合什么职业方向？',
    background: '想看未来几年发展。',
    focusAreas: ['长期趋势'],
    birthInfo: { birthDate: '1998-05-12' }
  });

  expect(result.method).toBe('bazi');
  expect(result.reason).toContain('出生信息');
});
```

- [ ] **Step 4: Run tests**

Run:

```bash
npm run test -- src/consultation/methodRecommendation.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json src/consultation/types.ts src/consultation/methodRecommendation.ts src/consultation/methodRecommendation.test.ts
git commit -m "feat: add consultation method recommendation"
```

---

### Task 3: Add Report Template and Local Storage

**Files:**
- Create: `src/consultation/reportTemplate.ts`
- Create: `src/consultation/storage.ts`
- Create: `src/consultation/storage.test.ts`

- [ ] **Step 1: Write storage test**

Create `src/consultation/storage.test.ts`:

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { clearConsultationThreads, getConsultationThreads, saveConsultationThread } from './storage';
import type { ConsultationThread } from './types';

const thread: ConsultationThread = {
  id: 'thread_test',
  intake: {
    category: 'relationship',
    question: '我和前任还有机会复合吗？',
    background: '分开两个月。',
    focusAreas: ['对方态度']
  },
  recommendation: {
    method: 'liuyao',
    label: '六爻占问',
    reason: '具体关系走向。',
    alternatives: []
  },
  divinationData: {},
  freeReport: {} as ConsultationThread['freeReport'],
  fullReport: {} as ConsultationThread['fullReport'],
  isUnlocked: false,
  followUpsRemaining: 1,
  messages: [],
  createdAt: 1,
  updatedAt: 1
};

describe('consultation storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('saves threads newest first', () => {
    saveConsultationThread(thread);
    saveConsultationThread({ ...thread, id: 'thread_new', updatedAt: 2 });

    const threads = getConsultationThreads();

    expect(threads.map(item => item.id)).toEqual(['thread_new', 'thread_test']);
  });

  it('clears all threads', () => {
    saveConsultationThread(thread);
    clearConsultationThreads();

    expect(getConsultationThreads()).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
npm run test -- src/consultation/storage.test.ts
```

Expected: FAIL because `storage.ts` does not exist.

- [ ] **Step 3: Create report template helpers**

Create `src/consultation/reportTemplate.ts`:

```ts
import type { ConsultationIntake, ConsultationMethod, ConsultationReport } from './types';

export const LOCKED_REPORT_SECTIONS = ['完整术数依据', '风险提醒', '行动建议', '时间窗口', '追问建议'];

export function methodLabel(method: ConsultationMethod): string {
  const labels: Record<ConsultationMethod, string> = {
    liuyao: '六爻占问',
    qimen: '奇门决策',
    bazi: '八字命盘',
    zhougong: '周公解梦',
    palmistry: '手相分析'
  };
  return labels[method];
}

export function buildFallbackReport(
  intake: ConsultationIntake,
  method: ConsultationMethod,
  divinationData: unknown
): ConsultationReport {
  const label = methodLabel(method);
  const question = intake.question.trim();

  return {
    summary: {
      title: question || '本次咨询报告',
      conclusion: '当前局势仍有变化空间，适合先稳住节奏，再根据反馈推进。',
      confidence: '中等'
    },
    divinationBasis: {
      method,
      methodLabel: label,
      coreSignals: [label, '问题背景', '当前时间信息'],
      explanation: `本次以${label}作为分析框架，结合你的问题背景和当前局势，先判断事情所处阶段，再转化为现实建议。`
    },
    situation: {
      currentState: '事情尚未完全定局，外部变化和双方行动都会影响后续走向。',
      hiddenFactors: ['对方或外部环境仍有未明确信号', '你当前的行动节奏会影响结果'],
      opportunity: '如果能保持稳定沟通和低风险试探，仍有改善空间。',
      obstacle: '过急推进、反复确认或情绪化表达，容易让局势变得被动。'
    },
    riskWarnings: ['不要把一次判断当成绝对结果', '近期不宜做高成本或不可逆决定'],
    actionPlan: {
      immediate: ['先整理自己的真实诉求', '减少冲动表达，观察对方或环境反馈'],
      shortTerm: ['选择一个低压力窗口推进', '把沟通重点放在事实和感受，而不是逼迫结论'],
      avoid: ['避免频繁追问', '避免用试探制造压力']
    },
    timeline: {
      sevenDays: '未来 7 天适合观察反馈，不宜强推结果。',
      thirtyDays: '未来 30 天会出现更明确的信号，适合根据反馈调整行动。'
    },
    followUpSuggestions: ['我这周应该主动行动吗？', '当前最大的风险是什么？', '下一步怎么做更稳妥？']
  };
}
```

- [ ] **Step 4: Create local storage helpers**

Create `src/consultation/storage.ts`:

```ts
import type { ConsultationThread } from './types';

const STORAGE_KEY = 'zhouwenwang-consultation-threads';
const MAX_THREADS = 100;

function readThreads(): ConsultationThread[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn('读取咨询档案失败:', error);
    return [];
  }
}

function writeThreads(threads: ConsultationThread[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(threads.slice(0, MAX_THREADS)));
}

export function getConsultationThreads(): ConsultationThread[] {
  return readThreads().sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getConsultationThread(id: string): ConsultationThread | null {
  return getConsultationThreads().find(thread => thread.id === id) ?? null;
}

export function saveConsultationThread(thread: ConsultationThread): void {
  const rest = getConsultationThreads().filter(item => item.id !== thread.id);
  writeThreads([thread, ...rest].sort((a, b) => b.updatedAt - a.updatedAt));
}

export function deleteConsultationThread(id: string): void {
  writeThreads(getConsultationThreads().filter(thread => thread.id !== id));
}

export function clearConsultationThreads(): void {
  localStorage.removeItem(STORAGE_KEY);
}
```

- [ ] **Step 5: Run tests**

Run:

```bash
npm run test -- src/consultation/storage.test.ts src/consultation/methodRecommendation.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/consultation/reportTemplate.ts src/consultation/storage.ts src/consultation/storage.test.ts
git commit -m "feat: add consultation report storage"
```

---

### Task 4: Build Consultation Service Orchestration

**Files:**
- Create: `src/consultation/service.ts`
- Create: `src/consultation/service.test.ts`
- Modify: `src/masters/service.ts` only if a public text helper is missing.

- [ ] **Step 1: Write service tests for thread creation and unlock**

Create `src/consultation/service.test.ts`:

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { createConsultationThread, unlockConsultationThread } from './service';
import { getConsultationThread } from './storage';

describe('consultation service', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates and stores a locked consultation thread', async () => {
    const thread = await createConsultationThread({
      category: 'relationship',
      question: '我和前任还有机会复合吗？',
      background: '分开两个月，目前偶尔联系。',
      focusAreas: ['对方态度', '行动建议']
    });

    expect(thread.id).toMatch(/^thread_/);
    expect(thread.recommendation.method).toBe('liuyao');
    expect(thread.isUnlocked).toBe(false);
    expect(getConsultationThread(thread.id)?.id).toBe(thread.id);
  });

  it('unlocks a thread and grants follow-ups', async () => {
    const thread = await createConsultationThread({
      category: 'career',
      question: '我适合跳槽吗？',
      background: '有一个新机会。',
      focusAreas: ['行动时机']
    });

    const unlocked = unlockConsultationThread(thread.id);

    expect(unlocked?.isUnlocked).toBe(true);
    expect(unlocked?.followUpsRemaining).toBe(3);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
npm run test -- src/consultation/service.test.ts
```

Expected: FAIL because `service.ts` does not exist.

- [ ] **Step 3: Implement service orchestration**

Create `src/consultation/service.ts`:

```ts
import { generateBaZiChart } from '../games/bazi/logic';
import { generateHexagram } from '../games/liuyao/logic';
import { generateQiMenChart } from '../games/qimen/logic';
import { recommendMethod } from './methodRecommendation';
import { buildFallbackReport } from './reportTemplate';
import { getConsultationThread, saveConsultationThread } from './storage';
import type { ConsultationIntake, ConsultationMessage, ConsultationThread } from './types';

function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function buildDivinationData(intake: ConsultationIntake, method: ConsultationThread['recommendation']['method']): unknown {
  if (method === 'liuyao') {
    return { ...generateHexagram(new Date()), question: intake.question };
  }

  if (method === 'qimen') {
    return generateQiMenChart(new Date());
  }

  if (method === 'bazi' && intake.birthInfo?.birthDate) {
    const birthDate = new Date(`${intake.birthInfo.birthDate}T${intake.birthInfo.birthTime || '12:00'}`);
    return generateBaZiChart({
      name: '用户',
      gender: intake.birthInfo.gender === 'male' ? '男' : '女',
      birthDate,
      isLunar: false,
      birthTime: birthDate.getHours()
    });
  }

  return { method, generatedAt: Date.now(), question: intake.question };
}

export async function createConsultationThread(intake: ConsultationIntake): Promise<ConsultationThread> {
  const recommendation = recommendMethod(intake);
  const divinationData = buildDivinationData(intake, recommendation.method);
  const fullReport = buildFallbackReport(intake, recommendation.method, divinationData);
  const freeReport = {
    ...fullReport,
    riskWarnings: fullReport.riskWarnings.slice(0, 1),
    actionPlan: {
      immediate: fullReport.actionPlan.immediate.slice(0, 1),
      shortTerm: [],
      avoid: []
    },
    timeline: {
      sevenDays: fullReport.timeline.sevenDays
    },
    followUpSuggestions: fullReport.followUpSuggestions.slice(0, 2)
  };
  const now = Date.now();
  const thread: ConsultationThread = {
    id: createId('thread'),
    intake,
    recommendation,
    divinationData,
    freeReport,
    fullReport,
    isUnlocked: false,
    followUpsRemaining: 1,
    messages: [],
    createdAt: now,
    updatedAt: now
  };

  saveConsultationThread(thread);
  return thread;
}

export function unlockConsultationThread(threadId: string): ConsultationThread | null {
  const thread = getConsultationThread(threadId);
  if (!thread) return null;

  const updated: ConsultationThread = {
    ...thread,
    isUnlocked: true,
    followUpsRemaining: Math.max(thread.followUpsRemaining, 3),
    updatedAt: Date.now()
  };
  saveConsultationThread(updated);
  return updated;
}

export function addFollowUp(threadId: string, question: string): ConsultationThread | null {
  const thread = getConsultationThread(threadId);
  if (!thread || thread.followUpsRemaining <= 0) return null;

  const now = Date.now();
  const userMessage: ConsultationMessage = {
    id: createId('msg'),
    role: 'user',
    content: question,
    createdAt: now
  };
  const answerMessage: ConsultationMessage = {
    id: createId('msg'),
    role: 'assistant',
    content: `结合本次${thread.recommendation.label}的判断，建议你先围绕“${question}”采取低风险试探，不要急于做不可逆决定。更稳妥的做法是观察对方或环境反馈，再决定下一步。`,
    createdAt: now + 1
  };
  const updated: ConsultationThread = {
    ...thread,
    messages: [...thread.messages, userMessage, answerMessage],
    followUpsRemaining: thread.followUpsRemaining - 1,
    updatedAt: now
  };
  saveConsultationThread(updated);
  return updated;
}
```

Note: verify actual exported function names in `src/games/qimen/logic.ts` and `src/games/bazi/logic.ts`. If they differ, update imports to the existing exported names instead of creating duplicate game logic.

- [ ] **Step 4: Run tests and build**

Run:

```bash
npm run test -- src/consultation/service.test.ts src/consultation/storage.test.ts src/consultation/methodRecommendation.test.ts
npm run build
```

Expected: tests PASS and build PASS. If build fails due to import names, inspect the exported functions in the corresponding logic files and adjust `service.ts` imports.

- [ ] **Step 5: Commit**

```bash
git add src/consultation/service.ts src/consultation/service.test.ts
git commit -m "feat: orchestrate consultation threads"
```

---

### Task 5: Add Consultation Intake and Recommendation Pages

**Files:**
- Create: `src/consultation/ConsultationStartPage.tsx`
- Create: `src/consultation/MethodRecommendationPage.tsx`
- Modify: `src/components/layout/MainContent.tsx`

- [ ] **Step 1: Create consultation start page**

Create `src/consultation/ConsultationStartPage.tsx`:

```tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createConsultationThread } from './service';
import type { ConsultationCategory } from './types';

const categories: Array<{ id: ConsultationCategory; label: string; hint: string }> = [
  { id: 'relationship', label: '感情关系', hint: '复合、对方态度、关系走向' },
  { id: 'career', label: '事业选择', hint: '跳槽、合作、创业、项目判断' },
  { id: 'wealth', label: '财运机会', hint: '收入、机会、投入风险' }
];

export default function ConsultationStartPage() {
  const navigate = useNavigate();
  const [category, setCategory] = useState<ConsultationCategory>('relationship');
  const [question, setQuestion] = useState('');
  const [background, setBackground] = useState('');
  const [focusAreas, setFocusAreas] = useState<string[]>(['行动建议']);
  const [submitting, setSubmitting] = useState(false);
  const canSubmit = question.trim().length >= 6 && !submitting;

  const toggleFocus = (value: string) => {
    setFocusAreas(current => current.includes(value) ? current.filter(item => item !== value) : [...current, value]);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    const thread = await createConsultationThread({
      category,
      question: question.trim(),
      background: background.trim(),
      focusAreas,
      preferredStyle: 'professional'
    });
    navigate(`/consultation/${thread.id}/method`);
  };

  return (
    <main className="min-h-screen bg-black text-white py-12">
      <section className="max-w-4xl mx-auto">
        <p className="text-[#FF9900] font-medium mb-3">问一件事</p>
        <h1 className="text-4xl md:text-5xl font-bold mb-4">把问题说清楚，报告才会有价值</h1>
        <p className="text-[#CCCCCC] mb-8">我们会先判断适合的术数方式，再生成“术数依据 + 现实建议”的结构化报告。</p>

        <form onSubmit={handleSubmit} className="bg-[#111111] border border-[#333333] rounded-2xl p-6 space-y-6">
          <div>
            <label className="block text-sm text-[#CCCCCC] mb-3">问题类型</label>
            <div className="grid md:grid-cols-3 gap-3">
              {categories.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCategory(item.id)}
                  className={`text-left rounded-xl border p-4 transition ${category === item.id ? 'border-[#FF9900] bg-[#FF9900]/10' : 'border-[#333333] bg-[#1A1A1A]'}`}
                >
                  <div className="font-semibold">{item.label}</div>
                  <div className="text-sm text-[#999999] mt-1">{item.hint}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm text-[#CCCCCC] mb-2">你想问什么？</label>
            <textarea
              value={question}
              onChange={event => setQuestion(event.target.value)}
              rows={3}
              className="w-full rounded-xl bg-black border border-[#333333] p-4 outline-none focus:border-[#FF9900]"
              placeholder="例如：我和前任还有机会复合吗？"
            />
          </div>

          <div>
            <label className="block text-sm text-[#CCCCCC] mb-2">补充背景，可选</label>
            <textarea
              value={background}
              onChange={event => setBackground(event.target.value)}
              rows={4}
              className="w-full rounded-xl bg-black border border-[#333333] p-4 outline-none focus:border-[#FF9900]"
              placeholder="例如：分开两个月，目前偶尔联系，我不确定该不该主动。"
            />
          </div>

          <div>
            <label className="block text-sm text-[#CCCCCC] mb-3">希望重点看什么？</label>
            <div className="flex flex-wrap gap-2">
              {['结果判断', '对方态度', '行动建议', '时间节点', '风险提醒'].map(item => (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleFocus(item)}
                  className={`rounded-full px-4 py-2 text-sm ${focusAreas.includes(item) ? 'bg-[#FF9900] text-black' : 'bg-[#222222] text-[#CCCCCC]'}`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full rounded-xl bg-[#FF9900] text-black font-bold py-4 disabled:opacity-50"
          >
            {submitting ? '正在判断适合的方法...' : '继续'}
          </button>
        </form>
      </section>
    </main>
  );
}
```

- [ ] **Step 2: Create recommendation page**

Create `src/consultation/MethodRecommendationPage.tsx`:

```tsx
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getConsultationThread } from './storage';

export default function MethodRecommendationPage() {
  const { threadId } = useParams();
  const navigate = useNavigate();
  const thread = threadId ? getConsultationThread(threadId) : null;

  if (!thread) {
    return (
      <main className="min-h-screen bg-black text-white py-12">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-3xl font-bold mb-4">没有找到这次咨询</h1>
          <Link to="/consultation/new" className="text-[#FF9900]">重新发起咨询</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-black text-white py-12">
      <section className="max-w-3xl mx-auto bg-[#111111] border border-[#333333] rounded-2xl p-8">
        <p className="text-[#FF9900] mb-3">已为你匹配分析方式</p>
        <h1 className="text-4xl font-bold mb-4">{thread.recommendation.label}</h1>
        <p className="text-[#CCCCCC] leading-relaxed mb-6">{thread.recommendation.reason}</p>

        <div className="rounded-xl bg-black border border-[#333333] p-5 mb-6">
          <div className="text-sm text-[#999999] mb-2">你的问题</div>
          <div className="text-lg">{thread.intake.question}</div>
        </div>

        {thread.recommendation.alternatives.length > 0 && (
          <div className="mb-8">
            <div className="text-sm text-[#999999] mb-3">也可以考虑</div>
            <div className="space-y-2">
              {thread.recommendation.alternatives.map(item => (
                <div key={item.method} className="rounded-lg bg-[#1A1A1A] border border-[#333333] p-3">
                  <span className="text-white font-medium">{item.label}</span>
                  <span className="text-[#999999] ml-2">{item.reason}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={() => navigate(`/consultation/${thread.id}/report`)}
          className="w-full rounded-xl bg-[#FF9900] text-black font-bold py-4"
        >
          生成咨询报告
        </button>
      </section>
    </main>
  );
}
```

- [ ] **Step 3: Add routes**

Modify `src/components/layout/MainContent.tsx` lazy imports:

```tsx
const ConsultationStartPage = lazy(() => import('../../consultation/ConsultationStartPage'));
const MethodRecommendationPage = lazy(() => import('../../consultation/MethodRecommendationPage'));
```

Add routes inside `<Routes>`:

```tsx
<Route path="/consultation/new" element={<ConsultationStartPage />} />
<Route path="/consultation/:threadId/method" element={<MethodRecommendationPage />} />
```

- [ ] **Step 4: Build and manually verify**

Run:

```bash
npm run build
npm run dev
```

Expected manual flow: `/consultation/new` accepts a question and navigates to `/consultation/<id>/method`.

- [ ] **Step 5: Commit**

```bash
git add src/consultation/ConsultationStartPage.tsx src/consultation/MethodRecommendationPage.tsx src/components/layout/MainContent.tsx
git commit -m "feat: add consultation intake flow"
```

---

### Task 6: Add Report Page With Mock Unlock

**Files:**
- Create: `src/consultation/ReportPage.tsx`
- Modify: `src/components/layout/MainContent.tsx`

- [ ] **Step 1: Create report page**

Create `src/consultation/ReportPage.tsx`:

```tsx
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LOCKED_REPORT_SECTIONS } from './reportTemplate';
import { unlockConsultationThread } from './service';
import { getConsultationThread } from './storage';

export default function ReportPage() {
  const { threadId } = useParams();
  const navigate = useNavigate();
  const thread = threadId ? getConsultationThread(threadId) : null;

  if (!thread) {
    return <main className="min-h-screen bg-black text-white py-12"><Link to="/consultation/new">重新发起咨询</Link></main>;
  }

  const report = thread.isUnlocked ? thread.fullReport : thread.freeReport;
  const handleUnlock = () => {
    unlockConsultationThread(thread.id);
    navigate(`/consultation/${thread.id}/report`, { replace: true });
  };

  return (
    <main className="min-h-screen bg-black text-white py-10">
      <article className="max-w-4xl mx-auto space-y-6">
        <section className="bg-[#111111] border border-[#333333] rounded-2xl p-8">
          <p className="text-[#FF9900] mb-3">{thread.recommendation.label}</p>
          <h1 className="text-4xl font-bold mb-4">{report.summary.title}</h1>
          <p className="text-xl text-white mb-2">{report.summary.conclusion}</p>
          <p className="text-[#999999]">判断强度：{report.summary.confidence}</p>
        </section>

        <section className="bg-[#111111] border border-[#333333] rounded-2xl p-6">
          <h2 className="text-2xl font-bold mb-3">术数依据</h2>
          <p className="text-[#CCCCCC] leading-relaxed mb-4">{report.divinationBasis.explanation}</p>
          <div className="flex flex-wrap gap-2">
            {report.divinationBasis.coreSignals.map(signal => <span key={signal} className="rounded-full bg-[#222222] px-3 py-1 text-sm">{signal}</span>)}
          </div>
        </section>

        <section className="bg-[#111111] border border-[#333333] rounded-2xl p-6">
          <h2 className="text-2xl font-bold mb-3">当前局势</h2>
          <p className="text-[#CCCCCC] leading-relaxed">{report.situation.currentState}</p>
          <div className="grid md:grid-cols-2 gap-4 mt-4">
            <div className="bg-black rounded-xl p-4"><div className="text-[#FF9900] mb-2">机会</div>{report.situation.opportunity}</div>
            <div className="bg-black rounded-xl p-4"><div className="text-[#FF9900] mb-2">阻碍</div>{report.situation.obstacle}</div>
          </div>
        </section>

        {!thread.isUnlocked && (
          <section className="bg-[#1A1208] border border-[#FF9900]/40 rounded-2xl p-6">
            <h2 className="text-2xl font-bold mb-3">解锁深度报告</h2>
            <p className="text-[#CCCCCC] mb-4">完整报告会展开更具体的行动建议、风险提醒和时间窗口。</p>
            <div className="grid md:grid-cols-2 gap-2 mb-5">
              {LOCKED_REPORT_SECTIONS.map(section => <div key={section} className="bg-black/40 rounded-lg p-3">{section}</div>)}
            </div>
            <button onClick={handleUnlock} className="w-full rounded-xl bg-[#FF9900] text-black font-bold py-4">模拟解锁深度报告</button>
          </section>
        )}

        {thread.isUnlocked && (
          <>
            <section className="bg-[#111111] border border-[#333333] rounded-2xl p-6">
              <h2 className="text-2xl font-bold mb-3">风险提醒</h2>
              <ul className="space-y-2 text-[#CCCCCC]">{thread.fullReport.riskWarnings.map(item => <li key={item}>- {item}</li>)}</ul>
            </section>
            <section className="bg-[#111111] border border-[#333333] rounded-2xl p-6">
              <h2 className="text-2xl font-bold mb-3">行动建议</h2>
              <div className="space-y-4 text-[#CCCCCC]">
                <div><strong className="text-white">现在做：</strong>{thread.fullReport.actionPlan.immediate.join('；')}</div>
                <div><strong className="text-white">短期做：</strong>{thread.fullReport.actionPlan.shortTerm.join('；')}</div>
                <div><strong className="text-white">避免：</strong>{thread.fullReport.actionPlan.avoid.join('；')}</div>
              </div>
            </section>
            <section className="bg-[#111111] border border-[#333333] rounded-2xl p-6">
              <h2 className="text-2xl font-bold mb-3">时间窗口</h2>
              <p className="text-[#CCCCCC]">7天：{thread.fullReport.timeline.sevenDays}</p>
              <p className="text-[#CCCCCC] mt-2">30天：{thread.fullReport.timeline.thirtyDays}</p>
            </section>
          </>
        )}

        <section className="flex flex-col md:flex-row gap-3">
          <Link to={`/consultation/${thread.id}/chat`} className="flex-1 text-center rounded-xl bg-[#FF9900] text-black font-bold py-4">继续追问</Link>
          <Link to="/records" className="flex-1 text-center rounded-xl bg-[#222222] text-white font-bold py-4">查看咨询档案</Link>
        </section>
      </article>
    </main>
  );
}
```

- [ ] **Step 2: Add route**

Modify `src/components/layout/MainContent.tsx`:

```tsx
const ReportPage = lazy(() => import('../../consultation/ReportPage'));
```

Add:

```tsx
<Route path="/consultation/:threadId/report" element={<ReportPage />} />
```

- [ ] **Step 3: Build and manually verify unlock**

Run:

```bash
npm run build
npm run dev
```

Expected: report shows locked sections, clicking mock unlock reveals risk/action/timeline sections.

- [ ] **Step 4: Commit**

```bash
git add src/consultation/ReportPage.tsx src/components/layout/MainContent.tsx
git commit -m "feat: add consultation report paywall"
```

---

### Task 7: Add Follow-Up Chat

**Files:**
- Create: `src/consultation/FollowUpChatPage.tsx`
- Modify: `src/components/layout/MainContent.tsx`

- [ ] **Step 1: Create follow-up chat page**

Create `src/consultation/FollowUpChatPage.tsx`:

```tsx
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { addFollowUp } from './service';
import { getConsultationThread } from './storage';

export default function FollowUpChatPage() {
  const { threadId } = useParams();
  const [input, setInput] = useState('');
  const [version, setVersion] = useState(0);
  const thread = threadId ? getConsultationThread(threadId) : null;

  if (!thread) {
    return <main className="min-h-screen bg-black text-white py-12"><Link to="/records">返回咨询档案</Link></main>;
  }

  const submit = (question: string) => {
    if (!question.trim()) return;
    const updated = addFollowUp(thread.id, question.trim());
    if (updated) {
      setInput('');
      setVersion(version + 1);
    }
  };

  return (
    <main className="min-h-screen bg-black text-white py-10">
      <section className="max-w-4xl mx-auto bg-[#111111] border border-[#333333] rounded-2xl overflow-hidden">
        <header className="p-6 border-b border-[#333333]">
          <p className="text-[#FF9900] mb-2">围绕本次报告继续追问</p>
          <h1 className="text-2xl font-bold">{thread.intake.question}</h1>
          <p className="text-[#999999] mt-2">剩余追问次数：{thread.followUpsRemaining}</p>
        </header>

        <div className="p-6 space-y-4 min-h-[360px]">
          {thread.messages.length === 0 ? (
            <div className="space-y-3">
              <p className="text-[#CCCCCC]">你可以继续问这些问题：</p>
              {thread.fullReport.followUpSuggestions.map(item => (
                <button key={item} onClick={() => submit(item)} className="block w-full text-left rounded-xl bg-[#222222] p-4 hover:bg-[#2A2A2A]">{item}</button>
              ))}
            </div>
          ) : thread.messages.map(message => (
            <div key={message.id} className={`rounded-xl p-4 ${message.role === 'user' ? 'bg-[#FF9900] text-black ml-10' : 'bg-[#222222] text-white mr-10'}`}>
              {message.content}
            </div>
          ))}
        </div>

        <footer className="p-6 border-t border-[#333333]">
          {thread.followUpsRemaining <= 0 ? (
            <div className="rounded-xl bg-[#1A1208] border border-[#FF9900]/40 p-4 text-center">追问次数已用完，后续接入真实支付后可购买追问包。</div>
          ) : (
            <div className="flex gap-3">
              <input value={input} onChange={event => setInput(event.target.value)} className="flex-1 rounded-xl bg-black border border-[#333333] px-4 outline-none focus:border-[#FF9900]" placeholder="继续问一个具体问题" />
              <button onClick={() => submit(input)} className="rounded-xl bg-[#FF9900] text-black font-bold px-6 py-3">发送</button>
            </div>
          )}
        </footer>
      </section>
    </main>
  );
}
```

- [ ] **Step 2: Add route**

Modify `src/components/layout/MainContent.tsx`:

```tsx
const FollowUpChatPage = lazy(() => import('../../consultation/FollowUpChatPage'));
```

Add:

```tsx
<Route path="/consultation/:threadId/chat" element={<FollowUpChatPage />} />
```

- [ ] **Step 3: Build and manually verify**

Run:

```bash
npm run build
npm run dev
```

Expected: report page can navigate to chat, suggested follow-ups create paired user/assistant messages and decrement remaining count.

- [ ] **Step 4: Commit**

```bash
git add src/consultation/FollowUpChatPage.tsx src/components/layout/MainContent.tsx
git commit -m "feat: add consultation follow-ups"
```

---

### Task 8: Add Consultation Records and Profile/Pricing Stubs

**Files:**
- Create: `src/records/ConsultationRecordsPage.tsx`
- Create: `src/records/ConsultationRecordDetailPage.tsx`
- Create: `src/profile/ProfilePage.tsx`
- Create: `src/monetization/PricingPage.tsx`
- Modify: `src/components/layout/MainContent.tsx`

- [ ] **Step 1: Create records list page**

Create `src/records/ConsultationRecordsPage.tsx`:

```tsx
import { Link } from 'react-router-dom';
import { getConsultationThreads } from '../consultation/storage';

export default function ConsultationRecordsPage() {
  const threads = getConsultationThreads();

  return (
    <main className="min-h-screen bg-black text-white py-10">
      <section className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <p className="text-[#FF9900] mb-2">咨询档案</p>
            <h1 className="text-4xl font-bold">我的问题</h1>
          </div>
          <Link to="/consultation/new" className="rounded-xl bg-[#FF9900] text-black font-bold px-5 py-3">问一件事</Link>
        </div>

        {threads.length === 0 ? (
          <div className="rounded-2xl bg-[#111111] border border-[#333333] p-10 text-center text-[#CCCCCC]">暂无咨询档案</div>
        ) : (
          <div className="space-y-4">
            {threads.map(thread => (
              <Link key={thread.id} to={`/records/${thread.id}`} className="block rounded-2xl bg-[#111111] border border-[#333333] p-5 hover:border-[#FF9900] transition">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xl font-semibold mb-2">{thread.intake.question}</div>
                    <div className="text-[#999999]">{thread.recommendation.label} · {thread.isUnlocked ? '已解锁' : '简版报告'} · {thread.messages.length / 2} 次追问</div>
                  </div>
                  <div className="text-[#999999] text-sm">{new Date(thread.updatedAt).toLocaleString('zh-CN')}</div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
```

- [ ] **Step 2: Create record detail page**

Create `src/records/ConsultationRecordDetailPage.tsx`:

```tsx
import { Link, useParams } from 'react-router-dom';
import { getConsultationThread } from '../consultation/storage';

export default function ConsultationRecordDetailPage() {
  const { threadId } = useParams();
  const thread = threadId ? getConsultationThread(threadId) : null;

  if (!thread) {
    return <main className="min-h-screen bg-black text-white py-12"><Link to="/records">返回咨询档案</Link></main>;
  }

  return (
    <main className="min-h-screen bg-black text-white py-10">
      <section className="max-w-4xl mx-auto space-y-6">
        <div className="bg-[#111111] border border-[#333333] rounded-2xl p-6">
          <p className="text-[#FF9900] mb-2">{thread.recommendation.label}</p>
          <h1 className="text-3xl font-bold mb-3">{thread.intake.question}</h1>
          <p className="text-[#CCCCCC]">{thread.fullReport.summary.conclusion}</p>
        </div>

        <div className="flex gap-3">
          <Link to={`/consultation/${thread.id}/report`} className="rounded-xl bg-[#222222] px-5 py-3">查看报告</Link>
          <Link to={`/consultation/${thread.id}/chat`} className="rounded-xl bg-[#FF9900] text-black font-bold px-5 py-3">继续追问</Link>
        </div>

        <div className="bg-[#111111] border border-[#333333] rounded-2xl p-6">
          <h2 className="text-2xl font-bold mb-4">追问记录</h2>
          {thread.messages.length === 0 ? <p className="text-[#999999]">暂无追问</p> : thread.messages.map(message => (
            <div key={message.id} className="border-b border-[#333333] py-3 last:border-0">
              <span className="text-[#FF9900] mr-2">{message.role === 'user' ? '我' : '顾问'}</span>
              <span className="text-[#CCCCCC]">{message.content}</span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
```

- [ ] **Step 3: Create profile stub**

Create `src/profile/ProfilePage.tsx`:

```tsx
export default function ProfilePage() {
  return (
    <main className="min-h-screen bg-black text-white py-10">
      <section className="max-w-3xl mx-auto bg-[#111111] border border-[#333333] rounded-2xl p-8">
        <p className="text-[#FF9900] mb-2">我的命理档案</p>
        <h1 className="text-4xl font-bold mb-4">长期上下文，后续咨询会更准</h1>
        <p className="text-[#CCCCCC] mb-6">首版先保留档案入口。后续会保存出生信息、常问主题和长期趋势，用于增强每次咨询的专属感。</p>
      </section>
    </main>
  );
}
```

- [ ] **Step 4: Create pricing stub**

Create `src/monetization/PricingPage.tsx`:

```tsx
export default function PricingPage() {
  const plans = [
    { name: '免费体验', price: '0', desc: '每日 1 次简版咨询，查看摘要和部分建议。' },
    { name: '深度报告', price: '19.9', desc: '完整报告、时间窗口、行动建议和 3 次追问。' },
    { name: '月度会员', price: '39/月', desc: '更多深度报告、追问额度和命理档案能力。' }
  ];

  return (
    <main className="min-h-screen bg-black text-white py-10">
      <section className="max-w-5xl mx-auto">
        <p className="text-[#FF9900] mb-2">付费方案</p>
        <h1 className="text-4xl font-bold mb-8">先验证单次深度报告，再扩展会员</h1>
        <div className="grid md:grid-cols-3 gap-4">
          {plans.map(plan => (
            <div key={plan.name} className="bg-[#111111] border border-[#333333] rounded-2xl p-6">
              <h2 className="text-2xl font-bold mb-2">{plan.name}</h2>
              <div className="text-3xl text-[#FF9900] font-bold mb-4">¥{plan.price}</div>
              <p className="text-[#CCCCCC]">{plan.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
```

- [ ] **Step 5: Add routes**

Modify `src/components/layout/MainContent.tsx`:

```tsx
const ConsultationRecordsPage = lazy(() => import('../../records/ConsultationRecordsPage'));
const ConsultationRecordDetailPage = lazy(() => import('../../records/ConsultationRecordDetailPage'));
const ProfilePage = lazy(() => import('../../profile/ProfilePage'));
const PricingPage = lazy(() => import('../../monetization/PricingPage'));
```

Add:

```tsx
<Route path="/records" element={<ConsultationRecordsPage />} />
<Route path="/records/:threadId" element={<ConsultationRecordDetailPage />} />
<Route path="/profile" element={<ProfilePage />} />
<Route path="/pricing" element={<PricingPage />} />
```

- [ ] **Step 6: Build and manually verify**

Run:

```bash
npm run build
npm run dev
```

Expected: records show created consultation threads, detail links to report and chat, pricing/profile load.

- [ ] **Step 7: Commit**

```bash
git add src/records src/profile src/monetization src/components/layout/MainContent.tsx
git commit -m "feat: add consultation records and pricing stubs"
```

---

### Task 9: Convert Homepage and Sidebar to Product-First Navigation

**Files:**
- Modify: `src/pages/HomePage.tsx`
- Modify: `src/components/layout/Sidebar.tsx`

- [ ] **Step 1: Replace homepage with consultation landing content**

Modify `src/pages/HomePage.tsx` to keep the existing dark/orange visual language but change the IA to:

```tsx
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function HomePage() {
  const categories = ['感情关系', '事业选择', '财运机会'];
  const trustItems = ['术数依据', '结构化报告', '可继续追问', '隐私保护'];

  return (
    <main className="min-h-screen bg-black text-white py-16">
      <section className="max-w-6xl mx-auto text-center">
        <motion.p className="text-[#FF9900] font-medium mb-4" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>AI 东方咨询</motion.p>
        <motion.h1 className="text-5xl md:text-7xl font-bold mb-6" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          问一件事，看清当下局势
        </motion.h1>
        <p className="text-xl text-[#CCCCCC] max-w-3xl mx-auto mb-10">你带着问题来，我们用东方术数帮你看清依据，再给你现实可行的行动建议。</p>
        <Link to="/consultation/new" className="inline-flex rounded-2xl bg-[#FF9900] text-black font-bold px-8 py-4 text-lg">开始咨询</Link>
      </section>

      <section className="max-w-6xl mx-auto grid md:grid-cols-3 gap-4 mt-16">
        {categories.map(item => (
          <Link key={item} to="/consultation/new" className="bg-[#111111] border border-[#333333] rounded-2xl p-6 hover:border-[#FF9900] transition">
            <h2 className="text-2xl font-bold mb-2">{item}</h2>
            <p className="text-[#999999]">从具体问题出发，生成术数依据和现实建议。</p>
          </Link>
        ))}
      </section>

      <section className="max-w-6xl mx-auto grid md:grid-cols-4 gap-4 mt-12">
        {trustItems.map(item => <div key={item} className="bg-[#111111] border border-[#333333] rounded-xl p-4 text-center text-[#CCCCCC]">{item}</div>)}
      </section>
    </main>
  );
}
```

- [ ] **Step 2: Replace sidebar primary nav**

In `src/components/layout/Sidebar.tsx`, replace `navItems` construction with product-first links:

```tsx
const navItems = [
  { to: '/', icon: <Home size={20} />, label: '首页', preloadKey: undefined },
  { to: '/consultation/new', icon: <Star size={20} />, label: '问一件事', preloadKey: undefined },
  { to: '/records', icon: <Star size={20} />, label: '咨询档案', preloadKey: undefined },
  { to: '/profile', icon: <Star size={20} />, label: '我的档案', preloadKey: undefined },
  { to: '/pricing', icon: <Star size={20} />, label: '付费方案', preloadKey: undefined },
  ...games.map(game => ({
    to: game.path,
    icon: game.icon ? <game.icon size={20} /> : <Home size={20} />,
    label: game.name,
    preloadKey: getPreloadKey(game.path)
  }))
];
```

Keep the existing game links for now as secondary entries to avoid removing current functionality.

- [ ] **Step 3: Build and manually verify navigation**

Run:

```bash
npm run build
npm run dev
```

Expected: primary nav emphasizes consultation flow while old game routes remain reachable.

- [ ] **Step 4: Commit**

```bash
git add src/pages/HomePage.tsx src/components/layout/Sidebar.tsx
git commit -m "feat: make navigation consultation first"
```

---

### Task 10: Wire Real AI Report Generation Behind a Safe Fallback

**Files:**
- Modify: `src/consultation/service.ts`
- Modify: `src/masters/service.ts` if needed
- Create: `src/consultation/prompt.ts`

- [ ] **Step 1: Create structured report prompt builder**

Create `src/consultation/prompt.ts`:

```ts
import type { ConsultationIntake, ConsultationMethod } from './types';
import { methodLabel } from './reportTemplate';

export function buildConsultationReportPrompt(
  intake: ConsultationIntake,
  method: ConsultationMethod,
  divinationData: unknown
): string {
  return `你是一个专业的东方术数咨询顾问。请基于用户问题、背景、分析方式和占卜数据，生成一份“术数依据 + 现实建议”的咨询报告。

用户问题：${intake.question}
问题背景：${intake.background || '未填写'}
关注重点：${intake.focusAreas.join('、') || '综合判断'}
分析方式：${methodLabel(method)}
占卜数据：${JSON.stringify(divinationData, null, 2)}

要求：
1. 必须使用简体中文。
2. 不恐吓用户，不做绝对承诺。
3. 不提供医疗、法律、投资确定性建议。
4. 前半段解释术数依据，后半段转化为现实行动建议。
5. 严格输出 JSON，不要包裹 Markdown 代码块。

JSON 结构：
{
  "summary": { "title": "", "conclusion": "", "confidence": "偏强|中等|需观察" },
  "divinationBasis": { "method": "${method}", "methodLabel": "${methodLabel(method)}", "coreSignals": [""], "explanation": "" },
  "situation": { "currentState": "", "hiddenFactors": [""], "opportunity": "", "obstacle": "" },
  "riskWarnings": [""],
  "actionPlan": { "immediate": [""], "shortTerm": [""], "avoid": [""] },
  "timeline": { "sevenDays": "", "thirtyDays": "", "ninetyDays": "" },
  "followUpSuggestions": [""]
}`;
}
```

- [ ] **Step 2: Add safe JSON parse helper in service**

Modify `src/consultation/service.ts`:

```ts
function parseReportJson(raw: string): ConsultationReport | null {
  try {
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleaned) as ConsultationReport;
  } catch (error) {
    console.warn('解析 AI 报告失败，使用兜底报告:', error);
    return null;
  }
}
```

- [ ] **Step 3: Add AI generation behind fallback**

If `src/masters/service.ts` already exposes a standard text generation helper, call it. If it does not, add this exported wrapper around the existing server standard analysis path:

```ts
export async function getTextAnalysis(prompt: string): Promise<string> {
  const settings = useAppStore.getState().settings;
  if (!settings.serverUrl) {
    throw new Error('服务器地址未配置');
  }
  return getServerStandardAnalysis(settings.serverUrl, prompt);
}
```

Then update `createConsultationThread` to try AI first:

```ts
const fallbackReport = buildFallbackReport(intake, recommendation.method, divinationData);
let fullReport = fallbackReport;

try {
  const { getTextAnalysis } = await import('../masters/service');
  const { buildConsultationReportPrompt } = await import('./prompt');
  const raw = await getTextAnalysis(buildConsultationReportPrompt(intake, recommendation.method, divinationData));
  fullReport = parseReportJson(raw) ?? fallbackReport;
} catch (error) {
  console.warn('AI 报告生成失败，使用兜底报告:', error);
}
```

- [ ] **Step 4: Build and manually verify with and without backend**

Run without backend:

```bash
npm run build
npm run dev
```

Expected: report still appears using fallback content.

Run with backend configured:

```bash
npm run dev
```

Expected: report attempts AI generation and falls back if parsing/API fails.

- [ ] **Step 5: Commit**

```bash
git add src/consultation/prompt.ts src/consultation/service.ts src/masters/service.ts
git commit -m "feat: generate structured consultation reports"
```

---

### Task 11: Phase 2 Backend API Design and Migration

**Files:**
- Create: `backend/modules/consultations.js`
- Modify: `backend/server.js`
- Create: `backend/db/schema.sql`

- [ ] **Step 1: Create backend schema draft**

Create `backend/db/schema.sql`:

```sql
CREATE TABLE users (
  id VARCHAR(64) PRIMARY KEY,
  phone VARCHAR(32),
  email VARCHAR(255),
  nickname VARCHAR(255),
  avatar_url TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_profiles (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  gender VARCHAR(16),
  birth_date DATE,
  birth_time VARCHAR(16),
  birth_place VARCHAR(255),
  relationship_status VARCHAR(64),
  career_status VARCHAR(64),
  focus_topics TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE consultation_threads (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64),
  category VARCHAR(64) NOT NULL,
  question TEXT NOT NULL,
  background TEXT,
  focus_areas TEXT,
  recommended_method VARCHAR(64) NOT NULL,
  recommendation_reason TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'created',
  paid_status VARCHAR(32) NOT NULL DEFAULT 'free',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE consultation_reports (
  id VARCHAR(64) PRIMARY KEY,
  thread_id VARCHAR(64) NOT NULL,
  method VARCHAR(64) NOT NULL,
  free_report_json TEXT NOT NULL,
  full_report_json TEXT NOT NULL,
  raw_prompt TEXT,
  raw_response TEXT,
  model_name VARCHAR(255),
  is_unlocked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE consultation_messages (
  id VARCHAR(64) PRIMARY KEY,
  thread_id VARCHAR(64) NOT NULL,
  role VARCHAR(32) NOT NULL,
  content TEXT NOT NULL,
  message_type VARCHAR(32) NOT NULL DEFAULT 'follow_up',
  token_usage INTEGER,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE orders (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64),
  product_id VARCHAR(64) NOT NULL,
  thread_id VARCHAR(64),
  amount INTEGER NOT NULL,
  currency VARCHAR(16) NOT NULL DEFAULT 'CNY',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  payment_provider VARCHAR(64),
  paid_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

- [ ] **Step 2: Create in-memory backend consultation module for dev**

Create `backend/modules/consultations.js`:

```js
const express = require('express');

function createId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function createConsultationsRouter({ generateText }) {
  const router = express.Router();
  const threads = new Map();

  router.post('/', async (req, res, next) => {
    try {
      const now = Date.now();
      const thread = {
        id: createId('thread'),
        intake: req.body,
        recommendation: req.body.recommendation,
        freeReport: req.body.freeReport,
        fullReport: req.body.fullReport,
        isUnlocked: false,
        followUpsRemaining: 1,
        messages: [],
        createdAt: now,
        updatedAt: now
      };
      threads.set(thread.id, thread);
      res.json(thread);
    } catch (error) {
      next(error);
    }
  });

  router.get('/', (req, res) => {
    res.json(Array.from(threads.values()).sort((a, b) => b.updatedAt - a.updatedAt));
  });

  router.get('/:threadId', (req, res) => {
    const thread = threads.get(req.params.threadId);
    if (!thread) return res.status(404).json({ error: '咨询不存在' });
    res.json(thread);
  });

  router.post('/:threadId/unlock', (req, res) => {
    const thread = threads.get(req.params.threadId);
    if (!thread) return res.status(404).json({ error: '咨询不存在' });
    thread.isUnlocked = true;
    thread.followUpsRemaining = Math.max(thread.followUpsRemaining, 3);
    thread.updatedAt = Date.now();
    res.json(thread);
  });

  return router;
}

module.exports = { createConsultationsRouter };
```

- [ ] **Step 3: Mount backend module**

Modify `backend/server.js` after middleware setup:

```js
const { createConsultationsRouter } = require('./modules/consultations');
```

Mount before error handler:

```js
app.use('/api/consultations', createConsultationsRouter({}));
```

- [ ] **Step 4: Verify backend starts**

Run from `backend/`:

```bash
npm start
```

Expected: server starts on port 3001 and `/api/health` still works.

- [ ] **Step 5: Commit**

```bash
git add backend/modules/consultations.js backend/db/schema.sql backend/server.js
git commit -m "feat: add consultation backend skeleton"
```

---

## Self-Review Notes

- Spec coverage: The plan covers intake, method recommendation, report display, unlock, follow-up, records, profile/pricing stubs, AI report prompt, and backend migration skeleton.
- Placeholder scan: Phase 1 tasks contain exact files, commands, and code. Phase 2 is intentionally a skeleton but includes concrete endpoint/module/schema content.
- Type consistency: `ConsultationIntake`, `MethodRecommendation`, `ConsultationReport`, and `ConsultationThread` are defined once in `src/consultation/types.ts` and referenced consistently.
- Scope control: Real payments, real subscriptions, database connection, auth, native APP, and production billing are excluded from Phase 1.
