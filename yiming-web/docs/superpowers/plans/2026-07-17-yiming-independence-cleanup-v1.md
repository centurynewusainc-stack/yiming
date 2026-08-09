# Yiming Independence Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Align `yiming/` documentation and package metadata so the project is clearly treated as an independent app without changing runtime behavior or existing local user data.

**Architecture:** Keep the change surface intentionally narrow: update developer-facing docs and front/backend package metadata, while preserving runtime storage keys and Electron packaging identifiers. Verify with the existing lint, build, and test commands so the cleanup stays behavior-neutral.

**Tech Stack:** Markdown docs, npm package metadata, React 19 + TypeScript + Vite frontend, Express backend, Vitest, ESLint.

---

## File Structure

- Modify: `README.md`
  - replace template/legacy project instructions with `yiming`-accurate entry and startup guidance.
- Modify: `TROUBLESHOOTING.md`
  - fix directory instructions and any misleading project name references.
- Modify: `backend/README.md`
  - align backend startup docs with `yiming/backend` as the active backend.
- Modify: `package.json`
  - rename frontend package metadata so it no longer claims to be `zhouwenwang-divination`.
- Modify: `backend/package.json`
  - rename backend package metadata and description to match `yiming` independence.

## Scope Boundary

This plan does not:

- Rename localStorage keys such as `zhouwenwang-app-store`
- Rename `zhouwenwang-consultation-threads`
- Change Electron `appId` or `productName`
- Change frontend or backend product behavior

## Verification Baseline

After each task, verify with:

- Targeted content checks via tests or file review when applicable
- `npm run lint`
- `npm run build`
- `npm run test`

---

### Task 1: Rename Package Metadata Safely

**Files:**
- Modify: `package.json`
- Modify: `backend/package.json`

- [ ] **Step 1: Write the failing test**

Create a temporary assertion by extending package metadata coverage in an inline Vitest file or a small package metadata test.

Create `src/packageMetadata.test.ts` with:

```ts
import { describe, expect, it } from 'vitest'
import frontendPackage from '../package.json'
import backendPackage from '../backend/package.json'

describe('package metadata', () => {
  it('uses yiming-specific package names and descriptions', () => {
    expect(frontendPackage.name).not.toBe('zhouwenwang-divination')
    expect(backendPackage.name).not.toBe('zhouwenwang-divination-backend')
    expect(String(frontendPackage.description ?? '')).toContain('yiming')
    expect(String(backendPackage.description ?? '')).toContain('yiming')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/packageMetadata.test.ts`

Expected: FAIL because both package names still use `zhouwenwang-*` and descriptions do not contain `yiming`.

- [ ] **Step 3: Write minimal implementation**

Update `package.json` and `backend/package.json`:

```json
{
  "name": "yiming-frontend",
  "description": "yiming frontend application"
}
```

```json
{
  "name": "yiming-backend",
  "description": "yiming backend API service"
}
```

Keep all scripts and dependency blocks unchanged.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- src/packageMetadata.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add package.json backend/package.json src/packageMetadata.test.ts
git commit -m "chore: align yiming package metadata"
```

---

### Task 2: Replace Legacy Frontend Entry Docs

**Files:**
- Modify: `README.md`
- Test: `src/packageMetadata.test.ts`

- [ ] **Step 1: Write the failing test**

Extend `src/packageMetadata.test.ts`:

```ts
import fs from 'node:fs'
import path from 'node:path'

it('frontend docs point to yiming instead of zhouwenwang-divination', () => {
  const readme = fs.readFileSync(path.join(process.cwd(), 'README.md'), 'utf8')

  expect(readme).not.toContain('cd zhouwenwang-divination')
  expect(readme).toContain('yiming')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/packageMetadata.test.ts`

Expected: FAIL because `README.md` still contains `cd zhouwenwang-divination` and template-era content.

- [ ] **Step 3: Write minimal implementation**

Rewrite the important parts of `README.md` so it:

- identifies `yiming` as the active frontend project
- removes generic Vite template boilerplate
- updates install/start commands to run from `yiming/`
- keeps only currently true setup guidance

Minimum required command section:

```md
## 安装和运行

```bash
npm install
npm run dev
```

如需后端服务：

```bash
cd backend
npm install
npm run dev
```
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- src/packageMetadata.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add README.md src/packageMetadata.test.ts
git commit -m "docs: align yiming frontend readme"
```

---

### Task 3: Fix Troubleshooting And Backend Docs

**Files:**
- Modify: `TROUBLESHOOTING.md`
- Modify: `backend/README.md`
- Test: `src/packageMetadata.test.ts`

- [ ] **Step 1: Write the failing test**

Extend `src/packageMetadata.test.ts`:

```ts
it('troubleshooting and backend docs no longer point to zhouwenwang-divination root', () => {
  const troubleshooting = fs.readFileSync(path.join(process.cwd(), 'TROUBLESHOOTING.md'), 'utf8')
  const backendReadme = fs.readFileSync(path.join(process.cwd(), 'backend', 'README.md'), 'utf8')

  expect(troubleshooting).not.toContain('cd zhouwenwang-divination')
  expect(backendReadme).not.toContain('cd zhouwenwang-divination')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/packageMetadata.test.ts`

Expected: FAIL because both docs still reference the legacy root directory.

- [ ] **Step 3: Write minimal implementation**

Update:

- `TROUBLESHOOTING.md` to use `cd yiming` or “项目根目录” wording
- `backend/README.md` to describe backend commands from `yiming/backend`

Prefer instructions like:

```md
在项目根目录 `yiming/` 中运行前端命令。
如需进入后端，请执行：

```bash
cd backend
npm install
npm run dev
```
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- src/packageMetadata.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add TROUBLESHOOTING.md backend/README.md src/packageMetadata.test.ts
git commit -m "docs: fix yiming independent run instructions"
```

---

### Task 4: Final Verification And Cleanup

**Files:**
- Modify: `src/packageMetadata.test.ts`

- [ ] **Step 1: Decide whether to keep or remove the metadata test**

If the repo benefits from a permanent guardrail, keep `src/packageMetadata.test.ts`.
If it feels too one-off, remove it after using it for verification.

Recommended: keep it, since package metadata and docs regress easily.

- [ ] **Step 2: Run lint**

Run: `npm run lint`

Expected: PASS.

- [ ] **Step 3: Run build**

Run: `npm run build`

Expected: PASS.

- [ ] **Step 4: Run full test suite**

Run: `npm run test`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add README.md TROUBLESHOOTING.md backend/README.md package.json backend/package.json src/packageMetadata.test.ts
git commit -m "chore: clean up yiming project identity"
```
