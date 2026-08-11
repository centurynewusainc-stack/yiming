# Public Preview Runtime Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a deployable, static, read-only `v0.1 技术预览版` that carries one versioned Einstein birth profile through the existing home, natal chart, 2026 forecast, career, relationship, and reviewed AI consultation pages without backend or model access.

**Architecture:** Add a single build-time preview boundary in `src/core/publicPreview.ts`, then route profile reads, historical insight reads, navigation, and page actions through that boundary. Reuse all deterministic calculation and visual components; provide reviewed local insight snapshots and eliminate product API calls and writes only when `VITE_PUBLIC_PREVIEW=true`.

**Tech Stack:** React 19, TypeScript 5.8, React Router 7, Vite 6, Vitest 3, existing deterministic chart engines and CSS.

## Global Constraints

- Public status is exactly `v0.1 技术预览版`, never “production ready” or “正式上线”.
- Preview visitors never register, enter a user API key, or persist birth and consultation data.
- Deterministic engines calculate charts and time signals; reviewed snapshots provide DeepSeek example prose.
- The only public routes are `/`, `/destiny`, `/forecast`, `/advisor/career`, `/advisor/relationship`, and `/advisor/conversations`.
- Preview runtime performs no product API, DeepSeek, database, share, account, billing, community, enterprise, or admin request.
- Existing non-preview behavior and tests remain unchanged.
- No new runtime dependency is introduced.
- All new production behavior follows red-green-refactor TDD.

---

### Task 1: Preview mode contract and versioned case package

**Files:**
- Create: `src/core/publicPreview.ts`
- Create: `src/core/publicPreviewCase.ts`
- Create: `src/core/publicPreviewInsights.ts`
- Create: `src/core/publicPreview.test.ts`
- Modify: `src/vite-env.d.ts`

**Interfaces:**
- Consumes: `import.meta.env.VITE_PUBLIC_PREVIEW` and existing `ConsultationBirthInfo` shape.
- Produces: `publicPreview`, `isPublicPreviewRoute(pathname)`, `publicPreviewCase`, `publicPreviewBirthProfile`, `getPublicPreviewInsight(topic)`, and `PUBLIC_PREVIEW_INSIGHTS`.

- [ ] **Step 1: Write the failing preview contract test**

Create `src/core/publicPreview.test.ts` with assertions that the route allowlist contains exactly six paths, query strings do not change route eligibility, the case ID is `albert-einstein-v1`, the profile has `1879-03-14`, `11:30`, `48.4011`, `9.9876`, and all six insight topics share one calculation version and non-empty source references.

```ts
expect([...publicPreview.publicRoutes]).toEqual([
  '/', '/destiny', '/forecast', '/advisor/career',
  '/advisor/relationship', '/advisor/conversations',
])
expect(isPublicPreviewRoute('/forecast?year=2026')).toBe(true)
expect(isPublicPreviewRoute('/records')).toBe(false)
expect(new Set(PUBLIC_PREVIEW_INSIGHTS.map((item) => item.calculationVersion)).size).toBe(1)
```

- [ ] **Step 2: Run the focused test and verify RED**

Run: `npm test -- src/core/publicPreview.test.ts`

Expected: FAIL because `publicPreview`, `publicPreviewCase`, and `PUBLIC_PREVIEW_INSIGHTS` do not exist.

- [ ] **Step 3: Implement the preview boundary and case package**

Implement:

```ts
const isEnabled = (value: string | undefined) => value?.trim().toLowerCase() === 'true'

export const publicPreview = Object.freeze({
  enabled: isEnabled(import.meta.env.VITE_PUBLIC_PREVIEW),
  caseId: 'albert-einstein-v1' as const,
  publicRoutes: Object.freeze([
    '/', '/destiny', '/forecast', '/advisor/career',
    '/advisor/relationship', '/advisor/conversations',
  ]),
  repositoryUrl: 'https://github.com/centurynewusainc-stack/yiming',
  issueUrl: 'https://github.com/centurynewusainc-stack/yiming/issues/new/choose',
})
```

Build the immutable Einstein profile from the existing historical facts and precise-location type. Add six user-facing, reviewed insight records for `natal`, `career`, `wealth`, `relationship`, `family`, and `fortune`; each record includes program signals, warning language, `calculationVersion`, `promptVersion`, `modelId`, timestamps, and source references.

- [ ] **Step 4: Type the build variable**

Add to `src/vite-env.d.ts`:

```ts
readonly VITE_PUBLIC_PREVIEW?: string
```

- [ ] **Step 5: Run the focused test and verify GREEN**

Run: `npm test -- src/core/publicPreview.test.ts`

Expected: PASS with all preview contract and data integrity assertions green.

- [ ] **Step 6: Commit the isolated data contract**

```bash
git add src/core/publicPreview.ts src/core/publicPreviewCase.ts src/core/publicPreviewInsights.ts src/core/publicPreview.test.ts src/vite-env.d.ts
git commit -m "feat: add public preview case contract"
```

---

### Task 2: Read-only profile selection and historical insight fallback

**Files:**
- Create: `src/core/activeBirthProfile.ts`
- Create: `src/core/activeBirthProfile.test.ts`
- Modify: `src/core/historicalCase.ts`
- Modify: `src/core/historicalCase.test.ts`
- Modify: `src/portals/useHistoricalCaseInsight.ts`

**Interfaces:**
- Consumes: `publicPreview.enabled`, `publicPreviewBirthProfile`, `getAnonymousBirthProfile()`, `getPublicPreviewInsight(topic)`.
- Produces: `getActiveBirthProfile()` and preview-safe `fetchEinsteinCaseInsight(topic)`.

- [ ] **Step 1: Write failing profile-selection tests**

Test the pure selector separately from environment state:

```ts
expect(selectActiveBirthProfile(true, userProfile)).toEqual(publicPreviewBirthProfile)
expect(selectActiveBirthProfile(false, userProfile)).toBe(userProfile)
expect(selectActiveBirthProfile(false, null)).toBeNull()
```

In `historicalCase.test.ts`, add a test for `resolveEinsteinCaseInsight(true, 'career')` returning the local snapshot without calling the supplied backend loader.

- [ ] **Step 2: Run both tests and verify RED**

Run: `npm test -- src/core/activeBirthProfile.test.ts src/core/historicalCase.test.ts`

Expected: FAIL because the selector and preview resolver are absent.

- [ ] **Step 3: Implement active profile selection**

Create:

```ts
export const selectActiveBirthProfile = (
  previewEnabled: boolean,
  storedProfile: ConsultationBirthInfo | null,
) => previewEnabled ? publicPreviewBirthProfile : storedProfile

export const getActiveBirthProfile = () =>
  selectActiveBirthProfile(publicPreview.enabled, getAnonymousBirthProfile())
```

- [ ] **Step 4: Implement local insight resolution**

Extract a resolver that accepts preview state and a backend loader. In preview mode it returns `getPublicPreviewInsight(topic)` synchronously through `Promise.resolve`; otherwise it preserves the current `getConsultationRecordDetail` mapping.

- [ ] **Step 5: Keep the hook state stable**

Update `useHistoricalCaseInsight` so changing topics cancels stale results as today, but a missing local snapshot produces the existing unavailable state rather than an API retry.

- [ ] **Step 6: Run focused tests and verify GREEN**

Run: `npm test -- src/core/activeBirthProfile.test.ts src/core/historicalCase.test.ts src/portals/portalPages.test.tsx`

Expected: PASS; existing non-preview API mapping remains covered.

- [ ] **Step 7: Commit the read boundary**

```bash
git add src/core/activeBirthProfile.ts src/core/activeBirthProfile.test.ts src/core/historicalCase.ts src/core/historicalCase.test.ts src/portals/useHistoricalCaseInsight.ts
git commit -m "feat: use reviewed snapshots in public preview"
```

---

### Task 3: Public route table, shell, and navigation

**Files:**
- Create: `src/pages/PublicPreviewUnavailablePage.tsx`
- Create: `src/pages/PublicPreviewUnavailablePage.test.tsx`
- Create: `src/components/layout/PublicPreviewLayout.tsx`
- Create: `src/components/layout/PublicPreviewMainContent.tsx`
- Create: `src/components/layout/PublicPreviewMainContent.test.tsx`
- Modify: `src/App.tsx`
- Modify: `src/components/layout/Layout.tsx`
- Modify: `src/components/layout/MainContent.tsx`
- Modify: `src/components/layout/AppShell.test.tsx`
- Modify: `src/portals/productNavigation.ts`
- Modify: `src/portals/ProductHeader.tsx`
- Modify: `src/portals/ProductSectionTabs.tsx`
- Modify: `src/portals/ProductSectionTabs.test.tsx`
- Modify: `vite.config.ts`
- Modify: `tsconfig.app.json`

**Interfaces:**
- Consumes: `publicPreview.enabled`, `publicPreview.publicRoutes`, `publicPreview.repositoryUrl`.
- Produces: six-route preview navigation, no-backend shell initialization, and `PublicPreviewUnavailablePage` for closed paths.

- [ ] **Step 1: Write failing route and navigation tests**

Add tests that render the shell with preview enabled and assert:

```ts
expect(screen.getByRole('link', { name: '首页' })).toBeInTheDocument()
expect(screen.getByRole('link', { name: '命盘解读' })).toBeInTheDocument()
expect(screen.queryByText('知识审阅')).not.toBeInTheDocument()
expect(screen.queryByText('咨询档案')).not.toBeInTheDocument()
```

Render `PublicPreviewUnavailablePage` and assert both “返回案例首页” and “查看本地部署说明” are usable links. Render `PublicPreviewMainContent` at `/records` and assert the unavailable page replaces the records page.

- [ ] **Step 2: Run route tests and verify RED**

Run: `npm test -- src/components/layout/AppShell.test.tsx src/components/layout/PublicPreviewMainContent.test.tsx src/portals/ProductSectionTabs.test.tsx src/pages/PublicPreviewUnavailablePage.test.tsx`

Expected: FAIL because preview navigation and unavailable page are not implemented.

- [ ] **Step 3: Define one preview navigation array**

Export `publicPreviewNavigation` from `productNavigation.ts` with labels and the six approved paths. ProductHeader and ProductSectionTabs select it only when preview mode is enabled.

In preview mode ProductHeader replaces capability, account, notification, and settings controls with one external “查看源码” link. Its mobile menu uses the same six-item array.

- [ ] **Step 4: Add a compile-time preview layout boundary**

Create `PublicPreviewLayout` without server URL persistence, `fetchMasters`, `MarqueeNotification`, account settings, or AppShell capability navigation. Display a link-style status badge reading “历史人物案例 · 只读技术预览”, and wrap the route content in the existing `RouteErrorBoundary` so failures expose neither stacks nor environment values.

Add a TypeScript path for `@runtime-layout` that resolves to the ordinary `Layout.tsx` during type checking. In `vite.config.ts`, resolve that alias to `PublicPreviewLayout.tsx` only when `VITE_PUBLIC_PREVIEW=true`; otherwise resolve it to `Layout.tsx`. Change `App.tsx` to import `@runtime-layout`. This keeps closed route modules out of the preview entry graph instead of merely hiding them at runtime.

- [ ] **Step 5: Build a six-route preview router**

Keep `MainContent` unchanged for normal builds. Create `PublicPreviewMainContent` that imports only the six approved pages and renders them plus a wildcard `PublicPreviewUnavailablePage`. Do not copy any of those page implementations.

- [ ] **Step 6: Run route tests and verify GREEN**

Run: `npm test -- src/components/layout/AppShell.test.tsx src/components/layout/PublicPreviewMainContent.test.tsx src/portals/ProductSectionTabs.test.tsx src/pages/PublicPreviewUnavailablePage.test.tsx`

Expected: PASS; no closed capability is visible in preview navigation.

- [ ] **Step 7: Commit the runtime shell**

```bash
git add src/pages/PublicPreviewUnavailablePage.tsx src/pages/PublicPreviewUnavailablePage.test.tsx src/components/layout/PublicPreviewLayout.tsx src/components/layout/PublicPreviewMainContent.tsx src/components/layout/PublicPreviewMainContent.test.tsx src/App.tsx src/components/layout/Layout.tsx src/components/layout/MainContent.tsx src/components/layout/AppShell.test.tsx src/portals/productNavigation.ts src/portals/ProductHeader.tsx src/portals/ProductSectionTabs.tsx src/portals/ProductSectionTabs.test.tsx vite.config.ts tsconfig.app.json
git commit -m "feat: restrict public preview navigation"
```

---

### Task 4: Connect the six pages to the same case and remove write actions

**Files:**
- Modify: `src/pages/HomePage.tsx`
- Modify: `src/pages/HomePage.test.tsx`
- Modify: `src/portals/DestinyOverviewPage.tsx`
- Modify: `src/portals/AnnualForecastPage.tsx`
- Modify: `src/portals/CareerAdvisorPage.tsx`
- Modify: `src/portals/RelationshipAdvisorPage.tsx`
- Modify: `src/portals/AdvisorConversationHubPage.tsx`
- Modify: `src/portals/portalPages.test.tsx`
- Modify: `src/portals/HistoricalCaseInsight.tsx`
- Modify: `src/styles/index.css`

**Interfaces:**
- Consumes: `getActiveBirthProfile()`, `publicPreview`, `PUBLIC_PREVIEW_INSIGHTS`.
- Produces: six consistent, read-only page experiences with visible case and snapshot provenance.

- [ ] **Step 1: Write failing page behavior tests**

For preview mode assert:

- Home shows “阿尔伯特·爱因斯坦”, `1879-03-14`, “11:30 LMT”, and no “完善档案” or “系统设置”.
- Destiny, forecast, career, and relationship use the same active profile.
- Advisor conversation renders “预生成 AI 解读”, model and Prompt version, and no textbox or “开始新的咨询”.
- All six pages render a “历史人物案例” marker.

- [ ] **Step 2: Run page tests and verify RED**

Run: `npm test -- src/pages/HomePage.test.tsx src/portals/portalPages.test.tsx`

Expected: FAIL on the preview-only labels and removal of write actions.

- [ ] **Step 3: Replace direct stored-profile reads**

Change the four portal pages and advisor hub from `getAnonymousBirthProfile()` to `getActiveBirthProfile()`. Preserve ordinary build behavior through the selector introduced in Task 2.

- [ ] **Step 4: Make Home preview-safe**

In preview mode show the immutable case facts and link only to approved pages. Replace the question form, profile link, records link, and settings button with “查看预生成解读” and “在 GitHub 查看源码” actions.

- [ ] **Step 5: Make consultation preview-safe**

In preview mode the advisor hub ignores `getConsultationThreads()`, renders the six reviewed snapshots as selectable history items, removes the composer, and exposes an Issue feedback link. Do not mutate local storage.

- [ ] **Step 6: Show provenance consistently**

Extend `HistoricalCaseInsight` with a compact provenance row containing `modelId`, `promptVersion`, `calculationVersion`, and `reviewedAt`. Add CSS using existing champagne-gold, violet, glass, and focus tokens; do not introduce a new visual system.

- [ ] **Step 7: Run page tests and verify GREEN**

Run: `npm test -- src/pages/HomePage.test.tsx src/portals/portalPages.test.tsx`

Expected: PASS; ordinary page tests still observe existing interactive behavior when preview mode is false.

- [ ] **Step 8: Commit the page integration**

```bash
git add src/pages/HomePage.tsx src/pages/HomePage.test.tsx src/portals/DestinyOverviewPage.tsx src/portals/AnnualForecastPage.tsx src/portals/CareerAdvisorPage.tsx src/portals/RelationshipAdvisorPage.tsx src/portals/AdvisorConversationHubPage.tsx src/portals/portalPages.test.tsx src/portals/HistoricalCaseInsight.tsx src/styles/index.css
git commit -m "feat: connect preview pages to one case"
```

---

### Task 5: Preview build, security verifier, and hosting contract

**Files:**
- Create: `scripts/verify-public-preview.mjs`
- Create: `scripts/verify-public-preview.test.mjs`
- Modify: `package.json`
- Modify: `.env.example`
- Modify: `docs/PUBLIC_DEMO.md`
- Create: `public/_headers`
- Create: `public/_redirects`
- Create: `public/robots.txt`

**Interfaces:**
- Consumes: built `dist/`, six-route allowlist, preview environment flag.
- Produces: `npm run build:preview`, `npm run preview:verify`, static security headers, and deployment instructions.

- [ ] **Step 1: Write the failing verifier test**

Test a temporary fixture containing forbidden strings and assert the verifier rejects:

```js
await assert.rejects(
  () => verifyPreviewDirectory(fixture),
  /DEEPSEEK_API_KEY|DATABASE_URL|sk-[a-z0-9]/i,
)
```

Also test a clean fixture with the six approved route labels passes.

- [ ] **Step 2: Run verifier tests and verify RED**

Run: `node --test scripts/verify-public-preview.test.mjs`

Expected: FAIL because the verifier module does not exist.

- [ ] **Step 3: Implement build and verification scripts**

Add:

```json
"build:preview": "tsc -b && VITE_PUBLIC_PREVIEW=true vite build",
"preview:verify": "node scripts/verify-public-preview.mjs dist"
```

The verifier recursively scans text build assets and fails on secret-key patterns, embedded database connection strings, a missing preview status label, a missing repository Issue URL, or an entry asset that references the ordinary `MainContent` route module. Runtime browser acceptance in Task 6, rather than unreliable string matching, proves that no product API write request occurs.

- [ ] **Step 4: Add static security files**

Create `_headers` with CSP, `nosniff`, and strict referrer policy. Create `_redirects` containing `/* /index.html 200` for static SPA refresh fallback. Create `robots.txt` that allows the six public pages and disallows `/admin/`, `/records`, `/share/`, `/pricing`, `/community`, and `/enterprise`.

- [ ] **Step 5: Update the public Demo document**

Replace “筹备中的方案” with a two-state table: runtime implementation status and deployment status. Document exact build commands and keep the public URL blank until a provider returns a verified URL.

- [ ] **Step 6: Run verifier tests and preview build**

Run:

```bash
node --test scripts/verify-public-preview.test.mjs
npm run build:preview
npm run preview:verify
```

Expected: all commands exit 0; `dist` contains `_headers`, `_redirects`, `robots.txt`, the preview badge, and no forbidden secret or ordinary full-route entry marker.

- [ ] **Step 7: Commit build hardening**

```bash
git add scripts/verify-public-preview.mjs scripts/verify-public-preview.test.mjs package.json .env.example docs/PUBLIC_DEMO.md public/_headers public/_redirects public/robots.txt
git commit -m "build: harden static public preview"
```

---

### Task 6: Full regression, four-viewport browser acceptance, and release evidence

**Files:**
- Modify: `docs/PUBLIC_DEMO.md`
- Create: `docs/assets/public-preview/acceptance-1440x900.png`
- Create: `docs/assets/public-preview/acceptance-1280x720.png`
- Create: `docs/assets/public-preview/acceptance-390x844.png`
- Create: `docs/assets/public-preview/acceptance-360x800.png`
- Create: `docs/release/V0.1_PREVIEW_ACCEPTANCE.md`

**Interfaces:**
- Consumes: the finished preview build and all automated tests.
- Produces: reproducible acceptance evidence and a deploy/no-deploy decision.

- [ ] **Step 1: Run the complete automated gate**

Run, as separate commands:

```bash
npm run docs:verify
npm run lint
npm run build:preview
npm run preview:verify
npm test
npm run compliance:check
git diff --check
```

Expected: every command exits 0; PostgreSQL-only integration tests may remain explicitly skipped as in the established baseline.

- [ ] **Step 2: Start the static preview server**

Run: `npm run preview:public`

Open the local URL returned by Vite. Keep the process isolated to localhost during acceptance.

- [ ] **Step 3: Verify the six-route golden path**

From the homepage visit all six approved routes, refresh each secondary route, and confirm closed links cannot be reached. In the browser network panel verify no `/api`, `/consultations`, `/auth`, `/share-snapshots`, DeepSeek, or database request occurs.

- [ ] **Step 4: Capture four viewport screenshots**

Capture the homepage at `1440×900`, the natal chart at `1280×720`, the forecast or consultation page at `390×844`, and the navigation plus relationship page at `360×800`. Reject any horizontal overflow, clipped birth facts, overlapping chart labels, inaccessible menu, or hidden feedback action.

- [ ] **Step 5: Verify accessibility and reduced motion**

Keyboard-tab through every public navigation item and interactive selector. Emulate `prefers-reduced-motion: reduce`; confirm ambient motion stops without hiding content. Record any browser audit warning and resolve blocking accessibility or best-practice errors before acceptance.

- [ ] **Step 6: Write the acceptance report**

Record commit SHA, commands, test counts, four screenshots, network-request result, known limitations, and deployment readiness in `docs/release/V0.1_PREVIEW_ACCEPTANCE.md`. Mark each checklist item in `docs/PUBLIC_DEMO.md` only when evidence exists.

- [ ] **Step 7: Commit acceptance evidence**

```bash
git add docs/PUBLIC_DEMO.md docs/assets/public-preview docs/release/V0.1_PREVIEW_ACCEPTANCE.md
git commit -m "docs: record public preview acceptance"
```

---

### Task 7: Publish the reviewed branch and prepare deployment handoff

**Files:**
- Modify: `docs/launch/V0.1_PREVIEW_LAUNCH_KIT.md`

**Interfaces:**
- Consumes: accepted preview commit and screenshots.
- Produces: a reviewable pull request and exact hosting handoff without embedding credentials.

- [ ] **Step 1: Update the launch kit from acceptance evidence**

Check completed assets, add the accepted build command, and keep the Demo URL labeled “待平台部署” until a verified provider URL exists.

- [ ] **Step 2: Re-run final documentation and tree checks**

Run:

```bash
npm run docs:verify
git diff --check
git status --short
```

Expected: documentation verification exits 0, no whitespace errors exist, and status contains only intended launch-kit changes.

- [ ] **Step 3: Commit the launch handoff**

```bash
git add docs/launch/V0.1_PREVIEW_LAUNCH_KIT.md
git commit -m "docs: prepare preview deployment handoff"
```

- [ ] **Step 4: Push and open a Draft PR**

Push `codex/public-demo`, create a Draft PR against `main`, include automated and browser evidence, disclose skipped PostgreSQL tests, and do not merge until review checks are green.

- [ ] **Step 5: Deploy only with an authenticated provider**

After the PR is reviewed and merged, deploy `dist/` to a root-domain static provider using its authenticated workflow. Do not request or store a provider token in the repository. Verify the returned HTTPS URL across all six routes before adding it to README and release copy.
