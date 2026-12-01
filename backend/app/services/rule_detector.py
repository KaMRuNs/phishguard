"""Explicit, explainable rule-based indicators computed from URL features."""

# rule id -> (human description, predicate, weight)
RULES = {
    "missing_https": ("HTTPS is not used", lambda f: f["https_flag"] == 0, 1),
    "ip_address_host": ("Host is a raw IP address", lambda f: f["ip_address_flag"] == 1, 3),
    "at_symbol": ("URL contains an '@' symbol", lambda f: f["has_at_symbol"] == 1, 2),
    "suspicious_keywords": ("Suspicious keyword detected", lambda f: f["suspicious_keyword_count"] >= 1, 1),
    "many_suspicious_keywords": ("Multiple suspicious keywords detected", lambda f: f["suspicious_keyword_count"] >= 3, 2),
    "long_url": ("URL is unusually long", lambda f: f["url_length"] > 100, 1),
    "many_subdomains": ("Excessive number of subdomains", lambda f: f["subdomain_count"] >= 3, 2),
    "many_hyphens_in_domain": ("Domain contains many hyphens", lambda f: f["domain_hyphen_count"] >= 3, 1),
    "url_shortener": ("URL shortening service used", lambda f: f["is_url_shortener"] == 1, 2),
    "non_standard_port": ("Non-standard port specified", lambda f: f["has_port"] == 1, 1),
    "high_entropy": ("URL looks random (high entropy)", lambda f: f["url_entropy"] > 4.8, 1),
    "heavy_encoding": ("Heavy percent-encoding", lambda f: f["num_percent_encoded"] >= 5, 1),
    "double_slash_in_path": ("Double slash inside path (redirect trick)", lambda f: f["has_double_slash_in_path"] == 1, 1),
}


def detect_rules(features: dict) -> dict:
    triggered, warnings, score = [], [], 0
    for rule_id, (desc, pred, weight) in RULES.items():
        if pred(features):
            triggered.append(rule_id)
            warnings.append(desc)
            score += weight
    status = "clean" if score == 0 else "suspicious" if score >= 3 else "low_concern"
    return {"status": status, "score": score, "triggered_rules": triggered, "warnings": warnings}
