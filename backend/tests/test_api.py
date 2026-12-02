import socket

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture(autouse=True)
def no_outbound(monkeypatch):
    real = socket.socket.connect

    def guard(self, addr, *a, **k):
        if addr[0] not in ("127.0.0.1", "::1", "testserver"):
            raise AssertionError(f"outbound connection attempted: {addr}")
        return real(self, addr, *a, **k)

    monkeypatch.setattr(socket.socket, "connect", guard)


def test_health(client):
    j = client.get("/api/v1/health").json()
    assert j["status"] == "ok" and j["database_connected"] and j["ml_models_loaded"]


@pytest.mark.parametrize("url", ["ftp://example.com", "https://", "", "https://user:password@example.com"])
def test_rejects_invalid(client, url):
    assert client.post("/api/v1/analyze", json={"url": url}).status_code == 422


def test_analyze_history_and_summary(client):
    r = client.post("/api/v1/analyze", json={"url": "http://192.168.0.5/secure-login/verify/account"})
    assert r.status_code == 200
    j = r.json()
    assert set(j["prediction"]) == {"logistic_regression", "random_forest"}
    assert j["risk_level"] in {"low", "medium", "high"}
    aid = j["analysis_id"]

    s = client.post("/api/v1/ai-summary", json={"analysis_id": aid}).json()
    assert s["provider"] == "template" and s["generated"] is False  # no key configured in tests
    assert client.get(f"/api/v1/history/{aid}").json()["ai_summary"]["provider"] == "template"
    assert any(i["analysis_id"] == aid for i in client.get("/api/v1/history").json()["items"])
    assert client.delete(f"/api/v1/history/{aid}").status_code == 200
    assert client.get(f"/api/v1/history/{aid}").status_code == 404


def test_ai_summary_unknown_id(client):
    assert client.post("/api/v1/ai-summary", json={"analysis_id": 99999}).status_code == 404


def test_evaluation_and_dataset(client):
    assert "random_forest" in client.get("/api/v1/evaluation").json()["models"]
    assert client.get("/api/v1/dataset/stats").json()["total_samples"] > 0
    assert len(client.get("/api/v1/dataset/preview?limit=5").json()["rows"]) == 5


def test_evaluation_unseen(client):
    r = client.get("/api/v1/evaluation/unseen")
    if r.status_code == 200:
        rows = r.json()["rows"]
        assert len(rows) > 0
        assert {"url", "actual", "lr", "lr_p", "rf", "rf_p", "rules", "risk_level"} <= set(rows[0].keys())
    else:
        assert r.status_code == 404
