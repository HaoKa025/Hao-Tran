import json
import shlex
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
VERSION_FILE = PROJECT_ROOT / "VERSION"
DEFAULT_VERSION = "1.0.0"


def is_git_push(command: str) -> bool:
    try:
        parts = shlex.split(command)
    except ValueError:
        return False

    if not parts or parts[0] != "git":
        return False

    return "push" in parts[1:]


def read_version() -> tuple[int, int, int]:
    if not VERSION_FILE.exists():
        return parse_version(DEFAULT_VERSION)
    raw = VERSION_FILE.read_text(encoding="utf-8").strip() or DEFAULT_VERSION
    return parse_version(raw)


def parse_version(value: str) -> tuple[int, int, int]:
    parts = value.strip().split('.')
    if len(parts) != 3:
        raise ValueError("Version phai co dang X.Y.Z")
    return tuple(int(part) for part in parts)


def classify_bump(command: str) -> str:
    lowered = command.lower()
    if any(keyword in lowered for keyword in ["breaking", "major"]):
        return "major"
    if any(keyword in lowered for keyword in ["feat", "feature", "minor"]):
        return "minor"
    return "patch"


def bump_version(current: tuple[int, int, int], bump_type: str) -> tuple[int, int, int]:
    major, minor, patch = current
    if bump_type == "major":
        return major + 1, 0, 0
    if bump_type == "minor":
        return major, minor + 1, 0
    return major, minor, patch + 1


def format_version(version: tuple[int, int, int]) -> str:
    return '.'.join(str(part) for part in version)


def main() -> int:
    try:
        payload = json.load(sys.stdin)
    except Exception:
        return 0

    command = ((payload.get("tool_input") or {}).get("command") or "").strip()
    if not is_git_push(command):
        return 0

    current = read_version()
    bump_type = classify_bump(command)
    new_version = bump_version(current, bump_type)
    VERSION_FILE.write_text(format_version(new_version) + "\n", encoding="utf-8")

    print(json.dumps({
        "systemMessage": (
            f"Da tu dong nang version len v{format_version(new_version)} "
            f"({bump_type}) trong file VERSION sau git push."
        )
    }))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
