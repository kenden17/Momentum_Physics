# Momentum Student Hub

Momentum brings classes, assignments, school dates, notes, and the existing study tools into a responsive workspace. Guests can use the workspace on one device. Creating an account saves the workspace to the server and makes it available across devices.

## Run locally

Install Node.js 24, then run

```sh
npm ci
npm start
```

Open `http://localhost:3000`. The local server uses `momentum.sqlite` for account data. Set `PORT` to use another port. Run `npm test` for the backend integration test.

## Deploy on Render

1. Push this repository to a Git provider connected to Render.
2. Create a Blueprint from the repository using `render.yaml`.
3. Review the proposed web service and Postgres plans before applying the Blueprint.

The Blueprint connects `DATABASE_URL` to Render Postgres and uses `npm ci` and `npm start`. The included free plans are intended for evaluation. Render documents limitations and expiration for free databases. Choose an appropriate paid database and service plan for a lasting deployment. See [Render Blueprints](https://render.com/docs/infrastructure-as-code) and [free instance limitations](https://render.com/docs/free).

Alternatively, create a Node web service manually with build command `npm ci`, start command `npm start`, and environment variables `NODE_ENV=production` and `DATABASE_URL` from a Render Postgres database. The server listens on Render's `PORT` and creates its tables on startup. Use the production environment setting for HTTPS cookies.

## Workspace behavior

### Class learning

Open Learn from the navigation or dashboard. Saved classes have learning paths
built from their available practice topics. Lessons use active recall, reveal
the explanation, and let you mark each prompt understood or for review.
Progress and the last lesson are saved with the workspace. You can revisit
missed prompts or reset a course path from its course page.

Courses without a practice bank use their available review prompts. Custom
classes without course material receive a guided reflection review.

### Calendar

The Calendar tab includes month, week, and day views for events and task deadlines.
Import an `.ics` file from any calendar application, or connect a Google Calendar or
Outlook iCal address for read-only updates. Subscriptions refresh every 15 minutes
while Momentum is open and visible. The refresh button also checks immediately.
Changes made in Momentum do not sync back to external calendars.

Recurring events are expanded from one year before the import date through two
years ahead. Imports support up to 5,000 total workspace events and 10 connected
calendars. Reimporting a file with the same name replaces that file's events.
Subscription addresses can contain private calendar information and are saved
with the workspace. Google provides instructions for
[finding an iCal address](https://support.google.com/calendar/answer/37648).

### Flashcards

Create named sets linked to a class or kept in General. Add cards individually
or paste one `term :: definition` pair per line. Each set supports up to 500 cards.
Learn mode offers written recall and animated card flipping. Missed cards return
to the session queue, and review dates are scheduled from your results.
Tests can use mixed, multiple-choice, or written questions. Written answers
can be marked manually after checking, and the last 20 test scores are saved.
Sets and progress are stored with the account workspace or locally for guests.
They share the workspace's 4 MB request limit.

### Other workspace features

Notes supports multiple titled notebooks with separate numbered pages, page
turns, and automatic saving. Existing notes migrate into the first notebook.
Notebook data is included in the workspace's 4 MB request limit.

- Add classes during registration or edit them from Classes.
- Add, edit, complete, and delete tasks in Calendar. Events can be added, edited, and deleted there too.
- Customize the dashboard name, accent, visible sections, and section order. Appearance is saved on the current device.
- The new workspace is saved per account. The original study tools retain their existing browser-local storage and are not synced to accounts.
- Guest workspace data is copied into a new account during registration. Signing into an existing account opens its saved workspace.

The server saves each workspace as a single document. Simultaneous edits from different devices can overwrite one another. This version has no password recovery or school-system integrations.
