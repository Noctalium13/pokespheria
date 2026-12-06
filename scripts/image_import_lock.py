"""Local exclusive import lock. Does not coordinate different machines."""
from contextlib import contextmanager
from pathlib import Path
import os

@contextmanager
def exclusive_import(lock_directory):
    directory = Path(lock_directory).resolve()
    directory.mkdir(parents=True, exist_ok=True)
    path = directory / "pokespheria-image-import.lock"
    fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    try:
        os.write(fd, str(os.getpid()).encode("ascii"))
        yield
    finally:
        os.close(fd)
        path.unlink()
