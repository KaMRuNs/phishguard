from app.services.feature_extractor import FEATURE_NAMES, extract_features


def test_columns_and_order_stable():
    for u in ["https://example.com/login", "http://192.168.0.1/a?b=1", "not a url", ""]:
        assert list(extract_features(u).keys()) == FEATURE_NAMES


def test_basic_values():
    f = extract_features("https://a.b.example.co.uk/verify-login?x=1&y=2")
    assert f["https_flag"] == 1
    assert f["subdomain_count"] == 2
    assert f["suspicious_keyword_count"] == 2
    assert f["num_query_params"] == 2
    assert f["ip_address_flag"] == 0


def test_ip_and_at():
    f = extract_features("http://10.0.0.1:8080/x@y")
    assert f["ip_address_flag"] == 1 and f["has_port"] == 1 and f["has_at_symbol"] == 1 and f["https_flag"] == 0


def test_no_network(monkeypatch):
    import socket

    def boom(*a, **k):
        raise AssertionError("network access attempted")

    monkeypatch.setattr(socket, "socket", boom)
    monkeypatch.setattr(socket, "getaddrinfo", boom)
    extract_features("https://example.com/login")
