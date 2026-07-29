from sqlalchemy import Column, Integer, String, Float, JSON, Boolean
from db import Base

class DBRoute(Base):
    __tablename__ = "routes"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    date = Column(String, nullable=False)
    status = Column(String, nullable=False)
    stops = Column(JSON, nullable=False)  # Stores the list of stop details/waypoints
    distance_km = Column(Float, nullable=False)
    duration_minutes = Column(Integer, nullable=False)
    saved_minutes = Column(Integer, nullable=False)

class DBStop(Base):
    __tablename__ = "stops"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    address = Column(String, nullable=False)
    zone = Column(String, nullable=False)
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    visits = Column(Integer, default=0)
    last_used = Column(String, nullable=False)
    is_depot = Column(Boolean, default=False, nullable=False)
    eta = Column(String, nullable=True)

class DBDriver(Base):
    __tablename__ = "drivers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    role = Column(String, nullable=False)
    status = Column(String, nullable=False)
    vehicle = Column(String, nullable=False)
    plate = Column(String, nullable=False)
    routes_count = Column(Integer, default=0)
    joined = Column(String, nullable=False)
