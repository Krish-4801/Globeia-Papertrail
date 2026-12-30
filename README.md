# PaperTrail order tracker

A local order-tracking demo built with React, Express, Node.js, TypeScript, and SQLite. No database server or Docker is required.

## Run locally

Requires Node.js 22.13 or newer. In this folder, run:

```sh
npm install
npm run dev
```

Open the Vite URL in the terminal (usually http://127.0.0.1:5173). Vite forwards API requests to the Express server on port 3000. Stop an existing development server before restarting it.

For a production-style local run, use `npm run build` followed by `npm start`, then open http://127.0.0.1:3000. Run `npm test` for the order rules and API tests.

## Data

The app reads and writes `papertrail.sqlite` in the project root. An existing SQLite database is used as-is, including its history. If the database does not exist, the app creates it and seeds the supplied `data/orders.json`. Back up the SQLite file before deleting it or resetting the demo; deleting it removes local changes and history. SQLite is built into Node and may display an experimental-feature warning on startup.

The application lives in `client/` (React screens), `server/` (API and business rules), and `shared/` (order types).

## Assumptions and demo rules

These are choices for the demo and should be confirmed with the operations lead before they are treated as business policy.

- **Dates and deadlines:** The customer `neededBy` date is used as the available deadline. Service targets were not supplied, so the app does not calculate them. An undelivered order without `neededBy` is marked **Needs review**, not on track.
- **Demo date:** Deadline comparisons use 11 January 2027. Working days are Monday through Friday; public holidays are not excluded. The at-risk window ends two working days after the demo date and includes dates up to that boundary. Update timestamps use the actual time instead of the demo date.
- **Deadline labels:** An undelivered order is **Late** if its deadline is before the demo date, **At risk** if it is due from the demo date through the two-working-day boundary, and **On track** if it is later. Delivered orders have a separate status.
- **Holds:** A hold does not pause the deadline. Hold status and deadline status are separate, so a held order can also be late or at risk. The stage filter shows a held order under **On hold**; resuming returns it to its saved stage. A new hold requires a reason. PT-1009 was supplied without one and is shown as needing review.
- **Workflow:** Orders advance one stage at a time. Delivered means an operator marked the order delivered; no delivery confirmation is checked. Backward transitions, cancellation, rejection, refunds, and rework are not defined in this demo.
- **Imported data and history:** A supplied stage is treated as the initial known state; earlier events are not invented. PT-1007 and PT-1008 have different references and are treated as separate orders. Lookup trims the reference and email, and compares them without regard to case.
- **Demo access:** The operations interface has no staff login, names in history are self-reported, and reference plus email is a lightweight customer lookup rather than strong identity verification. Customer responses omit internal history and hold reasons.

## Priority work list

Choose how many open orders to show and rank them by earliest needed-by date, oldest receipt, longest in the current status, or closest to completion. The default uses the needed-by date; missing dates sort last. Ties use receipt date and reference. Delivered orders are excluded. Held orders are excluded by default but can be included; the list also shows the number of held orders that are late or at risk.

This can pick poorly when an order has no needed-by date but is urgent, or when an order is waiting on someone else. Before building more, ask the operations lead how to identify actionable work and determine service deadlines.
