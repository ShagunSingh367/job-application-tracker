# Job Application Tracker

A responsive web app to track job applications — built because applying to
lots of companies gets messy fast. Plain **HTML, CSS and JavaScript**, no
frameworks, no build step. Data is stored in the browser with `localStorage`,
so it works offline and nothing leaves your device.

## Features

- **Add / edit / delete** applications (company, role, location, status,
  dates, job link, notes) with validation
- **Status pipeline:** Applied → Screening → Interview → Offer / Rejected
- **Dashboard** with live counts per status — click a card to filter
- **Search** by company, role, location or notes; **filter** by status;
  **sort** by newest, oldest or company A–Z
- **Follow-up reminders:** open applications past their follow-up date are
  flagged "Follow-up due"
- **CSV export** of all applications
- Empty states (with optional clearly-labelled demo data), accessible labels,
  keyboard-friendly controls, mobile-responsive layout

## How to run

Just open `index.html` in a browser — or serve it locally:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

It can also be hosted free with GitHub Pages (Settings → Pages → deploy from
the `main` branch).

## Project structure

```
job-application-tracker/
├── index.html        # page structure + form
├── css/styles.css    # responsive styling
├── js/
│   ├── logic.js      # pure logic: validation, filter, sort, counts, CSV
│   └── app.js        # DOM rendering + localStorage
└── tests/
    └── logic.test.js # Node unit tests for logic.js
```

## Tests

```bash
node --test tests/logic.test.js
```

The business logic is kept separate from the DOM in `js/logic.js` (it works
in both the browser and Node), which makes it easy to unit-test.

## Interview talking points

- Why `localStorage`: zero backend, instant, private — and its limits
  (single device, ~5 MB, no sync), which is why a real product would add an
  API + database (see my Task Manager REST API project).
- How I separated pure logic from UI code so filtering/sorting/CSV logic can
  be tested without a browser.
- XSS safety: user text is escaped before being inserted into the page.
- Next steps I would add: user accounts, a backend API, email reminders
  before follow-up dates, and charts of applications per week.
