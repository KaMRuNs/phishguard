# Architecture

```
React (Dashboard · Scanner · Dataset · Evaluation · History)
        │ REST/JSON
FastAPI  routes → services
        ├─ url_parser        validate string (http/https only, no credentials, no control chars)
        ├─ feature_extractor 25 URL-only features (shared by training and inference)
        ├─ rule_detector     explicit, explainable indicators
        ├─ ml_detector       Logistic Regression + Random Forest (joblib pipelines)
        ├─ safety_analyzer   combines both into low / medium / high (never "safe")
        └─ ai_service        Gemini explanation of the structured findings
SQLite (analyses history) · backend/saved_models · results/
```

Key decisions
- Classification is done only by the Python detection engine. Gemini receives sanitized findings
  (no raw URL) and cannot override or declare anything safe. On any failure a template summary is returned
  (`provider: "template"`, `generated: false`).
- No service imports an HTTP client for URL fetching; `tldextract` runs offline against its bundled
  suffix list. Tests block outbound sockets to verify this.
- `/ai-summary` takes an `analysis_id`; the backend reads findings from SQLite rather than trusting the client.
- Training is a separate pipeline (`backend/ml`); the API never retrains.
- Health reports Gemini as `configured`/`unavailable` without making an API call.
