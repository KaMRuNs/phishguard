"""URL-only feature extraction.

The URL is treated purely as text. Nothing here opens, resolves or requests it.
The same function and the same ordered column list are used for training and
inference (see ``ml/``).
"""
import ipaddress
import math
import re
from collections import Counter
from urllib.parse import urlsplit

import tldextract

FEATURE_VERSION = "2.0"  # 2.0: ML models use host-level features only (see ML_FEATURE_NAMES)

# Offline-only extractor: no suffix-list download, uses the snapshot bundled with the package.
_TLD = tldextract.TLDExtract(suffix_list_urls=(), cache_dir=None)

SUSPICIOUS_KEYWORDS = [
    "login", "verify", "account", "secure", "update", "banking", "password", "signin",
    "confirm", "wallet", "webscr", "suspend", "paypal", "billing", "authenticate",
]

URL_SHORTENERS = {
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "cutt.ly",
    "rebrand.ly", "shorturl.at", "tiny.cc", "rb.gy",
}

# Ordered; training and inference must use exactly this order.
FEATURE_NAMES = [
    "url_length",
    "domain_length",
    "path_length",
    "query_length",
    "https_flag",
    "ip_address_flag",
    "num_dots",
    "num_hyphens",
    "num_underscores",
    "num_digits",
    "digit_ratio",
    "has_at_symbol",
    "subdomain_count",
    "suspicious_keyword_count",
    "url_entropy",
    "num_slashes",
    "num_query_params",
    "num_special_chars",
    "num_percent_encoded",
    "tld_length",
    "is_url_shortener",
    "has_port",
    "domain_hyphen_count",
    "domain_digit_count",
    "has_double_slash_in_path",
]


# Host-level subset used by the ML models. Path/query/scheme features are excluded because in
# the training data they are dataset artefacts (every legitimate URL has no path and uses https).
ML_FEATURE_NAMES = [
    "url_length", "domain_length", "ip_address_flag", "num_dots", "num_hyphens",
    "num_underscores", "num_digits", "digit_ratio", "subdomain_count",
    "suspicious_keyword_count", "url_entropy", "tld_length", "is_url_shortener",
    "has_port", "domain_hyphen_count", "domain_digit_count",
]


def normalize_host_url(url: str) -> str:
    """Canonical host-only form used for ML: ``https://host[:port]`` with a leading ``www.`` removed."""
    try:
        parts = urlsplit((url or "").strip())
        host = (parts.hostname or "").lower()
        port = parts.port
    except ValueError:
        return ""
    if host.startswith("www."):
        host = host[4:]
    return f"https://{host}" + (f":{port}" if port else "") if host else ""


def ml_features(url: str) -> dict:
    """Features fed to the ML models, in ML_FEATURE_NAMES order."""
    f = extract_features(normalize_host_url(url))
    return {name: f[name] for name in ML_FEATURE_NAMES}


def calculate_entropy(value: str) -> float:
    if not value:
        return 0.0
    counts = Counter(value)
    total = len(value)
    return -sum((c / total) * math.log2(c / total) for c in counts.values())


def _is_ip(host: str) -> bool:
    try:
        ipaddress.ip_address(host.strip("[]"))
        return True
    except ValueError:
        return False


def _zero_features() -> dict:
    return {name: 0 for name in FEATURE_NAMES}


def extract_features(url: str) -> dict:
    """Analyze a URL as plain text. Never opens or requests the URL.

    Always returns every key in FEATURE_NAMES, in order.
    """
    url = (url or "").strip()
    feats = _zero_features()
    if not url:
        return feats

    try:
        parts = urlsplit(url)
        host = (parts.hostname or "").lower()
        try:
            port = parts.port
        except ValueError:
            port = None
    except ValueError:
        parts, host, port = None, "", None

    path = parts.path if parts else ""
    query = parts.query if parts else ""
    lower = url.lower()

    ip_flag = _is_ip(host) if host else False
    if host and not ip_flag:
        ext = _TLD(host)
        subdomain = ext.subdomain
        tld = ext.suffix
    else:
        subdomain, tld = "", ""

    num_digits = sum(ch.isdigit() for ch in url)

    feats.update(
        url_length=len(url),
        domain_length=len(host),
        path_length=len(path),
        query_length=len(query),
        https_flag=int(bool(parts) and parts.scheme == "https"),
        ip_address_flag=int(ip_flag),
        num_dots=url.count("."),
        num_hyphens=url.count("-"),
        num_underscores=url.count("_"),
        num_digits=num_digits,
        digit_ratio=round(num_digits / len(url), 4),
        has_at_symbol=int("@" in url),
        subdomain_count=len([s for s in subdomain.split(".") if s]) if subdomain else 0,
        suspicious_keyword_count=sum(lower.count(k) for k in SUSPICIOUS_KEYWORDS),
        url_entropy=round(calculate_entropy(url), 4),
        num_slashes=url.count("/"),
        num_query_params=len([p for p in query.split("&") if p]) if query else 0,
        num_special_chars=len(re.findall(r"[^A-Za-z0-9\-._~:/?#\[\]@!$&'()*+,;=%]", url)) + url.count("%"),
        num_percent_encoded=len(re.findall(r"%[0-9a-fA-F]{2}", url)),
        tld_length=len(tld.split(".")[-1]) if tld else 0,
        is_url_shortener=int(host in URL_SHORTENERS),
        has_port=int(port is not None),
        domain_hyphen_count=host.count("-"),
        domain_digit_count=sum(ch.isdigit() for ch in host),
        has_double_slash_in_path=int("//" in path),
    )
    return {name: feats[name] for name in FEATURE_NAMES}
