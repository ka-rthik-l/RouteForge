from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os

from typing import List
from sqlalchemy.orm import Session

try:
    from .db import engine, Base, get_db
    from .models_db import DBRoute, DBStop, DBDriver
    from .models import (
        OptimizeRequest, OptimizeResponse,
        HealthResponse, ErrorResponse, Waypoint,
        SavedRoute, ApiStop, AnalyticsSummary,
        RouteCreate, RouteDetail, StopCreate, StopPatch,
        DriverCreate, DriverResponse
    )
    from .osrm import get_duration_matrix, estimate_distance_km
    from .optimizer import solve_tsp, calculate_savings
except ImportError:  # pragma: no cover - fallback for direct script execution
    from db import engine, Base, get_db
    from models_db import DBRoute, DBStop, DBDriver
    from models import (
        OptimizeRequest, OptimizeResponse,
        HealthResponse, ErrorResponse, Waypoint,
        SavedRoute, ApiStop, AnalyticsSummary,
        RouteCreate, RouteDetail, StopCreate, StopPatch,
        DriverCreate, DriverResponse
    )
    from osrm import get_duration_matrix, estimate_distance_km
    from optimizer import solve_tsp, calculate_savings

load_dotenv()

app = FastAPI(
    title="RouteForge API",
    description="Delivery route optimizer — OR-Tools + OSRM",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

allowed_origins = [
    "http://localhost:5173",
    "http://localhost:3000",
    os.getenv("FRONTEND_URL", "http://localhost:5173"),
    os.getenv("FRONTEND_PROD_URL", "https://routeforge.vercel.app"),
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def read_root():
    return {"message": "RouteForge API is running"}


@app.get("/health", response_model=HealthResponse)
def health_check():
    return HealthResponse(status="ok")


@app.post(
    "/optimize",
    response_model=OptimizeResponse,
    responses={
        400: {"model": ErrorResponse},
        503: {"model": ErrorResponse},
    }
)
def optimize_route(request: OptimizeRequest) -> OptimizeResponse:

    stops = [(s.lat, s.lng) for s in request.stops]
    n = len(stops)

    # Step 1: Get real driving times from OSRM
    try:
        duration_matrix = get_duration_matrix(stops)
    except ValueError as e:
        raise HTTPException(status_code=503, detail=str(e))

    # Step 2: Solve TSP with OR-Tools (mode-aware)
    optimized_order = solve_tsp(
        duration_matrix,
        depot_index=0,
        optimization_mode=request.optimization_mode,
    )

    if not optimized_order:
        raise HTTPException(
            status_code=500,
            detail="Optimizer failed. Try with fewer stops."
        )

    # Step 3: Calculate total duration
    # optimized_order is [depot, ...nodes..., depot]
    # If return_to_depot=False, exclude the final return leg from the duration sum
    if request.return_to_depot:
        duration_legs = range(len(optimized_order) - 1)      # includes depot return
    else:
        duration_legs = range(len(optimized_order) - 2)      # excludes last leg

    optimized_duration_seconds = sum(
        duration_matrix[optimized_order[i]][optimized_order[i + 1]]
        for i in duration_legs
    )

    total_duration_minutes = int(optimized_duration_seconds / 60)
    total_distance_km = estimate_distance_km(optimized_duration_seconds)

    # Step 4: Calculate savings vs naive order
    original_order = list(range(n))
    saved_minutes = calculate_savings(
        original_order, optimized_order, duration_matrix
    )

    # Step 5: Build unique visit order (strip trailing depot duplicate)
    unique_order = optimized_order[:-1]
    waypoints = [
        Waypoint(lat=stops[i][0], lng=stops[i][1])
        for i in unique_order
    ]

    return OptimizeResponse(
        ordered_indices=unique_order,
        total_distance_km=total_distance_km,
        total_duration_minutes=total_duration_minutes,
        saved_minutes=saved_minutes,
        waypoints=waypoints
    )



Base.metadata.create_all(bind=engine)


@app.get("/routes", response_model=List[SavedRoute])
def get_routes(db: Session = Depends(get_db)):
    db_routes = db.query(DBRoute).order_by(DBRoute.id).all()
    routes = []
    for r in db_routes:
        routes.append(SavedRoute(
            id=str(r.id),
            name=r.name,
            date=r.date,
            stops=len(r.stops) if isinstance(r.stops, list) else 0,
            distance_km=r.distance_km,
            duration_minutes=r.duration_minutes,
            saved_minutes=r.saved_minutes,
            status=r.status
        ))
    return routes


@app.get("/routes/{route_id}", response_model=RouteDetail)
def get_route_by_id(route_id: int, db: Session = Depends(get_db)):
    db_route = db.query(DBRoute).filter(DBRoute.id == route_id).first()
    if not db_route:
        raise HTTPException(status_code=404, detail="Route not found")
    return RouteDetail(
        id=str(db_route.id),
        name=db_route.name,
        date=db_route.date,
        status=db_route.status,
        stops=db_route.stops if isinstance(db_route.stops, list) else [],
        distance_km=db_route.distance_km,
        duration_minutes=db_route.duration_minutes,
        saved_minutes=db_route.saved_minutes
    )


@app.post("/routes", response_model=RouteDetail)
def create_route(route: RouteCreate, db: Session = Depends(get_db)):
    # stops will be validated as RouteStop model list by Pydantic and serialized to JSON
    stops_serialized = [s.dict() for s in route.stops]
    db_route = DBRoute(
        name=route.name,
        date=route.date,
        status=route.status,
        stops=stops_serialized,
        distance_km=route.distance_km,
        duration_minutes=route.duration_minutes,
        saved_minutes=route.saved_minutes
    )
    db.add(db_route)
    db.commit()
    db.refresh(db_route)
    return RouteDetail(
        id=str(db_route.id),
        name=db_route.name,
        date=db_route.date,
        status=db_route.status,
        stops=db_route.stops if isinstance(db_route.stops, list) else [],
        distance_km=db_route.distance_km,
        duration_minutes=db_route.duration_minutes,
        saved_minutes=db_route.saved_minutes
    )


@app.get("/stops", response_model=List[ApiStop])
def get_stops(db: Session = Depends(get_db)):
    db_stops = db.query(DBStop).order_by(DBStop.id).all()
    return [
        ApiStop(
            id=str(s.id),
            name=s.name,
            address=s.address,
            zone=s.zone,
            lat=s.lat,
            lng=s.lng,
            visits=s.visits,
            last_used=s.last_used,
            isDepot=s.is_depot,
            eta=s.eta
        )
        for s in db_stops
    ]


@app.post("/stops", response_model=ApiStop)
def create_stop(stop: StopCreate, db: Session = Depends(get_db)):
    db_stop = DBStop(
        name=stop.name,
        address=stop.address,
        zone=stop.zone,
        lat=stop.lat,
        lng=stop.lng,
        visits=stop.visits,
        last_used=stop.last_used,
        is_depot=stop.isDepot,
        eta=stop.eta
    )
    db.add(db_stop)
    db.commit()
    db.refresh(db_stop)
    return ApiStop(
        id=str(db_stop.id),
        name=db_stop.name,
        address=db_stop.address,
        zone=db_stop.zone,
        lat=db_stop.lat,
        lng=db_stop.lng,
        visits=db_stop.visits,
        last_used=db_stop.last_used,
        isDepot=db_stop.is_depot,
        eta=db_stop.eta
    )


@app.patch("/stops/{stop_id}", response_model=ApiStop)
def patch_stop(stop_id: int, stop: StopPatch, db: Session = Depends(get_db)):
    db_stop = db.query(DBStop).filter(DBStop.id == stop_id).first()
    if not db_stop:
        raise HTTPException(status_code=404, detail="Stop not found")
    
    stop_data = stop.dict(exclude_unset=True)
    if "isDepot" in stop_data:
        db_stop.is_depot = stop_data.pop("isDepot")
    for key, value in stop_data.items():
        setattr(db_stop, key, value)
        
    db.commit()
    db.refresh(db_stop)
    return ApiStop(
        id=str(db_stop.id),
        name=db_stop.name,
        address=db_stop.address,
        zone=db_stop.zone,
        lat=db_stop.lat,
        lng=db_stop.lng,
        visits=db_stop.visits,
        last_used=db_stop.last_used,
        isDepot=db_stop.is_depot,
        eta=db_stop.eta
    )


@app.delete("/stops/{stop_id}")
def delete_stop(stop_id: int, db: Session = Depends(get_db)):
    db_stop = db.query(DBStop).filter(DBStop.id == stop_id).first()
    if not db_stop:
        raise HTTPException(status_code=404, detail="Stop not found")
    db.delete(db_stop)
    db.commit()
    return {"message": f"Stop {stop_id} deleted successfully"}


@app.get("/drivers", response_model=List[DriverResponse])
def get_drivers(db: Session = Depends(get_db)):
    db_drivers = db.query(DBDriver).order_by(DBDriver.id).all()
    return [
        DriverResponse(
            id=str(d.id),
            name=d.name,
            role=d.role,
            status=d.status,
            vehicle=d.vehicle,
            plate=d.plate,
            routes_count=d.routes_count,
            joined=d.joined
        )
        for d in db_drivers
    ]


@app.post("/drivers", response_model=DriverResponse)
def create_driver(driver: DriverCreate, db: Session = Depends(get_db)):
    db_driver = DBDriver(
        name=driver.name,
        role=driver.role,
        status=driver.status,
        vehicle=driver.vehicle,
        plate=driver.plate,
        routes_count=driver.routes_count,
        joined=driver.joined
    )
    db.add(db_driver)
    db.commit()
    db.refresh(db_driver)
    return DriverResponse(
        id=str(db_driver.id),
        name=db_driver.name,
        role=db_driver.role,
        status=db_driver.status,
        vehicle=db_driver.vehicle,
        plate=db_driver.plate,
        routes_count=db_driver.routes_count,
        joined=db_driver.joined
    )


@app.get("/analytics", response_model=AnalyticsSummary)
def get_analytics(db: Session = Depends(get_db)):
    db_routes = db.query(DBRoute).order_by(DBRoute.id).all()
    
    total_routes = len(db_routes)
    if total_routes == 0:
        return AnalyticsSummary(
            total_routes=0,
            total_time_saved_minutes=0,
            total_km_saved=0.0,
            avg_stops=0.0,
            daily_savings=[],
            daily_km=[]
        )
        
    total_time_saved = sum(r.saved_minutes for r in db_routes)
    total_km_saved = round(sum(r.distance_km for r in db_routes), 1)
    
    total_stops = sum(len(r.stops) if isinstance(r.stops, list) else 0 for r in db_routes)
    avg_stops = round(total_stops / total_routes, 1)
    
    daily_savings = [r.saved_minutes for r in db_routes[-10:]]
    daily_km = [r.distance_km for r in db_routes[-10:]]
    
    return AnalyticsSummary(
        total_routes=total_routes,
        total_time_saved_minutes=total_time_saved,
        total_km_saved=total_km_saved,
        avg_stops=avg_stops,
        daily_savings=daily_savings,
        daily_km=daily_km
    )


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port, reload=True)
