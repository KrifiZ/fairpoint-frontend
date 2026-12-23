# FairPoint frontend

Settle it, fairly. Record, upload or paste an argument, and FairPoint reads it back as a clean script and tells you who argued more fairly, line by line.

[![CI](https://github.com/KrifiZ/fairpoint-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/KrifiZ/fairpoint-frontend/actions/workflows/ci.yml)
![React 19](https://img.shields.io/badge/React-19-61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6)
![Tailwind 4](https://img.shields.io/badge/Tailwind-4-38BDF8)

API: [fairpoint-backend](https://github.com/KrifiZ/fairpoint-backend)

![Home page](docs/screenshots/home.png)

## Features

### Bring the argument in

Three ways, one form: record it live in the browser, upload a recording or video, or paste a chat export. Both people have to agree before anything is analysed.

| Record | Upload | Paste a chat |
|---|---|---|
| ![Recording](docs/screenshots/new-record.png) | ![Upload](docs/screenshots/new-upload.png) | ![Paste a chat](docs/screenshots/new-paste.png) |
| Sent in 30-second pieces while you talk, so a dropped connection loses nothing | Resumable upload: it carries on from where it stopped | WhatsApp or Messenger export; the two people are found and named |

### Read the verdict

| Processing | Verdict | No score |
|---|---|---|
| ![Processing](docs/screenshots/processing.png) | ![Verdict](docs/screenshots/verdict.png) | ![Safety](docs/screenshots/safety.png) |
| Each step as it happens, with the script filling in line by line and a time estimate | Who argued fairer, by how much, how it was scored and the key moments | Signs of threats or abuse mean no winner, only support resources |

### Keep track

| My arguments | Notifications | Account |
|---|---|---|
| ![My arguments](docs/screenshots/arguments.png) | ![Notifications](docs/screenshots/notifications.png) | ![Account](docs/screenshots/account.png) |
| Every argument with its state; the list refreshes itself while one is processing | A bell with the latest, a page with filters, and email preferences | Profile, plan and usage, password, closing the account |

### The public court

| The docket | A case | Posting your own |
|---|---|---|
| ![Court docket](docs/screenshots/court.png) | ![Court case](docs/screenshots/court-case.png) | ![Post a case](docs/screenshots/court-publish.png) |
| Real arguments, anonymised, sorted by trending, newest or close calls | Read the script, vote, then see what the AI said | Name the case; names, places and workplaces are removed before it goes up |

### Pro

| Pricing | The script on paper | Logging in |
|---|---|---|
| ![Pricing](docs/screenshots/pricing.png) | ![Print page](docs/screenshots/print.png) | ![Login](docs/screenshots/login.png) |
| Free is 3 arguments a month; Pro is €10 for 100. Payment through Stripe | Pro downloads the script as text, or prints it and saves a PDF | Email and password, Google, or a one-time link by email |

## Stack

- React 19, TypeScript, Vite
- Tailwind CSS 4
- TanStack Query for server state, react-router for pages
- react-hook-form with zod for forms
- MSW to mock the whole API in the browser

## Quick start

```sh
npm install
npm run dev   # http://localhost:5173
```

By default the app runs on mocks ([`src/mocks`](src/mocks)), so no backend is needed: sign up or log in with any email and a password of 10 or more characters, and any verification code except `000000` works. Mock data lives in `localStorage`; clear it to start over.

To use the real API, run the [backend](https://github.com/KrifiZ/fairpoint-backend) on http://localhost:5067 and turn the mocks off:

```sh
echo VITE_MSW=false > .env.development.local
npm run dev
```

Vite sends `/api` and `/hubs` to the backend, so cookies and the Google sign-in work on the same origin.

## Scripts

| Command | What |
|---|---|
| `npm run dev` | dev server with hot reload |
| `npm run build` | type check and production build into `dist/` |
| `npm run lint` | ESLint |
| `npm run preview` | serve the production build |

## Project layout

```
src/
  pages/       one component per route
  features/    arguments, auth, billing, court, notifications: hooks, API calls and their components
  shared/      components, hooks, lib, types and the API client used everywhere
  mocks/       MSW handlers that stand in for the API
docs/screenshots/
```

## Deployment

Every push to `main` runs lint and the build, then copies `dist/` to the server, where nginx serves it next to the API. Like the backend, the deploy job runs on GitHub's own runners and reaches the server over Tailscale.

## Contributing

Issues and pull requests are welcome. Commits follow [Conventional Commits](https://www.conventionalcommits.org) (`feat(court): add the vote button`). Workflows on pull requests from forks wait for approval.

## License

No license yet: all rights reserved.
