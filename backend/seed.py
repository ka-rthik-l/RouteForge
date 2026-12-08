import os
import json

try:
    from .db import engine, SessionLocal, Base
    from .models_db import DBRoute
except ImportError:
    from db import engine, SessionLocal, Base
    from models_db import DBRoute


def seed_db():
    # Ensure tables exist
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        if db.query(DBRoute).count() == 0:
            current_dir = os.path.dirname(os.path.abspath(__file__))
            stops_json_path = os.path.join(current_dir, "..", "src", "data", "stops.json")
            if not os.path.exists(stops_json_path):
                raise FileNotFoundError(f"Canonical stops file not found at {stops_json_path}")

            with open(stops_json_path, "r", encoding="utf-8") as f:
                all_stops = json.load(f)["library"]

            depot_stop = next(s for s in all_stops if s.get("isDepot", False))

            def get_route_stops(stops_slice):
                final_list = [depot_stop] + [s for s in stops_slice if s["id"] != depot_stop["id"]]
                return [
                    {
                        "id": str(s["id"]),
                        "name": s["name"],
                        "address": s["address"],
                        "lat": s["lat"],
                        "lng": s["lng"],
                        "eta": "—" if s.get("isDepot", False) else None,
                        "isDepot": s.get("isDepot", False),
                    }
                    for s in final_list
                ]

            routes_data = [
                {"name": "Morning delivery run", "date": "2026-06-14", "stops": get_route_stops(all_stops[:11]), "distance_km": 34.2, "duration_minutes": 82, "saved_minutes": 18, "status": "completed"},
                {"name": "North district route", "date": "2026-06-12", "stops": get_route_stops(all_stops[:8]),  "distance_km": 21.4, "duration_minutes": 54, "saved_minutes": 41, "status": "completed"},
                {"name": "East side run",        "date": "2026-06-10", "stops": get_route_stops(all_stops[:12]), "distance_km": 41.8, "duration_minutes": 98, "saved_minutes": 12, "status": "completed"},
                {"name": "Weekend parcels",      "date": "2026-06-08", "stops": get_route_stops(all_stops[:6]),  "distance_km": 18.1, "duration_minutes": 44, "saved_minutes": 33, "status": "completed"},
            ]

            for r in routes_data:
                db_route = DBRoute(
                    name=r["name"],
                    date=r["date"],
                    status=r["status"],
                    stops=r["stops"],
                    distance_km=r["distance_km"],
                    duration_minutes=r["duration_minutes"],
                    saved_minutes=r["saved_minutes"],
                )
                db.add(db_route)
            db.commit()
            print("Successfully seeded routes.")

    finally:
        db.close()


if __name__ == "__main__":
    seed_db()
