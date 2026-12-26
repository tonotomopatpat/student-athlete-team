"""Print the configured SQLite file path for local backup commands. Never open it."""

from pathlib import Path

from sqlalchemy.engine import make_url

from app.core.config import get_settings


def main() -> None:
    url = make_url(get_settings().database_url)
    if url.get_backend_name() != "sqlite" or not url.database or url.database == ":memory:":
        raise SystemExit("These backup commands require a local SQLite file.")
    path = Path(url.database).resolve()
    if not path.is_file():
        raise SystemExit("No existing SQLite file found. Check the working directory and database settings.")
    print(path)


if __name__ == "__main__":
    main()
