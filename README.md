# Placement Desk

[Live demo](https://chhavilsingla.github.io/placement-desk/)

Track campus applications from shortlisting through offer or closure. Load sample applications, open Interview prep and tick off a task. Use Edit to move a role to a new stage. Due now excludes offers and closed roles. Stage totals always describe the full portfolio while filters narrow the cards.

The shortlist combines case-insensitive search, stage and local calendar date filters, then sorts active roles before terminal ones and nearest dates first. Sorting costs O(n log n). Dates are reminders inside the dashboard only.

### Example development prompt

Design a follow-up queue where an old closed application never hides an interview due today. Test combined stage and text filters with mixed case and verify that edits preserve the checklist.

## Running the app

The responsive HTML, CSS and JavaScript demo uses localStorage. Try the sample data in an empty workspace. Edit or remove individual entries and export JSON for an offline record. There is no import or cross-device sync.

For the optional Python 3 and SQLite version, clone or download the repository, open its folder in a terminal and run:

```sh
python server.py
```

Visit http://127.0.0.1:8080/ exactly. Stop with Ctrl+C. Run one project at a time. The loopback server stores a single-user JSON snapshot in data.sqlite using parameterized SQL. Use one tab at a time. The latest save wins. Browser storage on the demo is separate from the local server. Keep the database private and use synthetic data for demos. This is not a hosted multi-user service.

## Verification

Run `node --test` with Node.js 22 or newer. The GitHub Actions workflow checks Python and JavaScript syntax, runs logic tests and packages static assets. GitHub Pages serves the root of main. The interface is in app.js and the tested domain logic is in logic.js. Built with AI coding assistance. Example prompts are reproducible design exercises.
