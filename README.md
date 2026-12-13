# Clock Offset Table

Convert one instant into local wall times across named time zones, including DST and date changes.

![Sample run from Clock Offset Table](docs/demo.webp)

## Run

Install Node.js 22 or newer. Run these commands from the repository root.

```sh
node app.mjs sample.json
```

Replace `sample.json` with a JSON file following the same structure. The app prints a JSON report to standard output.

Provide an ISO instant with explicit time zone and a list of distinct IANA zone names. The host JavaScript runtime supplies time zone rules.

The report includes the normalized UTC instant. Set the optional JSON field `"includeSeconds": true` to display seconds in each local time. The default display stays at hour and minute precision.

## Verify

Run `python check.py` with Python 3.11 or newer after the build step when applicable. The check verifies the bundled scenario and confirms that an invalid input returns an error.
