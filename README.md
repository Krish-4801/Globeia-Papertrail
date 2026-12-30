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

## Demo rules

Service targets were not supplied. The dashboard uses the earlier of the customer `neededBy` date and a manually entered service target date. Undelivered orders without either are marked as needing review. Service targets are not calculated automatically. Deadline comparisons use 11 January 2027 and ignore public holidays. Holds do not pause deadlines. Hold counts overlap deadline counts; stage filtering shows held orders under On hold. History uses actual timestamps and imported stages are initial states; earlier history is unknown. Delivered means an operator marked the order delivered. PT-1009 has a missing hold reason and is flagged for review.

The demo operations interface has no authentication. Names in history are self-reported and customer reference plus email is not strong verification. This setup is for local demonstration.

## Priority work list

The list starts with work explicitly marked actionable. An override reason moves eligible work ahead of the selected ranking. The default ranking uses the earlier of the customer date and manually entered service target; missing deadlines are shown for review. Other rankings use receipt date, time in status, or stage. Delivered and waiting orders are excluded. Unconfirmed work and actionable holds can be included explicitly.

In an order’s Priority planning section, staff can record a service target, actionability, estimate, owner, required skill, override reason, and whether a hold follow-up counts toward the order limit. A status change resets actionability to unconfirmed. The priority list shows the customer needed-by date and deadline status; open the order to see its service target and other planning details. A held follow-up marked as not counting does not use an order slot.

This can rank badly if entered dates are wrong, or an escalation overrides a more urgent order. Before expanding, ask the lead how to verify actionability, estimate task duration, and resolve competing commitments.
