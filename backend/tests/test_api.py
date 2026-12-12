"""API tests. They run with or without the trained model present.

    cd backend && python -m pytest -q
"""

from __future__ import annotations

import json

import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient

from app.main import app


def _jpeg(img: np.ndarray) -> bytes:
    ok, buf = cv2.imencode(".jpg", img)
    assert ok
    return buf.tobytes()


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture()
def leaf_jpeg() -> bytes:
    img = np.full((600, 800, 3), (240, 242, 245), np.uint8)
    cv2.ellipse(img, (400, 300), (260, 150), 20, 0, 360, (60, 150, 50), -1)
    cv2.circle(img, (330, 260), 50, (40, 200, 230), -1)
    return _jpeg(img)


def test_health(client):
    body = client.get("/api/health").json()
    assert body["status"] in {"ok", "degraded"}
    assert "loaded" in body["model"]


def test_analyze_returns_real_colour_analysis(client, leaf_jpeg):
    r = client.post("/api/analyze", files={"file": ("leaf.jpg", leaf_jpeg, "image/jpeg")})
    assert r.status_code == 200, r.text
    body = r.json()
    ca = body["color_analysis"]
    assert ca["available"] and ca["reliable"]
    assert abs(sum(ca["percentages"].values()) - 100) < 0.01
    assert ca["percentages"]["Yellow"] > 1
    for key in ("original", "leaf_region", "segmentation"):
        assert ca["images"][key].startswith("data:image/")
    cls = body["classification"]
    if cls["available"]:
        assert cls["label"] in {"Healthy", "Unhealthy"}
        assert 0.5 <= cls["confidence"] <= 1
    else:  # never a fake prediction when the model is missing
        assert "label" not in cls and cls["error"]


def test_stream_emits_real_stages_then_result(client, leaf_jpeg):
    r = client.post("/api/analyze/stream", files={"file": ("leaf.jpg", leaf_jpeg, "image/jpeg")})
    assert r.status_code == 200
    events = [json.loads(line) for line in r.text.splitlines() if line]
    stages = [(e["stage"], e["status"]) for e in events if e["type"] == "stage"]
    assert stages[0] == ("preparing", "active")
    assert ("colors", "done") in stages and ("visualizing", "done") in stages
    assert events[-1]["type"] == "result"


@pytest.mark.parametrize("name,data,ctype,status", [
    ("notes.txt", b"hello", "text/plain", 415),
    ("fake.jpg", b"not an image", "image/jpeg", 400),
    ("empty.png", b"", "image/png", 400),
])
def test_rejects_bad_uploads(client, name, data, ctype, status):
    r = client.post("/api/analyze", files={"file": (name, data, ctype)})
    assert r.status_code == status
    assert r.json()["error"]["message"]


def test_rejects_tiny_image(client):
    r = client.post("/api/analyze", files={"file": ("tiny.jpg", _jpeg(np.zeros((20, 20, 3), np.uint8)), "image/jpeg")})
    assert r.status_code == 400
    assert r.json()["error"]["code"] == "image_too_small"


def test_blank_image_withholds_percentages(client):
    blank = _jpeg(np.full((400, 400, 3), 235, np.uint8))
    ca = client.post("/api/analyze", files={"file": ("blank.jpg", blank, "image/jpeg")}).json()["color_analysis"]
    assert ca["reliable"] is False and ca["percentages"] is None and ca["messages"]
