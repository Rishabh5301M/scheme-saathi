# SchemeSaathi — Concessional Loan Matching & Repayment Guide

> **Live App:** https://scheme-saathi-bice-chi.vercel.app

> **Test in 60 Seconds (Judge Quickstart):**
> 1. Pick any sample persona on `/` (e.g., **Street Food Vendor** for Micro Finance cap math `₹1,40,000 → ₹1,25,000`).
> 2. Inspect the linked **Official rule** trace, quarterly instalment, and **Informal Loan vs This Scheme** savings slider on `/result`.
> 3. Click **"This looks wrong"** on the Income rule, change the value, and watch instant Before vs After recomputation.
> 4. Open **Audit Log** (`/audit`) to verify the SHA-256 hash chain and run **"Simulate Tamper (Demo)"** to watch verification catch it.

> **“People who need concessional credit the most shouldn't need a middleman to know what they qualify for.”**

SchemeSaathi is a free, mobile-first, multilingual web app that helps entrepreneurs and students discover which concessional loan scheme fits them, inspect every rule behind the match, calculate exact reducing-balance EMIs with moratorium handling, locate healthy channel partners, dispute incorrect inputs, and export a 1-page PDF summary—in under five minutes. No sign-up, no tracking, and no backend: your financial details stay private in your browser.

> **Synthetic Sample Data Notice:** All demo personas, incoming officer applications, and all 35 channel partners are **synthetic sample data** created solely for demonstration.

---

## The Problem

First-time borrowers often face three practical barriers when accessing concessional credit:
1. Confusing eligibility ceilings and loan-cap math (for example, 90% of ₹1,40,000 is ₹1,26,000, yet the Micro Finance cap is ₹1,25,000).
2. Opaque repayment obligations around moratoriums (interest-only vs accruing interest) and monthly affordability.
3. No direct way to apply—loans move through authorized channel partners (SCAs, PSBs, RRBs, NBFC-MFIs), leaving borrowers vulnerable to informal middlemen or high-NPA/overdue lenders.

SchemeSaathi adds a **consent-first, explainable, and tamper-evident** layer right in your browser so your information never leaves your device.

---

## Features

### Core Experience
- **Multilingual & Accessible:** English, Hindi, and Marathi (`EN | हिं | मरा`) with 100% key parity, mid-wizard language switching that preserves answers, High-Contrast mode, Large-Text mode, keyboard focus rings, and `44px+` tap targets down to `360px`.
- **Consent-First Privacy:** Per-scope consent toggles (Income, Category, Location, Education) showing how skipping affects eligibility, a local Consent Receipt, and an always-visible **Revoke & Delete My Data** button.
- **Two Guided Entry Flows:**
  - **5-Step Profile Wizard (`/start`):** Project-type icons, Educational Loan track, "I only know my savings" reverse toggle (`maxCost = margin / 0.10`), geolocation + State/District/PIN fallback, voice input on numeric fields, save & resume.
  - **Conversational Chat Mode (`/chat`):** Rule-based WhatsApp-style flow (no LLM, no API keys) with quick-reply chips, numeric/voice input, and read-aloud sharing the same profile store.
- **Explainable Result & Dispute Flow (`/result`):** Rule-by-rule `pass / fail / needs_info`, numbered "Why This Scheme" trace, actionable counterfactuals, Green/Amber/Red readiness badge, and **"This Looks Wrong"** inline dispute/edit with instant Before vs After recomputation.
- **Calculator Suite (`/calculator`):** Live sliders for Cost, Margin, and Tenure (crossing `₹1,40,000` switches Micro ↔ Term live), moratorium mode toggle (`interest-only` vs `accruing`), affordability gauge, Recharts visualizations, Monthly & Quarterly amortization schedule + CSV export, side-by-side Scheme Comparison, Prepayment What-If simulator, and Reverse Calculators (Savings → Max Project & Target EMI → Max Loan).
- **Channel Partner Map Router (`/partners`):** Lazy-loaded Leaflet + OpenStreetMap map with 35 synthetic partners, Haversine distance ranking, partner-type filter chips (`SCA`, `PSB`, `RRB`, `NBFC-MFI`), Directions/Call/Copy Address actions, and **"Show Excluded Partners & Why"** exposing high-NPA/overdue exclusions.
- **Checklist & PDF Summary (`/checklist`):** Scheme-specific interactive document checklist ("typical — confirm with partner"), 1-page browser PDF summary (lazy-loaded `jsPDF`), WhatsApp share link, and Copy Text Summary.
- **Tamper-Evident Audit Log (`/audit`):** SHA-256 hash-chained log of consent, recommendations, disputes, and config edits (Web Crypto API) with Verify Chain, Simulate Tamper (Demo) + Restore, and JSON export.
- **Voice Support:** Reusable `<ReadAloudButton />` (`en-IN` / `hi-IN` / `mr-IN`) and `<VoiceInputButton />` via the Web Speech API with graceful fallback.
- **Learn, About & Officer View:** Tap-to-explain Glossary + searchable rule-based FAQ (`/learn`), transparent rules & assumptions page (`/about`), and a demo Channel-Partner Officer Dashboard (`/officer`) with filterable sample applications, Recharts analytics, and live Form/JSON parameter editing.
- **Demo Personas & Guided Tour:** 4 one-tap synthetic personas (Street Food Vendor → Micro, Tailoring Unit Owner → Term, Student → Education, Over-Income Applicant → Ineligible) plus a skippable 2-minute Guided Tour.
- **Installable PWA:** Asset precaching and code-split `leaflet`, `jspdf`, and `recharts` bundles via `vite-plugin-pwa`.

### Architecture Choice
- **No Backend / No Login:** SchemeSaathi deliberately runs 100% client-side in your browser for privacy, zero secrets, zero tracking, and instant availability with no server dependencies.

---

## Domain Rules & Assumptions

| Parameter | Current Default | Status Tag |
| --- | --- | --- |
| Annual family income limit | `<= ₹5,00,000` (rural & urban, eff. 7 Jan 2026) | [Official rule](https://www.pib.gov.in/PressReleaseDetail.aspx?PRID=2223171&reg=3&lang=1) |
| Loan share / Borrower margin | Up to `90%` loan / at least `10%` margin | [Official rule](https://www.dosje.gov.in/organisation/national-scheduled-castes-finance-and-development-corporation/faq/) |
| Micro Finance Scheme (via SCAs) | Cost `<= ₹1,40,000`, loan `Math.min(cost * 0.9, 125000)`, `6.5%` p.a., `36` mo (incl. `3` mo moratorium, quarterly) | [Official rule](https://www.dosje.gov.in/organisation/national-scheduled-castes-finance-and-development-corporation/faq/) |
| Aajeevika Micro-Finance (NBFC-MFI) | Beneficiary interest rate `15.0%` p.a. | [Official rule](https://www.dosje.gov.in/organisation/national-scheduled-castes-finance-and-development-corporation/faq/) |
| Term Loan Scheme | `₹1,40,000 < cost <= ₹50,00,000`, loan `Math.min(cost * 0.9, 4500000)`, `8.0%` p.a., `84` mo (incl. `6` mo moratorium; `12` mo plantation/construction) | [Official rule](https://www.dosje.gov.in/organisation/national-scheduled-castes-finance-and-development-corporation/) |
| Above `₹50,00,000` | Clear "Not Covered" outcome | Official rule |
| Educational Loan Scheme (core terms) | Up to `₹40,00,000` or `90%` of course fee (whichever is less), `6.5%` p.a., repayment up to `12` years (`144` mo) | [Official rule](https://www.dosje.gov.in/organisation/national-scheduled-castes-finance-and-development-corporation/) |
| Educational Loan moratorium default | `48` mo (assumes `36` mo course + `12` mo grace; editable in calculator) | Assumption |
| Partner active overdues norm | No active overdues to NSFDC | [Official rule](https://www.dosje.gov.in/organisation/national-scheduled-castes-finance-and-development-corporation/faq/) |
| Partner NPA exclusion cutoff | `> 8.0%` NPA | Assumption |
| Affordability EMI/income limit | `40%` of monthly household income | Assumption |
| Default moratorium interest mode | `interest-only` (toggleable to `accruing`) | Assumption |
| Informal moneylender comparison | Default `36%` p.a. (range `18%–60%` p.a.) | Assumption |
| Document checklist | Typical checklist — confirm with partner | Assumption |

All parameters live in `src/config.ts` and `src/data/schemes.json` and can be live-edited at `/officer`.

---

## Privacy, Consent & Honest Audit Log Limits

- **Private in Your Browser:** All inputs, consent receipts, disputes, checked documents, and audit entries reside strictly in your browser's `localStorage`. Zero analytics, zero cookies, zero external LLM calls.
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
- **Testing & PWA:** `vitest`, `vite-plugin-pwa`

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
│   │   ├── calendar.ts           # RFC 5545 .ics repayment planner export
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
