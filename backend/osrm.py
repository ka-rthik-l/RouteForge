import httpx
import os
from typing import List, Tuple
from dotenv import load_dotenv

load_dotenv()

OSRM_BASE_URL = os.getenv("OSRM_BASE_URL", "http://router.project-osrm.org")


def build_coordinate_string(stops: List[Tuple[float, float]]) -> str:
    # OSRM expects lng,lat order — NOT lat,lng
    return ";".join(f"{lng},{lat}" for lat, lng in stops)


def get_matrices(stops: List[Tuple[float, float]]) -> Tuple[List[List[float]], List[List[float]]]:
    coord_string = build_coordinate_string(stops)
    url = f"{OSRM_BASE_URL}/table/v1/driving/{coord_string}"
    params = {"annotations": "duration,distance"}

    try:
        with httpx.Client(timeout=10.0) as client:
            response = client.get(url, params=params)
            response.raise_for_status()
    except httpx.TimeoutException:
        raise ValueError("OSRM API timed out — try again or reduce stop count")
    except httpx.HTTPStatusError as e:
        raise ValueError(f"OSRM API error: {e.response.status_code}")

    data = response.json()

    if data.get("code") != "Ok":
        raise ValueError(f"OSRM error: {data.get('message', 'Unknown')}")

    durations = data.get("durations")
    distances = data.get("distances")
    if not durations or not distances:
        raise ValueError("OSRM returned empty duration or distance matrix")

    n = len(stops)
    cleaned_durations = []
    cleaned_distances = []
    for i in range(n):
        dur_row = []
        dist_row = []
        for j in range(n):
            dur_val = durations[i][j]
            dist_val = distances[i][j]
            dur_row.append(dur_val if dur_val is not None else 999999)
            dist_row.append(dist_val if dist_val is not None else 999999)
        cleaned_durations.append(dur_row)
        cleaned_distances.append(dist_row)

    return cleaned_durations, cleaned_distances
