from sqlalchemy import Column, Integer, String, Float, JSON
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
