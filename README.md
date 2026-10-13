# RideIn

[![CI](https://github.com/Johnfavour/Ride-Booking/actions/workflows/ci.yml/badge.svg)](https://github.com/Johnfavour/Ride-Booking/actions/workflows/ci.yml)

A ride-booking platform built as a **frontend showcase**: a public site, a rider app, a driver app and an admin console, all running in the browser with simulated data and no backend.

**Live demo:** https://ride-booking.vercel.app/

It began as a single form that booked a ride and showed the weather. It is now four connected experiences, with real maps, real forecasts, and a test suite around them.

## Screenshots

| Rider dashboard | Booking, with route preview |
| :-: | :-: |
| ![Rider dashboard](docs/screenshots/rider-dashboard.png) | ![Booking flow](docs/screenshots/rider-booking.png) |
| **Live tracking** | **Driver earnings** |
| ![Ride tracking](docs/screenshots/rider-tracking.png) | ![Driver earnings](docs/screenshots/driver-earnings.png) |
| **Admin dashboard** | **Admin reports** |
| ![Admin dashboard](docs/screenshots/admin-dashboard.png) | ![Admin reports](docs/screenshots/admin-reports.png) |

<sub>Regenerate with `npm run screenshots` (needs internet for the map tiles).</sub>

## What is in it

| Area | Pages | Highlights |
| --- | --- | --- |
| **Public** (`/`) | Home, About, Safety, Help | Searchable help centre, responsive navigation, per-page metadata |
| **Rider** (`/customer`) | Dashboard, Book ride, Ride tracking, My rides, Scheduled rides, Saved places, Payments, Notifications, Profile, Settings | 4-step validated booking flow, fare estimates, forecast for the booked time, map with route preview, simulated trip with driver and receipt, optimistic cancel and delete with undo |
| **Driver** (`/driver`) | Dashboard, Incoming ride, Current trip, Trip history, Earnings, Ratings, Profile | Simulated dispatch with expiring requests, driver-controlled trip states, earnings and commission maths, rating breakdown |
| **Admin** (`/admin`) | Dashboard, Users, Drivers, Rides, Payments, Promotions, Reports, Settings | Approvals, refunds, promo codes with validation, KPIs against the previous period, CSV export, an audit log of every action |

## Tech stack

- **Next.js** (App Router) and **TypeScript**
- **Tailwind CSS v4**
- **React Hook Form + Zod** for forms and validation
- **Zustand** for state
- **Leaflet + OpenStreetMap** for maps, **OSRM** for road geometry, **Nominatim** for place search
- **OpenWeatherMap**, called only from a server route so the key stays private
- **Vitest** for unit tests, **Playwright** for end-to-end tests, **GitHub Actions** for CI

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[Pages and feature components] --> Stores[Zustand stores]
    Stores --> API[Mock API layer]
    API --> LS[(localStorage)]
    UI --> Map[Leaflet map, loaded on demand]
  end
  UI -- "/api/weather" --> Route[Next.js route handler]
  Route -- "server-side key" --> OWM[OpenWeatherMap]
  UI --> Nom[Nominatim place search]
  Map --> OSRM[OSRM routing]
  Map --> Tiles[OpenStreetMap tiles]
```

The one rule that shapes the code: **every read and write goes through `src/api/`**. Stores call the API layer, and the API layer talks to `localStorage` with artificial latency. Replacing that folder with real HTTP calls is the whole job of adding a backend.

```
src/
  app/
    (public)/        Home, About, Safety, Help (shared header and footer)
    customer/        rider app routes
    driver/          driver app routes
    admin/           admin console routes
    api/weather/     server route that proxies OpenWeatherMap
  api/               mock data layer (swap for a backend)
  store/             Zustand stores
  features/          one folder per screen group
  components/        shared UI, plus public / customer / driver / admin shells and the map
  lib/               pure logic: fares, stats, reports, routing, simulation (all unit tested)
e2e/                 Playwright specs
```

## Getting started

```bash
npm install
cp .env.example .env.local      # then add your OpenWeatherMap key
npm run dev
```

Open http://localhost:3000. Rider, driver and admin areas are linked from the footer, or go straight to `/customer`, `/driver` and `/admin`.

### Environment variables

| Name | Where | Purpose |
| --- | --- | --- |
| `WEATHER_API_KEY` | server only | OpenWeatherMap key used by `/api/weather`. Never prefixed with `NEXT_PUBLIC_`. |

Without a key the app still works: forecasts show a friendly "not configured" message.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | TypeScript, no emit |
| `npm run lint` | ESLint |
| `npm test` | Unit tests |
| `npm run test:e2e` | End-to-end tests (builds and starts the app itself) |
| `npm run test:e2e:ui` | End-to-end tests in Playwright's interactive UI |
| `npm run screenshots` | Regenerates the README screenshots |

## Testing

- **Unit tests** cover the logic that carries the product: fare and surge pricing, distance and path maths, the ride simulation, driver earnings and commission, admin KPIs, CSV export (including formula-injection protection), promo rules, and every store action. They are plain TypeScript with no browser needed.
- **End-to-end tests** (Playwright) cover the real journeys: booking a ride and cancelling it, a driver completing a trip, admin approvals, refunds and promo codes, a CSV download, every route loading without errors, and the mobile menu.
- **Third-party services are faked in the tests** (place search, weather, routing, map tiles), so the suite never depends on someone else's uptime or rate limits.
- **CI** runs types, lint, unit tests and the build on every push, then the end-to-end tests, and keeps the Playwright report when something fails.

## Accessibility

Built in from the start rather than added at the end: skip links, native `<dialog>` for modals (focus trapping and Esc for free), a proper combobox pattern for place search, tab and switch roles with the right states, focus moved to the heading on each booking step, live regions for status changes, charts with spoken summaries, and reduced-motion support. It has not had a formal audit with assistive technology, so treat that as the next step rather than a claim.

## Decisions and trade-offs

- **No backend, on purpose.** A deliberate scope choice to keep the focus on the frontend. The data layer is isolated so that changing it later is cheap.
- **Persist first, then simulate latency.** The mock API writes immediately and delays afterwards, so reloading right after an action never loses it.
- **Leaflet is loaded on demand.** Pages without a map don't download it, and the schematic route stands in while it loads.
- **Maps degrade gracefully.** If the routing service is slow or down, the route falls back to a straight line instead of failing.
- **Dates and times are local strings** (`YYYY-MM-DD`, `HH:mm`) so a booking means the same wall-clock time to the person who made it.

## Known limitations

- Rides, drivers, payments and the admin console are **simulated**. Nothing is real, and the admin console has **no authentication**. Do not treat it as secured.
- Data lives in the browser's `localStorage`. The three apps do not share a database, so a rider's booking does not appear to the driver or admin.
- The admin **Settings** are stored but do not yet change the fares or commission used elsewhere.
- Place search and routing use free public services (Nominatim, OSRM) that are fine for a demo but not for real traffic.

## Roadmap

- Connect the three apps through a real backend and authentication
- A shared dispatch layer so a rider's booking reaches a driver
- A formal accessibility audit and automated accessibility checks in CI
- Wire the admin settings into fare calculation

## Deployment

Deployed on Vercel. Add `WEATHER_API_KEY` under **Settings → Environment Variables** and redeploy.

