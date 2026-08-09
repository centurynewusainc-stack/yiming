# Consultation Sync Usable Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `/records` and `/records/:threadId` clearly communicate whether the user is seeing cloud records or local machine records, without changing the current backend-first fallback strategy.

**Architecture:** Keep the existing backend-first read flow intact, but replace coarse `source`-only state with explicit page modes returned by helpers. The page components become thin consumers of those modes, rendering source-specific messaging and labels while preserving the existing data payload shapes and report rendering paths.

**Tech Stack:** React 19, TypeScript, React Router, Vitest, Vite

---

### Task 1: Refine Records List State Model

**Files:**
- Modify: `src/records/recordsPageHelpers.ts`
- Test: `src/records/recordsPageHelpers.test.ts`

- [ ] **Step 1: Write the failing helper tests for explicit list modes**

```ts
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { loadConsultationRecords } from './recordsPageHelpers'

vi.mock('../core/anonymousUser', () => ({
  getAnonymousUserId: vi.fn(),
}))

vi.mock('../consultation/storage', () => ({
  getConsultationThreads: vi.fn(),
}))

vi.mock('./recordApi', () => ({
  getConsultationRecords: vi.fn(),
}))

import { getAnonymousUserId } from '../core/anonymousUser'
import { getConsultationThreads } from '../consultation/storage'
import { getConsultationRecords } from './recordApi'

describe('loadConsultationRecords', () => {
  beforeEach(() => {
    vi.mocked(getAnonymousUserId).mockReset()
    vi.mocked(getConsultationThreads).mockReset()
    vi.mocked(getConsultationRecords).mockReset()
  })

  it('returns backend_ready when backend records load successfully', async () => {
    vi.mocked(getAnonymousUserId).mockReturnValue('anon_demo')
    vi.mocked(getConsultationThreads).mockReturnValue([] as never)
    vi.mocked(getConsultationRecords).mockResolvedValue([
      {
        threadId: 'thread-remote',
        ownerId: 'anon_demo',
        method: 'liuyao',
        category: 'relationship',
        title: '后端标题',
        summary: '后端结论',
        isUnlocked: true,
        updatedAt: 2,
      },
    ])

    const state = await loadConsultationRecords()

    expect(state.mode).toBe('backend_ready')
    expect(state.backendRecords).toHaveLength(1)
    expect(state.localThreads).toEqual([])
  })

  it('returns local_no_owner when no anonymous user exists', async () => {
    vi.mocked(getAnonymousUserId).mockReturnValue(null)
    vi.mocked(getConsultationThreads).mockReturnValue([] as never)

    const state = await loadConsultationRecords()

    expect(state.mode).toBe('local_no_owner')
  })

  it('returns local_backend_error when backend load fails', async () => {
    vi.mocked(getAnonymousUserId).mockReturnValue('anon_demo')
    vi.mocked(getConsultationRecords).mockRejectedValue(new Error('boom'))
    vi.mocked(getConsultationThreads).mockReturnValue([{ id: 'thread_local' }] as never)

    const state = await loadConsultationRecords()

    expect(state.mode).toBe('local_backend_error')
  })

  it('returns local_backend_empty_with_local when backend is empty but local threads exist', async () => {
    vi.mocked(getAnonymousUserId).mockReturnValue('anon_demo')
    vi.mocked(getConsultationRecords).mockResolvedValue([])
    vi.mocked(getConsultationThreads).mockReturnValue([{ id: 'thread_local' }] as never)

    const state = await loadConsultationRecords()

    expect(state.mode).toBe('local_backend_empty_with_local')
  })

  it('returns local_only_empty when both backend and local are empty', async () => {
    vi.mocked(getAnonymousUserId).mockReturnValue('anon_demo')
    vi.mocked(getConsultationRecords).mockResolvedValue([])
    vi.mocked(getConsultationThreads).mockReturnValue([] as never)

    const state = await loadConsultationRecords()

    expect(state.mode).toBe('local_only_empty')
  })
})
```

- [ ] **Step 2: Run helper tests to verify they fail**

Run: `npm test -- src/records/recordsPageHelpers.test.ts`
Expected: FAIL because `ConsultationRecordsState` does not yet expose `mode` or the new mode values.

- [ ] **Step 3: Write the minimal list mode implementation**

```ts
import { getAnonymousUserId } from '../core/anonymousUser'
import { getConsultationThreads } from '../consultation/storage'
import type { ConsultationThread } from '../consultation/types'
import { getConsultationRecords, type ConsultationListItemRecord } from './recordApi'

export type ConsultationRecordsMode =
  | 'backend_ready'
  | 'local_no_owner'
  | 'local_backend_error'
  | 'local_backend_empty_with_local'
  | 'local_only_empty'

export interface ConsultationRecordsState {
  mode: ConsultationRecordsMode
  backendRecords: ConsultationListItemRecord[]
  localThreads: ConsultationThread[]
}

export const loadConsultationRecords = async (): Promise<ConsultationRecordsState> => {
  const ownerId = getAnonymousUserId()
  const localThreads = getConsultationThreads()

  if (!ownerId) {
    return {
      mode: localThreads.length > 0 ? 'local_no_owner' : 'local_only_empty',
      backendRecords: [],
      localThreads,
    }
  }

  try {
    const backendRecords = await getConsultationRecords(ownerId)

    if (backendRecords.length > 0) {
      return {
        mode: 'backend_ready',
        backendRecords,
        localThreads: [],
      }
    }

    return {
      mode: localThreads.length > 0 ? 'local_backend_empty_with_local' : 'local_only_empty',
      backendRecords: [],
      localThreads,
    }
  } catch (error) {
    console.warn('Failed to load consultation records from backend, using local fallback.', error)

    return {
      mode: 'local_backend_error',
      backendRecords: [],
      localThreads,
    }
  }
}
```

- [ ] **Step 4: Run helper tests to verify they pass**

Run: `npm test -- src/records/recordsPageHelpers.test.ts`
Expected: PASS with all list-mode cases covered.

- [ ] **Step 5: Commit**

```bash
git add src/records/recordsPageHelpers.ts src/records/recordsPageHelpers.test.ts
git commit -m "test: define explicit record list modes"
```

### Task 2: Render Source Messaging on Records List Page

**Files:**
- Modify: `src/records/ConsultationRecordsPage.tsx`
- Test: `src/records/ConsultationRecordsPage.test.tsx`

- [ ] **Step 1: Write the failing list page tests for mode-specific messaging**

```tsx
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import ConsultationRecordsPage from './ConsultationRecordsPage'

vi.mock('./recordsPageHelpers', () => ({
  loadConsultationRecords: vi.fn(),
}))

const { loadConsultationRecords } = vi.mocked(await import('./recordsPageHelpers'))

describe('ConsultationRecordsPage', () => {
  it('shows cloud record messaging in backend_ready mode', async () => {
    loadConsultationRecords.mockResolvedValueOnce({
      mode: 'backend_ready',
      backendRecords: [
        {
          threadId: 'thread-remote',
          ownerId: 'anon_demo',
          method: 'liuyao',
          category: 'relationship',
          title: '后端标题',
          summary: '后端结论',
          isUnlocked: true,
          updatedAt: 2,
        },
      ],
      localThreads: [],
    })

    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <ConsultationRecordsPage />
      </MemoryRouter>,
    )

    expect(markup).toContain('云端记录')
  })

  it('shows backend error fallback copy in local_backend_error mode', async () => {
    loadConsultationRecords.mockResolvedValueOnce({
      mode: 'local_backend_error',
      backendRecords: [],
      localThreads: [
        {
          id: 'thread-local',
          recommendation: { label: '六爻占问' },
          intake: { question: '本地问题' },
          isUnlocked: false,
          messages: [],
          updatedAt: 2,
        },
      ],
    })

    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <ConsultationRecordsPage />
      </MemoryRouter>,
    )

    expect(markup).toContain('云端记录暂时不可用，当前显示的是本机记录')
    expect(markup).toContain('本机记录')
  })
})
```

- [ ] **Step 2: Run list page tests to verify they fail**

Run: `npm test -- src/records/ConsultationRecordsPage.test.tsx`
Expected: FAIL because the page still relies on `source` and fixed copy.

- [ ] **Step 3: Update the list page to consume explicit modes**

```tsx
const getListModeMessage = (mode: ConsultationRecordsState['mode']): string | null => {
  if (mode === 'local_backend_error') {
    return '云端记录暂时不可用，当前显示的是本机记录'
  }

  if (mode === 'local_backend_empty_with_local') {
    return '当前仅发现本机记录，云端暂无可读记录'
  }

  if (mode === 'local_no_owner') {
    return '当前显示的是本机记录'
  }

  return null
}

const isBackend = recordsState.mode === 'backend_ready'
const sourceLabel = isBackend ? '云端记录' : '本机记录'
const itemsCount = isBackend ? recordsState.backendRecords.length : recordsState.localThreads.length
const listModeMessage = getListModeMessage(recordsState.mode)

{listModeMessage ? (
  <p className="mt-3 text-sm text-[#AAAAAA]">{listModeMessage}</p>
) : null}

<span className="inline-flex items-center gap-2 rounded-xl bg-[#1A1A1A] px-3 py-2">
  <MessageCircle size={16} className="text-[#FF9900]" />
  {sourceLabel}
</span>
```

- [ ] **Step 4: Run list page tests to verify they pass**

Run: `npm test -- src/records/ConsultationRecordsPage.test.tsx`
Expected: PASS with copy and label behavior matching the chosen mode.

- [ ] **Step 5: Commit**

```bash
git add src/records/ConsultationRecordsPage.tsx src/records/ConsultationRecordsPage.test.tsx
git commit -m "feat: clarify records list source messaging"
```

### Task 3: Refine Record Detail State Model

**Files:**
- Modify: `src/records/recordDetailHelpers.ts`
- Test: `src/records/ConsultationRecordDetailPage.test.tsx`

- [ ] **Step 1: Write the failing detail helper tests for explicit detail modes**

```ts
it('returns backend_ready when backend detail loads successfully', async () => {
  getAnonymousUserId.mockReturnValue('anon_demo')
  getConsultationRecordDetail.mockResolvedValue({
    threadId: 'thread-record',
    ownerId: 'anon_demo',
    method: 'liuyao',
    category: 'relationship',
    title: '后端标题',
    summary: '后端结论',
    isUnlocked: true,
    updatedAt: 2,
    createdAt: 1,
    detail: {
      verdict: { title: '结论', conclusion: '后端结论', confidence: '中等' },
      resultCard: null,
      whyThisMatters: null,
      evidence: { title: '术数依据', items: ['世爻受制'], explanation: '后端依据' },
      translation: { title: '白话解释', text: '后端白话' },
      actionLinks: [],
      timing: { title: '时间窗口', summary: '后端时间摘要', reasons: [], windows: [] },
      warnings: [],
    },
  })

  const result = await loadConsultationRecordDetail('thread-record')

  expect(result.mode).toBe('backend_ready')
})

it('returns local_backend_error when backend detail fails and local thread exists', async () => {
  getAnonymousUserId.mockReturnValue('anon_demo')
  getConsultationRecordDetail.mockRejectedValue(new Error('boom'))
  getConsultationThread.mockReturnValue(makeThread(true))

  const result = await loadConsultationRecordDetail('thread-record')

  expect(result.mode).toBe('local_backend_error')
})

it('returns local_no_owner when no anonymous user exists and local thread exists', async () => {
  getAnonymousUserId.mockReturnValue(null)
  getConsultationThread.mockReturnValue(makeThread(true))

  const result = await loadConsultationRecordDetail('thread-record')

  expect(result.mode).toBe('local_no_owner')
})

it('returns not_found when no owner and no local thread exist', async () => {
  getAnonymousUserId.mockReturnValue(null)
  getConsultationThread.mockReturnValue(null)

  const result = await loadConsultationRecordDetail('thread-record')

  expect(result.mode).toBe('not_found')
})
```

- [ ] **Step 2: Run detail helper tests to verify they fail**

Run: `npm test -- src/records/ConsultationRecordDetailPage.test.tsx`
Expected: FAIL because the detail state still exposes `source` and `usedLocalFallback` instead of `mode`.

- [ ] **Step 3: Write the minimal detail mode implementation**

```ts
import { getAnonymousUserId } from '../core/anonymousUser'
import { getConsultationThread } from '../consultation/storage'
import type { ConsultationThread } from '../consultation/types'
import { getConsultationRecordDetail, type ConsultationDetailRecord } from './recordApi'

export type ConsultationRecordDetailMode =
  | 'backend_ready'
  | 'local_backend_error'
  | 'local_no_owner'
  | 'not_found'

export interface ConsultationRecordDetailState {
  mode: ConsultationRecordDetailMode
  backendRecord: ConsultationDetailRecord | null
  localThread: ConsultationThread | null
}

export const loadConsultationRecordDetail = async (threadId?: string): Promise<ConsultationRecordDetailState> => {
  if (!threadId) {
    return {
      mode: 'not_found',
      backendRecord: null,
      localThread: null,
    }
  }

  const ownerId = getAnonymousUserId()
  const localThread = getConsultationThread(threadId)

  if (!ownerId) {
    return {
      mode: localThread ? 'local_no_owner' : 'not_found',
      backendRecord: null,
      localThread,
    }
  }

  try {
    return {
      mode: 'backend_ready',
      backendRecord: await getConsultationRecordDetail(ownerId, threadId),
      localThread: null,
    }
  } catch (error) {
    console.warn('Failed to load consultation detail from backend, using local fallback.', error)

    return {
      mode: localThread ? 'local_backend_error' : 'not_found',
      backendRecord: null,
      localThread,
    }
  }
}
```

- [ ] **Step 4: Run detail helper tests to verify they pass**

Run: `npm test -- src/records/ConsultationRecordDetailPage.test.tsx`
Expected: PASS for the new explicit detail modes.

- [ ] **Step 5: Commit**

```bash
git add src/records/recordDetailHelpers.ts src/records/ConsultationRecordDetailPage.test.tsx
git commit -m "test: define explicit record detail modes"
```

### Task 4: Render Source Messaging on Record Detail Page

**Files:**
- Modify: `src/records/ConsultationRecordDetailPage.tsx`
- Test: `src/records/ConsultationRecordDetailPage.test.tsx`

- [ ] **Step 1: Write the failing detail page tests for source-specific copy**

```tsx
it('renders cloud-source copy when backend detail is active', () => {
  getConsultationThread.mockReturnValue(null)

  vi.mocked(loadConsultationRecordDetail).mockResolvedValueOnce({
    mode: 'backend_ready',
    backendRecord: {
      threadId: 'thread-record',
      ownerId: 'anon_demo',
      method: 'liuyao',
      category: 'relationship',
      title: '后端标题',
      summary: '后端结论',
      isUnlocked: true,
      updatedAt: 2,
      createdAt: 1,
      detail: {
        verdict: { title: '结论', conclusion: '后端结论', confidence: '中等' },
        resultCard: null,
        whyThisMatters: null,
        evidence: { title: '术数依据', items: ['世爻受制'], explanation: '后端依据' },
        translation: { title: '白话解释', text: '后端白话' },
        actionLinks: [],
        timing: { title: '时间窗口', summary: '后端时间摘要', reasons: [], windows: [] },
        warnings: [],
      },
    },
    localThread: null,
  })

  const markup = renderPage()

  expect(markup).toContain('当前查看的是云端记录')
})

it('renders backend failure fallback copy when local detail is used after backend failure', () => {
  getConsultationThread.mockReturnValue(makeThread(true))

  vi.mocked(loadConsultationRecordDetail).mockResolvedValueOnce({
    mode: 'local_backend_error',
    backendRecord: null,
    localThread: makeThread(true),
  })

  const markup = renderPage()

  expect(markup).toContain('云端记录暂时不可用，当前显示的是本机记录')
})
```

- [ ] **Step 2: Run detail page tests to verify they fail**

Run: `npm test -- src/records/ConsultationRecordDetailPage.test.tsx`
Expected: FAIL because the detail page does not yet use explicit mode-based messaging.

- [ ] **Step 3: Update the detail page to consume explicit modes**

```tsx
const getDetailModeMessage = (mode: ConsultationRecordDetailState['mode']): string | null => {
  if (mode === 'backend_ready') {
    return '当前查看的是云端记录'
  }

  if (mode === 'local_backend_error') {
    return '云端记录暂时不可用，当前显示的是本机记录'
  }

  if (mode === 'local_no_owner') {
    return '当前查看的是本机记录'
  }

  return null
}

const isBackend = recordState.mode === 'backend_ready' && backendRecord !== null
const detailModeMessage = getDetailModeMessage(recordState.mode)

{detailModeMessage ? (
  <p className="mt-4 text-sm text-[#B8B8B8]">{detailModeMessage}</p>
) : null}
```

- [ ] **Step 4: Run detail page tests to verify they pass**

Run: `npm test -- src/records/ConsultationRecordDetailPage.test.tsx`
Expected: PASS with cloud/local detail messaging and no mixed-source assumptions.

- [ ] **Step 5: Commit**

```bash
git add src/records/ConsultationRecordDetailPage.tsx src/records/ConsultationRecordDetailPage.test.tsx
git commit -m "feat: clarify record detail source messaging"
```

### Task 5: Verify the Full Records Experience

**Files:**
- Modify: `src/records/recordsPageHelpers.test.ts`
- Modify: `src/records/ConsultationRecordsPage.test.tsx`
- Modify: `src/records/ConsultationRecordDetailPage.test.tsx`

- [ ] **Step 1: Add the final regression assertions for all required modes**

```ts
expect(state.mode).toBe('local_backend_empty_with_local')
expect(markup).toContain('当前仅发现本机记录，云端暂无可读记录')
expect(markup).toContain('当前查看的是云端记录')
expect(markup).toContain('当前查看的是本机记录')
```

- [ ] **Step 2: Run the targeted records test suite**

Run: `npm test -- src/records/recordsPageHelpers.test.ts src/records/ConsultationRecordsPage.test.tsx src/records/ConsultationRecordDetailPage.test.tsx`
Expected: PASS with all records helper and page scenarios covered.

- [ ] **Step 3: Run the full project test suite**

Run: `npm test`
Expected: PASS with no regressions outside the records flow.

- [ ] **Step 4: Run the production build**

Run: `npm run build`
Expected: PASS and generate the production bundle successfully.

- [ ] **Step 5: Commit**

```bash
git add src/records/recordsPageHelpers.test.ts src/records/ConsultationRecordsPage.test.tsx src/records/ConsultationRecordDetailPage.test.tsx
git commit -m "test: cover usable consultation sync states"
```

## Spec Coverage Check

- Product behavior principle “one page, one source” is covered by Task 4 cloud/local detail messaging and by keeping helper-selected single modes.
- `/records` list-mode distinctions are covered by Tasks 1 and 2.
- `/records/:threadId` cloud-first detail distinctions are covered by Tasks 3 and 4.
- Required copy and terminology normalization are covered by Tasks 2 and 4.
- Test and verification requirements are covered by Task 5.

## Self-Review

- Placeholder scan: no `TODO`, `TBD`, or vague “implement later” steps remain.
- Type consistency: `mode` naming is consistent across helper and page tasks.
- Scope check: plan stays inside frontend helper/page behavior and tests; it does not expand into auto-sync, backend API changes, or account work.
