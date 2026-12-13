from pathlib import Path
import json
import subprocess
import sys
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parent
spec = json.loads((root / "check.json").read_text(encoding="utf-8"))
command = [sys.executable if item == "{python}" else item for item in spec["command"]]
result = subprocess.run([*command, "sample.json"], cwd=root, check=True, capture_output=True, text=True)
report = json.loads(result.stdout)
assert all(report[key] == value for key, value in spec["expected"].items()), report
invalid = subprocess.run([*command, "check.json"], cwd=root, capture_output=True, text=True)
assert invalid.returncode == 2 and invalid.stderr, "Malformed input was accepted"

with TemporaryDirectory() as scratch:
    path = Path(scratch) / "clock.json"
    for instant, expected_time, offset in (
        ("2026-11-01T01:30:42-04:00", "05:30:42", "GMT-04:00"),
        ("2026-11-01T01:30:42-05:00", "06:30:42", "GMT-05:00"),
    ):
        path.write_text(json.dumps({
            "instant": instant, "zones": ["UTC", "America/New_York"], "includeSeconds": True,
        }), encoding="utf-8")
        result = subprocess.run([*command, str(path)], cwd=root, check=True, capture_output=True, text=True)
        report = json.loads(result.stdout)
        assert report["utcInstant"] == f"2026-11-01T{expected_time}.000Z", report
        assert report["table"][0]["time"] == expected_time, report
        assert report["table"][1]["time"] == "01:30:42" and report["table"][1]["offset"] == offset, report
    path.write_text(json.dumps({"instant": "2026-02-30T12:00:00Z", "zones": ["UTC"]}), encoding="utf-8")
    result = subprocess.run([*command, str(path)], cwd=root, capture_output=True, text=True)
    assert result.returncode == 2 and "calendar date" in result.stderr, result
print("Sample, repeated DST hour, seconds, invalid calendar date and invalid input checks passed.")
