from app.services.feature_extractor import extract_features
from app.services.rule_detector import detect_rules


def test_suspicious_url_triggers_rules():
    r = detect_rules(extract_features("http://192.168.1.1/secure-login/verify/account"))
    assert {"missing_https", "ip_address_host", "many_suspicious_keywords"} <= set(r["triggered_rules"])
    assert r["status"] == "suspicious"


def test_plain_https_is_clean():
    assert detect_rules(extract_features("https://www.example.com"))["status"] == "clean"
