# MCA Data Audit

**Created:** 12/24/2026 17:24:29  
**Updated:** 12/24/2026 20:53:48  
**Exported:** 12/25/2026 22:08:07  
**Link:** [https://gemini.google.com/app/f79dac8572f8108d?hl=en-IN](https://gemini.google.com/app/f79dac8572f8108d?hl=en-IN)  

## User:

> 12/24/2026 17:24:29

- filings.json (application/json)

I'm building a web page for Indian CAs, lawyers, and business owners that turns a company's raw MCA filings JSON into a clear story someone can understand in a minute. I've attached the JSON file for one made-up company.
Before we write any UI code, help me audit the data thoroughly:
1. Summarize the schema and what happened to this company year by year (incorporation, filings, directors, financials, capital changes, or anything else in the file).
2. List every anomaly, inconsistency, missing value, duplicate, unit mismatch, date issue, or suspicious number hidden in this JSON—even small ones. For each issue, show the exact field/record and explain why it matters.
3. Recommend how each issue should be handled on the page (e.g., flag it, exclude it from charts, normalize it, show a disclaimer) rather than silently hiding or crashing on it.
Do not write code yet. Only give me the data breakdown and anomaly audit.

## Gemini:

> 12/24/2026 17:24:29 · Helium Medium

> **Thinking steps**
>
> **Audited annual financial filings**
>
> Inspected the company performance metrics and yearly records in the dataset to trace the evolution of operations over time.
>
> **Identified filing anomalies**
>
> Examined the nineteen corporate records for Tarangini Packaging Private Limited and pinpointed specific inconsistencies, including duplicate identifier S1081 with mixed date formats, mixed currency units between rupees and lakhs, and out-of-order filing sequences.
>
> **Audited fiscal anomalies and metrics**
>
> Examined the chronological financial filings, uncovered missing annual accounts, flagged a premature loan repayment sequence, and identified a suspicious unit mislabeling in the twenty twenty-three accounts.

### 1. Schema Summary & Year-by-Year Timeline

#### Schema Overview
The JSON file contains 3 top-level fields: `note` (a disclaimer that the company and figures are fictional), `company` (`"Tarangini Packaging Private Limited"`), and `filings` (an array of 19 polymorphic records). Every filing shares 4 base keys—`id`, `form`, `filed`, and `financial_year` (nullable for event-based filings)—with extra fields varying by `form`:

* **Incorporation** (1 record): `directors` (array of strings), `capital_inr` (number)
* **Accounts** (10 records): `unit` (string), `revenue` (number), `profit` (number), plus an optional `note` (string, present only once)
* **Annual return** (3 records): `shareholders` (number)
* **Share allotment** (1 record): `shares` (number), `raised_inr` (number)
* **Loan registered / Loan repaid** (2 records): `lender` (string), `amount_inr` (number)
* **Director left / Director joined** (2 records): `name` (string)\[filings.json\]

#### Year-by-Year Story (Normalized to ₹ Lakhs where clear)
* **FY 2016–17 (Year 1):** Incorporated on 11 July 2016 (`S1001`) with ₹1.00 lakh initial capital and two directors/shareholders: Meera Joshi and Arvind Rao. First Accounts (`S1014`) filed in Oct 2017 show ₹18.40 lakh revenue and a ₹3.10 lakh loss; Annual return (`S1015`) confirms 2 shareholders.
* **FY 2017–18:** Revenue jumped more than 5x to ₹96.40 lakh with a ₹4.10 lakh profit (`S1042`). Annual return (`S1043`) still shows 2 shareholders.
* **FY 2018–19:** On 15 Feb 2019 (`S1077`), the company allotted 15,000 shares to raise ₹45.00 lakh (₹300/share). Accounts (`S1081`, filed twice) show revenue of ₹214.70 lakh and profit of ₹18.20 lakh. No Annual return is present.
* **FY 2019–20:** A ₹1.20 crore (₹120.00 lakh) loan from Sample Bank was registered on 20 Jan 2020 (`S1102`). *(An anomalous loan-repayment record `S1190` is dated 30 June 2019—before the loan was registered.)* Revenue dipped to ₹198.30 lakh with a ₹22.60 lakh loss (`S1129`, filed late on 12 Jan 2021).
* **FY 2020–21:** On 2 Dec 2020, Arvind Rao exited (`S1130`) and Farah Khan joined (`S1131`) as director. **No Accounts or Annual return** appear for this financial year.
* **FY 2021–22:** Accounts were filed on 27 Oct 2022 (`S1166`: ₹402.90 lakh revenue, ₹31.50 lakh profit) and then superseded by a **Revised** filing on 15 Dec 2022 (`S1171`: ₹412.90 lakh revenue, ₹29.80 lakh profit). No Annual return is present.
* **FY 2022–23:** Accounts (`S1204`, reported in crores) show ₹6.38 crore (₹638.00 lakh) revenue and ₹0.54 crore (₹54.00 lakh) profit. Annual return (`S1205`) shows shareholders increased from 2 to 5.
* **FY 2023–24:** Accounts (`S1239`) list revenue as `8.91` and profit as `0.77` with `unit: "lakhs"`. Given the surrounding years, these figures are almost certainly in **crores** (₹891.00 lakh / ₹77.00 lakh), not lakhs. No Annual return is present.
* **FY 2024–25:** Accounts (`S1266`, back in lakhs) show ₹1,124.60 lakh (₹11.25 crore) revenue and ₹102.30 lakh (₹1.02 crore) profit. No Annual return is present.\[filings.json\]

---

### 2. Complete Anomaly & Data-Quality Audit

#### A. Critical Financial, Duplicate & Chronology Issues

| Issue | Exact Record / Field | Why It Matters |
| :--- | :--- | :--- |
| **Duplicate filing & duplicate `id`** | `S1081` (appears twice; `filed`: `"29/10/2019"` and `"2019-10-29"`, identical revenue `214.7` and profit `18.2`) | Using `id` as a React key or primary key will cause UI collisions/bugs; naive aggregation will double-count FY 2018–19 revenue and profit. |
| **Mixed date format** | `S1081` #1: `filed: "29/10/2019"` vs. all other records using ISO `YYYY-MM-DD` | Standard `new Date("29/10/2019")` in JavaScript evaluates to `Invalid Date` or misparses DD/MM as MM/DD, crashing timelines or breaking sort order. |
| **Probable unit mislabeling (100x distortion)** | `S1239` (FY 2023–24): `unit: "lakhs"`, `revenue: 8.91`, `profit: 0.77` | Read literally, revenue drops 98.6% from ₹638L (2022–23) to ₹8.91L, then spikes 126x to ₹1,124.6L (2024–25). Profit margin stays consistent across all three years (8.46% → 8.64% → 9.10%), strongly implying `S1239` was actually entered in **crores** and mislabeled `"lakhs"`. |
| **Loan repaid before registered** | `S1190` (`Loan repaid`, `filed: "2019-06-30"`) vs. `S1102` (`Loan registered`, `filed: "2020-01-20"`), both Sample Bank, `amount_inr: 12000000` | Chronologically impossible as an MCA charge lifecycle; a reader or lawyer will immediately question whether there was an earlier loan, a wrong date, or swapped filings. |
| **Revised financial statement** | `S1166` (original FY 2021–22: `402.9` / `31.5`) vs. `S1171` (`note: "Revised"`, FY 2021–22: `412.9` / `29.8`) | Plotting both breaks one-bar-per-year charts and skews totals/growth rates. Showing only the original gives CAs outdated numbers. |
| **Inconsistent currency units across years** | `S1014` (`"rupees"`), `S1042`–`S1171` & `S1239`–`S1266` (`"lakhs"`), `S1204` (`"crores"`) | Plotting raw `revenue` and `profit` makes FY 2016–17 (`1,840,000`) dwarf FY 2024–25 (`1,124.6`), completely misrepresenting company growth. |
| **Missing FY 2020–21 Accounts** | Gap between `S1129` (FY 2019–20) and `S1166`/`S1171` (FY 2021–22) | A continuous chart will hide a full missing year (a major red flag for due diligence and compliance checks). |

#### B. Compliance Gaps, Structural Quirks & Missing Context

| Issue | Exact Record / Field | Why It Matters |
| :--- | :--- | :--- |
| **Missing Annual Returns (5 of 8+ years)** | Present only for `2016-17` (`S1015`), `2017-18` (`S1043`), `2022-23` (`S1205`). Missing for `2018-19`, `2019-20`, `2020-21`, `2021-22`, `2023-24`, `2024-25` | Prevents year-by-year tracking of shareholder changes (e.g., we can't tell *when* shareholders rose from 2 to 5 between FY 2017–18 and FY 2022–23) and signals either incomplete source data or filing defaults. |
| **Array is not chronologically sorted** | `S1129` (`2021-01-12`) precedes `S1130`/`S1131` (`2020-12-02`); `S1190` (`2019-06-30`) sits between `2022-12-15` and `2023-10-29` | Rendering the array in raw order produces a scrambled timeline; it appears sorted by `id`, not by `filed` date. |
| **Late FY 2019–20 Accounts filing** | `S1129` (`filed: "2021-01-12"`) vs. typical late-October pattern (`S1014`, `S1042`, `S1081`, `S1166`, `S1204`, `S1239`, `S1266`) | Worth surfacing gently as a delayed filing (consistent with pandemic-era MCA extensions, though the file doesn't state the reason). |
| **Ambiguous share allotment capital** | `S1077`: `shares: 15000`, `raised_inr: 4500000` (no face value or securities premium split) | `raised_inr` is ₹45 lakh (₹300/share), but without face value you cannot compute paid-up share capital (e.g., ₹10 face value = ₹1.5L paid-up + ₹43.5L premium). |
| **No `unit` field on non-Accounts filings** | `S1001` (`capital_inr`), `S1077` (`raised_inr`), `S1102`/`S1190` (`amount_inr`) | Uses `_inr` suffixes instead of `unit`, meaning parsers must handle two different schema conventions for monetary amounts. |
| **Nullable `financial_year`** | `financial_year: null` on `S1001`, `S1077`, `S1102`, `S1130`, `S1131`, `S1190` | Expected for event-based filings, but grouping strictly by `financial_year` will drop or misfile them into an `"Unknown"` bucket. |
| **Optional `note` field & fictional disclaimer** | `S1171` (`note: "Revised"`), top-level `note: "This company and every figure are made up."` | The UI must handle optional fields safely and keep the fictional disclaimer visible so no user mistakes this for live MCA data. |
| **No explicit charge/loan ID or director DIN** | `S1102`/`S1190` match only on `lender` + `amount_inr`; `S1130`/`S1131` match only on `name` | If two directors shared a name or two loans had the same lender/amount, naive linking would collide. |\[filings.json\]

---

### 3. Recommended UI/UX Handling Strategy

* **Schema normalization & sorting (before rendering):**
  * Parse dates strictly using ISO first, with an explicit fallback parser for `DD/MM/YYYY` (not `new Date()`). Never mutate the original string—keep it available in an expandable "Raw filing" drawer or audit log.
  * Sort all timeline events by parsed `filed` date (with `id` as tie-breaker), while flagging out-of-order `id` sequences in a subtle data-quality panel.
  * Convert all monetary amounts internally to a single base unit (₹ Lakhs or ₹ Crores, with a user toggle—Indian CAs typically prefer **₹ Lakhs** or **₹ Crores** with Indian comma formatting like `11,24,60,000`). Always retain the original `unit` and raw value in tooltips.
* **Duplicate `S1081` (FY 2018–19):**
  * Deduplicate automatically for charts and totals by matching `(id, financial_year, form, revenue, profit)` and parsed date.
  * Do **not** silently drop it: display a badge on the FY 2018–19 timeline card (e.g., *"Duplicate filing collapsed — raw date mismatch: `29/10/2019` vs `2019-10-29`"*) so lawyers/CAs can verify the source.
* **Revised FY 2021–22 Accounts (`S1166` vs `S1171`):**
  * Use `S1171` (Revised) as the active figure in headline KPIs, charts, and YoY growth calculations.
  * Keep `S1166` accessible via a *"Revised (+₹10.0L rev / −₹1.7L profit)"* tag or expandable diff row so auditors immediately see what changed.
* **Suspected unit error on FY 2023–24 (`S1239`):**
  * **Do not** silently rewrite `lakhs` to `crores`, and **do not** blindly plot `8.91` lakhs (which breaks the chart scale and misleads business owners).
  * Exclude `S1239` from automated YoY % growth badges and trendlines by default (or render it as a **dashed/hollow "Needs Verification" bar/point** with a clear warning banner: *"Source lists ₹8.91 Lakhs; adjacent years suggest ₹8.91 Crores may have been intended"*). Optionally offer a manual **"Preview as Crores"** toggle for analysts.
* **Impossible loan dates (`S1190` before `S1102`):**
  * Do **not** auto-mark the Sample Bank loan as "Cleanly Closed / ₹0 Debt."
  * Display the loan status as **"Conflict / Check Filing Dates"** with a clear timeline alert noting that the repayment date (`2019-06-30`) precedes the registration date (`2020-01-20`), even though the repayment filing ID (`S1190`) is later than the registration ID (`S1102`).
* **Missing FY 2020–21 Accounts & Missing Annual Returns:**
  * Leave a **visible empty slot / gap** on the financial chart for FY 2020–21 labeled *"No filing in dataset"*—never interpolate or draw a solid line connecting FY 2019–20 straight to FY 2021–22.
  * For Annual returns, show a compact compliance dot-matrix (one column per FY) marking present vs. missing years, and note that the shareholder jump from 2 → 5 happened *sometime* between FY 2017–18 and FY 2022–23.
* **Event-based filings (`financial_year: null`) & Share Allotment (`S1077`):**
  * Map event filings to an Indian FY (April–March) solely for timeline grouping, while labeling the derived FY as *"by filing date"* rather than an official `financial_year`.
  * Present `S1077` strictly as *"₹45.0L raised (15,000 shares @ ₹300/share)"* and include a short note that paid-up capital vs. securities premium cannot be split without face value.
* **Top-level disclaimer:**
  * Surface a clean, non-intrusive banner displaying the dataset's `note` (`"Sample data — fictional company and figures"`) alongside a summary **"Data Health"** strip at the top of the page (e.g., *19 raw records → 1 duplicate collapsed, 1 revised filing applied, 1 unit conflict, 1 date conflict, 1 missing FY*).\[filings.json\]

## User:

> 12/24/2026 17:30:03

Good audit. One small correction before we build: across the 9 financial years from FY 2016–17 to FY 2024–25, there are 6 missing Annual Returns (not 5)—present only for 2016–17, 2017–18, and 2022–23.
Now let's build the single-page web app in React + Vite + Tailwind CSS + Recharts (easy to deploy free on Vercel/Netlify or GitHub Pages). Load filings.json by default so a first-time visitor immediately sees Tarangini Packaging Private Limited's story with zero instructions.
Design it like it's going live on filesure.in tomorrow for Indian CAs, lawyers, and business owners:
- Visual direction: Clean, authoritative, warm-neutral corporate aesthetic (think modern fintech/legal research—crisp light background, deep slate/navy ink, subtle muted borders, restrained accent color, amber/red strictly for genuine data warnings). Clean typography (e.g., Inter or Plus Jakarta Sans + tabular numerals for all financial numbers). Generous whitespace, zero clutter.
- Responsive: Must look and work just as well on a 375px phone screen as on a laptop.
Include these sections:
1. Header & Fictional Data Notice: Company name, status/incorporation summary, a subtle badge noting this is fictional sample data (from note), a ₹ Lakhs / ₹ Crores unit toggle, and a clean "Load JSON" control (paste or upload a custom JSON file, plus a "Reset to sample" button).
2. 60-Second Story (Hero Summary): A short, plain-English paragraph telling the company's story at a glance, paired with 4 compact KPI cards (Latest Revenue FY 2024–25, Latest Profit & Margin, Total Equity Raised + Shareholding Change, and Data Issues Flagged).
3. Revenue & Profit Chart (Interactive):
  - Convert all amounts cleanly to the selected unit (₹ Lakhs or ₹ Crores) using Indian number formatting.
  - Leave an explicit empty gap for FY 2020–21 ("No accounts filed")—never draw a fake line across it.
  - For FY 2023–24 (S1239), default to showing it clearly flagged as "Needs verification" (dashed/outlined visual or warning marker) rather than silently rewriting lakhs to crores. Include a clear toggle: "Preview FY 2023–24 as ₹ Crores" so analysts can compare both views.
  - Use the revised FY 2021–22 filing (S1171) as active, with a note/tooltip showing the original S1166 delta.
4. Year-by-Year Story Timeline: Chronologically sorted by parsed filing date (safe DD/MM/YYYY + ISO parser). For each FY, show what happened in plain English alongside expandable raw filing details, plus inline badges where anomalies occurred (duplicate collapsed on S1081, revised S1171, late S1129, loan date conflict on S1102/S1190, derived FY for event filings).
5. Data Quality & How We Handled It: A clear, scannable audit table/card list of every issue found in the JSON, the exact filing ID(s), and how the app handled it. Also include a compact Annual Return Compliance strip across all 9 FYs showing filed vs. missing years.
6. Bulletproof Input Handling: Handle empty input, invalid JSON, valid JSON with missing/wrong structure, and very long/many-row inputs cleanly with friendly, actionable inline error/empty states—never crash or show a blank screen.
Give me the exact project structure and complete, working code for every file so I can run it locally with npm install && npm run dev.

## Gemini:

> 12/24/2026 17:30:03 · Helium Medium

> **Thinking steps**
>
> **Evaluated financial return timelines**
>
> Analyzed the nine-year period from FY 2016-17 through FY 2024-25 to determine that six annual returns are missing, with filings present only for the 2016 period.
>
> **Designed React fintech application structure**
>
> Architected a production-ready application layout utilizing React, Vite, and Tailwind CSS to process multi-year corporate filings, incorporating automated data normalization utilities and interactive financial compliance charts.

Good catch on the count—across the 9 financial years (`2016–17` through `2024–25`), Annual Returns are filed for **3 years** (`2016–17`, `2017–18`, `2022–23`) and missing for **6 years** (`2018–19`, `2019–20`, `2020–21`, `2021–22`, `2023–24`, `2024–25`)\[filings.json\].

Below is the exact project structure and complete code for a single-page **React + Vite + Tailwind CSS + Recharts** app ready to run locally with `npm install && npm run dev` and deploy directly to Vercel, Netlify, or GitHub Pages.

### Project Structure

```text
tarangini-mca-viewer/
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
└── src/
    ├── index.css
    ├── main.jsx
    ├── data/
    │   └── filings.json
    ├── utils/
    │   └── parseFilings.js
    └── App.jsx
```

---

### `package.json`

```json
{
  "name": "tarangini-mca-viewer",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "lucide-react": "^0.460.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "recharts": "^2.13.3"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.3",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.49",
    "tailwindcss": "^3.4.15",
    "vite": "^5.4.11"
  }
}
```

### `index.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>MCA Filing Story — Company Intelligence</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
      rel="stylesheet"
    />
  </head>
  <body class="bg-[#FAF9F7] text-[#111827] antialiased">
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

### `vite.config.js`

```javascript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
});
```

### `postcss.config.js`

```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

### `tailwind.config.js`

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        ink: {
          900: '#0F172A',
          700: '#334155',
          500: '#64748B',
          300: '#CBD5E1',
        },
        surface: {
          50: '#FAF9F7',
          100: '#F4F2EE',
        },
        brand: {
          600: '#1D4ED8',
          700: '#1E40AF',
          50: '#EFF6FF',
        },
      },
    },
  },
  plugins: [],
};
```

### `src/index.css`

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  body {
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
    background-color: #faf9f7;
    color: #0f172a;
  }
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}
```

### `src/main.jsx`

```javascript
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

### `src/data/filings.json`

```json
{
 "note": "This company and every figure are made up.",
 "company": "Tarangini Packaging Private Limited",
 "filings": [
  {
   "id": "S1001",
   "form": "Incorporation",
   "filed": "2016-07-11",
   "financial_year": null,
   "directors": [
    "Meera Joshi",
    "Arvind Rao"
   ],
   "capital_inr": 100000
  },
  {
   "id": "S1014",
   "form": "Accounts",
   "filed": "2017-10-28",
   "financial_year": "2016-17",
   "unit": "rupees",
   "revenue": 1840000,
   "profit": -310000
  },
  {
   "id": "S1015",
   "form": "Annual return",
   "filed": "2017-11-26",
   "financial_year": "2016-17",
   "shareholders": 2
  },
  {
   "id": "S1042",
   "form": "Accounts",
   "filed": "2018-10-30",
   "financial_year": "2017-18",
   "unit": "lakhs",
   "revenue": 96.4,
   "profit": 4.1
  },
  {
   "id": "S1043",
   "form": "Annual return",
   "filed": "2018-11-29",
   "financial_year": "2017-18",
   "shareholders": 2
  },
  {
   "id": "S1077",
   "form": "Share allotment",
   "filed": "2019-02-15",
   "financial_year": null,
   "shares": 15000,
   "raised_inr": 4500000
  },
  {
   "id": "S1081",
   "form": "Accounts",
   "filed": "29/10/2019",
   "financial_year": "2018-19",
   "unit": "lakhs",
   "revenue": 214.7,
   "profit": 18.2
  },
  {
   "id": "S1081",
   "form": "Accounts",
   "filed": "2019-10-29",
   "financial_year": "2018-19",
   "unit": "lakhs",
   "revenue": 214.7,
   "profit": 18.2
  },
  {
   "id": "S1102",
   "form": "Loan registered",
   "filed": "2020-01-20",
   "financial_year": null,
   "lender": "Sample Bank",
   "amount_inr": 12000000
  },
  {
   "id": "S1129",
   "form": "Accounts",
   "filed": "2021-01-12",
   "financial_year": "2019-20",
   "unit": "lakhs",
   "revenue": 198.3,
   "profit": -22.6
  },
  {
   "id": "S1130",
   "form": "Director left",
   "filed": "2020-12-02",
   "financial_year": null,
   "name": "Arvind Rao"
  },
  {
   "id": "S1131",
   "form": "Director joined",
   "filed": "2020-12-02",
   "financial_year": null,
   "name": "Farah Khan"
  },
  {
   "id": "S1166",
   "form": "Accounts",
   "filed": "2022-10-27",
   "financial_year": "2021-22",
   "unit": "lakhs",
   "revenue": 402.9,
   "profit": 31.5
  },
  {
   "id": "S1171",
   "form": "Accounts",
   "filed": "2022-12-15",
   "financial_year": "2021-22",
   "unit": "lakhs",
   "revenue": 412.9,
   "profit": 29.8,
   "note": "Revised"
  },
  {
   "id": "S1190",
   "form": "Loan repaid",
   "filed": "2019-06-30",
   "financial_year": null,
   "lender": "Sample Bank",
   "amount_inr": 12000000
  },
  {
   "id": "S1204",
   "form": "Accounts",
   "filed": "2023-10-29",
   "financial_year": "2022-23",
   "unit": "crores",
   "revenue": 6.38,
   "profit": 0.54
  },
  {
   "id": "S1205",
   "form": "Annual return",
   "filed": "2023-11-28",
   "financial_year": "2022-23",
   "shareholders": 5
  },
  {
   "id": "S1239",
   "form": "Accounts",
   "filed": "2024-10-30",
   "financial_year": "2023-24",
   "unit": "lakhs",
   "revenue": 8.91,
   "profit": 0.77
  },
  {
   "id": "S1266",
   "form": "Accounts",
   "filed": "2025-10-30",
   "financial_year": "2024-25",
   "unit": "lakhs",
   "revenue": 1124.6,
   "profit": 102.3
  }
 ]
}
```

### `src/utils/parseFilings.js`

```javascript
/**
 * Safe parser for ISO (YYYY-MM-DD) and DD/MM/YYYY dates.
 * Returns { iso, dateObj, format } or null.
 */
export function parseFilingDate(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();

  // ISO YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const dateObj = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    if (
      dateObj.getUTCFullYear() === Number(y) &&
      dateObj.getUTCMonth() === Number(m) - 1 &&
      dateObj.getUTCDate() === Number(d)
    ) {
      return { iso: `${y}-${m}-${d}`, dateObj, format: 'ISO' };
    }
  }

  // DD/MM/YYYY
  const dmyMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    const dateObj = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    if (
      dateObj.getUTCFullYear() === Number(y) &&
      dateObj.getUTCMonth() === Number(m) - 1 &&
      dateObj.getUTCDate() === Number(d)
    ) {
      return { iso: `${y}-${m}-${d}`, dateObj, format: 'DMY' };
    }
  }

  return null;
}

export function formatIndianDate(iso) {
  if (!iso) return 'Unknown date';
  const parsed = parseFilingDate(iso);
  if (!parsed) return iso;
  return parsed.dateObj.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Derive Indian financial year (Apr–Mar) from parsed date */
export function deriveFYFromDate(dateObj) {
  if (!dateObj) return null;
  const year = dateObj.getUTCFullYear();
  const month = dateObj.getUTCMonth() + 1; // 1–12
  const startYear = month >= 4 ? year : year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endShort}`;
}

export function formatFYLabel(fy) {
  if (!fy) return 'Unassigned';
  return `FY ${fy.replace('-', '–')}`;
}

/** Convert any reported unit to INR Lakhs internally */
export function toLakhs(value, unit) {
  if (typeof value !== 'number' || Number.isNaN(value)) return null;
  const u = String(unit || 'rupees').toLowerCase().trim();
  if (u === 'crores' || u === 'crore' || u === 'cr') return value * 100;
  if (u === 'lakhs' || u === 'lakh' || u === 'l') return value;
  // default rupees
  return value / 100000;
}

/** Convert INR Lakhs into chosen display unit ('lakhs' | 'crores') */
export function fromLakhs(lakhsVal, displayUnit) {
  if (lakhsVal === null || lakhsVal === undefined || Number.isNaN(lakhsVal)) return null;
  return displayUnit === 'crores' ? lakhsVal / 100 : lakhsVal;
}

export function formatINR(lakhsVal, displayUnit = 'lakhs', decimals = 2) {
  if (lakhsVal === null || lakhsVal === undefined || Number.isNaN(lakhsVal)) return '—';
  const val = fromLakhs(lakhsVal, displayUnit);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
  const suffix = displayUnit === 'crores' ? 'Cr' : 'L';
  return `₹${formatted} ${suffix}`;
}

export function formatExactINR(rupees) {
  if (typeof rupees !== 'number' || Number.isNaN(rupees)) return '—';
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(rupees)}`;
}

function fyStartYear(fy) {
  const m = /^(\d{4})-/.exec(String(fy || ''));
  return m ? Number(m[1]) : 9999;
}

function generateFYRange(startFY, endFY) {
  const s = fyStartYear(startFY);
  const e = fyStartYear(endFY);
  if (s === 9999 || e === 9999 || e < s || e - s > 50) return [];
  const result = [];
  for (let y = s; y <= e; y++) {
    result.push(`${y}-${String((y + 1) % 100).padStart(2, '0')}`);
  }
  return result;
}

/**
 * Validates raw uploaded/pasted JSON and returns { ok, error, data }.
 */
export function validateAndAnalyze(rawInput) {
  if (!rawInput || (typeof rawInput === 'object' && Object.keys(rawInput).length === 0)) {
    return { ok: false, error: 'The JSON input is empty. Paste or upload a valid company filings JSON.' };
  }

  if (typeof rawInput !== 'object' || Array.isArray(rawInput)) {
    return { ok: false, error: 'Expected a JSON object with "company" and "filings" array at the top level.' };
  }

  if (!Array.isArray(rawInput.filings)) {
    return { ok: false, error: 'Missing or invalid "filings" array. Expected { "company": "...", "filings": [...] }.' };
  }

  if (rawInput.filings.length === 0) {
    return { ok: false, error: 'The "filings" array is empty—there are no records to visualize.' };
  }

  const companyName = typeof rawInput.company === 'string' && rawInput.company.trim()
    ? rawInput.company.trim()
    : 'Unnamed Company';
  const disclaimerNote = typeof rawInput.note === 'string' ? rawInput.note.trim() : null;

  const issues = [];
  const parsedRecords = [];
  const seenKeys = new Map();
  let duplicateCount = 0;

  // 1. Parse, normalize dates, and collapse exact duplicates
  rawInput.filings.forEach((rec, index) => {
    if (!rec || typeof rec !== 'object') {
      issues.push({
        severity: 'warning',
        category: 'Invalid Record',
        ids: `Row #${index + 1}`,
        summary: 'Skipped a non-object entry inside the filings array.',
        handling: 'Excluded from timeline and charts so rendering does not crash.',
      });
      return;
    }

    const parsedDate = parseFilingDate(rec.filed);
    const iso = parsedDate?.iso || null;
    const isDMY = parsedDate?.format === 'DMY';

    if (isDMY) {
      issues.push({
        severity: 'warning',
        category: 'Date Format',
        ids: rec.id || `Row #${index + 1}`,
        summary: `Uses DD/MM/YYYY ("${rec.filed}") instead of standard ISO YYYY-MM-DD.`,
        handling: 'Parsed with an explicit DD/MM/YYYY fallback; original string preserved in raw view.',
      });
    } else if (!parsedDate && rec.filed) {
      issues.push({
        severity: 'critical',
        category: 'Invalid Date',
        ids: rec.id || `Row #${index + 1}`,
        summary: `Unparseable filing date "${rec.filed}".`,
        handling: 'Placed at end of timeline with raw date retained.',
      });
    }

    const dedupeKey = [
      rec.id,
      rec.form,
      iso,
      rec.financial_year ?? '',
      rec.revenue ?? '',
      rec.profit ?? '',
      rec.shareholders ?? '',
      rec.amount_inr ?? '',
      rec.raised_inr ?? '',
      rec.name ?? '',
    ].join('|');

    if (seenKeys.has(dedupeKey)) {
      duplicateCount += 1;
      const existing = seenKeys.get(dedupeKey);
      existing.duplicateCollapsed = true;
      existing.duplicateRawDates.push(rec.filed);
      issues.push({
        severity: 'warning',
        category: 'Duplicate Filing',
        ids: rec.id || 'N/A',
        summary: `Appears multiple times with identical ${rec.form} figures (raw dates: "${existing.raw.filed}" and "${rec.filed}").`,
        handling: 'Collapsed to one active record to prevent double-counting revenue/profit.',
      });
      return;
    }

    const derivedFY = rec.financial_year || deriveFYFromDate(parsedDate?.dateObj);
    const entry = {
      uid: `${rec.id || 'row'}-${index}`,
      id: rec.id || `ROW-${index + 1}`,
      form: rec.form || 'Unknown Form',
      rawDate: rec.filed || null,
      isoDate: iso,
      dateObj: parsedDate?.dateObj || null,
      dateFormat: parsedDate?.format || 'INVALID',
      officialFY: rec.financial_year || null,
      fy: derivedFY,
      fyDerived: !rec.financial_year && Boolean(derivedFY),
      duplicateCollapsed: false,
      duplicateRawDates: rec.filed ? [rec.filed] : [],
      raw: rec,
      badges: [],
    };

    if (entry.fyDerived) {
      entry.badges.push({ label: 'Derived FY', tone: 'neutral' });
    }
    if (isDMY) {
      entry.badges.push({ label: 'DD/MM/YYYY normalized', tone: 'amber' });
    }

    seenKeys.set(dedupeKey, entry);
    parsedRecords.push(entry);
  });

  // Check if raw array was out of chronological order
  let outOfOrder = false;
  for (let i = 1; i < parsedRecords.length; i++) {
    const prev = parsedRecords[i - 1].isoDate;
    const curr = parsedRecords[i].isoDate;
    if (prev && curr && curr < prev) {
      outOfOrder = true;
      break;
    }
  }
  if (outOfOrder) {
    issues.push({
      severity: 'info',
      category: 'Unsorted Input',
      ids: 'filings[]',
      summary: 'Raw filings array is not sorted chronologically by filing date (e.g., S1129 precedes S1130/S1131; S1190 sits near 2023).',
      handling: 'Re-sorted chronologically by parsed filing date with ID as tie-breaker.',
    });
  }

  // Add duplicate badge to collapsed entries
  parsedRecords.forEach((r) => {
    if (r.duplicateCollapsed) {
      r.badges.push({ label: 'Duplicate collapsed', tone: 'amber' });
    }
  });

  // Sort chronologically
  parsedRecords.sort((a, b) => {
    if (a.isoDate && b.isoDate && a.isoDate !== b.isoDate) {
      return a.isoDate.localeCompare(b.isoDate);
    }
    if (a.isoDate && !b.isoDate) return -1;
    if (!a.isoDate && b.isoDate) return 1;
    return String(a.id).localeCompare(String(b.id));
  });

  // 2. Group Accounts by FY & handle Revised filings + Late filings
  const accountsByFY = new Map();
  const unitsSeen = new Set();

  parsedRecords
    .filter((r) => String(r.form).toLowerCase() === 'accounts')
    .forEach((r) => {
      if (r.raw.unit) unitsSeen.add(String(r.raw.unit).toLowerCase());
      const fy = r.fy;
      if (!fy) return;
      if (!accountsByFY.has(fy)) accountsByFY.set(fy, []);
      accountsByFY.get(fy).push(r);

      // Late filing check (after Nov 30 of the following calendar year)
      if (r.dateObj) {
        const endYear = fyStartYear(fy) + 1;
        const standardCutoff = new Date(Date.UTC(endYear, 10, 30)); // Nov 30
        if (r.dateObj > standardCutoff) {
          r.isLate = true;
          r.badges.push({ label: 'Late filing', tone: 'amber' });
          issues.push({
            severity: 'info',
            category: 'Late Filing',
            ids: r.id,
            summary: `FY ${fy.replace('-', '–')} Accounts filed on ${formatIndianDate(r.isoDate)} (past typical late-October pattern).`,
            handling: 'Flagged with an inline "Late filing" badge on the timeline.',
          });
        }
      }
    });

  if (unitsSeen.size > 1) {
    issues.push({
      severity: 'info',
      category: 'Mixed Currency Units',
      ids: 'Accounts',
      summary: `Reported units vary across years: ${Array.from(unitsSeen).join(', ')}.`,
      handling: 'Normalized all amounts to a unified base unit internally with a live ₹ Lakhs / ₹ Crores toggle.',
    });
  }

  // Active Accounts map per FY
  const activeAccounts = new Map();
  accountsByFY.forEach((list, fy) => {
    if (list.length === 1) {
      activeAccounts.set(fy, { active: list[0], original: null });
      return;
    }
    // Prefer explicitly "Revised" note, else latest filed
    const sorted = [...list].sort((a, b) => (a.isoDate || '').localeCompare(b.isoDate || ''));
    const revised = sorted.find((x) => /revised/i.test(String(x.raw.note || ''))) || sorted[sorted.length - 1];
    const original = sorted.find((x) => x !== revised) || null;
    revised.badges.push({ label: 'Revised (Active)', tone: 'blue' });
    if (original) {
      original.superseded = true;
      original.badges.push({ label: 'Superseded', tone: 'neutral' });
      const revDeltaL = toLakhs(revised.raw.revenue, revised.raw.unit) - toLakhs(original.raw.revenue, original.raw.unit);
      const profDeltaL = toLakhs(revised.raw.profit, revised.raw.unit) - toLakhs(original.raw.profit, original.raw.unit);
      issues.push({
        severity: 'info',
        category: 'Revised Filing',
        ids: `${original.id} → ${revised.id}`,
        summary: `FY ${fy.replace('-', '–')} has both original (${original.id}) and revised (${revised.id}) Accounts.`,
        handling: `Using ${revised.id} as active (${revDeltaL >= 0 ? '+' : ''}${revDeltaL.toFixed(1)}L rev, ${profDeltaL >= 0 ? '+' : ''}${profDeltaL.toFixed(1)}L profit vs. ${original.id}).`,
      });
    }
    activeAccounts.set(fy, { active: revised, original });
  });

  // 3. Determine full FY span
  const allFYs = parsedRecords.map((r) => r.fy).filter(Boolean).sort((a, b) => fyStartYear(a) - fyStartYear(b));
  const fyRange = allFYs.length > 0 ? generateFYRange(allFYs[0], allFYs[allFYs.length - 1]) : [];

  // 4. Build Annual Returns compliance strip
  const annualReturnByFY = new Map();
  parsedRecords
    .filter((r) => String(r.form).toLowerCase() === 'annual return')
    .forEach((r) => {
      if (r.fy) annualReturnByFY.set(r.fy, r);
    });

  const missingAnnualReturnFYs = fyRange.filter((fy) => !annualReturnByFY.has(fy));
  if (missingAnnualReturnFYs.length > 0) {
    issues.push({
      severity: 'warning',
      category: 'Missing Annual Returns',
      ids: `${missingAnnualReturnFYs.length} of ${fyRange.length} FYs`,
      summary: `Annual Returns missing for: ${missingAnnualReturnFYs.map(formatFYLabel).join(', ')}.`,
      handling: 'Shown in the 9-FY compliance strip below; shareholder jumps cannot be pinned to an exact year in the gap.',
    });
  }

  // 5. Build Chart Data + Detect Missing FY Accounts & Suspected 100x Unit Error
  const preliminaryRows = fyRange.map((fy) => {
    const acc = activeAccounts.get(fy);
    if (!acc) {
      return {
        fy,
        label: formatFYLabel(fy),
        shortLabel: fy.replace('-', '–'),
        missing: true,
        revenueLakhs: null,
        profitLakhs: null,
        suspectedCrores: false,
      };
    }
    const { active, original } = acc;
    const revL = toLakhs(active.raw.revenue, active.raw.unit);
    const profL = toLakhs(active.raw.profit, active.raw.unit);
    const origRevL = original ? toLakhs(original.raw.revenue, original.raw.unit) : null;
    const origProfL = original ? toLakhs(original.raw.profit, original.raw.unit) : null;

    return {
      fy,
      label: formatFYLabel(fy),
      shortLabel: fy.replace('-', '–'),
      missing: false,
      id: active.id,
      unit: active.raw.unit,
      rawRevenue: active.raw.revenue,
      rawProfit: active.raw.profit,
      revenueLakhs: revL,
      profitLakhs: profL,
      originalId: original?.id || null,
      originalRevDeltaL: origRevL !== null ? revL - origRevL : null,
      originalProfDeltaL: origProfL !== null ? profL - origProfL : null,
      suspectedCrores: false,
      recordRef: active,
    };
  });

  // Missing Accounts check
  const missingAccountFYs = preliminaryRows.filter((r) => r.missing).map((r) => r.fy);
  if (missingAccountFYs.length > 0) {
    issues.push({
      severity: 'critical',
      category: 'Missing Accounts',
      ids: missingAccountFYs.map(formatFYLabel).join(', '),
      summary: `No Accounts filing present for ${missingAccountFYs.map(formatFYLabel).join(', ')}.`,
      handling: 'Rendered as an explicit empty gap on the chart ("No accounts filed")—never interpolated.',
    });
  }

  // Heuristic for 100x unit mismatch (e.g., S1239 labeled "lakhs" when neighbors are ~600–1100 lakhs)
  for (let i = 1; i < preliminaryRows.length - 1; i++) {
    const prev = preliminaryRows[i - 1];
    const curr = preliminaryRows[i];
    const next = preliminaryRows[i + 1];
    if (
      !curr.missing &&
      !prev.missing &&
      !next.missing &&
      String(curr.unit).toLowerCase() === 'lakhs' &&
      curr.revenueLakhs > 0 &&
      prev.revenueLakhs / curr.revenueLakhs > 20 &&
      next.revenueLakhs / curr.revenueLakhs > 20
    ) {
      curr.suspectedCrores = true;
      curr.recordRef.badges.push({ label: 'Unit mismatch?', tone: 'red' });
      issues.push({
        severity: 'critical',
        category: 'Probable Unit Mislabel',
        ids: curr.id,
        summary: `${curr.label} reports revenue ${curr.rawRevenue} and profit ${curr.rawProfit} with unit "${curr.unit}". Surrounding years suggest "crores" (${(curr.rawRevenue * 100).toFixed(0)} L / ${(curr.rawProfit * 100).toFixed(0)} L).`,
        handling: 'Flagged as "Needs verification" by default; not silently rewritten. Use the "Preview as ₹ Crores" toggle to compare.',
      });
    }
  }

  // 6. Loan chronology conflict detection
  const loansRegistered = parsedRecords.filter((r) => String(r.form).toLowerCase() === 'loan registered');
  const loansRepaid = parsedRecords.filter((r) => String(r.form).toLowerCase() === 'loan repaid');
  let loanConflict = null;

  loansRepaid.forEach((repaid) => {
    const match = loansRegistered.find(
      (reg) =>
        reg.raw.lender === repaid.raw.lender &&
        reg.raw.amount_inr === repaid.raw.amount_inr
    );
    if (match && repaid.isoDate && match.isoDate && repaid.isoDate < match.isoDate) {
      match.badges.push({ label: 'Date conflict', tone: 'red' });
      repaid.badges.push({ label: 'Date conflict', tone: 'red' });
      loanConflict = { registered: match, repaid };
      issues.push({
        severity: 'critical',
        category: 'Chronology Conflict',
        ids: `${match.id} / ${repaid.id}`,
        summary: `Loan from ${repaid.raw.lender} (${formatExactINR(repaid.raw.amount_inr)}) shows repayment on ${formatIndianDate(repaid.isoDate)} — before registration on ${formatIndianDate(match.isoDate)}.`,
        handling: 'Loan status is flagged "Conflict / Check Filing Dates" instead of assuming it is cleanly closed.',
      });
    }
  });

  // 7. Share allotment note
  const allotments = parsedRecords.filter((r) => String(r.form).toLowerCase() === 'share allotment');
  const totalEquityRaisedINR = allotments.reduce((sum, r) => sum + (Number(r.raw.raised_inr) || 0), 0);
  if (allotments.length > 0) {
    issues.push({
      severity: 'info',
      category: 'Missing Face Value',
      ids: allotments.map((a) => a.id).join(', '),
      summary: 'Share allotment lists total shares and amount raised, without face value vs. securities premium split.',
      handling: 'Displayed as total raised (and implied price per share) without guessing paid-up capital.',
    });
  }

  // Incorporation & Shareholders
  const incRecord = parsedRecords.find((r) => String(r.form).toLowerCase() === 'incorporation') || null;
  const arList = Array.from(annualReturnByFY.values()).sort((a, b) => fyStartYear(a.fy) - fyStartYear(b.fy));
  const earliestShareholders = arList[0]?.raw?.shareholders ?? null;
  const latestShareholders = arList[arList.length - 1]?.raw?.shareholders ?? null;

  // Latest clean Accounts record
  const validAccountRows = preliminaryRows.filter((r) => !r.missing);
  const latestAccounts = validAccountRows[validAccountRows.length - 1] || null;

  // Group records by FY for Timeline
  const timelineByFY = fyRange.map((fy) => {
    const items = parsedRecords.filter((r) => r.fy === fy);
    return {
      fy,
      label: formatFYLabel(fy),
      items,
      hasAccounts: activeAccounts.has(fy),
      hasAnnualReturn: annualReturnByFY.has(fy),
    };
  });

  return {
    ok: true,
    data: {
      companyName,
      disclaimerNote,
      rawCount: rawInput.filings.length,
      cleanCount: parsedRecords.length,
      duplicateCount,
      incRecord,
      fyRange,
      chartRows: preliminaryRows,
      timelineByFY,
      issues,
      loanConflict,
      totalEquityRaisedINR,
      earliestShareholders,
      latestShareholders,
      latestAccounts,
      annualReturnCompliance: fyRange.map((fy) => ({
        fy,
        label: fy.replace('-', '–'),
        filed: annualReturnByFY.has(fy),
        id: annualReturnByFY.get(fy)?.id || null,
      })),
      missingAnnualReturnCount: missingAnnualReturnFYs.length,
    },
  };
}
```

### `src/App.jsx`

```javascript
import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceArea,
} from 'recharts';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileJson,
  Info,
  RotateCcw,
  ShieldAlert,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import defaultFilings from './data/filings.json';
import {
  formatExactINR,
  formatFYLabel,
  formatINR,
  formatIndianDate,
  fromLakhs,
  validateAndAnalyze,
} from './utils/parseFilings.js';

function Badge({ label, tone = 'neutral' }) {
  const styles = {
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    red: 'bg-red-50 text-red-700 border-red-200',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium leading-tight ${
        styles[tone] || styles.neutral
      }`}
    >
      {label}
    </span>
  );
}

function summarizeRecord(rec) {
  const r = rec.raw;
  const form = String(rec.form).toLowerCase();
  if (form === 'incorporation') {
    return `Incorporated with ${formatExactINR(r.capital_inr)} initial capital and directors: ${(r.directors || []).join(', ')}.`;
  }
  if (form === 'accounts') {
    const rev = `${r.revenue} ${r.unit || 'rupees'}`;
    const prof = `${r.profit} ${r.unit || 'rupees'}`;
    return `Reported revenue of ${rev} and ${r.profit < 0 ? 'net loss' : 'net profit'} of ${prof}${r.note ? ` (${r.note})` : ''}.`;
  }
  if (form === 'annual return') {
    return `Annual return confirmed ${r.shareholders} shareholder${r.shareholders === 1 ? '' : 's'}.`;
  }
  if (form === 'share allotment') {
    const perShare = r.shares ? Math.round(r.raised_inr / r.shares) : null;
    return `Allotted ${new Intl.NumberFormat('en-IN').format(r.shares)} shares to raise ${formatExactINR(r.raised_inr)}${perShare ? ` (₹${perShare}/share)` : ''}.`;
  }
  if (form === 'loan registered') {
    return `Charge/loan of ${formatExactINR(r.amount_inr)} registered with ${r.lender}.`;
  }
  if (form === 'loan repaid') {
    return `Loan repayment of ${formatExactINR(r.amount_inr)} reported for ${r.lender}.`;
  }
  if (form === 'director left') {
    return `${r.name} ceased to be a director.`;
  }
  if (form === 'director joined') {
    return `${r.name} appointed as a director.`;
  }
  return `Filed ${rec.form}.`;
}

function CustomTooltip({ active, payload, unit, previewCrores }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;
  if (row.missing) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-lg text-xs">
        <p className="font-semibold text-ink-900">{row.label}</p>
        <p className="mt-1 text-slate-500">No Accounts filing present in dataset.</p>
      </div>
    );
  }

  const effectiveRevL = row.suspectedCrores && previewCrores ? row.revenueLakhs * 100 : row.revenueLakhs;
  const effectiveProfL = row.suspectedCrores && previewCrores ? row.profitLakhs * 100 : row.profitLakhs;
  const margin = effectiveRevL > 0 ? (effectiveProfL / effectiveRevL) * 100 : null;

  return (
    <div className="max-w-xs rounded-lg border border-slate-200 bg-white p-3 shadow-lg text-xs">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold text-ink-900">{row.label}</p>
        <span className="font-mono text-[11px] text-slate-500">{row.id}</span>
      </div>

      <div className="mt-2 space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-slate-600">Revenue</span>
          <span className="font-semibold text-ink-900">{formatINR(effectiveRevL, unit)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-600">Net Profit</span>
          <span
            className={`font-semibold ${
              effectiveProfL < 0 ? 'text-red-600' : 'text-emerald-700'
            }`}
          >
            {formatINR(effectiveProfL, unit)}
          </span>
        </div>
        {margin !== null && (
          <div className="flex justify-between gap-4 border-t border-slate-100 pt-1">
            <span className="text-slate-500">Net Margin</span>
            <span className="font-medium text-ink-700">{margin.toFixed(1)}%</span>
          </div>
        )}
      </div>

      {row.originalId && (
        <p className="mt-2 rounded bg-blue-50 px-2 py-1 text-[11px] text-blue-800">
          Revised filing active. vs {row.originalId}: {row.originalRevDeltaL >= 0 ? '+' : ''}
          {row.originalRevDeltaL.toFixed(1)}L rev, {row.originalProfDeltaL >= 0 ? '+' : ''}
          {row.originalProfDeltaL.toFixed(1)}L profit.
        </p>
      )}

      {row.suspectedCrores && (
        <p className="mt-2 rounded bg-amber-50 px-2 py-1 text-[11px] text-amber-900">
          {previewCrores
            ? `Previewing source "${row.rawRevenue} / ${row.rawProfit}" as Crores (raw unit says "${row.unit}").`
            : `Needs verification: raw file labels "${row.rawRevenue} / ${row.rawProfit}" as "${row.unit}", likely meant as Crores.`}
        </p>
      )}
    </div>
  );
}

export default function App() {
  const [rawJsonObj, setRawJsonObj] = useState(defaultFilings);
  const [unit, setUnit] = useState('lakhs'); // 'lakhs' | 'crores'
  const [previewCrores, setPreviewCrores] = useState(false);
  const [expandedUIDs, setExpandedUIDs] = useState({});
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [loadError, setLoadError] = useState(null);
  const [isCustomData, setIsCustomData] = useState(false);

  const analysis = useMemo(() => validateAndAnalyze(rawJsonObj), [rawJsonObj]);

  const toggleExpanded = (uid) => {
    setExpandedUIDs((prev) => ({ ...prev, [uid]: !prev[uid] }));
  };

  const handleLoadFromText = () => {
    setLoadError(null);
    const trimmed = pasteText.trim();
    if (!trimmed) {
      setLoadError('Please paste JSON text or choose a .json file.');
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      setLoadError(`Invalid JSON syntax: ${err.message}`);
      return;
    }
    const check = validateAndAnalyze(parsed);
    if (!check.ok) {
      setLoadError(check.error);
      return;
    }
    setRawJsonObj(parsed);
    setIsCustomData(true);
    setShowLoadModal(false);
    setPasteText('');
    setExpandedUIDs({});
  };

  const handleFileUpload = (e) => {
    setLoadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const check = validateAndAnalyze(parsed);
        if (!check.ok) {
          setLoadError(check.error);
          return;
        }
        setRawJsonObj(parsed);
        setIsCustomData(true);
        setShowLoadModal(false);
        setPasteText('');
        setExpandedUIDs({});
      } catch (err) {
        setLoadError(`Could not parse "${file.name}": ${err.message}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = () => {
    setRawJsonObj(defaultFilings);
    setIsCustomData(false);
    setPreviewCrores(false);
    setExpandedUIDs({});
    setLoadError(null);
  };

  // Fallback if somehow state becomes invalid
  if (!analysis.ok) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-xl border border-red-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-red-700 font-semibold">
            <ShieldAlert className="h-5 w-5" />
            <span>Unable to display filings</span>
          </div>
          <p className="mt-2 text-sm text-slate-600">{analysis.error}</p>
          <button
            onClick={handleReset}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-ink-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
            Reset to sample data
          </button>
        </div>
      </div>
    );
  }

  const d = analysis.data;
  const latest = d.latestAccounts;
  const latestMargin =
    latest && latest.revenueLakhs > 0 ? (latest.profitLakhs / latest.revenueLakhs) * 100 : null;
  const hasSuspectedUnitError = d.chartRows.some((r) => r.suspectedCrores);

  const chartData = d.chartRows.map((row) => {
    if (row.missing) {
      return { ...row, displayRev: null, displayProfit: null };
    }
    const revL = row.suspectedCrores && previewCrores ? row.revenueLakhs * 100 : row.revenueLakhs;
    const profL = row.suspectedCrores && previewCrores ? row.profitLakhs * 100 : row.profitLakhs;
    return {
      ...row,
      displayRev: Number(fromLakhs(revL, unit).toFixed(2)),
      displayProfit: Number(fromLakhs(profL, unit).toFixed(2)),
    };
  });

  const criticalCount = d.issues.filter((i) => i.severity === 'critical').length;
  const warningCount = d.issues.filter((i) => i.severity === 'warning').length;

  return (
    <div className="min-h-screen bg-surface-50 text-ink-900">
      {/* 1. Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink-900 text-white">
                  <Building2 className="h-4 w-4" />
                </span>
                <h1 className="text-xl font-bold tracking-tight text-ink-900 sm:text-2xl truncate">
                  {d.companyName}
                </h1>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-500">
                {d.incRecord && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Incorporated {formatIndianDate(d.incRecord.isoDate)}
                  </span>
                )}
                <span>•</span>
                <span>
                  {d.cleanCount} active filings ({d.rawCount} raw)
                </span>
                {d.disclaimerNote && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-medium text-amber-800">
                    <Info className="h-3 w-3" />
                    {d.disclaimerNote}
                  </span>
                )}
              </div>
            </div>

            {/* Controls */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Unit Toggle */}
              <div
                className="inline-flex rounded-lg border border-slate-200 bg-surface-100 p-0.5 text-xs font-medium"
                role="group"
                aria-label="Currency unit toggle"
              >
                <button
                  onClick={() => setUnit('lakhs')}
                  className={`rounded-md px-3 py-1.5 transition ${
                    unit === 'lakhs'
                      ? 'bg-white text-ink-900 shadow-sm'
                      : 'text-ink-500 hover:text-ink-900'
                  }`}
                >
                  ₹ Lakhs
                </button>
                <button
                  onClick={() => setUnit('crores')}
                  className={`rounded-md px-3 py-1.5 transition ${
                    unit === 'crores'
                      ? 'bg-white text-ink-900 shadow-sm'
                      : 'text-ink-500 hover:text-ink-900'
                  }`}
                >
                  ₹ Crores
                </button>
              </div>

              <button
                onClick={() => {
                  setLoadError(null);
                  setShowLoadModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-ink-900 shadow-sm hover:bg-slate-50"
              >
                <FileJson className="h-3.5 w-3.5" />
                Load JSON
              </button>

              {isCustomData && (
                <button
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface-100 px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset to sample
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* 2. 60-Second Story & KPI Cards */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">
            60-Second Story
          </p>
          <p className="mt-2 max-w-4xl text-sm leading-relaxed text-ink-700 sm:text-[15px]">
            {d.incRecord
              ? `Founded in ${d.incRecord.isoDate?.slice(0, 4)} with ${formatExactINR(d.incRecord.raw.capital_inr)} in initial capital, `
              : ''}
            <strong className="font-semibold text-ink-900">{d.companyName}</strong> scaled from early losses to{' '}
            {latest ? (
              <strong className="font-semibold text-ink-900 tabular-nums">
                {formatINR(latest.revenueLakhs, unit)}
              </strong>
            ) : (
              'strong revenue'
            )}{' '}
            in revenue and{' '}
            {latest ? (
              <strong className="font-semibold text-ink-900 tabular-nums">
                {formatINR(latest.profitLakhs, unit)}
              </strong>
            ) : (
              'positive profit'
            )}{' '}
            in {latest ? latest.label : 'its latest filing'}.{' '}
            {d.totalEquityRaisedINR > 0
              ? `It raised ${formatExactINR(d.totalEquityRaisedINR)} via share allotment`
              : ''}
            {d.earliestShareholders !== null && d.latestShareholders !== null
              ? ` and grew from ${d.earliestShareholders} to ${d.latestShareholders} shareholders.`
              : '.'}{' '}
            Before relying on these numbers for diligence, note the{' '}
            <strong className="font-semibold text-ink-900">{d.issues.length} data quality items</strong>{' '}
            flagged below—including a missing FY 2020–21 Accounts filing, a suspected unit mislabel in FY 2023–24, and a loan date conflict.
          </p>

          {/* 4 KPI Cards */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-surface-50 p-4">
              <p className="text-xs font-medium text-ink-500">
                Latest Revenue {latest ? `(${latest.shortLabel})` : ''}
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-ink-900 tabular-nums">
                {latest ? formatINR(latest.revenueLakhs, unit) : '—'}
              </p>
              <p className="mt-1 text-[11px] text-ink-500">
                {latest ? `Source filing ${latest.id}` : 'No accounts'}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-surface-50 p-4">
              <p className="text-xs font-medium text-ink-500">
                Latest Profit & Margin
              </p>
              <p
                className={`mt-1 text-2xl font-bold tracking-tight tabular-nums ${
                  latest && latest.profitLakhs < 0 ? 'text-red-600' : 'text-ink-900'
                }`}
              >
                {latest ? formatINR(latest.profitLakhs, unit) : '—'}
              </p>
              <p className="mt-1 text-[11px] text-ink-500 tabular-nums">
                {latestMargin !== null ? `${latestMargin.toFixed(1)}% net margin` : '—'}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-surface-50 p-4">
              <p className="text-xs font-medium text-ink-500">Equity Raised & Holders</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-ink-900 tabular-nums">
                {formatINR(d.totalEquityRaisedINR / 100000, unit)}
              </p>
              <p className="mt-1 text-[11px] text-ink-500">
                {d.earliestShareholders !== null && d.latestShareholders !== null
                  ? `Shareholders: ${d.earliestShareholders} → ${d.latestShareholders}`
                  : 'Shareholder count unavailable'}
              </p>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4">
              <p className="text-xs font-medium text-amber-900">Data Issues Flagged</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-amber-950 tabular-nums">
                {d.issues.length}
              </p>
              <p className="mt-1 text-[11px] text-amber-800">
                {criticalCount} critical · {warningCount} warning · {d.missingAnnualReturnCount} missing ARs
              </p>
            </div>
          </div>
        </section>

        {/* 3. Interactive Revenue & Profit Chart */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink-900">
                Revenue & Net Profit ({unit === 'crores' ? '₹ Crores' : '₹ Lakhs'})
              </h2>
              <p className="mt-0.5 text-xs text-ink-500">
                FY 2020–21 is intentionally left blank (no filing). FY 2021–22 uses the revised filing (S1171).
              </p>
            </div>

            {hasSuspectedUnitError && (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900">
                <input
                  type="checkbox"
                  checked={previewCrores}
                  onChange={(e) => setPreviewCrores(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-amber-400 text-amber-700 focus:ring-amber-500"
                />
                Preview FY 2023–24 as ₹ Crores
              </label>
            )}
          </div>

          <div className="mt-5 h-72 w-full sm:h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 12, right: 12, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}`}
                  width={52}
                />
                <Tooltip
                  content={<CustomTooltip unit={unit} previewCrores={previewCrores} />}
                />

                {/* Highlight missing FY gap */}
                {chartData
                  .filter((r) => r.missing)
                  .map((r) => (
                    <ReferenceArea
                      key={r.fy}
                      x1={r.shortLabel}
                      x2={r.shortLabel}
                      fill="#F1F5F9"
                      fillOpacity={0.9}
                    />
                  ))}

                <Bar dataKey="displayRev" name="Revenue" radius={[4, 4, 0, 0]} maxBarSize={44}>
                  {chartData.map((entry) => {
                    if (entry.suspectedCrores && !previewCrores) {
                      return (
                        <Cell
                          key={entry.fy}
                          fill="#FEF3C7"
                          stroke="#D97706"
                          strokeWidth={1.5}
                          strokeDasharray="4 3"
                        />
                      );
                    }
                    if (entry.suspectedCrores && previewCrores) {
                      return <Cell key={entry.fy} fill="#3B82F6" stroke="#1D4ED8" strokeDasharray="4 3" strokeWidth={1.5} />;
                    }
                    return <Cell key={entry.fy} fill="#1E293B" />;
                  })}
                </Bar>

                <Line
                  type="monotone"
                  dataKey="displayProfit"
                  name="Net Profit"
                  stroke="#059669"
                  strokeWidth={2}
                  connectNulls={false}
                  dot={(props) => {
                    const { cx, cy, payload } = props;
                    if (cx == null || cy == null || payload.missing) return null;
                    const color = payload.displayProfit < 0 ? '#DC2626' : '#059669';
                    return (
                      <circle
                        key={`dot-${payload.fy}`}
                        cx={cx}
                        cy={cy}
                        r={payload.suspectedCrores ? 5 : 3.5}
                        fill={payload.suspectedCrores ? '#FEF3C7' : color}
                        stroke={payload.suspectedCrores ? '#D97706' : '#FFFFFF'}
                        strokeWidth={1.5}
                      />
                    );
                  }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-[11px] text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-ink-900" /> Revenue
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Net Profit
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-600" /> Net Loss
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-amber-600 bg-amber-100" /> Needs Verification (FY 2023–24)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-200" /> No Accounts Filed (FY 2020–21)
            </span>
          </div>
        </section>

        {/* 4. Year-by-Year Story Timeline */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-base font-semibold text-ink-900">Year-by-Year Filing Timeline</h2>
          <p className="mt-0.5 text-xs text-ink-500">
            Sorted chronologically by parsed filing date (ISO + DD/MM/YYYY safe). Click any filing to inspect its raw JSON record.
          </p>

          <div className="mt-5 space-y-5">
            {d.timelineByFY.map((group) => (
              <div key={group.fy} className="grid grid-cols-1 gap-3 md:grid-cols-[120px_1fr]">
                <div className="flex flex-row items-center justify-between md:flex-col md:items-start md:justify-start">
                  <span className="text-sm font-bold text-ink-900 tabular-nums">{group.label}</span>
                  <div className="mt-0 flex gap-1 md:mt-1 md:flex-col">
                    {!group.hasAccounts && <Badge label="No Accounts" tone="red" />}
                    {!group.hasAnnualReturn && <Badge label="No AR" tone="neutral" />}
                  </div>
                </div>

                <div className="space-y-2 border-l-2 border-slate-200 pl-4">
                  {group.items.length === 0 ? (
                    <p className="py-1 text-xs italic text-slate-400">No filings recorded in this FY.</p>
                  ) : (
                    group.items.map((rec) => {
                      const isOpen = !!expandedUIDs[rec.uid];
                      return (
                        <div
                          key={rec.uid}
                          className={`rounded-lg border p-3 transition ${
                            rec.superseded
                              ? 'border-slate-200 bg-slate-50/70 opacity-80'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <button
                            onClick={() => toggleExpanded(rec.uid)}
                            className="flex w-full items-start justify-between gap-3 text-left"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs font-semibold text-ink-900">{rec.form}</span>
                                <span className="font-mono text-[11px] text-slate-500">{rec.id}</span>
                                <span className="text-[11px] text-slate-400">·</span>
                                <span className="text-[11px] text-slate-500">
                                  {formatIndianDate(rec.isoDate)}
                                </span>
                                {rec.badges.map((b, idx) => (
                                  <Badge key={idx} label={b.label} tone={b.tone} />
                                ))}
                              </div>
                              <p className="mt-1 text-xs text-ink-700 leading-relaxed">
                                {summarizeRecord(rec)}
                              </p>
                            </div>
                            <span className="mt-0.5 shrink-0 text-slate-400">
                              {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                            </span>
                          </button>

                          {isOpen && (
                            <div className="mt-3 rounded-md border border-slate-200 bg-slate-950 p-3 text-[11px] text-slate-100 overflow-x-auto">
                              {rec.duplicateCollapsed && (
                                <p className="mb-2 text-amber-300">
                                  Collapsed duplicate raw dates: {rec.duplicateRawDates.join(' , ')}
                                </p>
                              )}
                              <pre className="font-mono leading-relaxed">
                                {JSON.stringify(rec.raw, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Data Quality & Annual Return Compliance */}
        <section className="space-y-4">
          {/* Annual Return Compliance Strip */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-semibold text-ink-900">
                Annual Return Compliance ({d.fyRange.length} FYs)
              </h2>
              <span className="text-xs font-medium text-ink-500">
                {d.fyRange.length - d.missingAnnualReturnCount} filed · {d.missingAnnualReturnCount} missing
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
              {d.annualReturnCompliance.map((item) => (
                <div
                  key={item.fy}
                  className={`flex flex-col items-center rounded-lg border p-2.5 text-center ${
                    item.filed
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-surface-100 text-slate-500'
                  }`}
                >
                  {item.filed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-slate-400" />
                  )}
                  <span className="mt-1 text-[11px] font-semibold tabular-nums">{item.label}</span>
                  <span className="text-[10px]">{item.filed ? item.id : 'Missing'}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Audit Table */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-ink-900">
              Data Quality & How We Handled It
            </h2>
            <p className="mt-0.5 text-xs text-ink-500">
              Nothing is silently dropped or rewritten. Every inconsistency found in the JSON is surfaced below.
            </p>

            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead>
                  <tr className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                    <th className="py-2.5 pr-4">Issue</th>
                    <th className="py-2.5 pr-4">Filing ID(s)</th>
                    <th className="py-2.5 pr-4">What We Found</th>
                    <th className="py-2.5">How the App Handled It</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {d.issues.map((issue, idx) => (
                    <tr key={idx} className="align-top">
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-medium text-ink-900">
                          {issue.severity === 'critical' ? (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-600" />
                          ) : issue.severity === 'warning' ? (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                          ) : (
                            <Info className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                          )}
                          {issue.category}
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                        {issue.ids}
                      </td>
                      <td className="py-3 pr-4 text-ink-700 leading-relaxed min-w-[200px]">
                        {issue.summary}
                      </td>
                      <td className="py-3 text-ink-700 leading-relaxed min-w-[200px]">
                        {issue.handling}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      {/* Load JSON Modal */}
      {showLoadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-ink-900">Load MCA Filings JSON</h3>
              <button
                onClick={() => setShowLoadModal(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-ink-500">
              Upload a <code className="rounded bg-slate-100 px-1 py-0.5">.json</code> file or paste raw JSON matching the <code className="rounded bg-slate-100 px-1 py-0.5">{`{ company, filings }`}</code> structure.
            </p>

            <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-surface-50 px-4 py-5 text-center hover:bg-slate-100">
              <Upload className="h-5 w-5 text-ink-500" />
              <span className="mt-1.5 text-xs font-medium text-ink-700">
                Click to upload a JSON file
              </span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            <textarea
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              rows={6}
              placeholder='{ "company": "Acme Pvt Ltd", "filings": [ ... ] }'
              className="mt-3 w-full rounded-lg border border-slate-300 p-3 font-mono text-xs text-ink-900 focus:border-brand-600 focus:outline-none focus:ring-1 focus:ring-brand-600"
            />

            {loadError && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{loadError}</span>
              </div>
            )}

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                onClick={() => setShowLoadModal(false)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleLoadFromText}
                className="rounded-lg bg-ink-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
              >
                Visualize JSON
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
```

### Run Locally

```bash
npm install
npm run dev
```

For production builds (`npm run build`), the output goes to `dist/`, ready to drop onto Vercel, Netlify, or GitHub Pages with zero extra configuration.

## User:

> 12/24/2026 20:53:48

I reviewed the rendered page and caught a few bugs and polish items to fix before we deploy:
1. Fix duplicate Data Quality row & count: In the "Data Quality & How We Handled It" table, the Late Filing row for S1129 ("FY 2019–20 Accounts filed on 12 Jan 2021") appears twice, which inflates the "Data Issues Flagged" KPI to 12. Deduplicate that row so each real issue is counted once, and update S1171's label/description so it's clear Dec 2022 was a revised filing rather than duplicating S1129.
2. Make the chart self-explanatory without hovering:
  - Put a subtle centered label (No accounts filed) directly inside the FY 2020–21 gap bar.
  - Make the FY 2023–24 (S1239) anomaly much more obvious when in default mode (e.g., an amber dashed marker or callout tag like ₹8.91 L? / Check unit right above the baseline) so it doesn't disappear on the 0–1,200L scale.
  - Ensure the Net Profit line stands out clearly against the dark Revenue bars with readable tooltips showing exact revenue, profit, net margin, and the raw original unit/value.
3. Consistent Indian number formatting: Format raw rupee figures in the timeline descriptions using Indian commas (en-IN)—for example, S1014 currently shows 1840000 and 310000 instead of ₹18,40,000 and ₹3,10,000.
4. Verify edge cases & mobile layout: Make sure the Data Quality table scrolls cleanly or stacks into cards on a 375px phone screen with no horizontal page overflow, and double-check that the "Load JSON" modal cleanly handles:
  - Empty input
  - Malformed JSON
  - Valid JSON missing filings or with empty filings: []
  - A very long dataset (50+ filings) without breaking layout
Give me the exact updated files/diffs for these fixes.

## Gemini:

> 12/24/2026 20:53:48 · Helium Medium

> **Thinking steps**
>
> **Resolved duplicate filing entries**
>
> Filtered out redundant issue records within the parsing utility by refining the validation check inside the data processing pipeline to prevent identical filing identifiers from appearing twice.

Here are the exact fixes for all four items across `src/utils/parseFilings.js` and `src/App.jsx`.

### Summary of Fixes
1. **No duplicate Data Quality rows & clearer `S1171` label:** Added a deduplication pass on `issues` keyed by `category|ids` so no issue can ever be double-counted. Excluded revised filings (`note: "Revised"`) from the `Late Filing` check so `S1171` (Dec 2022) is clearly labeled as a **Revised filing** rather than confused with an overdue original filing like `S1129`\[filings.json\].
2. **Self-explanatory chart:**
   * Centered a vertical `"No accounts filed"` label directly inside the FY 2020–21 `ReferenceArea` gap.
   * Added an inline amber callout (`₹8.91 L?` / `Check unit`) right above the FY 2023–24 bar when in default mode so it stands out on the 0–1,200L scale.
   * Boosted the Net Profit line contrast (`#10B981`, `strokeWidth={2.5}`, white halo rings on dots) and added the **raw original value & unit** to the hover tooltip.
3. **Consistent Indian number formatting:** Updated `summarizeRecord()` in `App.jsx` so `rupees` values use `en-IN` commas (e.g., `₹18,40,000` and `₹3,10,000` instead of `1840000` and `310000`).
4. **Mobile layout & edge cases:** Stacked the Data Quality table into clean cards below `640px` (`sm:hidden`) to prevent horizontal overflow on 375px screens, and added a `"Show all"` pagination guard on the Timeline for datasets with 50+ filings.

---

### Updated `src/utils/parseFilings.js`

```javascript
/**
 * Safe parser for ISO (YYYY-MM-DD) and DD/MM/YYYY dates.
 * Returns { iso, dateObj, format } or null.
 */
export function parseFilingDate(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();

  // ISO YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const dateObj = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    if (
      dateObj.getUTCFullYear() === Number(y) &&
      dateObj.getUTCMonth() === Number(m) - 1 &&
      dateObj.getUTCDate() === Number(d)
    ) {
      return { iso: `${y}-${m}-${d}`, dateObj, format: 'ISO' };
    }
  }

  // DD/MM/YYYY
  const dmyMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    const dateObj = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    if (
      dateObj.getUTCFullYear() === Number(y) &&
      dateObj.getUTCMonth() === Number(m) - 1 &&
      dateObj.getUTCDate() === Number(d)
    ) {
      return { iso: `${y}-${m}-${d}`, dateObj, format: 'DMY' };
    }
  }

  return null;
}

export function formatIndianDate(iso) {
  if (!iso) return 'Unknown date';
  const parsed = parseFilingDate(iso);
  if (!parsed) return iso;
  return parsed.dateObj.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Derive Indian financial year (Apr–Mar) from parsed date */
export function deriveFYFromDate(dateObj) {
  if (!dateObj) return null;
  const year = dateObj.getUTCFullYear();
  const month = dateObj.getUTCMonth() + 1; // 1–12
  const startYear = month >= 4 ? year : year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endShort}`;
}

export function formatFYLabel(fy) {
  if (!fy) return 'Unassigned';
  return `FY ${fy.replace('-', '–')}`;
}

/** Convert any reported unit to INR Lakhs internally */
export function toLakhs(value, unit) {
  if (typeof value !== 'number' || Number.isNaN(value)) return null;
  const u = String(unit || 'rupees').toLowerCase().trim();
  if (u === 'crores' || u === 'crore' || u === 'cr') return value * 100;
  if (u === 'lakhs' || u === 'lakh' || u === 'l') return value;
  return value / 100000;
}

/** Convert INR Lakhs into chosen display unit ('lakhs' | 'crores') */
export function fromLakhs(lakhsVal, displayUnit) {
  if (lakhsVal === null || lakhsVal === undefined || Number.isNaN(lakhsVal)) return null;
  return displayUnit === 'crores' ? lakhsVal / 100 : lakhsVal;
}

export function formatINR(lakhsVal, displayUnit = 'lakhs', decimals = 2) {
  if (lakhsVal === null || lakhsVal === undefined || Number.isNaN(lakhsVal)) return '—';
  const val = fromLakhs(lakhsVal, displayUnit);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
  const suffix = displayUnit === 'crores' ? 'Cr' : 'L';
  return `₹${formatted} ${suffix}`;
}

export function formatExactINR(rupees) {
  if (typeof rupees !== 'number' || Number.isNaN(rupees)) return '—';
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(rupees)}`;
}

/** Format raw Accounts values with Indian commas based on their original unit */
export function formatRawAmount(value, unit) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  const u = String(unit || 'rupees').toLowerCase().trim();
  const absFormatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: u === 'rupees' ? 0 : 2,
  }).format(Math.abs(value));
  const sign = value < 0 ? '-' : '';
  if (u === 'rupees' || u === 'inr') return `${sign}₹${absFormatted}`;
  return `${sign}₹${absFormatted} ${unit}`;
}

function fyStartYear(fy) {
  const m = /^(\d{4})-/.exec(String(fy || ''));
  return m ? Number(m[1]) : 9999;
}

function generateFYRange(startFY, endFY) {
  const s = fyStartYear(startFY);
  const e = fyStartYear(endFY);
  if (s === 9999 || e === 9999 || e < s || e - s > 50) return [];
  const result = [];
  for (let y = s; y <= e; y++) {
    result.push(`${y}-${String((y + 1) % 100).padStart(2, '0')}`);
  }
  return result;
}

/**
 * Validates raw uploaded/pasted JSON and returns { ok, error, data }.
 */
export function validateAndAnalyze(rawInput) {
  if (!rawInput || (typeof rawInput === 'object' && Object.keys(rawInput).length === 0)) {
    return { ok: false, error: 'The JSON input is empty. Paste or upload a valid company filings JSON.' };
  }

  if (typeof rawInput !== 'object' || Array.isArray(rawInput)) {
    return { ok: false, error: 'Expected a JSON object with "company" and "filings" array at the top level.' };
  }

  if (!Array.isArray(rawInput.filings)) {
    return { ok: false, error: 'Missing or invalid "filings" array. Expected { "company": "...", "filings": [...] }.' };
  }

  if (rawInput.filings.length === 0) {
    return { ok: false, error: 'The "filings" array is empty—there are no records to visualize.' };
  }

  const companyName = typeof rawInput.company === 'string' && rawInput.company.trim()
    ? rawInput.company.trim()
    : 'Unnamed Company';
  const disclaimerNote = typeof rawInput.note === 'string' ? rawInput.note.trim() : null;

  const rawIssues = [];
  const parsedRecords = [];
  const seenKeys = new Map();
  let duplicateCount = 0;

  // 1. Parse, normalize dates, and collapse exact duplicates
  rawInput.filings.forEach((rec, index) => {
    if (!rec || typeof rec !== 'object') {
      rawIssues.push({
        severity: 'warning',
        category: 'Invalid Record',
        ids: `Row #${index + 1}`,
        summary: 'Skipped a non-object entry inside the filings array.',
        handling: 'Excluded from timeline and charts so rendering does not crash.',
      });
      return;
    }

    const parsedDate = parseFilingDate(rec.filed);
    const iso = parsedDate?.iso || null;
    const isDMY = parsedDate?.format === 'DMY';

    if (isDMY) {
      rawIssues.push({
        severity: 'warning',
        category: 'Date Format',
        ids: rec.id || `Row #${index + 1}`,
        summary: `Uses DD/MM/YYYY ("${rec.filed}") instead of standard ISO YYYY-MM-DD.`,
        handling: 'Parsed with an explicit DD/MM/YYYY fallback; original string preserved in raw view.',
      });
    } else if (!parsedDate && rec.filed) {
      rawIssues.push({
        severity: 'critical',
        category: 'Invalid Date',
        ids: rec.id || `Row #${index + 1}`,
        summary: `Unparseable filing date "${rec.filed}".`,
        handling: 'Placed at end of timeline with raw date retained.',
      });
    }

    const dedupeKey = [
      rec.id,
      rec.form,
      iso,
      rec.financial_year ?? '',
      rec.revenue ?? '',
      rec.profit ?? '',
      rec.shareholders ?? '',
      rec.amount_inr ?? '',
      rec.raised_inr ?? '',
      rec.name ?? '',
    ].join('|');

    if (seenKeys.has(dedupeKey)) {
      duplicateCount += 1;
      const existing = seenKeys.get(dedupeKey);
      existing.duplicateCollapsed = true;
      existing.duplicateRawDates.push(rec.filed);
      rawIssues.push({
        severity: 'warning',
        category: 'Duplicate Filing',
        ids: rec.id || 'N/A',
        summary: `Appears multiple times with identical ${rec.form} figures (raw dates: "${existing.raw.filed}" and "${rec.filed}").`,
        handling: 'Collapsed to one active record to prevent double-counting revenue/profit.',
      });
      return;
    }

    const derivedFY = rec.financial_year || deriveFYFromDate(parsedDate?.dateObj);
    const entry = {
      uid: `${rec.id || 'row'}-${index}`,
      id: rec.id || `ROW-${index + 1}`,
      form: rec.form || 'Unknown Form',
      rawDate: rec.filed || null,
      isoDate: iso,
      dateObj: parsedDate?.dateObj || null,
      dateFormat: parsedDate?.format || 'INVALID',
      officialFY: rec.financial_year || null,
      fy: derivedFY,
      fyDerived: !rec.financial_year && Boolean(derivedFY),
      duplicateCollapsed: false,
      duplicateRawDates: rec.filed ? [rec.filed] : [],
      raw: rec,
      badges: [],
    };

    if (entry.fyDerived) {
      entry.badges.push({ label: 'Derived FY', tone: 'neutral' });
    }
    if (isDMY) {
      entry.badges.push({ label: 'DD/MM/YYYY normalized', tone: 'amber' });
    }

    seenKeys.set(dedupeKey, entry);
    parsedRecords.push(entry);
  });

  // Check if raw array was out of chronological order
  let outOfOrder = false;
  for (let i = 1; i < parsedRecords.length; i++) {
    const prev = parsedRecords[i - 1].isoDate;
    const curr = parsedRecords[i].isoDate;
    if (prev && curr && curr < prev) {
      outOfOrder = true;
      break;
    }
  }
  if (outOfOrder) {
    rawIssues.push({
      severity: 'info',
      category: 'Unsorted Input',
      ids: 'filings[]',
      summary: 'Raw filings array is not sorted chronologically by filing date.',
      handling: 'Re-sorted chronologically by parsed filing date with ID as tie-breaker.',
    });
  }

  // Add duplicate badge to collapsed entries
  parsedRecords.forEach((r) => {
    if (r.duplicateCollapsed) {
      r.badges.push({ label: 'Duplicate collapsed', tone: 'amber' });
    }
  });

  // Sort chronologically
  parsedRecords.sort((a, b) => {
    if (a.isoDate && b.isoDate && a.isoDate !== b.isoDate) {
      return a.isoDate.localeCompare(b.isoDate);
    }
    if (a.isoDate && !b.isoDate) return -1;
    if (!a.isoDate && b.isoDate) return 1;
    return String(a.id).localeCompare(String(b.id));
  });

  // 2. Group Accounts by FY & handle Revised filings + Late filings (excluding Revised)
  const accountsByFY = new Map();
  const unitsSeen = new Set();

  parsedRecords
    .filter((r) => String(r.form).toLowerCase() === 'accounts')
    .forEach((r) => {
      if (r.raw.unit) unitsSeen.add(String(r.raw.unit).toLowerCase());
      const fy = r.fy;
      if (!fy) return;
      if (!accountsByFY.has(fy)) accountsByFY.set(fy, []);
      accountsByFY.get(fy).push(r);

      // Flag overdue ORIGINAL filings only (Revised filings are amendments, not late originals)
      const isRevisedNote = /revised/i.test(String(r.raw.note || ''));
      if (r.dateObj && !isRevisedNote) {
        const endYear = fyStartYear(fy) + 1;
        const standardCutoff = new Date(Date.UTC(endYear, 10, 30)); // Nov 30
        if (r.dateObj > standardCutoff) {
          r.isLate = true;
          r.badges.push({ label: 'Late filing', tone: 'amber' });
          rawIssues.push({
            severity: 'info',
            category: 'Late Filing',
            ids: r.id,
            summary: `${formatFYLabel(fy)} Accounts filed on ${formatIndianDate(r.isoDate)} (past typical late-October pattern).`,
            handling: 'Flagged with an inline "Late filing" badge on the timeline.',
          });
        }
      }
    });

  if (unitsSeen.size > 1) {
    rawIssues.push({
      severity: 'info',
      category: 'Mixed Currency Units',
      ids: 'Accounts',
      summary: `Reported units vary across years: ${Array.from(unitsSeen).join(', ')}.`,
      handling: 'Normalized all amounts to a unified base unit internally with a live ₹ Lakhs / ₹ Crores toggle.',
    });
  }

  // Active Accounts map per FY
  const activeAccounts = new Map();
  accountsByFY.forEach((list, fy) => {
    if (list.length === 1) {
      activeAccounts.set(fy, { active: list[0], original: null });
      return;
    }
    const sorted = [...list].sort((a, b) => (a.isoDate || '').localeCompare(b.isoDate || ''));
    const revised = sorted.find((x) => /revised/i.test(String(x.raw.note || ''))) || sorted[sorted.length - 1];
    const original = sorted.find((x) => x !== revised) || null;
    revised.badges.push({ label: 'Revised (Active)', tone: 'blue' });
    if (original) {
      original.superseded = true;
      original.badges.push({ label: 'Superseded', tone: 'neutral' });
      const revDeltaL = toLakhs(revised.raw.revenue, revised.raw.unit) - toLakhs(original.raw.revenue, original.raw.unit);
      const profDeltaL = toLakhs(revised.raw.profit, revised.raw.unit) - toLakhs(original.raw.profit, original.raw.unit);
      rawIssues.push({
        severity: 'info',
        category: 'Revised Filing',
        ids: `${original.id} → ${revised.id}`,
        summary: `${formatFYLabel(fy)} has an original (${original.id}, ${formatIndianDate(original.isoDate)}) and a revised amendment (${revised.id}, ${formatIndianDate(revised.isoDate)}).`,
        handling: `Using ${revised.id} as active (${revDeltaL >= 0 ? '+' : ''}${revDeltaL.toFixed(1)}L rev, ${profDeltaL >= 0 ? '+' : ''}${profDeltaL.toFixed(1)}L profit vs. ${original.id}).`,
      });
    }
    activeAccounts.set(fy, { active: revised, original });
  });

  // 3. Determine full FY span
  const allFYs = parsedRecords.map((r) => r.fy).filter(Boolean).sort((a, b) => fyStartYear(a) - fyStartYear(b));
  const fyRange = allFYs.length > 0 ? generateFYRange(allFYs[0], allFYs[allFYs.length - 1]) : [];

  // 4. Build Annual Returns compliance strip
  const annualReturnByFY = new Map();
  parsedRecords
    .filter((r) => String(r.form).toLowerCase() === 'annual return')
    .forEach((r) => {
      if (r.fy) annualReturnByFY.set(r.fy, r);
    });

  const missingAnnualReturnFYs = fyRange.filter((fy) => !annualReturnByFY.has(fy));
  if (missingAnnualReturnFYs.length > 0) {
    rawIssues.push({
      severity: 'warning',
      category: 'Missing Annual Returns',
      ids: `${missingAnnualReturnFYs.length} of ${fyRange.length} FYs`,
      summary: `Annual Returns missing for: ${missingAnnualReturnFYs.map(formatFYLabel).join(', ')}.`,
      handling: 'Shown in the compliance strip; shareholder jumps cannot be pinned to an exact year in the gap.',
    });
  }

  // 5. Build Chart Data + Detect Missing FY Accounts & Suspected 100x Unit Error
  const preliminaryRows = fyRange.map((fy) => {
    const acc = activeAccounts.get(fy);
    if (!acc) {
      return {
        fy,
        label: formatFYLabel(fy),
        shortLabel: fy.replace('-', '–'),
        missing: true,
        revenueLakhs: null,
        profitLakhs: null,
        suspectedCrores: false,
      };
    }
    const { active, original } = acc;
    const revL = toLakhs(active.raw.revenue, active.raw.unit);
    const profL = toLakhs(active.raw.profit, active.raw.unit);
    const origRevL = original ? toLakhs(original.raw.revenue, original.raw.unit) : null;
    const origProfL = original ? toLakhs(original.raw.profit, original.raw.unit) : null;

    return {
      fy,
      label: formatFYLabel(fy),
      shortLabel: fy.replace('-', '–'),
      missing: false,
      id: active.id,
      unit: active.raw.unit,
      rawRevenue: active.raw.revenue,
      rawProfit: active.raw.profit,
      revenueLakhs: revL,
      profitLakhs: profL,
      originalId: original?.id || null,
      originalRevDeltaL: origRevL !== null ? revL - origRevL : null,
      originalProfDeltaL: origProfL !== null ? profL - origProfL : null,
      suspectedCrores: false,
      recordRef: active,
    };
  });

  // Missing Accounts check
  const missingAccountFYs = preliminaryRows.filter((r) => r.missing).map((r) => r.fy);
  if (missingAccountFYs.length > 0) {
    rawIssues.push({
      severity: 'critical',
      category: 'Missing Accounts',
      ids: missingAccountFYs.map(formatFYLabel).join(', '),
      summary: `No Accounts filing present for ${missingAccountFYs.map(formatFYLabel).join(', ')}.`,
      handling: 'Rendered as an explicit empty gap on the chart ("No accounts filed")—never interpolated.',
    });
  }

  // Heuristic for 100x unit mismatch
  for (let i = 1; i < preliminaryRows.length - 1; i++) {
    const prev = preliminaryRows[i - 1];
    const curr = preliminaryRows[i];
    const next = preliminaryRows[i + 1];
    if (
      !curr.missing &&
      !prev.missing &&
      !next.missing &&
      String(curr.unit).toLowerCase() === 'lakhs' &&
      curr.revenueLakhs > 0 &&
      prev.revenueLakhs / curr.revenueLakhs > 20 &&
      next.revenueLakhs / curr.revenueLakhs > 20
    ) {
      curr.suspectedCrores = true;
      curr.recordRef.badges.push({ label: 'Unit mismatch?', tone: 'red' });
      rawIssues.push({
        severity: 'critical',
        category: 'Probable Unit Mislabel',
        ids: curr.id,
        summary: `${curr.label} reports revenue ${curr.rawRevenue} and profit ${curr.rawProfit} with unit "${curr.unit}". Surrounding years suggest "crores" (${(curr.rawRevenue * 100).toFixed(0)} L / ${(curr.rawProfit * 100).toFixed(0)} L).`,
        handling: 'Flagged as "Needs verification" by default; not silently rewritten. Use the "Preview as ₹ Crores" toggle to compare.',
      });
    }
  }

  // 6. Loan chronology conflict detection
  const loansRegistered = parsedRecords.filter((r) => String(r.form).toLowerCase() === 'loan registered');
  const loansRepaid = parsedRecords.filter((r) => String(r.form).toLowerCase() === 'loan repaid');
  let loanConflict = null;

  loansRepaid.forEach((repaid) => {
    const match = loansRegistered.find(
      (reg) =>
        reg.raw.lender === repaid.raw.lender &&
        reg.raw.amount_inr === repaid.raw.amount_inr
    );
    if (match && repaid.isoDate && match.isoDate && repaid.isoDate < match.isoDate) {
      match.badges.push({ label: 'Date conflict', tone: 'red' });
      repaid.badges.push({ label: 'Date conflict', tone: 'red' });
      loanConflict = { registered: match, repaid };
      rawIssues.push({
        severity: 'critical',
        category: 'Chronology Conflict',
        ids: `${match.id} / ${repaid.id}`,
        summary: `Loan from ${repaid.raw.lender} (${formatExactINR(repaid.raw.amount_inr)}) shows repayment on ${formatIndianDate(repaid.isoDate)} — before registration on ${formatIndianDate(match.isoDate)}.`,
        handling: 'Loan status is flagged "Conflict / Check Filing Dates" instead of assuming it is cleanly closed.',
      });
    }
  });

  // 7. Share allotment note
  const allotments = parsedRecords.filter((r) => String(r.form).toLowerCase() === 'share allotment');
  const totalEquityRaisedINR = allotments.reduce((sum, r) => sum + (Number(r.raw.raised_inr) || 0), 0);
  if (allotments.length > 0) {
    rawIssues.push({
      severity: 'info',
      category: 'Missing Face Value',
      ids: allotments.map((a) => a.id).join(', '),
      summary: 'Share allotment lists total shares and amount raised, without face value vs. securities premium split.',
      handling: 'Displayed as total raised (and implied price per share) without guessing paid-up capital.',
    });
  }

  // Deduplicate issues defensively by (category + ids)
  const issueMap = new Map();
  rawIssues.forEach((item) => {
    const key = `${item.category}|${item.ids}`;
    if (!issueMap.has(key)) issueMap.set(key, item);
  });
  const issues = Array.from(issueMap.values());

  // Incorporation & Shareholders
  const incRecord = parsedRecords.find((r) => String(r.form).toLowerCase() === 'incorporation') || null;
  const arList = Array.from(annualReturnByFY.values()).sort((a, b) => fyStartYear(a.fy) - fyStartYear(b.fy));
  const earliestShareholders = arList[0]?.raw?.shareholders ?? null;
  const latestShareholders = arList[arList.length - 1]?.raw?.shareholders ?? null;

  const validAccountRows = preliminaryRows.filter((r) => !r.missing);
  const latestAccounts = validAccountRows[validAccountRows.length - 1] || null;

  const timelineByFY = fyRange.map((fy) => {
    const items = parsedRecords.filter((r) => r.fy === fy);
    return {
      fy,
      label: formatFYLabel(fy),
      items,
      hasAccounts: activeAccounts.has(fy),
      hasAnnualReturn: annualReturnByFY.has(fy),
    };
  });

  return {
    ok: true,
    data: {
      companyName,
      disclaimerNote,
      rawCount: rawInput.filings.length,
      cleanCount: parsedRecords.length,
      duplicateCount,
      incRecord,
      fyRange,
      chartRows: preliminaryRows,
      timelineByFY,
      issues,
      loanConflict,
      totalEquityRaisedINR,
      earliestShareholders,
      latestShareholders,
      latestAccounts,
      annualReturnCompliance: fyRange.map((fy) => ({
        fy,
        label: fy.replace('-', '–'),
        filed: annualReturnByFY.has(fy),
        id: annualReturnByFY.get(fy)?.id || null,
      })),
      missingAnnualReturnCount: missingAnnualReturnFYs.length,
    },
  };
}
```

---

### Updated `src/App.jsx`

Key changes applied:
* Imports `formatRawAmount` and uses it in `summarizeRecord` and `CustomTooltip`.
* Adds `LabelList` custom renderer on the Revenue bar to draw the amber `₹8.91 L? / Check unit` callout directly above FY 2023–24 in default mode.
* Adds a centered vertical `"No accounts filed"` label inside the FY 2020–21 `ReferenceArea`.
* Adds a mobile card view (`sm:hidden`) for Data Quality alongside the desktop table (`hidden sm:block`).
* Adds a `"Show all FYs"` toggle when there are more than 12 FYs (helpful for 50+ filing datasets).

```javascript
import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceArea,
  LabelList,
} from 'recharts';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileJson,
  Info,
  RotateCcw,
  ShieldAlert,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import defaultFilings from './data/filings.json';
import {
  formatExactINR,
  formatINR,
  formatIndianDate,
  formatRawAmount,
  fromLakhs,
  validateAndAnalyze,
} from './utils/parseFilings.js';

function Badge({ label, tone = 'neutral' }) {
  const styles = {
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    red: 'bg-red-50 text-red-700 border-red-200',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium leading-tight ${
        styles[tone] || styles.neutral
      }`}
    >
      {label}
    </span>
  );
}

function summarizeRecord(rec) {
  const r = rec.raw;
  const form = String(rec.form).toLowerCase();
  if (form === 'incorporation') {
    return `Incorporated with ${formatExactINR(r.capital_inr)} initial capital and directors: ${(r.directors || []).join(', ')}.`;
  }
  if (form === 'accounts') {
    const rev = formatRawAmount(r.revenue, r.unit);
    const prof = formatRawAmount(r.profit, r.unit);
    return `Reported revenue of ${rev} and ${r.profit < 0 ? 'net loss' : 'net profit'} of ${prof}${r.note ? ` (${r.note} filing)` : ''}.`;
  }
  if (form === 'annual return') {
    return `Annual return confirmed ${r.shareholders} shareholder${r.shareholders === 1 ? '' : 's'}.`;
  }
  if (form === 'share allotment') {
    const perShare = r.shares ? Math.round(r.raised_inr / r.shares) : null;
    return `Allotted ${new Intl.NumberFormat('en-IN').format(r.shares)} shares to raise ${formatExactINR(r.raised_inr)}${perShare ? ` (${formatExactINR(perShare)}/share)` : ''}.`;
  }
  if (form === 'loan registered') {
    return `Charge/loan of ${formatExactINR(r.amount_inr)} registered with ${r.lender}.`;
  }
  if (form === 'loan repaid') {
    return `Loan repayment of ${formatExactINR(r.amount_inr)} reported for ${r.lender}.`;
  }
  if (form === 'director left') {
    return `${r.name} ceased to be a director.`;
  }
  if (form === 'director joined') {
    return `${r.name} appointed as a director.`;
  }
  return `Filed ${rec.form}.`;
}

function CustomTooltip({ active, payload, unit, previewCrores }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;
  if (row.missing) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-lg text-xs">
        <p className="font-semibold text-ink-900">{row.label}</p>
        <p className="mt-1 text-slate-500">No Accounts filing present in dataset.</p>
      </div>
    );
  }

  const effectiveRevL = row.suspectedCrores && previewCrores ? row.revenueLakhs * 100 : row.revenueLakhs;
  const effectiveProfL = row.suspectedCrores && previewCrores ? row.profitLakhs * 100 : row.profitLakhs;
  const margin = effectiveRevL > 0 ? (effectiveProfL / effectiveRevL) * 100 : null;

  return (
    <div className="max-w-xs rounded-lg border border-slate-200 bg-white p-3 shadow-lg text-xs">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold text-ink-900">{row.label}</p>
        <span className="font-mono text-[11px] text-slate-500">{row.id}</span>
      </div>

      <div className="mt-2 space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-slate-600">Revenue</span>
          <span className="font-semibold text-ink-900">{formatINR(effectiveRevL, unit)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-600">Net Profit</span>
          <span
            className={`font-semibold ${
              effectiveProfL < 0 ? 'text-red-600' : 'text-emerald-700'
            }`}
          >
            {formatINR(effectiveProfL, unit)}
          </span>
        </div>
        {margin !== null && (
          <div className="flex justify-between gap-4 border-t border-slate-100 pt-1">
            <span className="text-slate-500">Net Margin</span>
            <span className="font-medium text-ink-700">{margin.toFixed(1)}%</span>
          </div>
        )}
        <div className="flex justify-between gap-4 pt-1 text-[10px] text-slate-500">
          <span>Raw source</span>
          <span className="font-mono">
            {formatRawAmount(row.rawRevenue, row.unit)} / {formatRawAmount(row.rawProfit, row.unit)}
          </span>
        </div>
      </div>

      {row.originalId && (
        <p className="mt-2 rounded bg-blue-50 px-2 py-1 text-[11px] text-blue-800">
          Revised filing active. vs {row.originalId}: {row.originalRevDeltaL >= 0 ? '+' : ''}
          {row.originalRevDeltaL.toFixed(1)}L rev, {row.originalProfDeltaL >= 0 ? '+' : ''}
          {row.originalProfDeltaL.toFixed(1)}L profit.
        </p>
      )}

      {row.suspectedCrores && (
        <p className="mt-2 rounded bg-amber-50 px-2 py-1 text-[11px] text-amber-900">
          {previewCrores
            ? `Previewing source "${row.rawRevenue} / ${row.rawProfit}" as Crores (raw unit says "${row.unit}").`
            : `Needs verification: raw file labels "${row.rawRevenue} / ${row.rawProfit}" as "${row.unit}", likely meant as Crores.`}
        </p>
      )}
    </div>
  );
}

export default function App() {
  const [rawJsonObj, setRawJsonObj] = useState(defaultFilings);
  const [unit, setUnit] = useState('lakhs'); // 'lakhs' | 'crores'
  const [previewCrores, setPreviewCrores] = useState(false);
  const [expandedUIDs, setExpandedUIDs] = useState({});
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [loadError, setLoadError] = useState(null);
  const [isCustomData, setIsCustomData] = useState(false);
  const [showAllFYs, setShowAllFYs] = useState(false);

  const analysis = useMemo(() => validateAndAnalyze(rawJsonObj), [rawJsonObj]);

  const toggleExpanded = (uid) => {
    setExpandedUIDs((prev) => ({ ...prev, [uid]: !prev[uid] }));
  };

  const handleLoadFromText = () => {
    setLoadError(null);
    const trimmed = pasteText.trim();
    if (!trimmed) {
      setLoadError('Please paste JSON text or choose a .json file.');
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      setLoadError(`Invalid JSON syntax: ${err.message}`);
      return;
    }
    const check = validateAndAnalyze(parsed);
    if (!check.ok) {
      setLoadError(check.error);
      return;
    }
    setRawJsonObj(parsed);
    setIsCustomData(true);
    setShowLoadModal(false);
    setPasteText('');
    setExpandedUIDs({});
    setShowAllFYs(false);
  };

  const handleFileUpload = (e) => {
    setLoadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const check = validateAndAnalyze(parsed);
        if (!check.ok) {
          setLoadError(check.error);
          return;
        }
        setRawJsonObj(parsed);
        setIsCustomData(true);
        setShowLoadModal(false);
        setPasteText('');
        setExpandedUIDs({});
        setShowAllFYs(false);
      } catch (err) {
        setLoadError(`Could not parse "${file.name}": ${err.message}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = () => {
    setRawJsonObj(defaultFilings);
    setIsCustomData(false);
    setPreviewCrores(false);
    setExpandedUIDs({});
    setLoadError(null);
    setShowAllFYs(false);
  };

  if (!analysis.ok) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-xl border border-red-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-red-700 font-semibold">
            <ShieldAlert className="h-5 w-5" />
            <span>Unable to display filings</span>
          </div>
          <p className="mt-2 text-sm text-slate-600">{analysis.error}</p>
          <button
            onClick={handleReset}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-ink-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
            Reset to sample data
          </button>
        </div>
      </div>
    );
  }

  const d = analysis.data;
  const latest = d.latestAccounts;
  const latestMargin =
    latest && latest.revenueLakhs > 0 ? (latest.profitLakhs / latest.revenueLakhs) * 100 : null;
  const hasSuspectedUnitError = d.chartRows.some((r) => r.suspectedCrores);

  const chartData = d.chartRows.map((row) => {
    if (row.missing) {
      return { ...row, displayRev: null, displayProfit: null };
    }
    const revL = row.suspectedCrores && previewCrores ? row.revenueLakhs * 100 : row.revenueLakhs;
    const profL = row.suspectedCrores && previewCrores ? row.profitLakhs * 100 : row.profitLakhs;
    return {
      ...row,
      displayRev: Number(fromLakhs(revL, unit).toFixed(2)),
      displayProfit: Number(fromLakhs(profL, unit).toFixed(2)),
    };
  });

  const criticalCount = d.issues.filter((i) => i.severity === 'critical').length;
  const warningCount = d.issues.filter((i) => i.severity === 'warning').length;
  const visibleTimeline = showAllFYs ? d.timelineByFY : d.timelineByFY.slice(0, 12);

  // Custom bar label to highlight suspected unit mislabel clearly above the baseline
  const renderAnomalyBarLabel = (props) => {
    const { x, y, width, index } = props;
    const entry = chartData[index];
    if (!entry || !entry.suspectedCrores || previewCrores) return null;
    const cx = x + width / 2;
    return (
      <g>
        <rect
          x={cx - 32}
          y={y - 34}
          width={64}
          height={26}
          rx={4}
          fill="#FFFBEB"
          stroke="#D97706"
          strokeDasharray="3 2"
          strokeWidth={1}
        />
        <text
          x={cx}
          y={y - 23}
          textAnchor="middle"
          fill="#92400E"
          fontSize={9}
          fontWeight={700}
        >
          ₹{entry.rawRevenue} L?
        </text>
        <text
          x={cx}
          y={y - 12}
          textAnchor="middle"
          fill="#B45309"
          fontSize={8}
          fontWeight={500}
        >
          Check unit
        </text>
      </g>
    );
  };

  return (
    <div className="min-h-screen bg-surface-50 text-ink-900 overflow-x-hidden">
      {/* 1. Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink-900 text-white">
                  <Building2 className="h-4 w-4" />
                </span>
                <h1 className="text-xl font-bold tracking-tight text-ink-900 sm:text-2xl truncate">
                  {d.companyName}
                </h1>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-500">
                {d.incRecord && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Incorporated {formatIndianDate(d.incRecord.isoDate)}
                  </span>
                )}
                <span>•</span>
                <span>
                  {d.cleanCount} active filings ({d.rawCount} raw)
                </span>
                {d.disclaimerNote && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-medium text-amber-800">
                    <Info className="h-3 w-3 shrink-0" />
                    {d.disclaimerNote}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex rounded-lg border border-slate-200 bg-surface-100 p-0.5 text-xs font-medium"
                role="group"
                aria-label="Currency unit toggle"
              >
                <button
                  onClick={() => setUnit('lakhs')}
                  className={`rounded-md px-3 py-1.5 transition ${
                    unit === 'lakhs'
                      ? 'bg-white text-ink-900 shadow-sm'
                      : 'text-ink-500 hover:text-ink-900'
                  }`}
                >
                  ₹ Lakhs
                </button>
                <button
                  onClick={() => setUnit('crores')}
                  className={`rounded-md px-3 py-1.5 transition ${
                    unit === 'crores'
                      ? 'bg-white text-ink-900 shadow-sm'
                      : 'text-ink-500 hover:text-ink-900'
                  }`}
                >
                  ₹ Crores
                </button>
              </div>

              <button
                onClick={() => {
                  setLoadError(null);
                  setShowLoadModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-ink-900 shadow-sm hover:bg-slate-50"
              >
                <FileJson className="h-3.5 w-3.5" />
                Load JSON
              </button>

              {isCustomData && (
                <button
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface-100 px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset to sample
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* 2. 60-Second Story & KPI Cards */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">
            60-Second Story
          </p>
          <p className="mt-2 max-w-4xl text-sm leading-relaxed text-ink-700 sm:text-[15px]">
            {d.incRecord
              ? `Founded in ${d.incRecord.isoDate?.slice(0, 4)} with ${formatExactINR(d.incRecord.raw.capital_inr)} in initial capital, `
              : ''}
            <strong className="font-semibold text-ink-900">{d.companyName}</strong> scaled from early losses to{' '}
            {latest ? (
              <strong className="font-semibold text-ink-900 tabular-nums">
                {formatINR(latest.revenueLakhs, unit)}
              </strong>
            ) : (
              'strong revenue'
            )}{' '}
            in revenue and{' '}
            {latest ? (
              <strong className="font-semibold text-ink-900 tabular-nums">
                {formatINR(latest.profitLakhs, unit)}
              </strong>
            ) : (
              'positive profit'
            )}{' '}
            in {latest ? latest.label : 'its latest filing'}.{' '}
            {d.totalEquityRaisedINR > 0
              ? `It raised ${formatExactINR(d.totalEquityRaisedINR)} via share allotment`
              : ''}
            {d.earliestShareholders !== null && d.latestShareholders !== null
              ? ` and grew from ${d.earliestShareholders} to ${d.latestShareholders} shareholders.`
              : '.'}{' '}
            Before relying on these numbers for diligence, note the{' '}
            <strong className="font-semibold text-ink-900">{d.issues.length} data quality items</strong>{' '}
            flagged below—including a missing FY 2020–21 Accounts filing, a suspected unit mislabel in FY 2023–24, and a loan date conflict.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-surface-50 p-4">
              <p className="text-xs font-medium text-ink-500">
                Latest Revenue {latest ? `(${latest.shortLabel})` : ''}
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-ink-900 tabular-nums">
                {latest ? formatINR(latest.revenueLakhs, unit) : '—'}
              </p>
              <p className="mt-1 text-[11px] text-ink-500">
                {latest ? `Source filing ${latest.id}` : 'No accounts'}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-surface-50 p-4">
              <p className="text-xs font-medium text-ink-500">Latest Profit & Margin</p>
              <p
                className={`mt-1 text-2xl font-bold tracking-tight tabular-nums ${
                  latest && latest.profitLakhs < 0 ? 'text-red-600' : 'text-ink-900'
                }`}
              >
                {latest ? formatINR(latest.profitLakhs, unit) : '—'}
              </p>
              <p className="mt-1 text-[11px] text-ink-500 tabular-nums">
                {latestMargin !== null ? `${latestMargin.toFixed(1)}% net margin` : '—'}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-surface-50 p-4">
              <p className="text-xs font-medium text-ink-500">Equity Raised & Holders</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-ink-900 tabular-nums">
                {formatINR(d.totalEquityRaisedINR / 100000, unit)}
              </p>
              <p className="mt-1 text-[11px] text-ink-500">
                {d.earliestShareholders !== null && d.latestShareholders !== null
                  ? `Shareholders: ${d.earliestShareholders} → ${d.latestShareholders}`
                  : 'Shareholder count unavailable'}
              </p>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4">
              <p className="text-xs font-medium text-amber-900">Data Issues Flagged</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-amber-950 tabular-nums">
                {d.issues.length}
              </p>
              <p className="mt-1 text-[11px] text-amber-800">
                {criticalCount} critical · {warningCount} warning · {d.missingAnnualReturnCount} missing ARs
              </p>
            </div>
          </div>
        </section>

        {/* 3. Interactive Revenue & Profit Chart */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink-900">
                Revenue & Net Profit ({unit === 'crores' ? '₹ Crores' : '₹ Lakhs'})
              </h2>
              <p className="mt-0.5 text-xs text-ink-500">
                FY 2020–21 is intentionally left blank (no filing). FY 2021–22 uses the revised filing (S1171).
              </p>
            </div>

            {hasSuspectedUnitError && (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900">
                <input
                  type="checkbox"
                  checked={previewCrores}
                  onChange={(e) => setPreviewCrores(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-amber-400 text-amber-700 focus:ring-amber-500"
                />
                Preview FY 2023–24 as ₹ Crores
              </label>
            )}
          </div>

          <div className="mt-5 h-72 w-full sm:h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 28, right: 12, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}`}
                  width={52}
                />
                <Tooltip content={<CustomTooltip unit={unit} previewCrores={previewCrores} />} />

                {/* Highlight missing FY gap with subtle centered label */}
                {chartData
                  .filter((r) => r.missing)
                  .map((r) => (
                    <ReferenceArea
                      key={r.fy}
                      x1={r.shortLabel}
                      x2={r.shortLabel}
                      fill="#F1F5F9"
                      stroke="#CBD5E1"
                      strokeDasharray="3 3"
                      fillOpacity={0.95}
                      label={({ viewBox }) => {
                        const cx = viewBox.x + viewBox.width / 2;
                        const cy = viewBox.y + viewBox.height / 2;
                        return (
                          <text
                            x={cx}
                            y={cy}
                            fill="#64748B"
                            fontSize={10}
                            fontWeight={500}
                            textAnchor="middle"
                            transform={`rotate(-90 ${cx} ${cy})`}
                          >
                            No accounts filed
                          </text>
                        );
                      }}
                    />
                  ))}

                <Bar dataKey="displayRev" name="Revenue" radius={[4, 4, 0, 0]} maxBarSize={44}>
                  {chartData.map((entry) => {
                    if (entry.suspectedCrores && !previewCrores) {
                      return (
                        <Cell
                          key={entry.fy}
                          fill="#FEF3C7"
                          stroke="#D97706"
                          strokeWidth={1.5}
                          strokeDasharray="4 3"
                        />
                      );
                    }
                    if (entry.suspectedCrores && previewCrores) {
                      return (
                        <Cell
                          key={entry.fy}
                          fill="#3B82F6"
                          stroke="#1D4ED8"
                          strokeDasharray="4 3"
                          strokeWidth={1.5}
                        />
                      );
                    }
                    return <Cell key={entry.fy} fill="#1E293B" />;
                  })}
                  <LabelList content={renderAnomalyBarLabel} />
                </Bar>

                <Line
                  type="monotone"
                  dataKey="displayProfit"
                  name="Net Profit"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  connectNulls={false}
                  dot={(props) => {
                    const { cx, cy, payload } = props;
                    if (cx == null || cy == null || payload.missing) return null;
                    const color = payload.displayProfit < 0 ? '#DC2626' : '#059669';
                    return (
                      <circle
                        key={`dot-${payload.fy}`}
                        cx={cx}
                        cy={cy}
                        r={payload.suspectedCrores ? 5 : 4}
                        fill={payload.suspectedCrores ? '#FEF3C7' : color}
                        stroke={payload.suspectedCrores ? '#D97706' : '#FFFFFF'}
                        strokeWidth={2}
                      />
                    );
                  }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-[11px] text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-ink-900" /> Revenue
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Net Profit
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-600" /> Net Loss
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-amber-600 bg-amber-100" /> Needs Verification (FY 2023–24)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-slate-400 bg-slate-100" /> No Accounts Filed (FY 2020–21)
            </span>
          </div>
        </section>

        {/* 4. Year-by-Year Story Timeline */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-base font-semibold text-ink-900">Year-by-Year Filing Timeline</h2>
          <p className="mt-0.5 text-xs text-ink-500">
            Sorted chronologically by parsed filing date (ISO + DD/MM/YYYY safe). Click any filing to inspect its raw JSON record.
          </p>

          <div className="mt-5 space-y-5">
            {visibleTimeline.map((group) => (
              <div key={group.fy} className="grid grid-cols-1 gap-3 md:grid-cols-[120px_1fr]">
                <div className="flex flex-row items-center justify-between md:flex-col md:items-start md:justify-start">
                  <span className="text-sm font-bold text-ink-900 tabular-nums">{group.label}</span>
                  <div className="mt-0 flex gap-1 md:mt-1 md:flex-col">
                    {!group.hasAccounts && <Badge label="No Accounts" tone="red" />}
                    {!group.hasAnnualReturn && <Badge label="No AR" tone="neutral" />}
                  </div>
                </div>

                <div className="space-y-2 border-l-2 border-slate-200 pl-4">
                  {group.items.length === 0 ? (
                    <p className="py-1 text-xs italic text-slate-400">No filings recorded in this FY.</p>
                  ) : (
                    group.items.map((rec) => {
                      const isOpen = !!expandedUIDs[rec.uid];
                      return (
                        <div
                          key={rec.uid}
                          className={`rounded-lg border p-3 transition ${
                            rec.superseded
                              ? 'border-slate-200 bg-slate-50/70 opacity-80'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <button
                            onClick={() => toggleExpanded(rec.uid)}
                            className="flex w-full items-start justify-between gap-3 text-left"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs font-semibold text-ink-900">{rec.form}</span>
                                <span className="font-mono text-[11px] text-slate-500">{rec.id}</span>
                                <span className="text-[11px] text-slate-400">·</span>
                                <span className="text-[11px] text-slate-500">
                                  {formatIndianDate(rec.isoDate)}
                                </span>
                                {rec.badges.map((b, idx) => (
                                  <Badge key={idx} label={b.label} tone={b.tone} />
                                ))}
                              </div>
                              <p className="mt-1 text-xs text-ink-700 leading-relaxed tabular-nums">
                                {summarizeRecord(rec)}
                              </p>
                            </div>
                            <span className="mt-0.5 shrink-0 text-slate-400">
                              {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                            </span>
                          </button>

                          {isOpen && (
                            <div className="mt-3 rounded-md border border-slate-200 bg-slate-950 p-3 text-[11px] text-slate-100 overflow-x-auto">
                              {rec.duplicateCollapsed && (
                                <p className="mb-2 text-amber-300">
                                  Collapsed duplicate raw dates: {rec.duplicateRawDates.join(' , ')}
                                </p>
                              )}
                              <pre className="font-mono leading-relaxed">
                                {JSON.stringify(rec.raw, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ))}
          </div>

          {d.timelineByFY.length > 12 && (
            <div className="mt-4 text-center">
              <button
                onClick={() => setShowAllFYs((v) => !v)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-medium text-ink-700 hover:bg-slate-50"
              >
                {showAllFYs
                  ? 'Show first 12 FYs'
                  : `Show all ${d.timelineByFY.length} FYs`}
              </button>
            </div>
          )}
        </section>

        {/* 5. Data Quality & Annual Return Compliance */}
        <section className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-semibold text-ink-900">
                Annual Return Compliance ({d.fyRange.length} FYs)
              </h2>
              <span className="text-xs font-medium text-ink-500">
                {d.fyRange.length - d.missingAnnualReturnCount} filed · {d.missingAnnualReturnCount} missing
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
              {d.annualReturnCompliance.map((item) => (
                <div
                  key={item.fy}
                  className={`flex flex-col items-center rounded-lg border p-2.5 text-center ${
                    item.filed
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-surface-100 text-slate-500'
                  }`}
                >
                  {item.filed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-slate-400" />
                  )}
                  <span className="mt-1 text-[11px] font-semibold tabular-nums">{item.label}</span>
                  <span className="text-[10px]">{item.filed ? item.id : 'Missing'}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-ink-900">
              Data Quality & How We Handled It
            </h2>
            <p className="mt-0.5 text-xs text-ink-500">
              Nothing is silently dropped or rewritten. Every inconsistency found in the JSON is surfaced below.
            </p>

            {/* Mobile stacked cards (375px safe, zero horizontal overflow) */}
            <div className="mt-4 space-y-3 sm:hidden">
              {d.issues.map((issue, idx) => (
                <div key={idx} className="rounded-lg border border-slate-200 bg-surface-50 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-ink-900">
                      {issue.severity === 'critical' ? (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-600" />
                      ) : issue.severity === 'warning' ? (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                      ) : (
                        <Info className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                      )}
                      {issue.category}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">{issue.ids}</span>
                  </div>
                  <p className="mt-2 text-ink-700 leading-relaxed">{issue.summary}</p>
                  <p className="mt-1.5 border-t border-slate-200 pt-1.5 text-[11px] text-ink-500">
                    <strong className="text-ink-700">Handled:</strong> {issue.handling}
                  </p>
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="mt-4 hidden overflow-x-auto sm:block">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead>
                  <tr className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                    <th className="py-2.5 pr-4">Issue</th>
                    <th className="py-2.5 pr-4">Filing ID(s)</th>
                    <th className="py-2.5 pr-4">What We Found</th>
                    <th className="py-2.5">How the App Handled It</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {d.issues.map((issue, idx) => (
                    <tr key={idx} className="align-top">
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-medium text-ink-900">
                          {issue.severity === 'critical' ? (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-600" />
                          ) : issue.severity === 'warning' ? (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                          ) : (
                            <Info className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                          )}
                          {issue.category}
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                        {issue.ids}
                      </td>
                      <td className="py-3 pr-4 text-ink-700 leading-relaxed min-w-[200px]">
                        {issue.summary}
                      </td>
                      <td className="py-3 text-ink-700 leading-relaxed min-w-[200px]">
                        {issue.handling}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      {/* Load JSON Modal */}
      {showLoadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-ink-900">Load MCA Filings JSON</h3>
              <button
                onClick={() => setShowLoadModal(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-ink-500">
              Upload a <code className="rounded bg-slate-100 px-1 py-0.5">.json</code> file or paste raw JSON matching the <code className="rounded bg-slate-100 px-1 py-0.5">{`{ company, filings }`}</code> structure.
            </p>

            <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-surface-50 px-4 py-5 text-center hover:bg-slate-100">
              <Upload className="h-5 w-5 text-ink-500" />
              <span className="mt-1.5 text-xs font-medium text-ink-700">
                Click to upload a JSON file
              </span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            <textarea
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              rows={6}
              placeholder='{ "company": "Acme Pvt Ltd", "filings": [ ... ] }'
              className="mt-3 w-full rounded-lg border border-slate-300 p-3 font-mono text-xs text-ink-900 focus:border-brand-600 focus:outline-none focus:ring-1 focus:ring-brand-600"
            />

            {loadError && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{loadError}</span>
              </div>
            )}

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                onClick={() => setShowLoadModal(false)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleLoadFromText}
                className="rounded-lg bg-ink-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
              >
                Visualize JSON
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
```

Powered by Gemini Exporter (https://www.ai-chat-exporter.com)
