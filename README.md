# RouteForge

A single-vehicle delivery route optimization platform built with **FastAPI**, **Google OR-Tools**, **OSRM**, **React 19**, **TanStack Start / Router**, **Tailwind CSS v4**, and **Leaflet**.

---

## Features

- **Route Optimization (`POST /optimize`)**: Computes real-world driving duration and distance matrices via OSRM (`/table/v1/driving`) and solves the Travelling Salesman Problem (TSP) using Google OR-Tools (`pywrapcp`).
- **Solver Modes & Open/Closed Routes**: Supports `Fast`, `Balanced` (Guided Local Search), and `Best` (Christofides + Guided Local Search) modes, as well as closed loops (`return_to_depot=true`) and open routes (`return_to_depot=false`).
- **Interactive Map (`/dashboard`)**: OpenStreetMap tiles via Leaflet, draggable stop markers, OSRM road geometry polylines, Nominatim address search, drag-and-drop stop reordering (`@dnd-kit`), CSV import, and JSON export.
- **Saved Routes (`/routes`)**: Searchable, filterable route history persisted in SQLite (`routeforge.db`) with one-click loading back into the planner.
- **Analytics (`/analytics`)**: Aggregates total routes optimized, total time saved, total driving distance, average stops per route, and recent route charts (`recharts`).
- **Settings (`/settings`)**: Configure optimization mode, return-to-depot behavior, max stops (`1–50`), and test backend health (`/health`).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, TanStack Start / Router, TanStack Query, Tailwind CSS v4, Leaflet, Recharts, `@dnd-kit`, Lucide |
| **Backend** | FastAPI, Pydantic v2, SQLAlchemy 2.0, Uvicorn, HTTPX |
| **Optimization & Routing** | Google OR-Tools, OSRM (`router.project-osrm.org`), Nominatim |
| **Database** | SQLite (`backend/routeforge.db`, configurable via `DATABASE_URL`) |

---

## Getting Started

### Prerequisites
- **Node.js** (v20+) and **npm**
- **Python** (3.11+)

### 1. Backend Setup

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

Start the FastAPI server (from the project root):

```powershell
backend\venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000 --app-dir backend --reload
```

On startup, FastAPI automatically creates the SQLite tables and seeds sample routes from `src/data/stops.json` if the database is empty.

- API Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health`

### 2. Frontend Setup

In a second terminal at the project root:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Scripts

- `npm run dev` — Start Vite development server
- `npm run build` — Build client and SSR production bundles
- `npm run lint` — Run ESLint
- `npm run format` — Format source files with Prettier

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Health check |
| `POST` | `/optimize` | Solve TSP for a list of `{ lat, lng }` stops |
| `GET` | `/routes` | List saved routes |
| `GET` | `/routes/{route_id}` | Get full route details and stops |
| `POST` | `/routes` | Save a route to history |
| `GET` | `/analytics` | Get aggregated route analytics |
