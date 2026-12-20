# SchemeSaathi — Concessional Loan Matching & Repayment Guide

> **Live Demo URL:** `https://your-deployment-url.vercel.app` *(placeholder — deploy with Vercel/Netlify)*  
> **Screenshots / Demo GIF:** `docs/screenshots/` *(placeholder — add mobile & desktop screenshots before submission)*

> **“People who need concessional credit the most shouldn't need a middleman to know what they qualify for.”**

SchemeSaathi is a free, mobile-first, multilingual, **100% client-side** web application built for **SIH26092: AI-Driven Scheme Matching for Marginalized Entrepreneurs (MoSJE)**. It helps a first-time borrower discover which concessional loan scheme fits them, inspect every rule behind the match, calculate exact reducing-balance EMIs with moratorium handling, locate healthy channel partners, dispute incorrect inputs, and export a 1-page PDF summary—all in under five minutes with zero backend, zero API keys, and zero trackers.

> **Synthetic Sample Data Notice:** All demo personas, incoming officer applications, and all 35 channel partners are **synthetic sample data** created solely for demonstration.

---

## The Problem

First-time borrowers from marginalized communities face three practical barriers when accessing concessional credit:
1. Confusing eligibility ceilings and loan-cap math (for example, 90% of ₹1,40,000 is ₹1,26,000, yet the Micro Finance cap is ₹1,25,000).
2. Opaque repayment obligations around moratoriums (interest-only vs accruing interest) and monthly affordability.
3. No direct way to apply—loans move through authorized channel partners (SCAs, PSBs, RRBs, NBFC-MFIs), leaving borrowers vulnerable to informal middlemen or high-NPA/overdue lenders.

SchemeSaathi adds a **consent-first, explainable, and tamper-evident** layer directly inside the user's browser so nothing leaves their device.

---

## Built vs Not Built

### Built (P0 + P1 + P2 + Variations A, B, C, D, E)
- **P0 Core:** Language picker (`EN | हिं | मरा`), Consent screen with per-scope toggles & local receipt, 5-step Profile Wizard (with savings-only reverse mode, project-type icons, geolocation + State/District/PIN fallback, save & resume), Eligibility & Scheme Recommender with numbered rule trace and counterfactuals, Readiness badge (Green/Amber/Red), EMI Calculator with live sliders across the ₹1,40,000 boundary, Partner Locator map (Leaflet + OpenStreetMap) with 35 synthetic partners, Haversine ranking & NPA/overdue exclusions, 4 one-tap synthetic personas, "Synthetic Sample Data Only" banner, skippable 2-minute Guided Tour.
- **P1 Trust & Polish:** Dispute & Recompute ("This looks wrong" on any input/rule with Before vs After), SHA-256 hash-chained local Audit Log (Web Crypto API) with Verify Chain, Simulate Tamper & Restore, Export JSON, Side-by-Side Scheme Comparison, Monthly & Quarterly Amortization Table + CSV export, Scheme-specific Document Checklist, 1-page browser PDF summary (lazy-loaded `jsPDF`), Voice Read-Aloud & Voice Input (Variation B), Tap-to-Explain Glossary + Searchable rule-based FAQ, High-Contrast & Large-Text toggles, Offline PWA support (`vite-plugin-pwa`), code-split Leaflet/jsPDF/Recharts.
- **P2 & Variations:**
  - **Variation A (Calculator-First):** Affordability gauge, Recharts principal/interest & balance charts, Prepayment What-If simulator, Reverse Calculators (Savings → Max Project & Target EMI → Max Loan).
  - **Variation B (Voice-First):** Reusable `<ReadAloudButton />` (`en-IN`/`hi-IN`/`mr-IN`) and `<VoiceInputButton />` with graceful fallback.
  - **Variation C (Educational Loan Track):** Full education wizard/chat/calculator flow with configurable assumed rate (6.5%–15%) and moratorium (3–12 months).
  - **Variation D (Officer Dashboard at `/officer`):** Filterable synthetic applications, anonymous aggregate Recharts charts, and Live Scheme/Config Editor (Form + JSON + Reset Defaults).
  - **Variation E (Conversational Mode at `/chat`):** WhatsApp-style rule-based chat (no LLM, no API keys) sharing the same Zustand profile store.
  - **WhatsApp Share & Copy Summary** on `/checklist`.

### Intentionally Skipped
- **Variation F (Backend / Supabase / Firebase / real logins):** Skipped so the app stays 100% client-side, zero-secret, privacy-preserving, and resilient offline.

---

## Domain Rules & Assumptions

| Parameter | Current Default | Status Tag |
| --- | --- | --- |
| Annual family income limit | `<= ₹5,00,000` | Official rule |
| Loan share / Borrower margin | Up to `90%` loan / at least `10%` margin | Official rule |
| Micro Finance Scheme | Cost `<= ₹1,40,000`, loan `Math.min(cost * 0.9, 125000)`, `6.5%` p.a., `36` mo (incl. `3` mo moratorium) | Official rule |
| Term Loan Scheme | `₹1,40,000 < cost <= ₹50,00,000`, loan `Math.min(cost * 0.9, 4500000)`, `8.0%` p.a., `84` mo (incl. `6` mo moratorium) | Official rule |
| Above `₹50,00,000` | Clear "Not Covered" outcome | Official rule |
| Educational Loan Scheme | Rate `7.5%` (range `6.5%–15%`), `84` mo tenure, `6` mo moratorium (range `3–12` mo), cap `₹15,00,000` | Assumption |
| Affordability EMI/income limit | `40%` of monthly household income | Assumption |
| Partner NPA exclusion cutoff | `> 8.0%` (plus `hasOverdues === true`) | Assumption |
| Default moratorium interest mode | `interest-only` (toggleable to `accruing`) | Assumption |
| Document checklist | Typical checklist — confirm with partner | Assumption |

All parameters live in `src/config.ts` and `src/data/schemes.json` and can be live-edited at `/officer`.

---

## Privacy, Consent & Honest Audit Log Limits

- **100% On-Device:** All inputs, consent receipts, disputes, checked documents, and audit entries reside only in your browser's `localStorage`. Zero analytics, zero cookies, zero external LLM calls.
- **Revoke & Delete Anytime:** The always-visible **Revoke & Delete My Data** button clears `localStorage`, resets Zustand state, and wipes the audit log completely.
- **Honest Limit of the Audit Log:** The SHA-256 chain (Web Crypto API) provides **local tamper-evidence**—modifying any past entry visibly breaks hash verification. It is **NOT a blockchain** or distributed ledger, and someone with full access to your device can still clear the entire browser store.

---

## Tech Stack

- **Framework:** Vite, React 18, TypeScript (`strict: true`, zero `any`)
- **Styling:** Tailwind CSS (mobile-first down to `360px`, High-Contrast & Large-Text modes)
- **Routing & State:** `react-router-dom`, `zustand` (persisted to `localStorage`)
- **i18n:** `react-i18next` (`en.json`, `hi.json`, `mr.json` — 100% key parity)
- **Maps & Charts:** `leaflet` + `react-leaflet` (lazy-loaded, OpenStreetMap tiles), `recharts`
- **Exports & Browser APIs:** `jspdf` (lazy-loaded), CSV helper, Web Speech API, Web Crypto API (SHA-256)
- **Offline & Tests:** `vite-plugin-pwa`, `vitest`

---

## Run & Verify Locally

```bash
npm install
npm run dev
npm test
npx tsc --noEmit
npm run build
```

---

## Folder Map

```text
schemesaathi/
├── AGENTS.md                 # Non-negotiable engineering rules
├── vercel.json               # SPA fallback routing
├── src/
│   ├── config.ts             # Editable rules, assumptions, PIN/district coords
│   ├── data/                 # schemes, 35 partners, 4 personas, glossary, faq, officer apps
│   ├── engine/               # Pure business logic (ZERO React/DOM imports)
│   │   ├── types.ts
│   │   ├── format.ts
│   │   ├── eligibility.ts
│   │   ├── recommend.ts
│   │   ├── explain.ts
│   │   ├── emi.ts
│   │   ├── routing.ts
│   │   └── audit.ts
│   ├── i18n/                 # en.json, hi.json, mr.json + index.ts
│   ├── store/useAppStore.ts  # Persisted Zustand store
│   ├── components/
│   │   ├── common/           # AppShell, LanguageSwitcher, Voice & Tour components
│   │   └── map/              # Lazy-loaded Leaflet PartnerMap
│   └── pages/                # 12 routes (/, /consent, /start, /chat, /result, /calculator, /partners, /checklist, /audit, /learn, /about, /officer)
└── tests/                    # emi, eligibility, routing, audit Vitest suites
```

---

## Credits & Attribution

- Map tiles: **© OpenStreetMap contributors**
- Libraries: React, Vite, TypeScript, Tailwind CSS, Zustand, react-i18next, Leaflet, Recharts, jsPDF, Lucide React, Vitest, vite-plugin-pwa.
- Author: *Your Name / Team (SIH26092 / JioCoder Hackathon)*
