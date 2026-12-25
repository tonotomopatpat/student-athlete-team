import logging
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api import (
    announcements,
    assessments,
    auth,
    catalog,
    flashcards,
    materials,
    notifications,
    progress,
    questions,
    recommendations,
    requests,
    syllabus,
    team,
)
from app.api import schedule as schedule_api
from app.core.config import get_settings, require_secret_key
from app.core.migrations import upgrade_to_head
from app.services.jobs import start_scheduler

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    if settings.auto_migrate:
        upgrade_to_head()
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    scheduler = start_scheduler() if settings.scheduler_enabled else None
    try:
        yield
    finally:
        if scheduler:
            scheduler.shutdown(wait=False)


# Field names as a student reads them, where the code name doesn't say it well.
FIELD_LABELS = {"due_at": "Due time"}


def plain_validation_message(problem: dict) -> str:
    """One validation problem as a sentence for the screen, not "title: String should have at least 1 character"."""
    names = [str(part) for part in problem["loc"] if isinstance(part, str) and part not in ("body", "query", "path")]
    field = FIELD_LABELS.get(names[-1], names[-1].replace("_", " ").capitalize()) if names else "This field"
    kind, limits, message = problem["type"], problem.get("ctx") or {}, str(problem["msg"])
    if kind == "value_error":
        # Our own validators already write full sentences; the email check does not.
        return "Enter a valid email address." if "email address" in message else message.removeprefix("Value error, ")
    if kind == "string_too_short":
        least = limits.get("min_length", 1)
        return f"{field} can't be empty." if least == 1 else f"{field} must be at least {least} characters."
    if kind == "string_too_long":
        return f"{field} must be {limits.get('max_length')} characters or fewer."
    if kind == "too_short":
        return f"{field} needs at least {limits.get('min_length')}."
    if kind == "too_long":
        return f"{field} can have at most {limits.get('max_length')}."
    if kind == "missing":
        return f"{field} is required."
    if kind in ("greater_than_equal", "greater_than", "less_than_equal", "less_than"):
        bound = next(iter(limits.values()), "")
        word = {"greater_than_equal": "at least", "greater_than": "more than", "less_than_equal": "at most", "less_than": "less than"}[kind]
        return f"{field} must be {word} {bound}."
    if kind in ("int_parsing", "int_type", "float_parsing", "float_type"):
        return f"{field} must be a number."
    if kind.startswith(("datetime", "date", "time")):
        return f"{field} must be a valid date and time."
    if kind in ("literal_error", "enum"):
        return f"{field} isn't one of the allowed choices."
    return f"{field}: {message}"


def create_app() -> FastAPI:
    require_secret_key(get_settings())
    app = FastAPI(title="Thesis", docs_url="/api/docs", openapi_url="/api/openapi.json", lifespan=lifespan)

    @app.exception_handler(RequestValidationError)
    async def validation_handler(_request: Request, error: RequestValidationError) -> JSONResponse:
        return JSONResponse(
            status_code=422,
            content={"detail": {"code": "validation_error", "message": plain_validation_message(error.errors()[0])}},
        )

    @app.exception_handler(Exception)
    async def unhandled_handler(_request: Request, error: Exception) -> JSONResponse:
        logger.exception("Unhandled error", exc_info=error)
        return JSONResponse(
            status_code=500,
            content={"detail": {"code": "server_error", "message": "Something went wrong. Please try again."}},
        )

    api = APIRouter(prefix="/api")
    modules = (
        auth, catalog, materials, syllabus, questions, assessments, recommendations, notifications, progress,
        flashcards, requests, team, announcements,
    )
    for module in modules:
        api.include_router(module.router)
    api.include_router(schedule_api.router)

    @api.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    app.include_router(api)
    _mount_frontend(app)
    return app


def _mount_frontend(app: FastAPI) -> None:
    dist = get_settings().frontend_dist
    index = dist / "index.html"
    if not index.is_file():
        return
    app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str) -> FileResponse:
        candidate = (dist / path).resolve()
        if path and candidate.is_file() and dist.resolve() in candidate.parents:
            return FileResponse(candidate)
        return FileResponse(index)


app = create_app()
