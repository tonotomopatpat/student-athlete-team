from datetime import datetime
from uuid import uuid4

from app.models import User
from app.services.schedule import user_free_slots


def test_retry_returns_original_grade_once(client, student, samples):
    subject = client.get("/api/subjects").json()[0]["id"]
    client.post(f"/api/subjects/{subject}/enroll")
    topic = client.get(f"/api/subjects/{subject}").json()["topics"][0]["id"]
    questions = client.get(f"/api/topics/{topic}/questions?mode=diagnostic").json()
    payload = {
        "attempt_id": str(uuid4()),
        "topic_id": topic,
        "context": "diagnostic",
        "answers": [{"question_id": q["id"], "chosen_index": 0} for q in questions],
    }
    url = "/api/assessments/submit"
    first = client.post(url, json=payload)
    assert first.status_code == 200
    assert client.post(url, json=payload).json() == first.json()
    payload["answers"][0]["chosen_index"] = 1
    assert client.post(url, json=payload).status_code == 409
    payload.update(attempt_id=str(uuid4()), context="quick")
    second = client.post(url, json=payload)
    assert second.status_code == 200
    assert client.post(url, json=payload).json() == second.json()
    progress = client.get("/api/progress").json()[0]
    assert progress["responses"] == 2 * len(questions)
    assert progress["mastery"] == second.json()["mastery_after"]


def test_recovery_overlap_at_both_search_boundaries(client, student, db):
    for start, end in [("08:00", "09:55"), ("12:05", "13:00")]:
        response = client.post("/api/commitments", json={
            "title": "Training", "kind": "training",
            "start_at": f"2026-03-02T{start}", "end_at": f"2026-03-02T{end}",
        })
        assert response.status_code == 201
    user = db.get(User, student["id"])
    user.buffer_minutes = 30
    slots = user_free_slots(db, user, datetime(2026, 3, 2, 10), datetime(2026, 3, 2, 12))
    assert [(slot.start, slot.end) for slot in slots] == [(datetime(2026, 3, 2, 10, 25), datetime(2026, 3, 2, 11, 35))]
