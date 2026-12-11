# Quote Generator with History

A lightweight full-stack web application for anyone who wants quick daily inspiration while keeping track of recently viewed quotes. The Flask backend fetches random quotes from DummyJSON (with a 5-second timeout and graceful error handling), prevents duplicates in SQLite, and displays the latest quote alongside the last 10 saved entries in UTC.

## Screenshots

### Quote and Populated History
![Quote Generator with History showing a fetched quote and last 10 history entries](screenshot.png)

### Friendly Error Handling (`--fail 1` test)
![Friendly error message displayed when the upstream API returns HTTP 500 while history continues working](screenshot_error.png)

## Built with
Python, Flask, SQLite, Requests, HTML, CSS, JavaScript (`fetch`)

## Run it on your computer
Requirements: Python 3.10 or newer.

Windows (PowerShell):
```powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python app.py
```

macOS / Linux:
```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python app.py
```

Open http://127.0.0.1:5000 in your browser.

### Testing with the practice API (`mock_quotes_api.py`)
In one terminal, start the local practice API (port `5055`):
```powershell
.venv\Scripts\python mock_quotes_api.py
```
In another terminal, point `QUOTES_API` at it and start Flask:
```powershell
$env:QUOTES_API = "http://127.0.0.1:5055/quotes/random"; .venv\Scripts\python app.py
```
On macOS / Linux:
```bash
QUOTES_API=http://127.0.0.1:5055/quotes/random .venv/bin/python app.py
```

## API
| Method | Path | What it does |
|---|---|---|
| GET | `/api/quote` | Fetch a new quote from the external API, save it if unique, and return it with the last 10 saved quotes |
| GET | `/api/history` | Return the last 10 saved quotes (newest first) |

## How I tested it
All 7 scenarios from `test_plan.md` were executed against `mock_quotes_api.py`, followed by a live test against `https://dummyjson.com/quotes/random`:

| # | Test / Mode | Action | Observed Result |
|---|---|---|---|
| 1 | Normal (`python mock_quotes_api.py`) | 5 requests to `GET /api/quote` | All 5 returned HTTP `200`; SQLite stored 3 unique quotes (2 random repeats skipped), ordered newest first (`id=3` down to `1`) with UTC `fetched_at`. |
| 2 | Failing (`--fail 1`) | Request `GET /api/quote` and check UI/history | Returned HTTP `502` with `"We could not get a new quote right now. Please try again."`; `GET /api/history` returned HTTP `200` (`3` items); SQLite row count stayed `3`. |
| 3 | Slow (`--slow 8`) | Request `GET /api/quote` | Timed out at `5.02s` (matching `TIMEOUT_SECONDS = 5`); returned HTTP `502` with `"The quote service took too long to respond. Please try again."`; SQLite row count stayed `3`. |
| 4 | Repeating (`--repeat`) | 10 requests to `GET /api/quote` on a fresh DB | All 10 returned HTTP `200`; SQLite row count was `3` (`<= 3`); duplicate-check SQL returned `0` rows. |
| 5 | Broken JSON (`--bad-json`) | Request `GET /api/quote` | Caught JSON decode error, logged warning, returned HTTP `502` with friendly message; SQLite row count stayed `3`. |
| 6 | Restart persistence | Stop and restart `app.py`, reload `/` and `/api/history` | `GET /` returned HTTP `200` and `GET /api/history` returned HTTP `200` with all `3` saved rows intact. |
| 7 | History limit of 10 | 15 requests to `GET /api/quote` on a fresh DB | SQLite held `11` unique quotes; `GET /api/quote` and `GET /api/history` both returned only the newest `10` (`id`s `11` down to `2`). |
| 8 | Live DummyJSON API | 12+1 requests to default `https://dummyjson.com/quotes/random` + server restart | All requests returned HTTP `200`, history capped at `10` items after restart, and duplicate-check SQL returned `0` rows (`13` total unique rows stored). |

## Project structure
```text
app.py                Flask server, SQLite persistence, and API routes
mock_quotes_api.py    Local practice quotes API for simulating failures, slow replies, repeats, and bad JSON
requirements.txt      Python dependencies (Flask and Requests)
screenshot.png        Screenshot of the app showing a quote and populated history
screenshot_error.png  Screenshot of the friendly error banner during --fail 1 testing
README.md             Project documentation, setup steps, and test results
.gitignore            Ignores .venv, __pycache__, SQLite database files, and .env
static/
  index.html          Single-page HTML markup
  app.js              Frontend fetch logic, UTC timestamp rendering, and error handling
  style.css           Page styling and error state styles
```

## What I learned
- Calling external APIs from the backend keeps timeouts, response shape validation, error logging, and database writes in one secure place.
- Enforcing `UNIQUE (text, author)` with `INSERT OR IGNORE` inside SQLite prevents race-condition duplicates reliably instead of relying on check-then-insert logic in Python.
- Narrowly catching `requests.Timeout` and `(requests.RequestException, ValueError, KeyError, TypeError)` with an explicit `timeout=5` prevents unresponsive or malformed upstreams from hanging requests or crashing the app.
- Returning the persisted `history` array alongside `502` error payloads keeps the UI helpful and functional even when the upstream quotes API goes down.

## Credits
- Quotes provided by [DummyJSON Quotes API](https://dummyjson.com/docs/quotes)
- Starter template, practice API (`mock_quotes_api.py`), and task guide provided by VirtualWorks Full Stack Development Internship (Task 4)
