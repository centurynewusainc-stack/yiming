# Share State File Persistence V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Persist anonymous users and share snapshots to disk so share links survive backend restarts, make `/share/:snapshotId` directly openable without SPA fallback, and add a minimal backend consultation sync placeholder without turning on full client sync.

**Architecture:** Keep the current in-memory Maps for fast runtime access, but add a `shareStore` persistence layer that loads/saves JSON under `backend/data/share-state.json`. Keep the frontend share flow intact, add a stronger backend HTML fallback for direct links, and introduce a minimal `/api/consultations/sync` placeholder model/API for future account-bound sync.

**Tech Stack:** Express backend, Node filesystem, React 19, Vite, Vitest, current anonymous/share frontend flow in `src/consultation/*`, backend module tests in `backend/modules/shareSnapshots.test.js`.

---

## File Structure

- Create: `backend/data/.gitkeep`
- Create: `backend/modules/shareStore.js`
- Modify: `backend/modules/shareSnapshots.js`
- Modify: `backend/modules/shareSnapshots.test.js`
- Create: `backend/modules/consultationSync.js`
- Modify: `backend/server.js`
- Modify: `src/consultation/shareApi.ts`
- Modify: `src/consultation/shareApi.test.ts`
- Modify: `src/consultation/PublicSharePage.tsx`
- Modify: `src/consultation/ReportPage.tsx`
- Modify: `src/records/ConsultationRecordDetailPage.tsx`

## Scope Boundary

This plan does not:

- Add real login
- Add SQLite or any external DB
- Turn `/records` into a backend-synced list
- Sync full messages, images, or complete reports
- Implement real expiry cleanup workers

## Verification Baseline

After each task, verify with:

- Backend tests: `node --test backend/modules/shareSnapshots.test.js` or repo-wide `npm run test`
- Frontend targeted tests where relevant
- `npm run build`
- Final pass: `npm run lint && npm run build && npm run test`

---

### Task 1: Add Failing Backend Persistence Tests

**Files:**
- Modify: `backend/modules/shareSnapshots.test.js`

- [ ] **Step 1: Add RED test for persisted snapshots surviving router recreation**

Append to `backend/modules/shareSnapshots.test.js`:

```js
it('restores anonymous users and snapshots from persisted state on a fresh app instance', async () => {
  const firstApp = createApp()

  const anonResponse = await request(firstApp).post('/api/anonymous-users')
  const ownerId = anonResponse.body.id

  const snapshotResponse = await request(firstApp)
    .post('/api/share-snapshots')
    .send({
      ownerId,
      threadId: 'thread_demo',
      snapshot: {
        title: '一份感情关系咨询摘要',
        methodLabel: '六爻占问',
        conclusion: '当前仍有牵连，但不宜急推关系。',
        basisSignals: ['世爻受制', '应爻不稳'],
        translation: '短期不适合直接摊牌。',
        action: '先稳定情绪。',
        timeline: '七天内先观察。',
        posterHook: '先稳住节奏，再看真实反馈',
      },
    })

  const secondApp = createApp()
  const restoredResponse = await request(secondApp).get(`/api/share-snapshots/${snapshotResponse.body.id}`)

  expect(restoredResponse.status).toBe(200)
  expect(restoredResponse.body.id).toBe(snapshotResponse.body.id)
})
```

- [ ] **Step 2: Add RED test for public share HTML containing bootstrap script**

Append:

```js
it('share fallback html includes a boot script for direct-open rendering', async () => {
  const app = createApp()
  const anonResponse = await request(app).post('/api/anonymous-users')
  const ownerId = anonResponse.body.id
  const snapshotResponse = await request(app)
    .post('/api/share-snapshots')
    .send({
      ownerId,
      threadId: 'thread_demo',
      snapshot: {
        title: '一份感情关系咨询摘要',
        methodLabel: '六爻占问',
        conclusion: '当前仍有牵连，但不宜急推关系。',
        basisSignals: ['世爻受制', '应爻不稳'],
        translation: '短期不适合直接摊牌。',
        action: '先稳定情绪。',
        timeline: '七天内先观察。',
        posterHook: '先稳住节奏，再看真实反馈',
      },
    })

  const response = await request(app).get(`/share/${snapshotResponse.body.id}`)

  expect(response.status).toBe(200)
  expect(response.text).toMatch(/script/)
  expect(response.text).toMatch(/share-root/)
})
```

- [ ] **Step 3: Run tests to verify RED**

Run:

```bash
cd backend && node --test modules/shareSnapshots.test.js
```

Expected: FAIL because persistence and HTML bootstrap script are not implemented yet.

- [ ] **Step 4: Commit**

Commit after Task 2 passes.

---

### Task 2: Implement File Persistence and Stronger Public HTML Fallback

**Files:**
- Create: `backend/data/.gitkeep`
- Create: `backend/modules/shareStore.js`
- Modify: `backend/modules/shareSnapshots.js`
- Modify: `backend/modules/shareSnapshots.test.js`

- [ ] **Step 1: Create `shareStore.js`**

Create `backend/modules/shareStore.js`:

```js
const fs = require('fs')
const path = require('path')

const dataDir = path.join(__dirname, '..', 'data')
const stateFile = path.join(dataDir, 'share-state.json')

function ensureDataDir() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true })
  }
}

function createEmptyState() {
  return {
    anonymousUsers: [],
    shareSnapshots: [],
  }
}

function loadShareState() {
  ensureDataDir()

  if (!fs.existsSync(stateFile)) {
    return createEmptyState()
  }

  try {
    const raw = fs.readFileSync(stateFile, 'utf8')
    const parsed = JSON.parse(raw)

    return {
      anonymousUsers: Array.isArray(parsed.anonymousUsers) ? parsed.anonymousUsers : [],
      shareSnapshots: Array.isArray(parsed.shareSnapshots) ? parsed.shareSnapshots : [],
    }
  } catch (error) {
    console.error('Failed to load share state, falling back to empty state:', error)
    return createEmptyState()
  }
}

function saveShareState(state) {
  ensureDataDir()
  fs.writeFileSync(stateFile, JSON.stringify(state, null, 2), 'utf8')
}

module.exports = { loadShareState, saveShareState }
```

- [ ] **Step 2: Create `backend/data/.gitkeep`**

Create an empty file at `backend/data/.gitkeep`.

- [ ] **Step 3: Wire persistence into `shareSnapshots.js`**

Modify `backend/modules/shareSnapshots.js`:

- import `loadShareState` and `saveShareState`
- initialize maps from `loadShareState()`
- add a helper to persist map contents after mutations

Add near the top:

```js
const { loadShareState, saveShareState } = require('./shareStore')

const initialState = loadShareState()
const anonymousUsers = new Map(initialState.anonymousUsers.map((user) => [user.id, user]))
const shareSnapshots = new Map(initialState.shareSnapshots.map((snapshot) => [snapshot.id, snapshot]))

const persistState = () => {
  saveShareState({
    anonymousUsers: Array.from(anonymousUsers.values()),
    shareSnapshots: Array.from(shareSnapshots.values()),
  })
}
```

Then call `persistState()` after:

- `anonymousUsers.set(...)`
- `shareSnapshots.set(...)`

- [ ] **Step 4: Strengthen the HTML fallback**

Replace `buildShareShell` in `backend/modules/shareSnapshots.js` with a version that includes a tiny bootstrap script which fetches `/api/share-snapshots/:id` and hydrates a simple read-only card when the SPA bundle is unavailable.

The HTML should include:

```html
<div id="share-root" data-snapshot-id="...">正在加载分享摘要...</div>
<script>
  const root = document.getElementById('share-root')
  const snapshotId = root?.dataset.snapshotId
  if (snapshotId) {
    fetch(`/api/share-snapshots/${snapshotId}`)
      .then((response) => response.ok ? response.json() : Promise.reject(new Error('快照不存在')))
      .then((snapshot) => {
        root.innerHTML = `...minimal safe HTML using title/conclusion/basisSignals/translation/action/timeline...`
      })
      .catch((error) => {
        root.textContent = error.message || '分享快照加载失败'
      })
  }
</script>
```

Do not inject unsafe fields; only use the sanitized public snapshot fields.

- [ ] **Step 5: Run tests to verify GREEN**

Run:

```bash
cd backend && node --test modules/shareSnapshots.test.js
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add backend/data/.gitkeep backend/modules/shareStore.js backend/modules/shareSnapshots.js backend/modules/shareSnapshots.test.js
git commit -m "feat: persist share state to disk"
```

---

### Task 3: Add Consultation Sync Placeholder Routes

**Files:**
- Create: `backend/modules/consultationSync.js`
- Modify: `backend/server.js`

- [ ] **Step 1: Create the placeholder sync module**

Create `backend/modules/consultationSync.js`:

```js
const express = require('express')

const consultationRecords = new Map()

const createId = (prefix) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`

function createConsultationSyncRouter() {
  const router = express.Router()

  router.post('/consultations/sync', (req, res) => {
    const { ownerId, thread } = req.body || {}

    if (
      typeof ownerId !== 'string' ||
      !thread ||
      typeof thread !== 'object' ||
      typeof thread.threadId !== 'string' ||
      typeof thread.method !== 'string' ||
      typeof thread.category !== 'string' ||
      typeof thread.title !== 'string' ||
      typeof thread.summary !== 'string'
    ) {
      return res.status(400).json({ error: 'Invalid consultation sync payload' })
    }

    const recordId = createId('consult')
    const now = Date.now()
    consultationRecords.set(thread.threadId, {
      id: recordId,
      ownerId,
      threadId: thread.threadId,
      method: thread.method,
      category: thread.category,
      title: thread.title,
      summary: thread.summary,
      createdAt: now,
      updatedAt: now,
    })

    res.status(201).json({ success: true, recordId })
  })

  router.get('/consultations/:threadId', (req, res) => {
    const record = consultationRecords.get(req.params.threadId)
    if (!record) {
      return res.status(404).json({ error: 'Consultation record not found' })
    }
    res.json(record)
  })

  router.get('/consultations', (req, res) => {
    const ownerId = req.query.ownerId
    const records = Array.from(consultationRecords.values()).filter((record) =>
      typeof ownerId === 'string' ? record.ownerId === ownerId : true,
    )
    res.json(records)
  })

  return router
}

module.exports = { createConsultationSyncRouter }
```

- [ ] **Step 2: Mount the sync module**

In `backend/server.js`, add:

```js
const { createConsultationSyncRouter } = require('./modules/consultationSync')
```

and mount:

```js
app.use('/api', createConsultationSyncRouter())
```

- [ ] **Step 3: Minimal smoke**

Verify syntax with:

```bash
cd backend && node --check modules/consultationSync.js && node --check server.js
```

Expected: no output.

- [ ] **Step 4: Commit**

```bash
git add backend/modules/consultationSync.js backend/server.js
git commit -m "feat: add consultation sync placeholder routes"
```

---

### Task 4: Align Public Snapshot API Types And User-Visible Error Feedback

**Files:**
- Modify: `src/consultation/shareApi.ts`
- Modify: `src/consultation/shareApi.test.ts`
- Modify: `src/consultation/ReportPage.tsx`
- Modify: `src/records/ConsultationRecordDetailPage.tsx`
- Modify: `src/consultation/PublicSharePage.tsx`

- [ ] **Step 1: Fix public snapshot type shape**

In `src/consultation/shareApi.ts`, change `ShareSnapshotRecord` to remove `ownerId` and `threadId`:

```ts
export interface ShareSnapshotRecord extends ShareSnapshotPayload {
  id: string
  createdAt: number
  expiresAt: number | null
}
```

Update `src/consultation/shareApi.test.ts` accordingly so the public GET fixture no longer includes or expects `ownerId` / `threadId`.

- [ ] **Step 2: Add visible error state to share actions**

In both `src/consultation/ReportPage.tsx` and `src/records/ConsultationRecordDetailPage.tsx`:

- add local `shareError` state
- on share failure, set a readable message such as `分享链接生成失败，请稍后重试`
- render it near the share button using `role="alert"`
- clear it on successful share

- [ ] **Step 3: Keep `PublicSharePage` error state explicit**

Ensure `src/consultation/PublicSharePage.tsx` keeps the current missing/invalid snapshot fallback and uses the backend-delivered sanitized shape only.

- [ ] **Step 4: Run frontend verification**

Run:

```bash
npm run test -- src/consultation/shareApi.test.ts src/core/anonymousUser.test.ts
npm run build
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/consultation/shareApi.ts src/consultation/shareApi.test.ts src/consultation/ReportPage.tsx src/records/ConsultationRecordDetailPage.tsx src/consultation/PublicSharePage.tsx
git commit -m "fix: harden public share flow"
```

---

## Self-Review Notes

- Spec coverage: The plan covers file persistence, share fallback HTML, sync placeholder routes, and frontend privacy/error alignment.
- Placeholder scan: No `TBD` or deferred placeholders remain.
- Type consistency: `ShareSnapshotPayload`, public `ShareSnapshotRecord`, and backend response shape are kept aligned.
