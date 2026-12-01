# Methodology

## Datasets
- **UCI PhiUSIIL Phishing URL Dataset** (235,795 rows). Label mapping verified by inspecting samples:
  label 0 = phishing, label 1 = legitimate. Internally **PHISHING = 1, LEGITIMATE = 0**.
- **Tranco top-1M list**: extra legitimate hosts. All hosts with a subdomain (about 104k) plus a random 120k of the rest (seed 42).

Only the raw `URL` and `label` columns of PhiUSIIL are used. Its 50+ precomputed columns, many derived from page HTML,
are ignored, because the application must never visit a URL.

## Why the models are host-level (finding from the unseen-URL test)
The first version trained on full URLs scored 99.4–99.6% on its test split, but on 40 hand-written URLs it labelled
**all 20 legitimate URLs as phishing** (e.g. `https://github.com/login`). Cause, verified on the data: in PhiUSIIL
none of the 134,850 legitimate URLs has a path, while all 27,284 URLs with a path are phishing, and legitimate URLs almost
all start with `www.`. The models had learned "has a path / no www" instead of phishing behaviour.

Fix (version 2.0):
1. Every URL is normalised to `https://host[:port]` with `www.` removed (`normalize_host_url`), in training and at inference.
2. The ML models use only 16 host-level features (`ML_FEATURE_NAMES`). Path, query and scheme features are excluded
   (every legitimate URL in the data is https). The rule engine and the UI still use all 25 features, so path keywords such as `/login` still raise rule warnings.
3. Tranco hosts were added so legitimate examples include subdomains and hosts without `www.`.

## Preprocessing
Hosts seen with both labels (195) are dropped, then one row per host is kept. Result: 432,230 hosts
(84,114 phishing; 134,792 legitimate from PhiUSIIL + 213,324 from Tranco). Stratified 70/15/15 split, seed 42.
The StandardScaler used by Logistic Regression is fitted on the training split only, inside the pipeline.
The validation split is currently unused (no hyperparameter search); the test split was used for the final metrics.

## Models
Logistic Regression (baseline, scaled) and Random Forest (200 trees). Run `python -m ml.evaluate` to produce
metrics, confusion matrices, prediction times and feature importances in `results/`.

## Results
Held-out test split (64,835 hosts, 19.5% phishing), from `results/model_comparison.csv`:

| Metric | Logistic Regression | Random Forest |
|---|---|---|
| Accuracy | 90.65% | 90.59% |
| Precision | 92.63% | 90.40% |
| Recall | 56.45% | 57.76% |
| F1 | 70.15% | 70.49% |
| False positive rate | 1.09% | 1.48% |

Unseen-URL test (`python -m ml.unseen_test`, `results/unseen_test.csv`): 40 hand-written URLs (20 legitimate, 20 synthetic phishing-style).

| | Logistic Regression | Random Forest |
|---|---|---|
| Accuracy | 72% | 72% |
| Legitimate wrongly flagged | 10/20 | 9/20 |
| Phishing missed | 1/20 | 2/20 |

For comparison, the first (path-based) version scored 50% on this set.
Combined risk level (medium or high = flagged): 11/20 legitimate and 20/20 phishing-style URLs flagged.

## Limitations
- **Weak on legitimate subdomain hosts.** Hosts like `accounts.google.com`, `docs.python.org` and `developer.mozilla.org`
  are often flagged. The models see only 16 numeric host statistics (lengths, counts, entropy) with no word, brand or
  reputation signal, so they cannot tell a legitimate subdomain from a phishing one. Adding more subdomain training data did not fix this.
- **Subdomain dependence.** On the test split, recall is about 8% for hosts without a subdomain and 97%+ for hosts with one, while about 57% of legitimate depth-1 hosts are flagged (notebook 04). The models are mostly a "has a subdomain" detector.
- **Low recall (about 57%).** Many phishing hosts look structurally like ordinary hosts. Host text alone is a weak signal; this is the honest ceiling of this feature set.
- **Small unseen set.** 40 URLs written by the developer are a sanity check, not a statistically meaningful benchmark. The phishing-style URLs are synthetic, and the set was not used for tuning.
- Path and query content is not seen by the ML models. It is only covered by the heuristic rules.
- Legitimate hosts come from a popularity list and phishing hosts from one dataset, so source differences can still leak into the models.
- URL text alone cannot see page content, domain age or reputation. The risk level is conservative and never states a URL is safe.
- Gemini output is explanatory only and can be imperfect.

## Possible improvements
Character n-gram or TF-IDF features on the host, brand-impersonation checks, domain-age or reputation lookups (these need
network access, which this project avoids), and a larger independent benchmark.
