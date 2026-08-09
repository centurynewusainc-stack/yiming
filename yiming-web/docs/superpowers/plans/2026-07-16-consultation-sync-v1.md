# Consultation Sync V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let anonymous users view consultation records across devices by syncing a minimal record list and a single read-only detail payload to the backend, while keeping local storage as a fallback.

**Architecture:** Reuse the existing anonymous-user/share-snapshot backend work and the `SpecializedReportModel` protocol. The backend stores a minimal list item plus a detail-shaped record; the frontend writes to `/api/consultations/sync` after key milestones, reads backend-first for `/records` and `/records/:threadId`, and falls back to local storage if the backend is unavailable.

**Tech Stack:** React 19, TypeScript, Vite, existing local record pages in `src/records/*`, anonymous/share API in `src/consultation/shareApi.ts`, current placeholder sync router in `backend/modules/consultationSync.js`, Vitest.

---

## File Structure

- Modify: `backend/modules/consultationSync.js`
  - expand from placeholder metadata to list item + detail storage.
- Create: `src/consultation/recordSync.ts`
  - frontend sync payload builder and backend fetch helpers.
- Create: `src/consultation/recordSync.test.ts`
  - tests for list/detail payload shaping.
- Modify: `src/consultation/ReportPage.tsx`
  - trigger sync after unlock and creation path support if needed.
- Modify: `src/consultation/service.ts`
  - optionally expose enough data for sync payload timing without changing behavior.
- Modify: `src/records/ConsultationRecordsPage.tsx`
  - backend-first list loading with local fallback.
- Modify: `src/records/ConsultationRecordDetailPage.tsx`
  - backend-first detail loading with local fallback.
- Create: `src/records/recordApi.ts`
  - small frontend API client for consultation sync/list/detail.
- Create: `src/records/recordApi.test.ts`
  - backend response shape tests.

## Scope Boundary

This plan does not:

- Sync follow-up message history
- Sync full thread internals or original backgrounds/questions in raw form
- Sync uploaded images
- Replace local storage as the only fallback
- Add auth UI or formal account binding

## Verification Baseline

After each task, verify with:

- `npm run test -- src/consultation/recordSync.test.ts src/records/recordApi.test.ts`
- `npm run build`
- backend smoke via `curl`
- Final pass: `npm run lint && npm run build && npm run test`

---

### Task 1: Add Failing Tests For Sync Payload Shape

**Files:**
- Create: `src/consultation/recordSync.test.ts`

- [ ] **Step 1: Write the RED test**

Create `src/consultation/recordSync.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { buildConsultationSyncPayload } from './recordSync'
import type { ConsultationThread } from './types'

const makeThread = (): ConsultationThread => ({
  id: 'thread_sync',
  intake: {
    category: 'relationship',
    question: '我和前任还有机会复合吗？这句原问题不应直接同步',
    background: '详细背景也不应直接同步',
    focusAreas: ['行动建议'],
  },
  recommendation: {
    method: 'liuyao',
    label: '六爻占问',
    reason: '测试推荐',
    alternatives: [],
  },
  divinationData: {},
  freeReport: {
    summary: {
      title: '一份感情关系咨询摘要',
      conclusion: '当前仍有牵连，但不宜急推关系。',
      confidence: '中等',
    },
    divinationBasis: {
      method: 'liuyao',
      methodLabel: '六爻占问',
      coreSignals: ['世爻受制'],
      explanation: '免费版依据。',
    },
    situation: {
      currentState: '关系仍在观察期。',
      hiddenFactors: ['对方态度未明'],
      opportunity: '可以低频试探。',
      obstacle: '急于确认会增加压力。',
    },
    riskWarnings: ['不要高频联系。'],
    actionPlan: {
      immediate: ['先稳定情绪。'],
      shortTerm: ['选择低压力窗口联系。'],
      avoid: ['避免逼问结果。'],
    },
    timeline: {
      sevenDays: '七天内先观察。',
      thirtyDays: '三十天内看互动反馈。',
      ninetyDays: '九十天内再决定是否继续投入。',
    },
    followUpSuggestions: ['我该主动吗？'],
  },
  fullReport: {
    summary: {
      title: '一份感情关系咨询摘要',
      conclusion: '当前仍有牵连，但不宜急推关系。',
      confidence: '中等',
    },
    divinationBasis: {
      method: 'liuyao',
      methodLabel: '六爻占问',
      coreSignals: ['世爻受制', '应爻不稳'],
      explanation: '完整依据。',
    },
    situation: {
      currentState: '关系仍在观察期。',
      hiddenFactors: ['对方态度未明'],
      opportunity: '可以低频试探。',
      obstacle: '急于确认会增加压力。',
    },
    riskWarnings: ['不要高频联系。'],
    actionPlan: {
      immediate: ['先稳定情绪。'],
      shortTerm: ['选择低压力窗口联系。'],
      avoid: ['避免逼问结果。'],
    },
    timeline: {
      sevenDays: '七天内先观察。',
      thirtyDays: '三十天内看互动反馈。',
      ninetyDays: '九十天内再决定是否继续投入。',
    },
    followUpSuggestions: ['我该主动吗？'],
  },
  isUnlocked: true,
  followUpsRemaining: 2,
  messages: [],
  createdAt: 1000,
  updatedAt: 2000,
})

describe('buildConsultationSyncPayload', () => {
  it('creates a minimal list item and detail payload from a thread', () => {
    const payload = buildConsultationSyncPayload('anon_demo', makeThread())

    expect(payload.ownerId).toBe('anon_demo')
    expect(payload.thread.threadId).toBe('thread_sync')
    expect(payload.thread.method).toBe('liuyao')
    expect(payload.thread.title).toBe('一份感情关系咨询摘要')
    expect(payload.thread.summary).toBe('当前仍有牵连，但不宜急推关系。')
    expect(payload.thread.detail.verdict).toBeDefined()
    expect(payload.thread.detail.resultCard).toBeDefined()
    expect(payload.thread.detail.actionLinks).toHaveLength(3)
    expect(JSON.stringify(payload)).not.toContain('详细背景也不应直接同步')
    expect(JSON.stringify(payload)).not.toContain('我和前任还有机会复合吗？这句原问题不应直接同步')
  })
})
```

- [ ] **Step 2: Run tests to verify RED**

Run:

```bash
npm run test -- src/consultation/recordSync.test.ts
```

Expected: FAIL because `recordSync.ts` does not exist.

- [ ] **Step 3: Commit**

Commit after Task 2 passes.

---

### Task 2: Implement Sync Payload Builder And Record API Client

**Files:**
- Create: `src/consultation/recordSync.ts`
- Create: `src/records/recordApi.ts`
- Create: `src/records/recordApi.test.ts`
- Modify: `src/consultation/recordSync.test.ts`

- [ ] **Step 1: Implement `recordSync.ts`**

Create `src/consultation/recordSync.ts`:

```ts
import { buildSpecializedReportModel } from './specializedReport'
import type { ConsultationThread } from './types'

export interface ConsultationRecordDetailPayload {
  verdict: ReturnType<typeof buildSpecializedReportModel>['verdict']
  resultCard: ReturnType<typeof buildSpecializedReportModel>['resultCard']
  whyThisMatters: ReturnType<typeof buildSpecializedReportModel>['whyThisMatters']
  evidence: ReturnType<typeof buildSpecializedReportModel>['evidence']
  translation: ReturnType<typeof buildSpecializedReportModel>['translation']
  actionLinks: ReturnType<typeof buildSpecializedReportModel>['actionLinks']
  timing: ReturnType<typeof buildSpecializedReportModel>['timing']
  warnings: ReturnType<typeof buildSpecializedReportModel>['warnings']
}

export interface ConsultationSyncPayload {
  ownerId: string
  thread: {
    threadId: string
    method: ConsultationThread['recommendation']['method']
    category: ConsultationThread['intake']['category']
    title: string
    summary: string
    isUnlocked: boolean
    detail: ConsultationRecordDetailPayload
  }
}

export const buildConsultationSyncPayload = (ownerId: string, thread: ConsultationThread): ConsultationSyncPayload => {
  const report = thread.isUnlocked ? thread.fullReport : thread.freeReport
  const detail = buildSpecializedReportModel(thread, report)

  return {
    ownerId,
    thread: {
      threadId: thread.id,
      method: thread.recommendation.method,
      category: thread.intake.category,
      title: report.summary.title,
      summary: report.summary.conclusion,
      isUnlocked: thread.isUnlocked,
      detail: {
        verdict: detail.verdict,
        resultCard: detail.resultCard,
        whyThisMatters: detail.whyThisMatters,
        evidence: detail.evidence,
        translation: detail.translation,
        actionLinks: detail.actionLinks,
        timing: detail.timing,
        warnings: detail.warnings,
      },
    },
  }
}
```

- [ ] **Step 2: Implement `recordApi.ts`**

Create `src/records/recordApi.ts`:

```ts
const getApiBase = (): string => {
  if (typeof window === 'undefined') {
    return 'http://localhost:3001/api'
  }

  const { hostname, port, origin } = window.location
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    if (port === '5173') {
      return `http://${hostname}:3001/api`
    }
  }

  return `${origin}/api`
}

export interface ConsultationListItemRecord {
  threadId: string
  ownerId: string
  method: string
  category: string
  title: string
  summary: string
  isUnlocked: boolean
  updatedAt: number
}

export interface ConsultationDetailRecord extends ConsultationListItemRecord {
  detail: {
    verdict: Record<string, unknown>
    resultCard: Record<string, unknown> | null
    whyThisMatters: Record<string, unknown> | null
    evidence: Record<string, unknown>
    translation: Record<string, unknown>
    actionLinks: unknown[]
    timing: Record<string, unknown>
    warnings: string[]
  }
  createdAt: number
}

export const syncConsultationRecord = async (payload: unknown) => {
  const response = await fetch(`${getApiBase()}/consultations/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    throw new Error('咨询记录同步失败')
  }
  return response.json()
}

export const getConsultationRecords = async (ownerId: string): Promise<ConsultationListItemRecord[]> => {
  const response = await fetch(`${getApiBase()}/consultations?ownerId=${encodeURIComponent(ownerId)}`)
  if (!response.ok) {
    throw new Error('咨询记录列表加载失败')
  }
  return response.json()
}

export const getConsultationRecordDetail = async (ownerId: string, threadId: string): Promise<ConsultationDetailRecord> => {
  const response = await fetch(`${getApiBase()}/consultations/${encodeURIComponent(threadId)}?ownerId=${encodeURIComponent(ownerId)}`)
  if (!response.ok) {
    throw new Error('咨询记录详情加载失败')
  }
  return response.json()
}
```

- [ ] **Step 3: Add `recordApi.test.ts`**

Create `src/records/recordApi.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getConsultationRecordDetail, getConsultationRecords, syncConsultationRecord } from './recordApi'

const fetchMock = vi.fn()

describe('recordApi', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('window', { location: { hostname: 'localhost', port: '5173', origin: 'http://localhost:5173' } } as unknown as Window & typeof globalThis)
  })

  it('syncs a consultation record', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ success: true, recordId: 'consult_1' }) })
    const result = await syncConsultationRecord({ ownerId: 'anon_1', thread: { threadId: 'thread_1' } })
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/consultations/sync', expect.any(Object))
    expect(result.recordId).toBe('consult_1')
  })

  it('loads a consultation list', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => [{ threadId: 'thread_1', ownerId: 'anon_1', method: 'liuyao', category: 'relationship', title: '摘要', summary: '结论', isUnlocked: false, updatedAt: 1 }] })
    const result = await getConsultationRecords('anon_1')
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/consultations?ownerId=anon_1')
    expect(result).toHaveLength(1)
  })

  it('loads a consultation detail', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ threadId: 'thread_1', ownerId: 'anon_1', method: 'liuyao', category: 'relationship', title: '摘要', summary: '结论', isUnlocked: false, updatedAt: 1, createdAt: 1, detail: { verdict: {}, resultCard: null, whyThisMatters: null, evidence: {}, translation: {}, actionLinks: [], timing: {}, warnings: [] } }) })
    const result = await getConsultationRecordDetail('anon_1', 'thread_1')
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/consultations/thread_1?ownerId=anon_1')
    expect(result.threadId).toBe('thread_1')
  })
})
```

- [ ] **Step 4: Run tests to verify GREEN**

Run:

```bash
npm run test -- src/consultation/recordSync.test.ts src/records/recordApi.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/consultation/recordSync.ts src/consultation/recordSync.test.ts src/records/recordApi.ts src/records/recordApi.test.ts
git commit -m "feat: add consultation sync payload and api client"
```

---

### Task 3: Expand Backend Sync Placeholder To Store List + Detail

**Files:**
- Modify: `backend/modules/consultationSync.js`

- [ ] **Step 1: Extend stored record shape**

In `backend/modules/consultationSync.js`, expand validation so `thread.detail` and `thread.isUnlocked` are accepted:

```js
const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)
```

Update the POST validation to require:

- `ownerId`
- `thread.threadId`
- `thread.method`
- `thread.category`
- `thread.title`
- `thread.summary`
- `thread.isUnlocked` boolean
- `thread.detail` object

Store records as:

```js
const record = {
  id: existingRecord ? existingRecord.id : createId('consult'),
  ownerId: ownerId.trim(),
  threadId: thread.threadId.trim(),
  method: thread.method.trim(),
  category: thread.category.trim(),
  title: thread.title.trim(),
  summary: thread.summary.trim(),
  detail: thread.detail,
  isUnlocked: thread.isUnlocked,
  createdAt: existingRecord ? existingRecord.createdAt : now,
  updatedAt: now,
}
```

- [ ] **Step 2: Ensure GET detail returns the richer record**

No separate change if already returning the full stored record. Confirm by reading the GET handler after the POST update.

- [ ] **Step 3: Backend smoke test**

Start the backend and run:

```bash
curl -s -X POST http://localhost:3001/api/consultations/sync \
  -H "Content-Type: application/json" \
  -d '{"ownerId":"owner_demo","thread":{"threadId":"thread_demo","method":"liuyao","category":"relationship","title":"Demo consultation","summary":"Minimal synced summary","isUnlocked":false,"detail":{"verdict":{"title":"当前判断","conclusion":"测试","confidence":"中等"},"resultCard":null,"whyThisMatters":null,"evidence":{"title":"术数依据","items":[],"explanation":""},"translation":{"title":"白话解释","text":""},"actionLinks":[],"timing":{"title":"时间窗口","summary":"","reasons":[],"windows":[]},"warnings":[]}}}'
```

Then:

```bash
curl -s "http://localhost:3001/api/consultations/thread_demo?ownerId=owner_demo"
```

Expected: returned JSON includes `detail` and `isUnlocked`.

- [ ] **Step 4: Commit**

```bash
git add backend/modules/consultationSync.js
git commit -m "feat: store consultation detail payloads"
```

---

### Task 4: Backend-First Records Pages With Local Fallback

**Files:**
- Modify: `src/records/ConsultationRecordsPage.tsx`
- Modify: `src/records/ConsultationRecordDetailPage.tsx`
- Modify: `src/core/anonymousUser.ts` only if a read helper is needed

- [ ] **Step 1: Load list from backend first**

In `src/records/ConsultationRecordsPage.tsx`:

- add local state for `records`, `isLoading`, `dataSource`, `errorMessage`
- on mount:
  - read `anonUserId`
  - if none, use local `getConsultationThreads()` immediately
  - if present, call `getConsultationRecords(ownerId)`
  - on success, map backend records to current card shape
  - on failure, fall back to `getConsultationThreads()` and set `dataSource = 'local'`

Add a small status line such as:

```tsx
{dataSource === 'local' ? <p className="text-sm text-[#999999]">当前显示的是本机记录</p> : null}
```

- [ ] **Step 2: Load detail from backend first**

In `src/records/ConsultationRecordDetailPage.tsx`:

- add state for backend detail and source mode
- if `anonUserId` exists, try `getConsultationRecordDetail(ownerId, threadId)` first
- if it fails, fall back to local `getConsultationThread(threadId)`
- use backend detail fields for summary and specialized report rendering if available
- keep local path working exactly as now when backend is absent

#### Minimal rendering rule

For the synced detail page in v1, you do **not** need to recreate the full local thread object; you only need enough fields to show:

- title
- summary
- report link fallback text
- specialized detail blocks through the stored `detail` object

- [ ] **Step 3: Trigger sync from report lifecycle**

In `src/consultation/ReportPage.tsx`:

- after unlock succeeds, if `anonUserId` exists, build a sync payload and call `syncConsultationRecord(...)` in a fire-and-forget `void` path
- do not block UI on sync success
- swallow/log backend sync failure

If you can do the same after thread creation in `service.ts` without widening scope too much, do it. Otherwise unlock-only is acceptable for this phase.

- [ ] **Step 4: Run tests and build**

Run:

```bash
npm run test -- src/consultation/recordSync.test.ts src/records/recordApi.test.ts src/consultation/shareApi.test.ts
npm run build
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/records/ConsultationRecordsPage.tsx src/records/ConsultationRecordDetailPage.tsx src/consultation/ReportPage.tsx src/consultation/recordSync.ts src/records/recordApi.ts
git commit -m "feat: load consultation records from backend first"
```

---

## Self-Review Notes

- Spec coverage: The plan covers sync payloads, backend storage shape, list/detail fetch, and local fallback.
- Placeholder scan: No `TBD` or deferred placeholders remain.
- Type consistency: `ConsultationSyncPayload`, `ConsultationListItemRecord`, and `ConsultationDetailRecord` are aligned across frontend and backend steps.
