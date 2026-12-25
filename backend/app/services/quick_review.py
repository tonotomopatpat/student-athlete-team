"""Quick review (feature 18): a few questions from the weakest started topic, for short gaps in the day."""

from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ml import bkt
from app.models import Enrollment, Subject, Topic, TopicMastery, User
from app.services import content

QUESTION_COUNT = 3


def pick_topic(db: Session, user: User) -> tuple[Topic, Subject] | None:
    """The lowest-mastery started topic (ties: practiced longest ago). If all are mastered, the one practiced longest
    ago, so it doesn't fade. None when no enrolled topic has had its starting quiz."""
    rows = db.execute(
        select(Topic, Subject, TopicMastery)
        .join(Subject, Topic.subject_id == Subject.id)
        .join(Enrollment, (Enrollment.subject_id == Subject.id) & (Enrollment.user_id == user.id))
        .join(TopicMastery, (TopicMastery.topic_id == Topic.id) & (TopicMastery.user_id == user.id))
        .where(content.visible_subject_filter(user), TopicMastery.diagnostic_done.is_(True))
    ).all()
    started = [row for row in rows if content.topic_ready(db, user, row[0])]
    if not started:
        return None

    def last_practiced(mastery: TopicMastery) -> datetime:
        return mastery.last_activity_at or datetime.min

    learning = [row for row in started if not bkt.is_mastered(row[2].p_mastery)]
    if learning:
        topic, subject, _ = min(learning, key=lambda r: (r[2].p_mastery, last_practiced(r[2]), r[0].id))
    else:
        topic, subject, _ = min(started, key=lambda r: (last_practiced(r[2]), r[0].id))
    return topic, subject
