import numpy as np

def calculate_pass_difficulty(pass_distance, nearest_defender_distance):
    pressure_factor = max(0.0, 1.0 - (nearest_defender_distance / 5.0))
    distance_factor = min(1.0, pass_distance / 40.0)

    difficulty = (0.3 * distance_factor) + (0.7 * pressure_factor)
    return min(1.0, max(0.0, difficulty))

def calculate_decision_quality_score(chosen_option_difficulty, best_available_difficulty):
    if chosen_option_difficulty < best_available_difficulty:
        return 1.0
    penalty = chosen_option_difficulty - best_available_difficulty
    score = max(0.0, 1.0 - penalty)
    return score

def calculate_expected_pass_completion(pass_distance, nearest_defender_distance):
    difficulty = calculate_pass_difficulty(pass_distance, nearest_defender_distance)
    log_odds = 2.5 - (5.0 * difficulty)
    probability = 1.0 / (1.0 + np.exp(-log_odds))
    return float(probability)

def calculate_expected_goals(
    distance_to_goal, 
    angle_to_goal_degrees, 
    defenders_in_lane, 
    gk_distance, 
    body_part="strong_foot", 
    play_type="normal_pass"
):
    # If it's a standard long-range shot with a stationed keeper, it's virtually impossible to score
    if distance_to_goal >= 40.0 and gk_distance < 10.0:
        return 0.0
    
    # Base distance decay (exponential drop-off as distance increases)
    # Beyond 35 meters, xG approaches 0
    distance_factor = max(0.0, 1.0 - (min(distance_to_goal, 50.0) / 30.0) ** 2.2)
    if distance_to_goal >= 35.0:
        distance_factor = max(0.0001, 0.02 * (35.0 / distance_to_goal) ** 3)
    
    # Angle factor: wider / central angles (around 40-50 degrees) are optimal; narrow angles reduce xG
    angle_factor = min(1.0, angle_to_goal_degrees / 45.0)
    
    # Defensive obstruction / goalkeeper pressure penalty
    defender_penalty = defenders_in_lane * 0.15

    # Goalkeeper pressure / open-net factor
    if distance_to_goal <= 25.0:
        # Normal close-range play: keeper rushing out reduces xG (closer to shooter = less time/angle)
        gk_pressure_factor = min(1.0, gk_distance / 15.0)
    else:
        # Long-range / halfway shot: if the goalkeeper is far off their line (e.g. gk_distance is large), 
        # the net is open, increasing the xG relative to a baseline stationed keeper.
        # Here, gk_distance represents how far the keeper is from the goal line.
        net_openness = min(1.0, gk_distance / 30.0)
        gk_pressure_factor = 0.2 + (0.8 * net_openness)
    
    # Body part modifiers
    body_part_multipliers = {
        "strong_foot": 1.0,
        "weak_foot": 0.75,
        "header": 0.85,
        "other": 0.6
    }
    bp_multiplier = body_part_multipliers.get(body_part, 0.8)
    
    # Play type / assist modifiers (e.g., crosses or solo dribbles have different success profiles than normal passes)
    play_type_multipliers = {
        "normal_pass": 1.0,
        "cross": 0.8,
        "dribble": 0.9,
        "rebound": 1.2
    }
    pt_multiplier = play_type_multipliers.get(play_type, 0.9)
    
    # Core mathematical combination
    raw_xg = (0.6 * distance_factor) + (0.25 * angle_factor) + (0.15 * gk_pressure_factor)
    raw_xg -= defender_penalty
    
    final_xg = max(0.0001, min(0.95, raw_xg * bp_multiplier * pt_multiplier))
    return float(final_xg)

def calculate_dribble_space_score(carrier_pos, opponent_positions, pitch_bounds=(105.0, 68.0)):
    """
    Calculates a normalized score (0.0 to 1.0) representing whether a ball carrier 
    should hold/dribble based on their controlled Voronoi cell area relative to max expected area.
    """
    carrier_pos = np.asarray(carrier_pos, dtype=float).reshape(2)
    opponent_positions = np.asarray(opponent_positions, dtype=float)
    opponents = opponent_positions.reshape(-1, 2) if opponent_positions.size > 0 else np.empty((0, 2), dtype=float)

    length, width = pitch_bounds
    if length <= 0.0 or width <= 0.0:
        return 0.0

    # Start with the full pitch rectangle (CCW order) and clip it against the
    # perpendicular bisector half-plane of each opponent: (x - mid) · normal <= 0.
    # This yields the exact Voronoi cell of the carrier intersected with the pitch.
    polygon = np.array([
        [0.0, 0.0],
        [length, 0.0],
        [length, width],
        [0.0, width],
    ], dtype=float)

    for opponent in opponents:
        diff = opponent - carrier_pos
        dist = float(np.linalg.norm(diff))
        if dist == 0.0:
            return 0.0
        normal = diff / dist
        midpoint = 0.5 * (carrier_pos + opponent)
        polygon = _clip_polygon_half_plane(polygon, midpoint, normal)
        if len(polygon) < 3:
            break

    cell_area = _polygon_area(polygon) if len(polygon) >= 3 else 0.0

    # Normalize score: Assume a great open dribbling space cell is ~150 sq meters max
    max_expected_area = 150.0
    score = min(1.0, max(0.0, cell_area / max_expected_area))
    return float(score)

def _clip_polygon_half_plane(polygon, point, normal, eps=1e-12):
    """Clips a convex 2D polygon to the half-plane (x - point) · normal <= 0."""
    if len(polygon) == 0:
        return polygon

    clipped = []
    n = len(polygon)
    for i in range(n):
        a = polygon[i]
        b = polygon[(i + 1) % n]
        da = float(np.dot(a - point, normal))
        db = float(np.dot(b - point, normal))
        a_inside = da <= eps
        b_inside = db <= eps

        if a_inside and b_inside:
            clipped.append(b)
        elif a_inside and not b_inside:
            t = min(1.0, max(0.0, da / (da - db)))
            clipped.append(a + t * (b - a))
        elif not a_inside and b_inside:
            t = min(1.0, max(0.0, da / (da - db)))
            clipped.append(a + t * (b - a))
            clipped.append(b)

    return np.array(clipped, dtype=float) if clipped else np.empty((0, 2), dtype=float)

def _polygon_area(polygon):
    """Calculates the area of a 2D polygon using the Shoelace formula."""
    x = polygon[:, 0]
    y = polygon[:, 1]
    return 0.5 * np.abs(np.dot(x, np.roll(y, 1)) - np.dot(y, np.roll(x, 1)))