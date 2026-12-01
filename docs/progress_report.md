# PhishGuard: Progress Report

Date: 2026-11-18 (revised after the host-level redesign, feature extractor v2.0)

## 1. Summary
PhishGuard is a local full-stack phishing URL detector. It runs end to end. URLs are analysed as text only and are never opened or requested.

The first model version scored about 99.5% on its test split. That figure was inflated by a dataset artefact. A hand-written unseen-URL test exposed it, and the ML pipeline was redesigned. The current models are **host-level** and score about **90.6% accuracy with about 57% phishing recall** on a harder, more realistic test split. These lower numbers are the ones to report. The earlier 99.5% figure should not be quoted.

## 2. Work completed (by plan stage)
| Stage | Task | Status | Notes |
|---|---|---|---|
| 1 | Project setup | Done | Folder structure, Python 3.11 venv, FastAPI, React + Vite + Tailwind. The Vite scaffolder gave a vanilla TypeScript template, so the React setup was written by hand. |
| 2 | Dataset exploration | Done | UCI PhiUSIIL (235,795 rows) plus the Tranco top-1M list. Label mapping verified: 0 = phishing, 1 = legitimate. Internal convention: PHISHING = 1, LEGITIMATE = 0. |
| 3 | Feature extraction | Done (v2.0) | 25 URL features are computed. The ML models use only 16 host-level features (`ML_FEATURE_NAMES`). The rule engine and UI use all 25. |
| 4 | Rule-based detection | Done | 13 explainable rules with weights, giving a status of clean, low_concern or suspicious. Rules still see path and query. |
| 5 | ML training | Done (retrained) | Logistic Regression (scaled) and Random Forest (200 trees) on host-level features. Saved as joblib files with metadata. |
| 6 | Evaluation | Done (regenerated) | Metrics, confusion matrices, feature importances and a comparison CSV are in `results/`, plus a 40-URL exploratory test. |
| 7 | Backend integration | Done | All endpoints from the plan, plus a safety analyzer that never declares a URL safe. |
| 8 | React integration | Done | Five pages: Dashboard, Scanner, Dataset, Evaluation, History. |
| 9 | Gemini integration | Done, verified live | Structured JSON output, timeout and template fallback. Mocked tests (`tests/test_gemini.py`) cover bad output, timeouts, API errors, fallback and that Gemini cannot change the classification. A live call on 2026-11-19 returned a valid Gemini summary with the classification unchanged. Model: `gemini-flash-lite-latest`. |
| 10 | SQLite history | Done | Analyses and AI summaries are stored. List, view and delete work. |
| 11 | Final testing | Partial | 25 automated tests pass. Only a small exploratory unseen-URL test exists (section 5). |
| 12 | Documentation | Partial | README, architecture, methodology and the four notebooks (`notebooks/`, executed, outputs saved) are written. The final report and presentation are not started. |

## 3. Why the original 99.5% result was inflated
The first version trained on full URLs and scored 99.43% (Logistic Regression) and 99.58% (Random Forest) on its test split. On 40 hand-written URLs it then labelled **all 20 legitimate URLs as phishing** (for example `https://github.com/login`), for 50% accuracy overall.

Cause, verified on the data:
- None of the 134,850 legitimate URLs in PhiUSIIL has a path. All 27,284 URLs that have a path are phishing.
- Legitimate URLs almost all start with `www.` and are all `https`.
- The models learned "has a path / no `www.`" instead of phishing behaviour. The test split shared the same artefact, so the score looked excellent but did not transfer.

## 4. Current approach (v2.0)
1. **Host normalisation.** Every URL is reduced to `https://host[:port]` with `www.` removed, in training and at inference.
2. **Host-only ML features.** The models use 16 numeric host features: length, digit and hyphen counts, dots, subdomain count, entropy, TLD length, IP flag, shortener flag, port flag and a keyword count. Path, query and scheme features are excluded from the ML models.
3. **Tranco integration.** Extra legitimate hosts come from the Tranco top-1M list: all hosts with a subdomain (about 104k) plus a random 120k of the rest (seed 42). This gives legitimate examples with subdomains and without `www.`.
4. **Rules unchanged in scope.** Path keywords such as `/login` still raise rule warnings, so path information is not lost, only kept out of the ML models.

### Data preparation
- Hosts seen with both labels (195) are dropped, then one row per host is kept.
- 432,230 hosts remain: 84,114 phishing and 348,116 legitimate (134,792 from PhiUSIIL, 213,324 from Tranco).
- Stratified 70/15/15 split, seed 42. Training set: 302,561 hosts. Test set: 64,835 hosts (about 19.5% phishing).
- The scaler is fitted on the training split only, inside the pipeline.

## 5. Results

### 5.1 Held-out test split (64,835 hosts)
| Metric | Logistic Regression | Random Forest |
|---|---|---|
| Accuracy | 90.65% | 90.59% |
| Precision | 92.63% | 90.40% |
| Recall (phishing) | 56.45% | 57.76% |
| F1-score | 70.15% | 70.49% |
| False positive rate | 1.09% | 1.48% |
| Prediction time | 0.0006 ms/sample | 0.0080 ms/sample |

Confusion matrices (rows actual, columns predicted, order legitimate / phishing):
- Logistic Regression: [[51,651, 567], [5,495, 7,122]]
- Random Forest: [[51,444, 774], [5,329, 7,288]]

Source: `results/model_comparison.csv`, `results/classification_report.json`.

How to read this: accuracy looks respectable mainly because about 80.5% of the test hosts are legitimate. A model that always answered "legitimate" would score about 80.5%. The more informative figures are phishing recall (about 57%, so roughly 4 in 10 phishing hosts are missed) and F1 (about 70%). Both models perform almost identically, which suggests the limit comes from the features and not the model type.

**Subdomain dependence (found in notebook 04).** Splitting the test set by subdomain depth shows what the models mostly learned:

| Subdomain depth | Hosts | Phishing recall | False positive rate (legitimate) |
|---|---|---|---|
| 0 | 57,242 | 7.7% | 0.9% |
| 1 | 5,918 | 97.3% | 56.9% |
| 2 | 1,306 | 98.7% | 34.3% |
| 3+ | 369 | 100% | n/a (no legitimate hosts) |

Both models act mostly as a "has a subdomain" detector: they catch phishing hosts that use subdomains, miss about 92% of phishing on plain domains, and flag more than half of legitimate depth-1 hosts. This explains both the low overall recall and the false positives on `accounts.google.com`-style hosts, and it is why n-gram and brand-impersonation features are the next experiments, not a different classifier. Figures from the Random Forest.

Random Forest feature importance is dominated by `subdomain_count` (0.43), followed by `url_entropy` (0.14), `domain_length` (0.10) and `url_length` (0.10). `suspicious_keyword_count`, `ip_address_flag`, `is_url_shortener` and `has_port` contribute almost nothing. See `results/feature_importance.json`.

### 5.2 Exploratory unseen-URL test (40 URLs)
Forty URLs written by the developer: 20 legitimate and 20 synthetic phishing-style. Script: `python -m ml.unseen_test`. Output: `results/unseen_test.csv`.

| | Logistic Regression | Random Forest |
|---|---|---|
| Accuracy | 72.5% (29/40) | 72.5% (29/40) |
| Legitimate wrongly flagged | 10/20 | 9/20 |
| Phishing missed | 1/20 | 2/20 |

The first (path-based) version scored 50% on this set. Combined with the rule engine, 11/20 legitimate URLs and 20/20 phishing-style URLs get a medium or high risk level.

**This is a small exploratory sanity check, not an estimate of generalisation.** It has only 40 items, so a single URL moves accuracy by 2.5 points. The phishing URLs are synthetic and written to look obviously malicious, which makes the 19/20 and 18/20 detection rates optimistic. It was not used for tuning, and it must not be tuned against in future. The main point it shows is the weakness on legitimate subdomain hosts (`accounts.google.com`, `docs.python.org`, `developer.mozilla.org`, `en.wikipedia.org` and others).

## 6. Backend API (`/api/v1`)
`POST /analyze`, `POST /ai-summary`, `GET /dataset/stats`, `GET /dataset/preview`, `GET /evaluation`, `GET /history`, `GET /history/{id}`, `DELETE /history/{id}`, `GET /health`.

Input validation rejects non-http(s) schemes, empty URLs, missing hostnames, embedded credentials, control characters, whitespace and malformed ports. Rejected requests return HTTP 422.

## 7. Verification
- 38 pytest tests pass, covering the parser, features, rules, API and the Gemini integration (mocked).
- Tests block outbound sockets to confirm that no URL is ever requested.
- The frontend production build succeeds. Both servers started and responded (backend port 8000, frontend port 5173).
- Gemini has **not** been verified (see below).

## 8. Limitations and open items
- **Low phishing recall (about 57%).** Many phishing hosts look structurally like ordinary hosts. Sixteen numeric host statistics are a weak signal on their own.
- **False positives on legitimate subdomain hosts.** The models have no word, brand or reputation signal, so they cannot separate `accounts.google.com` from a phishing subdomain. Adding more Tranco subdomain data did not fix this.
- **No independent benchmark.** The 40-URL set is exploratory only. A larger, independently sourced set is still needed.
- **Source bias.** Legitimate hosts come from a popularity list and phishing hosts from one dataset, so source differences can still leak into the models.
- **Path and query ignored by the ML models.** They are covered only by the heuristic rules.
- **No page content, domain age or reputation.** These need network access, which this project avoids on purpose.
- **Validation split unused.** No hyperparameter search was run.
- **Gemini model availability.** `gemini-2.5-flash` returned 404 (no longer offered to new users), and `gemini-3.8-flash` timed out with 503/504 during testing. `gemini-flash-lite-latest` works. Model names change often, so set `GEMINI_MODEL` in `.env` if it fails. The app falls back to the template in that case.
- **Not started:** the final report and the presentation.
- **Git:** repository initialised, no commits yet.

## 9. Next steps
1. ~~Verify Gemini~~ Done.
2. ~~Complete the four notebooks~~ Done (`notebooks/01`-`04`).
3. **Separate experiments** (not yet done): character-level n-grams on hostnames, and brand-impersonation detection. Both target the weak recall and the subdomain false positives. Compare each against the current host-only baseline on the held-out split. Do not tune against the 40-URL set.
4. **Final report and presentation:** methodology, architecture, experiments, results, limitations and ethical considerations.
5. Make the first git commit.
