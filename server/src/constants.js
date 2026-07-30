export const LANE_COUNT = 4;

export const CAR_MODEL_IDS = ['sedan', 'muscle', 'truck', 'compact'];
export const DEFAULT_CAR_COLOR = '#ff3d5a';
export const MATCH_DURATION_SEC = 180;
export const SPEEDUP_INTERVAL_SEC = 18; // level increases every 18s
export const MAX_SPEED_LEVEL = 10;
export const TICK_RATE_HZ = 30;
export const TICK_MS = 1000 / TICK_RATE_HZ;

export const BASE_POINTS_PER_SEC = 10;
export const CRASH_PENALTY_RATIO = 0.2; // deduct 20% of accumulated score
export const SPINOUT_MS = 1500;
export const INVULNERABLE_MS = 1500;

export const LANE_CHANGE_COOLDOWN_MS = 110;

export const BOOST_CHARGE_MS = 15000; // boost becomes available every 15s
export const BOOST_DURATION_MS = 3000;
export const BOOST_SCORE_MULTIPLIER = 2;

// Obstacle spawning: gap (in ms) between spawn waves shrinks as speed rises
export const OBSTACLE_BASE_GAP_MS = 1000;
export const OBSTACLE_MIN_GAP_MS = 400;
// Obstacle travels down the track from 0 -> 100 (percentage); speed scales with level
export const OBSTACLE_BASE_SPEED_PCT_PER_SEC = 55;
export const OBSTACLE_SPEED_PCT_PER_LEVEL = 7;
export const COLLISION_ZONE_PCT = 92;
