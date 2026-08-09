# Lightweight Share Snapshot And Anonymous User V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make share snapshots publicly retrievable across devices and introduce a lightweight anonymous user identity without requiring formal login.

**Architecture:** Add a tiny backend-backed identity and snapshot persistence layer while keeping local consultation storage in place. The frontend generates a stable anonymous user ID, creates sanitized share snapshots from threads, and consumes a new public `/share/:snapshotId` route that reads from the backend rather than local storage.

**Tech Stack:** React 19, TypeScript, Vite, existing local consultation storage in `src/consultation/storage.ts`, existing Express backend in `backend/server.js`, Vitest for frontend, minimal in-memory backend storage for v1.

---

## File Structure

- Create: `src/core/anonymousUser.ts`
  - frontend anonymous ID bootstrap and local persistence.
- Modify: `src/consultation/share.ts`
  - expose a backend-safe share snapshot payload builder.
- Modify: `src/consultation/SharePage.tsx`
  - support public snapshot route data.
- Create: `src/consultation/shareApi.ts`
  - frontend API helpers for anonymous users and share snapshots.
- Modify: `src/components/layout/MainContent.tsx`
  - add `/share/:snapshotId` route.
- Create: `src/consultation/PublicSharePage.tsx`
  - page that reads share snapshots from backend.
- Modify: `src/consultation/ReportPage.tsx` and/or `src/records/ConsultationRecordDetailPage.tsx`
  - change share CTA to create a backend snapshot before navigation.
- Create: `backend/modules/shareSnapshots.js`
  - in-memory anonymous user and snapshot storage + routes.
- Modify: `backend/server.js`
  - mount share snapshot routes.

## Scope Boundary

This plan does not:

- Add phone/wechat login
- Add real database persistence
- Add full consultation thread sync
- Add payment or subscription state
- Replace current local consultation storage

## Verification Baseline

After each task, verify with:

- Frontend tests: `npm run test -- src/consultation/share.test.ts`
- Backend smoke tests with `curl` or lightweight node scripts
- `npm run build`
- Final pass: `npm run lint && npm run build && npm run test`

---

### Task 1: Add Failing Tests For Anonymous User And Share Payloads

**Files:**
- Create: `src/core/anonymousUser.test.ts`
- Modify: `src/consultation/share.test.ts`

- [ ] **Step 1: Write anonymous user RED test**

Create `src/core/anonymousUser.test.ts`:

```ts
import { beforeEach, describe, expect, it } from 'vitest'
import { ensureAnonymousUserId, getAnonymousUserId } from './anonymousUser'

describe('anonymous user bootstrap', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('creates and persists an anonymous user id', () => {
    const id = ensureAnonymousUserId()

    expect(id).toMatch(/^anon_/)
    expect(getAnonymousUserId()).toBe(id)
  })
})
```

- [ ] **Step 2: Extend share payload RED test**

Append to `src/consultation/share.test.ts`:

```ts
it('builds a sanitized backend snapshot payload without leaking private fields', () => {
  const { buildShareSnapshotPayload } = require('./share')
  const payload = buildShareSnapshotPayload(makeThread())

  expect(payload.title).toBe('一份感情关系咨询摘要')
  expect(payload.methodLabel).toBe('六爻占问')
  expect(payload).not.toHaveProperty('background')
  expect(payload).not.toHaveProperty('analysis')
  expect(payload).not.toHaveProperty('messages')
})
```

- [ ] **Step 3: Run tests to verify RED**

Run:

```bash
npm run test -- src/core/anonymousUser.test.ts src/consultation/share.test.ts
```

Expected: FAIL because `anonymousUser.ts` and `buildShareSnapshotPayload` do not exist yet.

- [ ] **Step 4: Commit**

Commit after Task 2 passes.

---

### Task 2: Implement Frontend Anonymous User And Share Payload Helpers

**Files:**
- Create: `src/core/anonymousUser.ts`
- Modify: `src/consultation/share.ts`
- Modify: `src/core/anonymousUser.test.ts`
- Modify: `src/consultation/share.test.ts`

- [ ] **Step 1: Implement `anonymousUser.ts`**

Create `src/core/anonymousUser.ts`:

```ts
const STORAGE_KEY = 'zhouwenwang-anon-user-id'

const createId = (): string => `anon_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`

export const getAnonymousUserId = (): string | null => {
  const raw = localStorage.getItem(STORAGE_KEY)
  return raw && raw.trim().length > 0 ? raw : null
}

export const ensureAnonymousUserId = (): string => {
  const existing = getAnonymousUserId()
  if (existing) return existing

  const id = createId()
  localStorage.setItem(STORAGE_KEY, id)
  return id
}
```

- [ ] **Step 2: Add share snapshot payload builder**

In `src/consultation/share.ts`, add:

```ts
export interface ShareSnapshotPayload {
  title: string
  methodLabel: string
  conclusion: string
  basisSignals: string[]
  translation: string
  action: string
  timeline: string
  posterHook: string
}

export const buildShareSnapshotPayload = (thread: ConsultationThread): ShareSnapshotPayload => {
  const summary = buildShareSummary(thread)
  return {
    title: summary.title,
    methodLabel: summary.methodLabel,
    conclusion: summary.conclusion,
    basisSignals: summary.basisSignals,
    translation: summary.translation,
    action: summary.action,
    timeline: summary.timeline,
    posterHook: summary.posterHook,
  }
}
```

- [ ] **Step 3: Run tests to verify GREEN**

Run:

```bash
npm run test -- src/core/anonymousUser.test.ts src/consultation/share.test.ts
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/core/anonymousUser.ts src/core/anonymousUser.test.ts src/consultation/share.ts src/consultation/share.test.ts
git commit -m "feat: add anonymous user and share snapshot payload"
```

---

### Task 3: Add Backend Anonymous User And Share Snapshot Routes

**Files:**
- Create: `backend/modules/shareSnapshots.js`
- Modify: `backend/server.js`

- [ ] **Step 1: Create in-memory backend module**

Create `backend/modules/shareSnapshots.js`:

```js
const express = require('express')

const anonymousUsers = new Map()
const shareSnapshots = new Map()

const createId = (prefix) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`

function createShareSnapshotsRouter() {
  const router = express.Router()

  router.post('/anonymous-users', (req, res) => {
    const id = createId('anon')
    const now = Date.now()
    const user = { id, createdAt: now, lastActiveAt: now }
    anonymousUsers.set(id, user)
    res.status(201).json(user)
  })

  router.post('/share-snapshots', (req, res) => {
    const { ownerId, threadId, snapshot } = req.body || {}

    if (typeof ownerId !== 'string' || typeof threadId !== 'string' || !snapshot || typeof snapshot !== 'object') {
      return res.status(400).json({ error: 'Invalid share snapshot payload' })
    }

    const id = createId('snapshot')
    const record = {
      id,
      ownerId,
      threadId,
      ...snapshot,
      createdAt: Date.now(),
      expiresAt: null,
    }
    shareSnapshots.set(id, record)
    res.status(201).json({ id, sharePath: `/share/${id}` })
  })

  router.get('/share-snapshots/:snapshotId', (req, res) => {
    const snapshot = shareSnapshots.get(req.params.snapshotId)
    if (!snapshot) {
      return res.status(404).json({ error: 'Share snapshot not found' })
    }
    res.json(snapshot)
  })

  return router
}

module.exports = { createShareSnapshotsRouter }
```

- [ ] **Step 2: Mount backend router**

In `backend/server.js`, add near the other route setup:

```js
const { createShareSnapshotsRouter } = require('./modules/shareSnapshots')
```

and mount before the error handler:

```js
app.use('/api', createShareSnapshotsRouter())
```

- [ ] **Step 3: Backend smoke test**

Run from `backend/`:

```bash
npm start
```

In another terminal, manually verify:

```bash
curl -s -X POST http://localhost:3001/api/anonymous-users
```

Expected: JSON with `id`, `createdAt`, `lastActiveAt`.

- [ ] **Step 4: Commit**

```bash
git add backend/modules/shareSnapshots.js backend/server.js
git commit -m "feat: add anonymous user and share snapshot routes"
```

---

### Task 4: Add Frontend Share API And Public Share Page

**Files:**
- Create: `src/consultation/shareApi.ts`
- Create: `src/consultation/PublicSharePage.tsx`
- Modify: `src/consultation/SharePage.tsx`
- Modify: `src/components/layout/MainContent.tsx`
- Modify: `src/consultation/ReportPage.tsx`
- Modify: `src/records/ConsultationRecordDetailPage.tsx`

- [ ] **Step 1: Create frontend API helpers**

Create `src/consultation/shareApi.ts`:

```ts
import type { ShareSnapshotPayload } from './share'

const API_BASE = 'http://localhost:3001/api'

export interface AnonymousUserRecord {
  id: string
  createdAt: number
  lastActiveAt: number
}

export interface ShareSnapshotRecord extends ShareSnapshotPayload {
  id: string
  ownerId: string
  threadId: string
  createdAt: number
  expiresAt: number | null
}

export const createAnonymousUser = async (): Promise<AnonymousUserRecord> => {
  const response = await fetch(`${API_BASE}/anonymous-users`, { method: 'POST' })
  if (!response.ok) throw new Error('匿名用户创建失败')
  return response.json()
}

export const createShareSnapshot = async (ownerId: string, threadId: string, snapshot: ShareSnapshotPayload) => {
  const response = await fetch(`${API_BASE}/share-snapshots`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ownerId, threadId, snapshot }),
  })
  if (!response.ok) throw new Error('分享快照创建失败')
  return response.json() as Promise<{ id: string; sharePath: string }>
}

export const getShareSnapshot = async (snapshotId: string): Promise<ShareSnapshotRecord> => {
  const response = await fetch(`${API_BASE}/share-snapshots/${snapshotId}`)
  if (!response.ok) throw new Error('分享快照不存在')
  return response.json()
}
```

- [ ] **Step 2: Create public share page**

Create `src/consultation/PublicSharePage.tsx` that:

- reads `snapshotId` from params
- fetches the snapshot on mount
- shows loading / error / loaded states
- renders the same visual card structure currently used by `SharePage.tsx`

Use `SharePage.tsx` content structure as the template, but data comes from backend snapshot instead of local thread.

- [ ] **Step 3: Switch share creation flow**

Update `ReportPage.tsx` and `ConsultationRecordDetailPage.tsx` share CTA behavior:

- Ensure an anonymous ID exists via `ensureAnonymousUserId()`
- Build a snapshot payload with `buildShareSnapshotPayload(thread)`
- Call `createShareSnapshot(ownerId, thread.id, payload)`
- Navigate to `sharePath`

If you want to keep the current local preview route temporarily, rename the button labels clearly (e.g. “生成可分享链接”), but the public flow should target `/share/:snapshotId`.

- [ ] **Step 4: Add public route**

In `src/components/layout/MainContent.tsx`, add a route:

```tsx
<Route path="/share/:snapshotId" element={<PublicSharePage />} />
```

- [ ] **Step 5: Build and manually verify**

Run frontend and backend, then manually test:

1. Open a local consultation report
2. Click share
3. Confirm navigation to `/share/:snapshotId`
4. Copy that path into another browser/profile and verify it loads

- [ ] **Step 6: Commit**

```bash
git add src/core/anonymousUser.ts src/consultation/shareApi.ts src/consultation/PublicSharePage.tsx src/consultation/SharePage.tsx src/components/layout/MainContent.tsx src/consultation/ReportPage.tsx src/records/ConsultationRecordDetailPage.tsx
git commit -m "feat: add public share snapshot flow"
```

---

## Self-Review Notes

- Spec coverage: The plan covers anonymous user bootstrap, share snapshot payloads, backend routes, and a public share page.
- Placeholder scan: No `TBD` or deferred placeholders remain.
- Type consistency: `ShareSnapshotPayload`, `AnonymousUserRecord`, and `ShareSnapshotRecord` are named consistently across frontend and backend.
