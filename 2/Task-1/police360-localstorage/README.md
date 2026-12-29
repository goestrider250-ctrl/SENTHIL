# POLICE360 (React + Vite + LocalStorage)

Standalone frontend-only version of **POLICE360** using React, Vite, Tailwind CSS, Leaflet, Recharts, and browser `localStorage` instead of a backend server or database.

## Features

- **State Command Centre Dashboard**: Live KPI cards, district coverage grid, risk statistics, high-risk locations, daily intelligence summary, rule-based risk classification, live SOS alerts with optional sound & desktop notifications, analytics charts, and interactive Leaflet map.
- **Cybercrime Detection**: Basic URL keyword/HTTPS check and saved reports table with status updates and delete.
- **Women Safety**: Emergency SOS button using browser GPS, nearest police station finder (built-in Tamil Nadu station coordinates), registration CRUD, search, and status management.
- **Smart Traffic Management**: Traffic/accident reporting, severity levels, and status updates.
- **Crime Analysis**: Crime report entry, automatic area risk-level recalculation, risk score indicators, and status management.
- **Officer Management**: Full CRUD, search, district filter, and rank distribution chart.
- **Daily Intelligence Report**: Printable summary of today's reports and high-risk areas.
- **100% LocalStorage Persistence**: Works completely without Flask, Node.js, or MySQL. Changes sync instantly across tabs via the `storage` event. Includes a **Reset Demo Data** button in the sidebar.

## Getting Started

```bash
npm install
npm run dev
```

## Build & Lint

```bash
npm run build
npm run lint
```
