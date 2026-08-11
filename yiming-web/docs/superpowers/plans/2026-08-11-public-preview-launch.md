# Public Preview Launch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a truthful README hero, a deployable read-only demo specification, and a reusable v0.1 preview launch kit without enabling public AI or backend writes.

**Architecture:** Keep the product runtime unchanged in this phase. Reuse the existing 1280×720 screenshots for one lightweight README tour asset, make the repository README the canonical project entrance, and place the demo and distribution requirements in versioned documentation.

**Tech Stack:** GitHub Markdown, ImageMagick or ffmpeg for screenshot composition, existing Vite/React documentation and assets.

## Global Constraints

- Public status is exactly `v0.1 技术预览版`, not a production release.
- The public demo requires no sign-up, email, user API key, or permanent private-profile storage.
- Deterministic code computes charts; versioned snapshots provide reviewed DeepSeek example text.
- Do not expose DeepSeek keys, databases, admin tools, disabled routes, or private consultation data.
- Do not modify product runtime behavior in this phase.

---

### Task 1: README first-screen conversion

**Files:**
- Modify: `../README.md`
- Modify: `README.md`
- Create: `docs/assets/readme/product-tour.gif`

**Interfaces:**
- Consumes: the six `docs/assets/screenshots/*.png` images.
- Produces: identical above-the-fold positioning in both repository READMEs.

- [x] **Step 1: Build the product-tour asset**

Create a 960×540, low-frame-rate GIF from `home.png`, `destiny-chart.png`, `annual-forecast.png`, `career-advisor.png`, `relationship-advisor.png`, and `ai-consultation.png`. Each scene remains visible long enough to read and the file stays below 12 MB.

- [x] **Step 2: Rewrite both README hero sections**

Place the status, positioning, three proof points, preview/quick-start/roadmap links, product tour, and scope warning before the existing detailed interface previews.

- [x] **Step 3: Verify README links and asset size**

Run:

```bash
test -f docs/assets/readme/product-tour.gif
test "$(stat -f%z docs/assets/readme/product-tour.gif)" -lt 12582912
node scripts/verify-readme-links.mjs
```

If the repository has no link checker, add the focused script in Task 4 before running the final command.

### Task 2: Read-only demo specification

**Files:**
- Create: `docs/PUBLIC_DEMO.md`

**Interfaces:**
- Consumes: existing routes, release flags, Einstein historical-case IDs, production security requirements.
- Produces: the implementation contract for a later static public demo.

- [x] **Step 1: Document the only public route path**

List `/`, `/destiny`, `/forecast`, `/advisor/career`, `/advisor/relationship`, and `/advisor/conversations`, including expected user action and fallback content on each page.

- [x] **Step 2: Document disabled and write boundaries**

List account writes, consultation writes, share creation, admin tools, billing, community, enterprise, candidate charts, and live DeepSeek as unavailable in preview mode.

- [x] **Step 3: Document hosting, security, and acceptance**

Include static-host requirements, SPA routing fallback, reviewed snapshot provenance, secret handling, accessibility, mobile checks, error fallbacks, and the gate for full-stack Beta.

### Task 3: v0.1 launch material kit

**Files:**
- Create: `docs/launch/V0.1_PREVIEW_LAUNCH_KIT.md`

**Interfaces:**
- Consumes: README positioning and public demo limitations.
- Produces: copy-ready Chinese and English descriptions, channel posts, asset checklist, timeline, and feedback template.

- [x] **Step 1: Write canonical descriptions**

Provide 30-character, 80-character, 200-character Chinese copy and one concise English description without unverifiable accuracy claims.

- [x] **Step 2: Write channel-specific copy**

Provide distinct drafts for GitHub Release, V2EX, OSCHINA/HelloGitHub, 掘金/知乎, B站, Show HN, DEV/Hashnode, and Reddit. Every draft must disclose preview status.

- [x] **Step 3: Add channel order and feedback loop**

Separate channels into “now”, “after demo validation”, and “after public Beta”; define what to measure and how feedback becomes issues.

### Task 4: Documentation verification

**Files:**
- Create: `scripts/verify-readme-links.mjs`
- Modify: `package.json`

**Interfaces:**
- Consumes: local Markdown links and image references in both READMEs.
- Produces: `npm run docs:verify`, returning a non-zero status for a missing local target or forbidden public-preview wording.

- [x] **Step 1: Write the failing verifier test case manually**

Run the verifier before it exists and confirm the command fails:

```bash
npm run docs:verify
```

- [x] **Step 2: Implement the local-link verifier**

Parse Markdown links and images, skip `http`, `https`, `mailto`, anchors and code placeholders, resolve paths relative to each README, and fail for missing local files. Also fail if the hero calls the preview a production release.

- [x] **Step 3: Run documentation and project checks**

Run:

```bash
npm run docs:verify
npm run lint
npm run build
npm test
```

Expected: all checks pass; PostgreSQL-only integration tests may remain explicitly skipped as in the baseline.
