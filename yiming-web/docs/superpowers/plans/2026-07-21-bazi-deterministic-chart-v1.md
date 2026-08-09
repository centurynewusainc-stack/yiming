# Bazi Deterministic Chart V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace demo-grade Bazi pillar math with a deterministic engine adapter backed by `lunar-javascript`, locked by golden four-pillar tests and wired into consultation.

**Architecture:** Add a small adapter under `src/games/bazi/engine/` that computes pillars via `lunar-javascript` with `setSect(1)` (晚子时换日), normalizes into the existing chart shape plus audit `meta`, and keep `generateBaZiChart` as the consultation entrypoint.

**Tech Stack:** TypeScript, Vite, Vitest, `lunar-javascript`

## Global Constraints

- LLM must never compute pillars.
- Default timezone policy: Asia/Shanghai civil clock time; true solar time OFF.
- Late zi hour `23:00–24:00` changes the day pillar (`setSect(1)`).
- Do not expand into Da Yun / RAG / knowledge deepening in this plan.
- Prefer compatibility: keep `fourPillars` available for specialized report.

---

### Task 1: Add dependency and golden-case failing tests

**Files:**
- Modify: `package.json` (via npm install)
- Create: `src/games/bazi/engine/baziEngineAdapter.test.ts`
- Create: `src/games/bazi/engine/goldenCases.ts`

**Interfaces:**
- Produces: `GOLDEN_BAZI_CASES` array of `{ id, year, month, day, hour, minute, pillars: { year, month, day, hour } }`
- Produces (later): `calculateBaziPillars(input) -> pillars`

- [x] **Step 1: Install `lunar-javascript` and types if needed**

Run: `npm install lunar-javascript`

- [x] **Step 2: Add golden cases file with ≥10 locked expectations**

Include: ordinary dates, 1984立春前后, 2024立春前后, 22:30 vs 23:30 子时.

- [x] **Step 3: Write failing adapter tests asserting pillar strings**

- [x] **Step 4: Run tests and confirm RED**

Run: `npm test -- src/games/bazi/engine/baziEngineAdapter.test.ts`

---

### Task 2: Implement engine adapter

**Files:**
- Create: `src/games/bazi/engine/types.ts`
- Create: `src/games/bazi/engine/baziEngineAdapter.ts`
- Create: `src/games/bazi/engine/index.ts`

**Interfaces:**
- Consumes: `lunar-javascript` `Solar`
- Produces: `calculateBaziPillars`, `buildBaZiChartFromBirthInfo`

- [x] **Step 1: Implement pillar calculation with `setSect(1)`**
- [x] **Step 2: Normalize to chart data + meta/policy**
- [x] **Step 3: Make golden tests GREEN**

---

### Task 3: Wire `generateBaZiChart` and consultation path

**Files:**
- Modify: `src/games/bazi/logic.ts`
- Modify: `src/consultation/service.ts` only if needed for lunar flag / comments
- Test: existing `src/consultation/service.test.ts`, `specializedReport.test.ts`

- [x] **Step 1: Delegate `generateBaZiChart` to adapter normalize**
- [x] **Step 2: Remove fake `lunarToSolar(+30 days)` from active path**
- [x] **Step 3: Run full `npm test` and fix breakages**

---

### Task 4: Documentation touch-up

**Files:**
- Modify: `docs/superpowers/specs/2026-07-21-bazi-deterministic-chart-v1-design.md` if implementation notes needed
- Optionally note engine in `PROJECT_STRUCTURE.md` only if already listing modules briefly

- [x] **Step 1: Confirm design matches shipped policy/engine**
- [x] **Step 2: Final `npm test` green**
