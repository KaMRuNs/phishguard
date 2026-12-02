# PhishGuard UI Redesign Plan (v2, revised after EGM review)

**Goal:** make PhishGuard simple and pleasant for a non-technical user while keeping every element the assignment brief requires (checklist in §11).

**Scope:** frontend (`frontend/src`), plus **one** small backend addition: `GET /api/v1/evaluation/unseen` (§3.3). No model or threshold changes.

## 1. Problems with the current UI

| # | Problem | Where |
|---|---|---|
| P1 | Five equal nav tabs. Users don't know where to start; Dataset and Evaluation are researcher pages. | `App.jsx` |
| P2 | The Dashboard leads with system internals (API, DB, models, Gemini). | `Dashboard.jsx` |
| P3 | The result shows everything at once: raw probabilities, status codes (`low_concern`) and 25 raw feature names. | `AnalysisResult.jsx` |
| P4 | The verdict is a small "HIGH" badge with no plain sentence or advice. | `AnalysisResult.jsx` |
| P5 | The explanation needs a click and, when a key is set, Gemini. | `AISummary` |
| P6 | Metric jargon (precision, recall, FPR) has no explanation. | `Evaluation.jsx` |
| P7 | Flat styling with no visual hierarchy. | `ui.jsx`, `index.css` |

## 2. Principles

1. **Answer first, details on demand.** Verdict → reasons → advice → (collapsed) technical details.
2. **Plain language by default.** No raw identifiers outside the technical details section.
3. **Color is never the only signal.** Every level has an icon and words.
4. **Never say "safe."** The tool finds *warning signs*. The low level uses a neutral style, not a "safe" green shield.
5. **Local by default.** Nothing leaves the machine unless the user clicks a clearly labeled button (§5D).
6. **`risk_level` from the backend always drives the verdict.** The frontend never recomputes it.

## 3. Information architecture

New nav: **Check a link** (`/`) · **History** (`/history`) · **How it works** (`/how-it-works`).

| Route | Purpose |
|---|---|
| `/` | Hero input + example chips. The result appears below it. |
| `/scan/:id` | Result view loaded via `GET /history/{id}`, which returns the same shape as `/analyze` (`Analysis.to_dict`). After a scan, the app navigates here, so results are linkable from History. |
| `/history` | List + risk counts (counted on the client from `GET /history`, as the Dashboard does today). Each row links to `/scan/:id`. |
| `/how-it-works` | Sections `#data`, `#safety`, `#unseen`, `#performance`, `#limits`. |
| Redirects | `/scanner` → `/`, `/dataset` → `/how-it-works#data`, `/evaluation` → `/how-it-works#performance`. |

### 3.1 Where every current evidence item goes

| Current item | New location |
|---|---|
| Dataset stat tiles (total, phishing, legit, duplicates removed), class chart | `#data` (kept) |
| Dataset preview table | `#data`, labeled "random sample, changes on reload" |
| Test metrics table + prediction time | `#performance`, inside a collapsible "All numbers" section |
| Confusion matrices (LR, RF) | `#performance` (kept, with plain labels) |
| Feature importance chart | `#performance`, collapsible "What the model pays most attention to", with a one-sentence text summary |
| System status | footer dot (§6) |

### 3.2 How it works: content

- **`#data`**: "We learned from about 432,000 websites: phishing sites from the PhiUSIIL research dataset and real sites from the Tranco top-sites list." Numbers come from `/dataset/stats`.
- **`#safety`**: a checklist:
  - Links are never opened, fetched or resolved.
  - The dataset's 50+ page-content columns (built by visiting the pages) are ignored. Only the `URL` and `label` columns are used.
  - The test phishing links use made-up domains.
  - Links are shown as plain text, never clickable.
  - Gemini is optional and off unless the user clicks.
- **`#unseen`**: see 3.3.
- **`#performance`**: the headline sentence is built from `getEvaluation()`: `Correct on {round(accuracy*100)}% of {test_rows.toLocaleString()} test websites it had never seen.` The confusion matrices are accessible `<table>`s labeled "Real sites correctly passed", "Real sites wrongly flagged", "Phishing missed" and "Phishing caught". One-line definitions:
  - **Accuracy:** how often it is right overall.
  - **Precision:** when it says phishing, how often that's true.
  - **Recall:** how much phishing it catches.
  - **False positive rate:** how often real sites get flagged.
- **`#limits`** (final copy):
  1. The AI models look only at the website name (host), not the rest of the link, so `/login` or `?id=` doesn't change their score. Only the warning rules see the full link.
  2. Real sites with extra name parts (like `accounts.google.com`) are often wrongly flagged.
  3. It catches only about half of phishing sites (recall about 56%), so a "no obvious signs" result is not a guarantee.
  4. It can't see the page itself, the domain's age or its reputation.
  5. The unseen test is small (40 links) and written by the developer.
  6. Full details: [docs/methodology.md](methodology.md).
- **Empty states:** if `/dataset/*` or `/evaluation` returns 404, show "These results haven't been generated yet," with the developer command in a collapsed note.

### 3.3 Unseen-URL test (the brief's "run on unseen examples, explain each decision")

- New endpoint `GET /api/v1/evaluation/unseen` returns the rows of `results/unseen_test.csv` (url, actual, lr, lr_p, rf, rf_p, rules, risk_level), or 404 if the file is missing. About 15 lines in `routes/evaluation.py`.
- The UI shows a 2×2 confusion table for the 40 URLs (actual vs flagged, where medium/high counts as flagged) and a table: URL (text) · expected · verdict · ✓/✗.
- Each row has **"Explain"**, which calls `POST /analyze` on that URL and opens `/scan/:id`. This gives the per-decision explanation from §5 for any unseen example.

## 4. Check-a-link page

- Headline: **"Check a link for warning signs"**.
- Sub-line: "Paste a link. We only read its text. We never open it."
- A large input with autofocus; Enter submits; the button reads "Check".
- Example chips. All are made up or well known; expected levels are from `results/unseen_test.csv` and are re-verified in §10:

| Chip | URL | Expected |
|---|---|---|
| Fake bank login | `http://secure-login-verify.examplebank-account.tk/update` | high |
| Normal site | `https://github.com/login` | low |
| Known weak spot | `https://accounts.google.com/signin` | high (a known false positive, explained in `#limits`) |

- States:
  - **Loading:** a spinner inside the button; the input stays editable.
  - **New submit while loading:** cancels the previous request (AbortController in `api.js`).
  - **Errors:** 422 → "That doesn't look like a link"; 503 → "The detector isn't ready yet (models not loaded)"; network → "Can't reach PhishGuard. Is the backend running?" with a Retry button. The backend's `detail` is shown in small text.

## 5. Result view

**A. Verdict banner** (`role="status"`, `aria-live="polite"`; this is the only live region on the page).

| risk_level | Icon | Style | Headline | Caveat (same size, directly under the headline) |
|---|---|---|---|---|
| high | ShieldAlert | red | This link looks dangerous | Don't open it or enter any details. |
| medium | AlertTriangle | amber | Be careful with this link | Some warning signs were found. |
| low | Info | neutral blue | No obvious warning signs | That doesn't mean it's safe. We catch only about half of phishing links. |

The banner also includes:
- a 3-segment level indicator built into the banner (not a separate component)
- the link as text, with the hostname bolded, taken from `new URL(url).hostname` inside try/catch (if parsing fails, no highlight)

**B. "Why we think this"**: reason chips.
- **Source:** `rule_based.triggered_rules`. Each id is looked up in `explain.js`. Unknown ids fall back to the backend's warning text, so the list never drifts silently.
- `suspicious_keywords` + `many_suspicious_keywords` → one chip.
- Order by rule weight (3, 2, 1, as in `rule_detector.py`); show at most 4 rule chips.
- **The ML chip always comes last:** "Our AI models rate it {max(lr,rf)}% likely phishing" (the higher of the two, matching the backend's conservative use of `top`). It is labeled *supporting*: the banner comes from `risk_level`, not from this number.
- **Disagreement chip:** when exactly one of the two models says phishing (the backend's `0 < votes < 2`): "Our two models disagree."
- **No rules triggered:** only the ML chip, plus "No rule-based warning signs."

| Rule id | Friendly text |
|---|---|
| ip_address_host | Uses a number address instead of a website name |
| at_symbol | Contains "@", which can hide the real destination |
| many_subdomains | Lots of extra parts before the real site name |
| url_shortener | A link shortener hides where it really goes |
| suspicious_keywords / many_suspicious_keywords | Uses words scammers like (login, verify, account, secure…) |
| missing_https | Doesn't use a secure (https) connection |
| long_url | Unusually long link |
| many_hyphens_in_domain | Site name has many dashes, which is common in fakes |
| non_standard_port | Uses an unusual port number |
| high_entropy | Looks like random characters |
| heavy_encoding | Contains a lot of disguised (encoded) characters |
| double_slash_in_path | Contains a redirect trick ("//") |

**C. "What should I do?"** (fixed copy):
- **high:**
  1. Don't click it or enter any details.
  2. If it claims to be a company, go to the company's site by typing the address yourself.
  3. Report or delete the message it came in.
- **medium:**
  1. Check the bolded site name carefully. Is it exactly the site you expect?
  2. Don't enter passwords or payment details unless you're sure.
  3. If in doubt, go to the site directly instead.
- **low:**
  1. Still check that the sender is someone you trust.
  2. Make sure the bolded site name is the one you expect.

**D. Explanation (local by default).**
- A plain paragraph is built **on the frontend** in `explain.js` from the verdict, the reasons and the advice. It appears instantly, with no network call. Label: "Summary".
- A button, **"Get a detailed AI explanation"**, calls `POST /ai-summary` (the existing flow). Next to it:
  - When `/health` shows `ai_status === "configured"`: "Sends the detector's findings (not the link) to Google Gemini." This is accurate: `ai_service.py` sends features, rules and model outputs, not the URL.
  - Otherwise: "Uses the built-in template."
- The result's label comes from `provider`: "AI-written (Gemini)" or "Built-in explanation".
- If a stored `ai_summary` exists (when reopening from History), show it directly.
- **Errors:** "Detailed explanation unavailable." The local summary stays.

**E. "Technical details"**: a collapsed `<details>` with a visible chevron and focus ring. It contains:
- **Model cards:** Logistic Regression and Random Forest, each with its label and probability bar.
- **Rule status:** `clean` → "No rules fired", `low_concern` → "Minor signs", `suspicious` → "Several signs". The score is not shown because the API doesn't return it.
- **Features:** all 25, as a table of human label · value · hint. A badge reads "used by AI models" for the 16 host features; the rest read "rules only".

| Feature | Label | Hint |
|---|---|---|
| url_length | Link length | Long links can hide things |
| domain_length | Site name length | |
| path_length | Path length | Part after the site name |
| query_length | Query length | Part after "?" |
| https_flag | Uses https | 1 = yes |
| ip_address_flag | Number address | 1 = site is an IP |
| num_dots | Dots | |
| num_hyphens | Dashes | |
| num_underscores | Underscores | |
| num_digits | Digits | |
| digit_ratio | Share of digits | |
| has_at_symbol | Has "@" | |
| subdomain_count | Extra name parts | e.g. `a.b.site.com` = 2 |
| suspicious_keyword_count | Scam words | login, verify, … |
| url_entropy | Randomness | Higher = more random-looking |
| num_slashes | Slashes | |
| num_query_params | Query parameters | |
| num_special_chars | Unusual characters | |
| num_percent_encoded | Encoded characters | e.g. `%20` |
| tld_length | Ending length | `.com` = 3 |
| is_url_shortener | Link shortener | |
| has_port | Port number | |
| domain_hyphen_count | Dashes in site name | |
| domain_digit_count | Digits in site name | |
| has_double_slash_in_path | "//" in path | |

(Which 16 are "used by AI models" comes from `ML_FEATURE_NAMES` in the backend. Hardcode that list in `explain.js` with a comment pointing there.)

## 6. Visual design

- **Theme:** dark, `slate-950` with a subtle radial gradient. Cards are `bg-slate-900/70`, with a `slate-800` border and `rounded-2xl`. No glassmorphism/blur.
- **Type:** Inter via `@fontsource/inter` (bundled, with no CDN calls). Sizes: hero 36px, section 20px, body 16px, minimum 14px.
- **Color:** one accent (indigo) and three semantic colors (red / amber / blue for low). Everything else is neutral.
- **Width:** `max-w-3xl` on `/` and `/scan/:id`; `max-w-5xl` on How it works.
- **Motion:** a 150 ms fade when the result appears; none under `prefers-reduced-motion`.
- **Header:** logo + 3 links, which wrap on small screens (no hamburger).
- **Footer:** a status dot, using `checkHealth()` once on load and again on Retry:
  - **green:** `status==="ok"` and models loaded
  - **amber:** DB down or AI not configured (the tooltip says which)
  - **red:** the request failed or models are missing. A red state also shows a banner above the input and disables Check.
- **Charts:** use the semantic colors. Each chart has a one-sentence text summary beneath it.

## 7. Accessibility (built into the primitives from step 1)

- WCAG AA contrast, including tinted banners. Check with a contrast checker.
- One `aria-live` region (the verdict). Visible focus rings on all controls and `<summary>`.
- Keyboard-only flow works. Tap targets are at least 44px. The layout works at 360px.
- URLs are never rendered as `<a href>`.

## 8. Files

| Action | File | Change |
|---|---|---|
| Modify | `App.jsx` | 3-link nav, new routes + redirects, footer status |
| Modify | `components/ui.jsx` | `Card`, `VerdictBanner`, `ReasonChip`, `Collapsible`, `InfoTip`, `ErrorState` |
| Rewrite | `components/AnalysisResult.jsx` | sections A–E |
| Create | `components/explain.js` | rule/feature/status/risk copy, tips, local summary builder, ML feature list |
| Create | `pages/Home.jsx` | hero, chips, submit → navigate to `/scan/:id` |
| Create | `pages/ScanResult.jsx` | loads `/history/{id}` and renders `AnalysisResult` |
| Create | `pages/HowItWorks.jsx` | sections from §3.2–3.3 (reuses chart/matrix code from Dataset/Evaluation) |
| Modify | `pages/History.jsx` | counts row, verdict icons, links to `/scan/:id` |
| Delete | `pages/Dashboard.jsx`, `Scanner.jsx`, `Dataset.jsx`, `Evaluation.jsx` | replaced |
| Modify | `services/api.js` | AbortController support, `getUnseen()` |
| Modify | `index.css` | font, gradient, base styles |
| Modify | `package.json` | `@fontsource/inter` |
| Modify (backend) | `app/routes/evaluation.py` | `GET /evaluation/unseen` + one pytest |

## 9. Delivery order

1. `index.css`, the font and `ui.jsx` primitives, with accessibility built in.
2. `explain.js` + `AnalysisResult` (A–E). This is the biggest user-facing gain.
3. Home, ScanResult, routing, footer status, error states.
4. The unseen endpoint + HowItWorks.
5. History.

## 10. Verification

- Scan each example chip and check the expected level from the §4 table.
- Reopen a scan from History and confirm the same view and any stored summary.
- Stop the backend and check the red footer, the banner and the disabled Check button.
- Check at 360px, keyboard-only.
- Run `npm run build`, then `python -m pytest`.

## 11. Brief checklist

| Brief requirement | Where in the new UI |
|---|---|
| Show the dataset | How it works `#data` |
| Show the safe handling method | `#safety` + the hero sub-line + non-clickable URLs |
| Run on unseen examples | `#unseen` (40-URL table + matrix) + example chips |
| Explain each decision | Result view B–E, reachable from every unseen row via "Explain" |
| Confusion matrix / accuracy summary | `#performance` + the `#unseen` matrix |
| Discuss limitations | `#limits` + the low-level caveat in the banner |

## 12. Out of scope

- Model or threshold changes, and a light mode.
- A browser extension.
- Removing Gemini (it stays, opt-in only).
