// Exact JavaScript port of PitchVision's Python analytics engine (src/analytics.py)

export const PITCH_LENGTH = 105.0;
export const PITCH_WIDTH = 68.0;
export const GOAL_WIDTH = 7.32;
export const MAX_EXPECTED_VORONOI_AREA = 150.0;

export function calculatePassDifficulty(passDistance, nearestDefenderDistance) {
  const pressureFactor = Math.max(0.0, 1.0 - nearestDefenderDistance / 5.0);
  const distanceFactor = Math.min(1.0, passDistance / 40.0);
  const difficulty = 0.3 * distanceFactor + 0.7 * pressureFactor;
  return Math.min(1.0, Math.max(0.0, difficulty));
}

export function calculateDecisionQualityScore(chosenOptionDifficulty, bestAvailableDifficulty) {
  if (chosenOptionDifficulty < bestAvailableDifficulty) {
    return 1.0;
  }
  const penalty = chosenOptionDifficulty - bestAvailableDifficulty;
  return Math.max(0.0, 1.0 - penalty);
}

export function calculateExpectedPassCompletion(passDistance, nearestDefenderDistance) {
  const difficulty = calculatePassDifficulty(passDistance, nearestDefenderDistance);
  const logOdds = 2.5 - 5.0 * difficulty;
  return 1.0 / (1.0 + Math.exp(-logOdds));
}

export function calculateExpectedGoals({
  distanceToGoal,
  angleToGoalDegrees,
  defendersInLane,
  gkDistance,
  bodyPart = 'strong_foot',
  playType = 'normal_pass',
}) {
  if (distanceToGoal >= 40.0 && gkDistance < 10.0) {
    return 0.0;
  }

  let distanceFactor = Math.max(0.0, 1.0 - (Math.min(distanceToGoal, 50.0) / 30.0) ** 2.2);
  if (distanceToGoal >= 35.0) {
    distanceFactor = Math.max(0.0001, 0.02 * (35.0 / distanceToGoal) ** 3);
  }

  const angleFactor = Math.min(1.0, angleToGoalDegrees / 45.0);
  const defenderPenalty = defendersInLane * 0.15;

  let gkPressureFactor;
  if (distanceToGoal <= 25.0) {
    gkPressureFactor = Math.min(1.0, gkDistance / 15.0);
  } else {
    const netOpenness = Math.min(1.0, gkDistance / 30.0);
    gkPressureFactor = 0.2 + 0.8 * netOpenness;
  }

  const bodyPartMultipliers = {
    strong_foot: 1.0,
    weak_foot: 0.75,
    header: 0.85,
    other: 0.6,
  };
  const bpMultiplier = bodyPartMultipliers[bodyPart] ?? 0.8;

  const playTypeMultipliers = {
    normal_pass: 1.0,
    cross: 0.8,
    dribble: 0.9,
    rebound: 1.2,
  };
  const ptMultiplier = playTypeMultipliers[playType] ?? 0.9;

  let rawXg = 0.6 * distanceFactor + 0.25 * angleFactor + 0.15 * gkPressureFactor;
  rawXg -= defenderPenalty;

  return Math.max(0.0001, Math.min(0.95, rawXg * bpMultiplier * ptMultiplier));
}

export function polygonArea(polygon) {
  if (!polygon || polygon.length < 3) return 0.0;
  let sum = 0.0;
  const n = polygon.length;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = polygon[i];
    const [x2, y2] = polygon[(i + 1) % n];
    sum += x1 * y2 - x2 * y1;
  }
  return 0.5 * Math.abs(sum);
}

function clipPolygonHalfPlane(polygon, point, normal, eps = 1e-12) {
  if (polygon.length === 0) return polygon;

  const [px, py] = point;
  const [nx, ny] = normal;
  const clipped = [];
  const n = polygon.length;

  for (let i = 0; i < n; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % n];
    const da = (a[0] - px) * nx + (a[1] - py) * ny;
    const db = (b[0] - px) * nx + (b[1] - py) * ny;
    const aInside = da <= eps;
    const bInside = db <= eps;

    if (aInside && bInside) {
      clipped.push(b);
    } else if (aInside && !bInside) {
      const t = Math.min(1.0, Math.max(0.0, da / (da - db)));
      clipped.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    } else if (!aInside && bInside) {
      const t = Math.min(1.0, Math.max(0.0, da / (da - db)));
      clipped.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      clipped.push(b);
    }
  }

  return clipped;
}

export function calculateDribbleSpace(
  carrierPos,
  opponentPositions,
  pitchBounds = [PITCH_LENGTH, PITCH_WIDTH]
) {
  const [length, width] = pitchBounds;
  if (length <= 0 || width <= 0) {
    return { score: 0.0, area: 0.0, polygon: [] };
  }

  const [cx, cy] = carrierPos;
  let polygon = [
    [0.0, 0.0],
    [length, 0.0],
    [length, width],
    [0.0, width],
  ];

  for (const opp of opponentPositions) {
    const dx = opp[0] - cx;
    const dy = opp[1] - cy;
    const dist = Math.hypot(dx, dy);
    if (dist === 0.0) {
      return { score: 0.0, area: 0.0, polygon: [] };
    }
    const normal = [dx / dist, dy / dist];
    const midpoint = [(cx + opp[0]) / 2.0, (cy + opp[1]) / 2.0];
    polygon = clipPolygonHalfPlane(polygon, midpoint, normal);
    if (polygon.length < 3) {
      polygon = [];
      break;
    }
  }

  const area = polygon.length >= 3 ? polygonArea(polygon) : 0.0;
  const score = Math.min(1.0, Math.max(0.0, area / MAX_EXPECTED_VORONOI_AREA));
  return { score, area, polygon };
}

export function distance(a, b) {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

export function pointToSegmentDistance(p, a, b) {
  const vx = b[0] - a[0];
  const vy = b[1] - a[1];
  const lenSq = vx * vx + vy * vy;
  if (lenSq === 0) return distance(p, a);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / lenSq));
  return Math.hypot(p[0] - (a[0] + t * vx), p[1] - (a[1] + t * vy));
}

function pointInTriangle(p, a, b, c) {
  const sign = (p1, p2, p3) =>
    (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1]);
  const d1 = sign(p, a, b);
  const d2 = sign(p, b, c);
  const d3 = sign(p, c, a);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

export function computePassGeometry(carrierPos, targetPos, opponents) {
  const passDistance = distance(carrierPos, targetPos);
  let nearestDefenderDistance = 20.0;
  if (opponents.length > 0) {
    nearestDefenderDistance = Infinity;
    for (const opp of opponents) {
      const d = pointToSegmentDistance(opp, carrierPos, targetPos);
      if (d < nearestDefenderDistance) nearestDefenderDistance = d;
    }
  }
  const difficulty = calculatePassDifficulty(passDistance, nearestDefenderDistance);
  const xpc = calculateExpectedPassCompletion(passDistance, nearestDefenderDistance);
  return { passDistance, nearestDefenderDistance, difficulty, xpc };
}

export function computeShotGeometry(
  carrierPos,
  opponents,
  gkPos,
  bodyPart = 'strong_foot',
  playType = 'normal_pass',
  pitchBounds = [PITCH_LENGTH, PITCH_WIDTH]
) {
  const [length, width] = pitchBounds;
  const goalCenter = [length, width / 2.0];
  const postTop = [length, width / 2.0 - GOAL_WIDTH / 2.0];
  const postBottom = [length, width / 2.0 + GOAL_WIDTH / 2.0];

  const distanceToGoal = distance(carrierPos, goalCenter);
  const v1 = [postTop[0] - carrierPos[0], postTop[1] - carrierPos[1]];
  const v2 = [postBottom[0] - carrierPos[0], postBottom[1] - carrierPos[1]];
  const denom = Math.hypot(v1[0], v1[1]) * Math.hypot(v2[0], v2[1]);
  let angleToGoalDegrees = 0.0;
  if (denom > 0) {
    const cosAngle = Math.max(-1.0, Math.min(1.0, (v1[0] * v2[0] + v1[1] * v2[1]) / denom));
    angleToGoalDegrees = (Math.acos(cosAngle) * 180.0) / Math.PI;
  }

  let defendersInLane = 0;
  for (const opp of opponents) {
    if (pointInTriangle(opp, carrierPos, postTop, postBottom)) defendersInLane += 1;
  }

  const gkDistance =
    distanceToGoal <= 25.0 ? distance(carrierPos, gkPos) : Math.max(0.0, length - gkPos[0]);

  const xg = calculateExpectedGoals({
    distanceToGoal,
    angleToGoalDegrees,
    defendersInLane,
    gkDistance,
    bodyPart,
    playType,
  });

  return { distanceToGoal, angleToGoalDegrees, defendersInLane, gkDistance, postTop, postBottom, xg };
}
