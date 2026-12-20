# SchemeSaathi — Engineering Rules & AGENTS.md

These rules are non-negotiable for all contributions to SchemeSaathi (SIH26092: AI-Driven Scheme Matching for Marginalized Entrepreneurs, MoSJE).

## 1. 100% Client-Side, Zero Secrets
- No backend, no database, no API keys, no analytics, no trackers, no third-party telemetry.
- All user data, consent receipts, disputes, and audit logs live strictly in browser memory and `localStorage`.
- All sample users (personas), officer applications, and channel partners MUST be visibly labeled as synthetic sample data.

## 2. Strict TypeScript
- `"strict": true` in `tsconfig.json` along with `noUnusedLocals`, `noUnusedParameters`, and `noFallthroughCasesInSwitch`.
- Zero `any` types anywhere in `src/` or `tests/`.
- Zero `@ts-ignore`, `@ts-expect-error`, or `@ts-nocheck` suppressions.

## 3. Pure Engine in `src/engine/`
- All business logic lives in `src/engine/`:
  - `types.ts` — shared domain types
  - `format.ts` — Indian currency (`₹1,40,000`), lakh/crore formatting, safe numeric parsing
  - `eligibility.ts` — rule-by-rule `pass | fail | needs_info` checks
  - `recommend.ts` — scheme routing (`micro | term | education | not_covered`), loan/margin math, counterfactuals, readiness indicator
  - `explain.ts` — numbered rule traces and plain-language summaries
  - `emi.ts` — reducing-balance EMI, moratorium (interest-only vs accruing), monthly & quarterly amortization, CSV export, prepayment what-if, reverse calculators
  - `routing.ts` — Haversine distance, NPA/overdue filtering, partner ranking and exclusion reasons
  - `audit.ts` — SHA-256 hash-chained local tamper-evident log (Web Crypto API) with chain verification
- Zero React, DOM, `window`, `document`, or `localStorage` imports inside `src/engine/`. (Only standard JS/TS + `globalThis.crypto.subtle` in `audit.ts`.)

## 4. No Hard-Coded Scheme Numbers
- Never hard-code scheme caps, interest rates, tenures, moratoriums, income limits, affordability ratio (40%), NPA cutoff, or Education Loan assumed terms in React components.
- Store all thresholds and assumptions in `src/config.ts` and `src/data/*.json`.
- Tag every rule/threshold clearly as `official` (from problem statement) or `assumption` (not specified in problem statement).
- Support live editing of scheme parameters and config from `/officer`.

## 5. Exact Domain Math
- Eligibility: Annual family income <= ₹5,00,000; category (`SC | other | undisclosed`); borrower margin >= 10%; loan share up to 90%.
- Micro Finance: cost <= ₹1,40,000 -> loan = `Math.min(cost * 0.9, 125000)` (₹1,40,000 gives ₹1,25,000 loan, NOT ₹1,26,000), 6.5% p.a., 36 months incl. 3-month moratorium.
- Term Loan: ₹1,40,000 < cost <= ₹50,00,000 -> loan = `Math.min(cost * 0.9, 4500000)`, 8% p.a., 84 months incl. 6-month moratorium.
- Educational Loan (Variation C): `purpose === 'education'`, configurable assumed terms (rate 6.5%–15%, moratorium 3–12 months), visibly labeled as assumptions.
- Above ₹50,00,000 -> clear `not_covered` result.
- Indian currency formatting (`en-IN`) everywhere.

## 6. 100% i18n (`en.json`, `hi.json`, `mr.json`)
- Every user-facing string goes through `react-i18next` with exact key parity across English (`en.json`), Hindi (`hi.json`), and Marathi (`mr.json`).
- Switching language mid-wizard must preserve all user answers.

## 7. Mobile-First & Accessible
- Works cleanly down to `360px` viewport width with zero horizontal overflow.
- Minimum `44px x 44px` tap targets for interactive controls.
- Visible keyboard focus rings, labelled form fields, semantic landmarks, and ARIA labels.
- Built-in High-Contrast and Large-Text toggles.

## 8. Tests & Verification
- Every engine module must have thorough Vitest tests in `tests/`.
- Run `npm test`, `npx tsc --noEmit`, and `npm run build` before finishing every milestone.
