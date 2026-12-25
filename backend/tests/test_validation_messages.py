from app.main import plain_validation_message


def message_for(client, method: str, url: str, body: dict) -> str:
    response = getattr(client, method)(url, json=body)
    assert response.status_code == 422, response.text
    return response.json()["detail"]["message"]


def test_form_errors_read_as_plain_sentences(client, student):
    assert message_for(client, "post", "/api/requirements", {"title": "   ", "due_at": "2026-12-30T17:00:00"}) == "Title can't be empty."
    assert message_for(client, "post", "/api/requirements", {"title": "Essay"}) == "Due time is required."
    assert message_for(client, "post", "/api/requirements", {"title": "Essay", "due_at": "soon"}) == "Due time must be a valid date and time."
    assert message_for(client, "patch", "/api/auth/me", {"buffer_minutes": 500}) == "Buffer minutes must be at most 120."


def test_sign_up_errors_read_as_plain_sentences(client):
    base = {"email": "new@example.com", "password": "longenough", "name": "Ana"}
    assert message_for(client, "post", "/api/auth/register", {**base, "password": "short"}) == "Password must be at least 8 characters."
    assert message_for(client, "post", "/api/auth/register", {**base, "email": "not-an-email"}) == "Enter a valid email address."


def test_our_own_sentences_pass_through_without_a_field_prefix():
    problem = {"type": "value_error", "loc": ("body", "due_at"), "msg": "Value error, Send local times without a timezone offset.", "ctx": {}}
    assert plain_validation_message(problem) == "Send local times without a timezone offset."
