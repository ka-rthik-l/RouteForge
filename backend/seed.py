import os
import json

try:
    from .db import engine, SessionLocal, Base
    from .models_db import DBRoute, DBStop, DBDriver
except ImportError:
    from db import engine, SessionLocal, Base
    from models_db import DBRoute, DBStop, DBDriver

def seed_db():
    # Ensure tables exist
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        # 1. Seed Stops if empty
        if db.query(DBStop).count() == 0:
            current_dir = os.path.dirname(os.path.abspath(__file__))
            stops_json_path = os.path.join(current_dir, "..", "src", "data", "stops.json")
            if not os.path.exists(stops_json_path):
                raise FileNotFoundError(f"Canonical stops file not found at {stops_json_path}")
            
            with open(stops_json_path, "r", encoding="utf-8") as f:
                stops_data = json.load(f)["library"]

            for s in stops_data:
                db_stop = DBStop(
                    id=int(s["id"]),
                    name=s["name"],
                    address=s["address"],
                    zone=s["zone"],
                    lat=s["lat"],
                    lng=s["lng"],
                    visits=s["visits"],
                    last_used=s["last_used"],
                    is_depot=s.get("isDepot", False),
                    eta=s.get("eta", None)
                )
                db.add(db_stop)
            db.commit()
            print("Successfully seeded stops.")

        # Re-fetch stops to use for route association
        all_stops = db.query(DBStop).order_by(DBStop.id).all()
        
        # 2. Seed Routes if empty
        if db.query(DBRoute).count() == 0:
            depot_stop = next(s for s in all_stops if s.is_depot)
            # We map stops to the exact shape expected: { id, name, address, lat, lng, eta, isDepot }
            # and ensure every route's stop list includes the depot stop as the first stop.
            def get_route_stops(stops_slice):
                route_stops = []
                # Ensure depot_stop is at the beginning of the list
                final_list = [depot_stop] + [s for s in stops_slice if s.id != depot_stop.id]
                for s in final_list:
                    route_stops.append({
                        "id": str(s.id),
                        "name": s.name,
                        "address": s.address,
                        "lat": s.lat,
                        "lng": s.lng,
                        "eta": "—" if s.is_depot else None,
                        "isDepot": s.is_depot
                    })
                return route_stops

            routes_data = [
                {"name": "Morning delivery run", "date": "2026-06-14", "stops": get_route_stops(all_stops[:11]), "distance_km": 34.2, "duration_minutes": 82, "saved_minutes": 18, "status": "completed"},
                {"name": "North district route", "date": "2026-06-12", "stops": get_route_stops(all_stops[:8]), "distance_km": 21.4, "duration_minutes": 54, "saved_minutes": 41, "status": "completed"},
                {"name": "East side run", "date": "2026-06-10", "stops": get_route_stops(all_stops[:12]), "distance_km": 41.8, "duration_minutes": 98, "saved_minutes": 12, "status": "completed"},
                {"name": "Weekend parcels", "date": "2026-06-08", "stops": get_route_stops(all_stops[:6]), "distance_km": 18.1, "duration_minutes": 44, "saved_minutes": 33, "status": "completed"},
                {"name": "Draft route A", "date": "2026-06-05", "stops": get_route_stops(all_stops[:9]), "distance_km": 0.0, "duration_minutes": 0, "saved_minutes": 0, "status": "draft"},
                {"name": "Draft route B", "date": "2026-06-01", "stops": get_route_stops(all_stops[:4]), "distance_km": 0.0, "duration_minutes": 0, "saved_minutes": 0, "status": "draft"}
            ]

            for r in routes_data:
                db_route = DBRoute(
                    name=r["name"],
                    date=r["date"],
                    status=r["status"],
                    stops=r["stops"],
                    distance_km=r["distance_km"],
                    duration_minutes=r["duration_minutes"],
                    saved_minutes=r["saved_minutes"]
                )
                db.add(db_route)
            db.commit()
            print("Successfully seeded routes.")

        # 3. Seed Drivers if empty
        if db.query(DBDriver).count() == 0:
            drivers_data = [
                {"name": "James Okafor",  "role": "Driver",        "status": "On route",  "vehicle": "Van",         "plate": "KL 07 R 1247", "routes_count": 127, "joined": "Mar 2025"},
                {"name": "Priya Mehta",   "role": "Driver",        "status": "Active",    "vehicle": "Transit",     "plate": "KL 07 S 4892", "routes_count": 89,  "joined": "Jun 2025"},
                {"name": "Dan Sullivan",  "role": "Senior Driver", "status": "Off duty",  "vehicle": "Sprinter",    "plate": "KL 07 M 7631", "routes_count": 214, "joined": "Jan 2024"},
                {"name": "Sara Nair",     "role": "Driver",        "status": "Active",    "vehicle": "Courier bike", "plate": "N/A",          "routes_count": 56,  "joined": "Sep 2025"}
            ]

            for d in drivers_data:
                db_driver = DBDriver(
                    name=d["name"],
                    role=d["role"],
                    status=d["status"],
                    vehicle=d["vehicle"],
                    plate=d["plate"],
                    routes_count=d["routes_count"],
                    joined=d["joined"]
                )
                db.add(db_driver)
            db.commit()
            print("Successfully seeded drivers.")

    finally:
        db.close()

if __name__ == "__main__":
    seed_db()
