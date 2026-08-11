# Yiming Source Compliance Remediation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove or independently reimplement every known source-ambiguous Yiming file while preserving all public routes, user data, deterministic calculations, AI contracts, and visible product capabilities.

**Architecture:** Freeze observable contracts first, then replace risky assets, infrastructure, deterministic facades, and active pages behind those contracts. A manifest-backed source-independence gate prevents known identical files from returning, while compatibility tests protect local data and route behavior.

**Tech Stack:** React 19, TypeScript 5.8, Vite 6, Vitest 3, Testing Library, Zustand, SVG/CSS animation, Node.js 22, GitHub Actions.

## Global Constraints

- Do not rely on the Yiming root MIT license to cover source-ambiguous files.
- Do not remove a public route or user-visible divination capability to simplify remediation.
- Do not rename current localStorage, IndexedDB, backend, AI request, or report fields.
- Do not change deterministic divination rules or move deterministic calculation into an LLM prompt.
- Do not mix the unmerged DeepSeek branch history into this remediation branch; preserve the existing AI provider contract and add a regression check.
- Replace the five divination videos with local, original SVG/CSS progress visuals that honor `prefers-reduced-motion`.
- Do not introduce new production dependencies or major dependency upgrades.
- Every behavior change follows red-green-refactor; configuration-only deletions are verified by the source gate, lint, tests, and build.
- Every material batch is committed separately so it can be reverted independently.

---

### Task 1: Establish the source-independence gate and frozen inventory

**Files:**
- Create: `scripts/compliance/source-baseline.json`
- Create: `scripts/compliance/sourceIndependence.mjs`
- Create: `scripts/compliance/sourceIndependence.test.mjs`
- Modify: `package.json`
- Modify: `../.github/workflows/quality.yml`

**Interfaces:**
- Consumes: repository root path and `source-baseline.json` with `upstream`, `forbiddenPaths`, and `forbiddenSha256` fields.
- Produces: `verifySourceIndependence({ repoRoot, manifest }) -> { violations: ComplianceViolation[] }` and `npm run compliance:check`.

- [ ] **Step 1: Write failing manifest and verifier tests**

```js
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { sha256Text, verifySourceIndependence } from './sourceIndependence.mjs'

test('reports a restored forbidden path and an upstream-identical hash', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'yiming-compliance-'))
  await mkdir(path.join(root, 'public'), { recursive: true })
  await writeFile(path.join(root, 'public/old.mp4'), 'old-video')
  await writeFile(path.join(root, 'active.ts'), 'same-source')
  const result = await verifySourceIndependence({
    repoRoot: root,
    manifest: {
      forbiddenPaths: ['public/old.mp4'],
      forbiddenSha256: [{ path: 'upstream.ts', sha256: sha256Text('same-source') }],
    },
  })
  assert.deepEqual(result.violations.map((item) => item.kind).sort(), ['forbidden-hash', 'forbidden-path'])
})

test('accepts independently implemented files', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'yiming-compliance-'))
  await writeFile(path.join(root, 'active.ts'), 'independent implementation')
  const result = await verifySourceIndependence({
    repoRoot: root,
    manifest: { forbiddenPaths: [], forbiddenSha256: [{ path: 'upstream.ts', sha256: sha256Text('same-source') }] },
  })
  assert.equal(result.violations.length, 0)
})
```

- [ ] **Step 2: Run the focused test and verify RED**

Run: `node --test scripts/compliance/sourceIndependence.test.mjs`

Expected: FAIL because `sourceIndependence.mjs` does not exist.

- [ ] **Step 3: Implement the verifier and checked-in baseline**

```js
export const sha256Text = (value) => createHash('sha256').update(value).digest('hex')

export async function verifySourceIndependence({ repoRoot, manifest }) {
  const violations = []
  for (const relativePath of manifest.forbiddenPaths ?? []) {
    if (await exists(path.join(repoRoot, relativePath))) violations.push({ kind: 'forbidden-path', path: relativePath })
  }
  const blocked = new Set((manifest.forbiddenSha256 ?? []).map((item) => item.sha256))
  for (const relativePath of await listTrackedCandidateFiles(repoRoot)) {
    const digest = await sha256File(path.join(repoRoot, relativePath))
    if (blocked.has(digest)) violations.push({ kind: 'forbidden-hash', path: relativePath })
  }
  return { violations }
}
```

The manifest records `https://github.com/gaoxt/zhouwenwang` at commit `8bd671b6a2a9634feb6a1956841cfa27bd89fc66`, every known exact hash, and the exact paths scheduled for deletion. Add `"compliance:report": "node scripts/compliance/sourceIndependence.mjs --report"` and `"compliance:check": "node scripts/compliance/sourceIndependence.mjs --check"` to `package.json`. Add the blocking `compliance:check` step to `quality.yml`; it becomes green when Tasks 2–7 have removed every listed violation.

- [ ] **Step 4: Run focused verification and commit**

Run: `node --test scripts/compliance/sourceIndependence.test.mjs && npm run compliance:report`

Expected: tests PASS; the report lists the current known violations and exits 0. `npm run compliance:check` must exit nonzero until later tasks remove the violations.

Commit: `test: add source independence inventory`

---

### Task 2: Replace source-ambiguous videos, icons, and master configuration

**Files:**
- Create: `src/components/ambient/MethodProgressVisual.tsx`
- Create: `src/components/ambient/MethodProgressVisual.test.tsx`
- Create: `src/components/ambient/methodProgressVisual.css`
- Rewrite: `public/icon.svg`
- Rewrite: `public/masters/config.json`
- Modify: `index.html`
- Modify: `src/games/bazi/BaZiPage.tsx`
- Modify: `src/games/liuyao/LiuYaoPage.tsx`
- Modify: `src/games/qimen/QiMenPage.tsx`
- Modify: `src/games/palmistry/PalmistryPage.tsx`
- Modify: `src/games/zhougong/ZhouGongPage.tsx`
- Delete: `public/bazi.mp4`
- Delete: `public/liuyao.mp4`
- Delete: `public/qimen.mp4`
- Delete: `public/palmistry.mp4`
- Delete: `public/zhougong.mp4`
- Delete: `public/icon.png`
- Delete: `public/vite.svg`
- Delete: `src/assets/react.svg`

**Interfaces:**
- Consumes: `method: 'bazi' | 'liuyao' | 'qimen' | 'palmistry' | 'zhougong'`, `label?: string`.
- Produces: accessible `MethodProgressVisual` with no network media dependency.

- [ ] **Step 1: Write the progress visual behavior test**

```tsx
it('renders an accessible original progress visual without video media', () => {
  const { container } = render(<MethodProgressVisual method="qimen" label="正在排布九宫" />)
  expect(screen.getByRole('status')).toHaveAccessibleName('正在排布九宫')
  expect(container.querySelector('svg')).not.toBeNull()
  expect(container.querySelector('video, source')).toBeNull()
})
```

- [ ] **Step 2: Verify RED**

Run: `npx vitest run src/components/ambient/MethodProgressVisual.test.tsx`

Expected: FAIL because the component does not exist.

- [ ] **Step 3: Implement original SVG/CSS geometry**

Create a three-ring celestial glyph with method-specific line geometry, `role="status"`, `aria-label`, a static reduced-motion state, and CSS keyframes limited to opacity and transform. Replace each page's `<video>` block with the new component and remove `getVideoPath` imports that become unused.

- [ ] **Step 4: Replace and document local assets**

Rebuild `public/icon.svg` as a Yiming-owned compass/star mark using only authored paths and gradients. Change the favicon to `/icon.svg`. Rewrite master configuration descriptions and references while preserving the current JSON schema consumed by `src/masters/service.ts`.

- [ ] **Step 5: Delete the binaries and verify**

Run: `npx vitest run src/components/ambient/MethodProgressVisual.test.tsx src/masters && rg -n "(bazi|liuyao|qimen|palmistry|zhougong)\.mp4|icon\.png|vite\.svg|react\.svg" src public index.html`

Expected: tests PASS and `rg` returns no runtime reference.

Commit: `refactor: replace ambiguous media with original visuals`

---

### Task 3: Independently reimplement storage and history compatibility

**Files:**
- Rewrite: `src/core/storage.ts`
- Rewrite: `src/core/history.ts`
- Modify: `src/core/storage.test.ts`
- Modify: `src/core/history.test.ts`

**Interfaces:**
- Preserves: `getItem`, `setItem`, `removeItem`, `clearAllAppData`, `getStorageInfo`, `setMultipleItems`, `getMultipleItems`.
- Preserves: `sanitizeHistoryRecord`, `addRecord`, `getRecords`, `getAllRecords`, `clearHistory`, `forceCleanAllHistory`, `getHistoryStats`, `findRecordById`, `deleteRecord`, `isHistoryAvailable`.

- [ ] **Step 1: Add legacy-shape and failure-safety tests**

```ts
it('keeps unrelated app data when a legacy record container is malformed', async () => {
  localStorage.setItem(StorageKeys.DIVINATION_RECORDS, '{invalid')
  localStorage.setItem(StorageKeys.SETTINGS, JSON.stringify({ theme: 'dark' }))
  await expect(getAllRecords()).resolves.toEqual([])
  expect(getItem(StorageKeys.SETTINGS).data).toEqual({ theme: 'dark' })
  expect(localStorage.getItem(StorageKeys.DIVINATION_RECORDS)).toBe('{invalid')
})

it('orders records newest-first and limits each method to one hundred', async () => {
  for (let index = 0; index < 105; index += 1) {
    await addRecord({ id: `r-${index}`, type: 'liuyao', timestamp: index, data: {}, master: null })
  }
  const records = await getRecords('liuyao')
  expect(records).toHaveLength(100)
  expect(records[0]?.id).toBe('r-104')
})
```

- [ ] **Step 2: Freeze the compatibility baseline, then verify RED**

Run: `npx vitest run src/core/storage.test.ts src/core/history.test.ts`

Expected: the characterization tests PASS on the current implementation. Remove the two source-ambiguous implementation files and rerun; compilation must FAIL because their exports are missing. That failure is RED for the independent replacement.

- [ ] **Step 3: Implement storage adapters without copying the old structure**

Use small private units: `readRaw`, `decodeJson`, `writeJson`, `resolveStorageKey`, `parseHistoryEnvelope`, and `writeHistoryEnvelope`. Read current and legacy keys, migrate only after successful decoding, never delete malformed payloads, and retain the existing exported signatures.

- [ ] **Step 4: Verify and commit**

Run: `npx vitest run src/core/storage.test.ts src/core/history.test.ts src/consultation/storage.test.ts`

Expected: all focused tests PASS.

Commit: `refactor: independently rebuild persistent history`

---

### Task 4: Independently reimplement application shell utilities and shared components

**Files:**
- Rewrite: `src/App.tsx`
- Rewrite: `src/main.tsx`
- Rewrite: `src/core/quickQuestions.ts`
- Rewrite: `src/utils/url.ts`
- Rewrite: `src/components/common/ErrorToast.tsx`
- Rewrite: `src/components/common/MarqueeNotification.tsx`
- Rewrite: `src/components/common/TypewriterText.tsx`
- Rewrite: `src/components/common/useAutoScroll.ts`
- Rewrite: `src/components/layout/index.ts`
- Create: `src/core/quickQuestions.test.ts`
- Create: `src/utils/url.test.ts`
- Create: `src/components/common/CommonInteraction.test.tsx`
- Create: `src/App.test.tsx`

**Interfaces:**
- Preserves all current exports and component props discovered from importers.
- `App` continues to render the existing `Layout`; `main.tsx` continues to mount under StrictMode and `RouteErrorBoundary`.

- [ ] **Step 1: Add contract tests before rewriting**

```ts
it('returns unique questions from the requested category', () => {
  const questions = getRandomQuestions('liuyao', 3)
  expect(questions).toHaveLength(3)
  expect(new Set(questions).size).toBe(3)
  expect(questions.every((text) => text.trim().length > 0)).toBe(true)
})

it('uses the configured backend URL and removes a trailing slash', () => {
  expect(getDynamicServerUrl()).toBe(`${window.location.protocol}//${window.location.hostname}:3001`)
})
```

```tsx
it('dismisses an error toast and stops typewriter timers on unmount', async () => {
  const onClose = vi.fn()
  const { unmount } = render(<ErrorToast isVisible message="连接失败" onClose={onClose} />)
  await userEvent.click(screen.getByRole('button', { name: '关闭' }))
  expect(onClose).toHaveBeenCalledOnce()
  unmount()
  expect(vi.getTimerCount()).toBe(0)
})
```

- [ ] **Step 2: Verify RED**

Run: `npx vitest run src/core/quickQuestions.test.ts src/utils/url.test.ts src/components/common/CommonInteraction.test.tsx src/App.test.tsx`

Expected: the characterization assertions PASS on the current implementation. Then remove the source-ambiguous implementations from the working tree and rerun; compilation must FAIL because the preserved exports are missing. That missing-export failure is RED for the independent implementation.

- [ ] **Step 3: Reimplement by public contract**

Use data-only question catalogs, explicit URL normalization, effect cleanup for timers/listeners, semantic dismiss buttons, and a minimal app bootstrap. Do not retain old control-flow or JSX layout merely with renamed variables.

- [ ] **Step 4: Verify importer compatibility and commit**

Run: `npx vitest run src/core/quickQuestions.test.ts src/utils/url.test.ts src/components/common/CommonInteraction.test.tsx src/App.test.tsx src/components/shell/AppShell.test.tsx`

Expected: all focused tests PASS.

Commit: `refactor: independently rebuild app shell utilities`

---

### Task 5: Rebuild deterministic game facades from Yiming-owned engines

**Files:**
- Rewrite: `src/games/bazi/logic.ts`
- Rewrite: `src/games/liuyao/logic.ts`
- Rewrite: `src/games/qimen/logic.ts`
- Rewrite: `src/games/zhougong/logic.ts`
- Rewrite: `src/games/lifekline/logic.ts`
- Rewrite: `src/games/qinshi/types.ts`
- Rewrite: `src/games/qinshi/logic.ts`
- Rewrite: `src/games/qinshi/prompts.ts`
- Create: `src/games/gameFacadeContracts.test.ts`
- Create: `src/games/qinshi/logic.test.ts`
- Modify: existing method golden-path tests only to add cases, never to weaken assertions.

**Interfaces:**
- Preserves all currently exported constants, types, and functions listed by TypeScript importers.
- Delegates deterministic work to existing Yiming-owned engine modules such as `bazi/engine`, `liuyao/najia`, `qimen/timeBase`, and specialized report anchors.

- [ ] **Step 1: Freeze representative outputs**

```ts
it('keeps deterministic method facades structured and non-empty', () => {
  const bazi = generateBaZiChart({
    name: '阿尔伯特·爱因斯坦',
    gender: '男',
    birthDate: new Date('1879-03-14T11:30:00+01:00'),
    isLunar: false,
    birthTime: 11,
  })
  expect(formatBaZiChart(bazi).split(' ')).toHaveLength(4)
  const liuyao = generateHexagram(new Date('2026-08-10T12:00:00+08:00'))
  expect(liuyao.yaos).toHaveLength(6)
  const qimen = generateQiMenChart(new Date('2026-08-10T12:00:00+08:00'))
  expect(qimen.palaces).toHaveLength(9)
})
```

```ts
it('rejects unsupported image input without reading it', () => {
  const file = new File(['x'], 'portrait.txt', { type: 'text/plain' })
  expect(validateImageFile(file)).toEqual({ isValid: false, error: expect.any(String) })
})
```

- [ ] **Step 2: Verify contract tests before replacement**

Run: `npx vitest run src/games/gameFacadeContracts.test.ts src/games/qinshi/logic.test.ts`

Expected: characterization tests PASS on the current implementation. Delete one target facade before rewriting it and rerun its focused test; compilation must FAIL on the missing exports. Implement that facade from Yiming-owned helpers, verify GREEN, and repeat method by method.

- [ ] **Step 3: Replace facades one method at a time**

For each method, remove the old file and create a new implementation that composes independent engine helpers. Run that method's focused and golden-path tests immediately before moving to the next method. Keep AI prose out of deterministic result construction.

- [ ] **Step 4: Run the method quality suite and commit**

Run: `npm run quality:check && npx vitest run src/games/gameFacadeContracts.test.ts src/games/qinshi/logic.test.ts src/games/lifekline/logic.test.ts src/games/zhougong/analyzeDream.test.ts`

Expected: all method and quality tests PASS.

Commit: `refactor: independently rebuild divination facades`

---

### Task 6: Independently rebuild active game pages without route loss

**Files:**
- Rewrite: `src/games/bazi/BaZiPage.tsx`
- Rewrite: `src/games/liuyao/LiuYaoPage.tsx`
- Rewrite: `src/games/qimen/QiMenPage.tsx`
- Rewrite: `src/games/palmistry/PalmistryPage.tsx`
- Rewrite: `src/games/zhougong/ZhouGongPage.tsx`
- Rewrite: `src/games/lifekline/LifeKlinePage.tsx`
- Rewrite: `src/games/lifekline/components/LifeKlineMarkdown.tsx`
- Rewrite: `src/games/lifekline/components/KlineChart.tsx`
- Rewrite: `src/games/qinshi/QinShiPage.tsx`
- Rewrite: `src/games/index.ts`
- Rewrite: per-method `index.ts` files in the affected folders.
- Create: `src/games/gamePages.contract.test.tsx`

**Interfaces:**
- Preserves lazy-load exports consumed by `src/components/layout/MainContent.tsx`.
- Preserves start, validate, calculate/upload, AI analysis, save-history, retry, and result-display actions for each page.

- [ ] **Step 1: Add route/page interaction contracts**

```tsx
it.each([
  ['bazi', BaZiPage],
  ['liuyao', LiuYaoPage],
  ['qimen', QiMenPage],
  ['palmistry', PalmistryPage],
  ['zhougong', ZhouGongPage],
  ['lifekline', LifeKlinePage],
  ['qinshi', QinShiPage],
])('%s page renders its primary action without a video dependency', (_, Page) => {
  const { container } = render(<Page />)
  expect(screen.getAllByRole('button').length).toBeGreaterThan(0)
  expect(container.querySelector('video, source')).toBeNull()
})
```

Add one interaction case per page: valid birth submission for Bazi/Life Kline, deterministic start for Liuyao/Qimen, valid image preview for Palmistry/Qinshi, and dream text analysis for Zhougong. Mock only network AI boundaries, not deterministic logic.

- [ ] **Step 2: Verify RED for removed media and rewritten semantics**

Run: `npx vitest run src/games/gamePages.contract.test.tsx`

Expected: current video-backed pages FAIL the no-video contract.

- [ ] **Step 3: Rebuild one page at a time**

Each page uses existing Yiming shell/form/result components, the Task 2 progress visual, Task 5 structured facades, and current history/AI services. Preserve visible fields and actions but replace the source structure and wording independently. Keep each page's local state explicit and abort stale async results on unmount.

- [ ] **Step 4: Verify routing and consultation integration**

Run: `npx vitest run src/games/gamePages.contract.test.tsx src/pages/HomePage.test.tsx src/portals/portalPages.test.tsx src/consultation/MethodReadingBoundary.test.tsx src/consultation/ReportPage.test.tsx`

Expected: all route and integration tests PASS.

Commit: `refactor: independently rebuild active method pages`

---

### Task 7: Remove unused legacy files and independently regenerate project configuration

**Files:**
- Delete: `gradio_client/backend_tester.py`
- Delete: `gradio_client/config.py`
- Delete: `gradio_client/requirements.txt`
- Delete: `gradio_client/start.py`
- Delete: unused exact-match files under `public/img/` after zero-import verification.
- Rewrite: `ecosystem.config.cjs`
- Rewrite: `eslint.config.js`
- Rewrite: `tsconfig.json`
- Rewrite: `tsconfig.node.json`
- Modify: `package.json`
- Regenerate: `package-lock.json`
- Create: `docs/OPEN_SOURCE_PROVENANCE.md`
- Modify: `README.md`
- Modify: `../README.md`

**Interfaces:**
- Preserves `npm run dev`, `build`, `lint`, `test`, `quality:check`, `pm2:dev`, and knowledge scripts.
- Preserves current Node 22 CI compatibility and Vite/TypeScript module resolution.

- [ ] **Step 1: Prove deletion candidates are unused**

Run: `rg -n "gradio_client|img/(home|k1|k2|liuyao|palmistry|qimen)\.png" . --glob '!node_modules/**' --glob '!docs/superpowers/**'`

Expected: no runtime or build import; documentation references are either removed or replaced with Yiming-owned screenshots.

- [ ] **Step 2: Rebuild configuration from actual project requirements**

Create a solution `tsconfig.json` containing only references to `tsconfig.app.json` and `tsconfig.node.json`; define Node/Vite script checking in `tsconfig.node.json`; keep ESLint's current React hooks and refresh rules but reconstruct the config from installed packages and actual source globs. Remove unused dependencies only when `rg` and build both prove they are unused; do not upgrade versions.

- [ ] **Step 3: Regenerate the lockfile and provenance document**

Run: `npm install --package-lock-only`

Document the audited upstream URL and commit, removal/reimplementation policy, original-asset rule, source-gate command, and explicit statement that Yiming's MIT license covers only Yiming-owned content.

- [ ] **Step 4: Verify configuration and commit**

Run: `npm run lint && npm run build && npm run compliance:check`

Expected: all commands exit 0 and the source gate reports no violation.

Commit: `chore: remove ambiguous legacy sources`

---

### Task 8: Full regression, source audit, security review, PR, and protected merge

**Files:**
- Modify only files required to fix failures proven by this task.
- Update: `scripts/compliance/source-baseline.json` disposition entries after final verification.

**Interfaces:**
- Produces a reviewable PR with test evidence, risk notes, rollback instructions, and a clean known-upstream comparison.

- [ ] **Step 1: Run the complete local quality sequence**

Run:

```bash
npm ci
npm ci --prefix backend
npm run knowledge:build
git diff --exit-code -- src/knowledge/generated/knowledge-chunks.json src/knowledge/generated/knowledge-topics.json
npm run compliance:check
npm run lint
npm run quality:check
npm test
npm run build
```

Expected: every command exits 0; generated knowledge artifacts are unchanged.

- [ ] **Step 2: Re-run the upstream comparison**

Compare all tracked candidate files against the audited upstream checkout by SHA-256 and inspect high-similarity active files. Expected: no unexplained exact active source or binary match; standard empty declarations and generated lock metadata are excluded only with a written reason.

- [ ] **Step 3: Perform user-visible smoke verification**

Start the backend and Vite app locally. Verify an Einstein profile and a fresh ordinary profile across home, chart, annual trend, career, relationship, consultation, report, history, and share routes. Confirm no request for deleted media and no data reset.

- [ ] **Step 4: Review the final diff and secret scan**

Run: `git diff origin/main...HEAD --check && git status --short && git grep -nE '(sk-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{20,})' -- ':!package-lock.json' ':!docs/superpowers/**'`

Expected: diff check clean, worktree clean after commits, secret scan empty.

- [ ] **Step 5: Push, create PR, and wait for protected checks**

Push `agent/compliance-independent-rewrite`, create a PR to `main`, include all verification evidence and rollback by batch commit. Required checks: `verify`, CodeQL, and source-independence gate.

- [ ] **Step 6: Merge and verify remote main**

After review conversations and required checks pass, merge through the protected PR. Fetch `origin/main` into a fresh checkout and rerun `npm ci`, `npm run compliance:check`, `npm test`, and `npm run build` before reporting completion.

Commit for any verification-only fixes: `fix: close compliance verification gaps`
