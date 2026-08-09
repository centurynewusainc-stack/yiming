# AI Destiny OS · Yiming

[简体中文](./README.md) | English

> An open-source life advisor built around deterministic metaphysics engines, traceable knowledge, and AI-assisted interpretation.

AI Destiny OS does not use a language model to calculate charts. Rule-based data—such as the Four Pillars, luck cycles, and annual cycles—is computed by deterministic code. The knowledge system supplies traceable context, while DeepSeek turns structured results into readable reports, consultations, and long-term reviews.

> [!IMPORTANT]
> This project is intended for cultural research, entertainment, and self-reflection. It does not provide medical, legal, financial, psychological, or life-decision advice.

## Interface Preview

The images below are compressed 1280×720 product design previews. Original design files are not runtime dependencies.

### Home

![AI Destiny OS Home](./docs/assets/screenshots/home.png)

### Destiny Chart

![Destiny Chart](./docs/assets/screenshots/destiny-chart.png)

### Annual Forecast

![Annual Forecast](./docs/assets/screenshots/annual-forecast.png)

### Career Advisor

![Career Advisor](./docs/assets/screenshots/career-advisor.png)

### Relationship Advisor

![Relationship Advisor](./docs/assets/screenshots/relationship-advisor.png)

### AI Consultation

![AI Consultation](./docs/assets/screenshots/ai-consultation.png)

## Highlights

- **Deterministic engines** for BaZi, Liuyao, Qimen, luck cycles, annual cycles, and life timelines.
- **DeepSeek-assisted interpretation** for reports and follow-up conversations; the LLM never calculates the chart.
- **Product portals** for destiny charts, annual forecasts, career, relationships, AI consultation, and archives.
- **Trusted records** for anonymous profiles, accounts, consultations, share snapshots, birth profiles, and confirmed memories.
- **Knowledge foundation** with structured Markdown, chunks, sources, versions, retrieval traces, text-book imports, and human review.
- **Time and companionship** with daily stages, almanac information, stage signals, life K-lines, and review preferences.
- **Responsive Web/PWA** layouts for desktop and mobile browsers.

Candidate features are present in the codebase but disabled by default, including Zi Wei, Western astrology, Human Design, vector RAG, the AI Orchestrator, real payments, the public community, and enterprise features. See the [master roadmap](./docs/superpowers/plans/2026-08-05-ai-destiny-os-master-program-roadmap.md).

## Architecture

```text
React / H5 / PWA
        │
        ▼
Profiles ── Consultations ── Reports / Records / Sharing
        │
        ▼
Deterministic engines ── Knowledge / RAG ── Authorized memory
        │
        ▼
DeepSeek interpretation and structured generation
        │
        ▼
Express API ── PostgreSQL / local development storage
```

## Tech Stack

- React 19, TypeScript, Vite
- Tailwind CSS, Framer Motion, Recharts
- Zustand, React Router
- Express, PostgreSQL
- `lunar-javascript`, `astronomy-engine`
- DeepSeek OpenAI-compatible API
- Vitest, ESLint

## Local Development

### Requirements

- Node.js 20+
- npm
- Optional: PostgreSQL for trusted accounts and cross-device records
- Optional: a DeepSeek API key for AI-generated text

### Frontend

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://127.0.0.1:5173`.

### Backend

```bash
cd backend
npm install
cp env.example .env
```

Configure `backend/.env`:

```dotenv
DEEPSEEK_API_KEY=your_deepseek_api_key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-v4-flash
```

Then run:

```bash
npm run dev
```

The default API endpoint is `http://127.0.0.1:3001`.

> [!WARNING]
> Keep API keys in `backend/.env` or secure deployment secrets only. Never put them in frontend source code, browser settings, README files, issues, screenshots, or commits.

### Optional PostgreSQL mode

```dotenv
DATA_STORE=postgres
DATABASE_URL=postgres://user:password@127.0.0.1:5432/yiming
DATABASE_SSL=disable
```

```bash
cd backend
npm run db:migrate
```

## Quality Checks

```bash
npm run lint
npm test
npm run build
```

Knowledge tooling:

```bash
npm run knowledge:build
npm run knowledge:evaluate-retrieval
npm run knowledge:build-graph
```

## Repository Layout

```text
src/                    React UI and deterministic engines
backend/                Express APIs, accounts, records, knowledge, and data services
knowledge/              Maintainable structured metaphysics knowledge
prompts/                System and scenario prompts
public/                 Runtime static assets
docs/                   Product specs, plans, validation notes, and README images
scripts/                Knowledge build and maintenance scripts
```

See [PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md) and the [product vision](./docs/superpowers/specs/2026-07-16-ai-destiny-os-product-expectation-v2.md).

## Privacy and Security

- Do not commit `.env` files, API keys, database credentials, runtime logs, or real user data.
- Public shares must exclude exact birth locations, precise times, memories, and private consultation context.
- AI inferences must not become long-term memory without explicit user confirmation.
- Production deployments require HTTPS, explicit CORS allowlists, protected cookie sessions, and database backups.
- Palm image analysis requires a separate vision provider; the current DeepSeek text model cannot inspect images.

See [API_CONFIG.md](./API_CONFIG.md) and [SECURITY_GUIDE.md](./SECURITY_GUIDE.md).

## Contributing

Issues, design discussions, test cases, knowledge corrections, and pull requests are welcome.

1. Charts must be calculated by deterministic code, never invented by an LLM.
2. Interpretations should reference program signals or knowledge evidence and state uncertainty.
3. Do not contribute copyrighted books without permission.
4. New features should include tests, privacy boundaries, mobile behavior, and a fallback path.

## Open-source Status

The repository is being prepared for public release, but the root license has not yet been finalized. Although the backend package metadata historically says `MIT`, the project owner must explicitly confirm the license and add a root-level `LICENSE` before publishing. See [OPEN_SOURCE_CHECKLIST.md](./OPEN_SOURCE_CHECKLIST.md).

## Acknowledgements

Thanks to traditional-culture researchers, open-source maintainers, testers, and design contributors helping make AI Destiny OS more rigorous, traceable, and privacy-conscious.
