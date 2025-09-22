import logging
import sys
from typing import Optional

from .config import get_settings


def configure_logging(level: Optional[int] = None) -> None:
    """Configure application-wide logging."""

    settings = get_settings()
    log_level = level or (logging.DEBUG if settings.debug else logging.INFO)

    logging.basicConfig(
        level=log_level,
        format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
        handlers=[logging.StreamHandler(sys.stdout)],
    )
