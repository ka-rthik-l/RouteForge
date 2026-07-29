from pydantic import BaseModel, Field, field_validator, model_validator
from typing import List, Annotated, Optional


class Coordinate(BaseModel):
    lat: float = Field(..., ge=-90, le=90)
    lng: float = Field(..., ge=-180, le=180)


class OptimizeRequest(BaseModel):
    # Absolute ceiling kept at 50; effective limit is max_stops (default 25)
    stops: Annotated[List[Coordinate], Field(min_length=2, max_length=50)]
    optimization_mode: str = Field(default="Balanced", pattern="^(Fast|Balanced|Best)$")
    return_to_depot: bool = True
    max_stops: int = Field(default=25, ge=1, le=50)
    depot_address: Optional[str] = None

    @model_validator(mode='after')
    def validate_stop_count(self):
        if len(self.stops) < 2:
            raise ValueError('At least 2 stops required')
        if len(self.stops) > self.max_stops:
            raise ValueError(f'Stop count ({len(self.stops)}) exceeds max_stops={self.max_stops}')
        return self


class Waypoint(BaseModel):
    lat: float
    lng: float


class OptimizeResponse(BaseModel):
    ordered_indices: List[int]
    total_distance_km: float
    total_duration_minutes: int
    saved_minutes: int
    waypoints: List[Waypoint]


class HealthResponse(BaseModel):
    status: str
    version: str = "1.0.0"


class ErrorResponse(BaseModel):
    detail: str
    code: str


class SavedRoute(BaseModel):
    id: str
    name: str
    date: str
    stops: int
    distance_km: float
    duration_minutes: int
    saved_minutes: int
    status: str

    class Config:
        from_attributes = True


class RouteStop(BaseModel):
    id: str
    name: str
    address: str
    lat: float
    lng: float
    eta: str | None = None
    isDepot: bool = False

    class Config:
        from_attributes = True


class RouteCreate(BaseModel):
    name: str
    date: str
    status: str
    stops: List[RouteStop]
    distance_km: float
    duration_minutes: int
    saved_minutes: int


class RouteDetail(BaseModel):
    id: str
    name: str
    date: str
    status: str
    stops: List[RouteStop]
    distance_km: float
    duration_minutes: int
    saved_minutes: int

    class Config:
        from_attributes = True


class ApiStop(BaseModel):
    id: str
    name: str
    address: str
    zone: str
    lat: float
    lng: float
    visits: int
    last_used: str
    eta: str | None = None
    isDepot: bool = False

    class Config:
        from_attributes = True


class StopCreate(BaseModel):
    name: str
    address: str
    zone: str
    lat: float
    lng: float
    visits: int = 0
    last_used: str = "Today"
    eta: str | None = None
    isDepot: bool = False


class StopPatch(BaseModel):
    name: str | None = None
    address: str | None = None
    zone: str | None = None
    lat: float | None = None
    lng: float | None = None
    visits: int | None = None
    last_used: str | None = None
    eta: str | None = None
    isDepot: bool | None = None


class DriverCreate(BaseModel):
    name: str
    role: str
    status: str
    vehicle: str
    plate: str
    routes_count: int = 0
    joined: str


class DriverResponse(BaseModel):
    id: str
    name: str
    role: str
    status: str
    vehicle: str
    plate: str
    routes_count: int
    joined: str

    class Config:
        from_attributes = True


class AnalyticsSummary(BaseModel):
    total_routes: int
    total_time_saved_minutes: int
    total_km_saved: float
    avg_stops: float
    daily_savings: List[int]
    daily_km: List[float]

