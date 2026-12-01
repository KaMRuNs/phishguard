"""Gemini integration tests with a mocked client (no network, no real key needed)."""
import json
import logging
import socket

import pytest
from fastapi.testclient import TestClient

from app import config
from app.main import app
from app.services import ai_service

SECRET = "SECRET-KEY-123"
URL = "http://192.168.0.5/secure-login/verify/account"
GOOD = {
    "summary": "The detector flagged this URL.",
    "risk_explanation": ["IP address used as host"],
    "potential_impact": "Credentials could be stolen.",
    "recommendations": ["Do not enter passwords."],
}


@pytest.fixture(autouse=True)
def no_outbound(monkeypatch):
    def guard(self, addr, *a, **k):
        raise AssertionError(f"outbound connection attempted: {addr}")

    monkeypatch.setattr(socket.socket, "connect", guard)


@pytest.fixture
def fake_gemini(monkeypatch):
    """Patch google.genai.Client; the returned dict controls the behaviour and records calls."""
    from google import genai

    state = {"text": json.dumps(GOOD), "raises": None, "calls": []}

    class FakeModels:
        def generate_content(self, **kw):
            state["calls"].append(kw)
            if state["raises"]:
                raise state["raises"]
            return type("R", (), {"text": state["text"]})()

    class FakeClient:
        def __init__(self, **kw):
            state["client_kwargs"] = kw
            self.models = FakeModels()

    monkeypatch.setattr(genai, "Client", FakeClient)
    monkeypatch.setattr(config, "GEMINI_API_KEY", SECRET)
    return state


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def analysis(client):
    return client.post("/api/v1/analyze", json={"url": URL}).json()


def test_valid_json_used(client, fake_gemini):
    a = analysis(client)
    s = client.post("/api/v1/ai-summary", json={"analysis_id": a["analysis_id"]}).json()
    assert s["provider"] == "gemini" and s["generated"] is True
    assert s["summary"] == GOOD["summary"]


def test_gemini_cannot_change_classification(client, fake_gemini):
    a = analysis(client)
    # Even if the model tries to smuggle in a verdict, only schema fields are kept.
    fake_gemini["text"] = json.dumps({**GOOD, "risk_level": "low", "prediction": "legitimate"})
    s = client.post("/api/v1/ai-summary", json={"analysis_id": a["analysis_id"]}).json()
    assert "risk_level" not in s and "prediction" not in s
    after = client.get(f"/api/v1/history/{a['analysis_id']}").json()
    assert after["risk_level"] == a["risk_level"]
    assert after["prediction"] == a["prediction"]


def test_prompt_has_no_raw_url_and_uses_timeout_and_json_mode(client, fake_gemini):
    a = analysis(client)
    client.post("/api/v1/ai-summary", json={"analysis_id": a["analysis_id"]})
    call = fake_gemini["calls"][0]
    assert URL not in call["contents"] and "192.168.0.5" not in call["contents"]
    assert call["config"].response_mime_type == "application/json"
    assert fake_gemini["client_kwargs"]["http_options"].timeout == config.GEMINI_TIMEOUT_MS


@pytest.mark.parametrize("bad", ["not json at all", "", None, json.dumps({"summary": "only this"}), "[]"])
def test_bad_output_falls_back(client, fake_gemini, bad):
    fake_gemini["text"] = bad
    a = analysis(client)
    s = client.post("/api/v1/ai-summary", json={"analysis_id": a["analysis_id"]})
    assert s.status_code == 200
    assert s.json()["provider"] == "template" and s.json()["generated"] is False


@pytest.mark.parametrize("exc", [TimeoutError("timed out"), ConnectionError("down"), RuntimeError("503 UNAVAILABLE")])
def test_errors_fall_back_without_leaking_key(client, fake_gemini, caplog, exc):
    fake_gemini["raises"] = exc
    a = analysis(client)
    with caplog.at_level(logging.WARNING, logger="phishguard.ai"):
        s = client.post("/api/v1/ai-summary", json={"analysis_id": a["analysis_id"]})
    assert s.status_code == 200 and s.json()["provider"] == "template"
    assert SECRET not in caplog.text and URL not in caplog.text


def test_real_api_error_class_falls_back(client, fake_gemini):
    from google.genai import errors

    fake_gemini["raises"] = errors.APIError(429, {"error": {"message": "quota", "status": "RESOURCE_EXHAUSTED"}})
    a = analysis(client)
    s = client.post("/api/v1/ai-summary", json={"analysis_id": a["analysis_id"]}).json()
    assert s["provider"] == "template"


def test_no_key_never_builds_client(monkeypatch):
    from google import genai

    monkeypatch.setattr(config, "GEMINI_API_KEY", "")
    monkeypatch.setattr(genai, "Client", lambda **k: pytest.fail("client created without key"))
    assert ai_service.ai_status() == "unavailable"
