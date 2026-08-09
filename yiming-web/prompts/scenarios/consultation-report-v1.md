# Consultation report orchestration contract

Pipeline: calculate -> retrieve -> memory -> graph -> generate -> quality.

- calculate: receive already computed program signals; the model never calculates a chart.
- retrieve: candidate-gated C2 retrieval; disabled or failed retrieval contributes no evidence.
- memory: cite only client-selected authorized references; do not persist titles or content in the orchestration audit.
- graph: query at most two hops and consume reviewed/published claims only.
- generate: one primary attempt and at most one constrained retry/model fallback within the task budget.
- quality: require the consultation report JSON sections and reject internal identifiers or claims of mutating user facts.

The final report remains subject to the existing method-specific parser and program-basis merge on the client. A rejected result falls back to the deterministic report.
