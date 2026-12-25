from datetime import datetime

from sqlalchemy import select

from app.models import Response, TopicMastery
from tests.test_api_flow import answer_payload, finish_diagnostic, first_topic


def mastery_row(db, topic_id: int) -> TopicMastery:
    db.expire_all()
    return db.scalar(select(TopicMastery).where(TopicMastery.topic_id == topic_id))


def test_needs_a_started_topic(client, db, student, samples):
    first_topic(client)  # enrolled, but no starting quiz yet
    response = client.get("/api/quick-review")
    assert response.status_code == 409
    assert response.json()["detail"]["code"] == "no_ready_topic"


def test_picks_the_weakest_started_topic_and_gives_three_questions(client, db, student, samples):
    chosen = first_topic(client)
    topics = client.get(f"/api/subjects/{chosen['subject']['id']}").json()["topics"]
    strong, weak = topics[0]["id"], topics[1]["id"]
    finish_diagnostic(client, db, strong, correct=True)
    finish_diagnostic(client, db, weak, correct=False)

    body = client.get("/api/quick-review").json()
    assert body["topic_id"] == weak
    assert body["subject_name"] == chosen["subject"]["name"]
    assert len(body["questions"]) == 3
    assert "correct_index" not in body["questions"][0]  # answers stay on the server


def test_ties_go_to_the_topic_practiced_longest_ago(client, db, student, samples):
    chosen = first_topic(client)
    first, second = [t["id"] for t in client.get(f"/api/subjects/{chosen['subject']['id']}").json()["topics"][:2]]
    finish_diagnostic(client, db, first, correct=False)
    finish_diagnostic(client, db, second, correct=False)
    for topic_id, when in ((first, datetime(2026, 12, 20, 9)), (second, datetime(2026, 12, 1, 9))):
        row = mastery_row(db, topic_id)
        row.p_mastery, row.last_activity_at = 0.3, when
        db.commit()
    assert client.get("/api/quick-review").json()["topic_id"] == second


def test_when_everything_is_mastered_it_revisits_the_oldest(client, db, student, samples):
    chosen = first_topic(client)
    first, second = [t["id"] for t in client.get(f"/api/subjects/{chosen['subject']['id']}").json()["topics"][:2]]
    finish_diagnostic(client, db, first, correct=True)
    finish_diagnostic(client, db, second, correct=True)
    for topic_id, when in ((first, datetime(2026, 12, 20, 9)), (second, datetime(2026, 11, 2, 9))):
        row = mastery_row(db, topic_id)
        row.p_mastery, row.last_activity_at = 0.99, when
        db.commit()
    assert client.get("/api/quick-review").json()["topic_id"] == second


def test_answers_are_saved_as_quick_and_update_mastery(client, db, student, samples):
    chosen = first_topic(client)
    topic_id = chosen["topic"]["id"]
    finish_diagnostic(client, db, topic_id, correct=False)
    before = mastery_row(db, topic_id).p_mastery

    review = client.get("/api/quick-review").json()
    response = client.post(
        "/api/assessments/submit",
        json={"topic_id": review["topic_id"], "context": "quick", "answers": answer_payload(db, review["questions"], True)},
    )
    assert response.status_code == 200, response.text
    assert response.json()["mastery_after"] > before
    contexts = db.scalars(select(Response.context).where(Response.topic_id == topic_id)).all()
    assert contexts.count("quick") == 3
