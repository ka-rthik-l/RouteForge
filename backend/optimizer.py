from ortools.constraint_solver import routing_enums_pb2
from ortools.constraint_solver import pywrapcp
from typing import List, Optional


# Map user-facing mode names to OR-Tools first-solution strategies and time limits
_MODE_CONFIG = {
    "Fast": {
        "strategy": routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC,
        "use_gls": False,
        "time_limit": 2,
    },
    "Balanced": {
        "strategy": routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC,
        "use_gls": True,
        "time_limit": 5,
    },
    "Best": {
        "strategy": routing_enums_pb2.FirstSolutionStrategy.CHRISTOFIDES,
        "use_gls": True,
        "time_limit": 15,
    },
}


def solve_tsp(
    duration_matrix: List[List[float]],
    depot_index: int = 0,
    time_limit_seconds: int = 5,
    optimization_mode: str = "Balanced",
    return_to_depot: bool = True,
) -> Optional[List[int]]:

    n = len(duration_matrix)

    if n < 2:
        return [depot_index]
    if n == 2:
        # Fast-path: only two nodes, only one possible visit order
        other = 1 if depot_index == 0 else 0
        return [depot_index, other, depot_index] if return_to_depot else [depot_index, other]

    config = _MODE_CONFIG.get(optimization_mode, _MODE_CONFIG["Balanced"])

    # OR-Tools requires integers — scale by 10 to keep 1 decimal precision.
    # For open routes (return_to_depot=False), zero out arcs returning to depot_index
    # so the solver optimizes the open path without penalizing the final return leg.
    int_matrix = [
        [
            0 if (not return_to_depot and j == depot_index) else int(duration_matrix[i][j] * 10)
            for j in range(n)
        ]
        for i in range(n)
    ]

    manager = pywrapcp.RoutingIndexManager(n, 1, depot_index)
    routing = pywrapcp.RoutingModel(manager)

    def duration_callback(from_index, to_index):
        from_node = manager.IndexToNode(from_index)
        to_node = manager.IndexToNode(to_index)
        return int_matrix[from_node][to_node]

    transit_callback_index = routing.RegisterTransitCallback(duration_callback)
    routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)

    search_params = pywrapcp.DefaultRoutingSearchParameters()
    search_params.first_solution_strategy = config["strategy"]

    if config["use_gls"]:
        search_params.local_search_metaheuristic = (
            routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
        )

    search_params.time_limit.seconds = config["time_limit"]

    solution = routing.SolveWithParameters(search_params)

    if not solution:
        fallback = [depot_index] + [i for i in range(n) if i != depot_index]
        if return_to_depot:
            fallback.append(depot_index)
        return fallback

    route = []
    index = routing.Start(0)
    while not routing.IsEnd(index):
        node = manager.IndexToNode(index)
        route.append(node)
        index = solution.Value(routing.NextVar(index))
    if return_to_depot:
        route.append(depot_index)

    return route


def calculate_savings(
    original_order: List[int],
    optimized_order: List[int],
    duration_matrix: List[List[float]],
    return_to_depot: bool = True,
) -> int:

    def total_duration(order: List[int]) -> float:
        total = 0.0
        for i in range(len(order) - 1):
            f, t = order[i], order[i + 1]
            if f < len(duration_matrix) and t < len(duration_matrix[f]):
                total += duration_matrix[f][t]
        return total

    naive_order = original_order + [original_order[0]] if return_to_depot else original_order
    naive = total_duration(naive_order)
    optimized = total_duration(optimized_order)
    saved_seconds = max(0, naive - optimized)
    return int(saved_seconds / 60)
