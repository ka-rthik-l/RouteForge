from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os

from typing import List
from sqlalchemy.orm import Session

try:
    from .db import engine, Base, get_db
    from .models_db import DBRoute
    from .models import (
        OptimizeRequest, OptimizeResponse,
        HealthResponse, SavedRoute, AnalyticsSummary,
        RouteCreate, RouteDetail,
    )
    from .osrm import get_matrices
    from .optimizer import solve_tsp, calculate_savings
    from .seed import seed_db
except ImportError:  # pragma: no cover - fallback for direct script execution
    from db import engine, Base, get_db
    from models_db import DBRoute
    from models import (
        OptimizeRequest, OptimizeResponse,
        HealthResponse, SavedRoute, AnalyticsSummary,
        RouteCreate, RouteDetail,
    )
    from osrm import get_matrices
    from optimizer import solve_tsp, calculate_savings
    from seed import seed_db

load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    seed_db()
    yield


app = FastAPI(
    title="RouteForge API",
    description="Delivery route optimizer — OR-Tools + OSRM",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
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
)
def optimize_route(request: OptimizeRequest) -> OptimizeResponse:

    stops = [(s.lat, s.lng) for s in request.stops]
    n = len(stops)

    # Step 1: Get real driving times and distances from OSRM
    try:
        duration_matrix, distance_matrix = get_matrices(stops)
    except ValueError as e:
        raise HTTPException(status_code=503, detail=str(e))

    # Step 2: Solve TSP with OR-Tools (mode-aware, open or closed route)
    optimized_order = solve_tsp(
        duration_matrix,
        depot_index=0,
        optimization_mode=request.optimization_mode,
        return_to_depot=request.return_to_depot,
    )

    if not optimized_order:
        raise HTTPException(
            status_code=500,
            detail="Optimizer failed. Try with fewer stops."
        )

    # Step 3: Calculate per-leg durations, total duration, and real distance
    # optimized_order is [depot, ...nodes..., depot] when return_to_depot=True,
    # or [depot, ...nodes...] when return_to_depot=False.
    leg_indices = range(len(optimized_order) - 1)
    leg_durations_seconds = [
        int(round(duration_matrix[optimized_order[i]][optimized_order[i + 1]]))
        for i in leg_indices
    ]
    optimized_duration_seconds = sum(
        duration_matrix[optimized_order[i]][optimized_order[i + 1]]
        for i in leg_indices
    )
    optimized_distance_meters = sum(
        distance_matrix[optimized_order[i]][optimized_order[i + 1]]
        for i in leg_indices
    )

    total_duration_minutes = int(optimized_duration_seconds / 60)
    total_distance_km = round(optimized_distance_meters / 1000.0, 1)

    # Step 4: Calculate savings vs naive order (same return_to_depot setting)
    original_order = list(range(n))
    saved_minutes = calculate_savings(
        original_order,
        optimized_order,
        duration_matrix,
        return_to_depot=request.return_to_depot,
    )

    # Step 5: Build unique visit order (strip trailing depot duplicate if closed)
    unique_order = optimized_order[:-1] if request.return_to_depot else optimized_order

    return OptimizeResponse(
        ordered_indices=unique_order,
        total_distance_km=total_distance_km,
        total_duration_minutes=total_duration_minutes,
        saved_minutes=saved_minutes,
        leg_durations_seconds=leg_durations_seconds,
    )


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


@app.get("/analytics", response_model=AnalyticsSummary)
def get_analytics(db: Session = Depends(get_db)):
    db_routes = db.query(DBRoute).order_by(DBRoute.id).all()
    
    total_routes = len(db_routes)
    if total_routes == 0:
        return AnalyticsSummary(
            total_routes=0,
            total_time_saved_minutes=0,
            total_km=0.0,
            avg_stops=0.0,
            daily_savings=[],
            daily_km=[]
        )
        
    total_time_saved = sum(r.saved_minutes for r in db_routes)
    total_km = round(sum(r.distance_km for r in db_routes), 1)
    
    total_stops = sum(len(r.stops) if isinstance(r.stops, list) else 0 for r in db_routes)
    avg_stops = round(total_stops / total_routes, 1)
    
    daily_savings = [r.saved_minutes for r in db_routes[-10:]]
    daily_km = [r.distance_km for r in db_routes[-10:]]
    
    return AnalyticsSummary(
        total_routes=total_routes,
        total_time_saved_minutes=total_time_saved,
        total_km=total_km,
        avg_stops=avg_stops,
        daily_savings=daily_savings,
        daily_km=daily_km
    )


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port, reload=True)
