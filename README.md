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

- Add classes during registration or edit them from Classes.
- Add, edit, complete, and delete tasks in Planner. Events can be added, edited, and deleted there too.
- Customize the dashboard name, accent, visible sections, and section order. Appearance is saved on the current device.
- The new workspace is saved per account. The original study tools retain their existing browser-local storage and are not synced to accounts.
- Guest workspace data is copied into a new account during registration. Signing into an existing account opens its saved workspace.

The server saves each workspace as a single document. Simultaneous edits from different devices can overwrite one another. This version has no password recovery or school-system integrations.
